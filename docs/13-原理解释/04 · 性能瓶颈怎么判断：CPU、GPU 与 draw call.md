---
type: explanation
description: 讲清 3D 应用的性能预算与四类瓶颈（draw call、顶点、填充率、JS 主线程），以及先量后调的排查顺序。
level: 进阶
template: manual
---

# 性能瓶颈怎么判断：CPU、GPU 与 draw call

> **回答什么问题**：画面卡了，到底是 CPU 算不过来、GPU 画不过来，还是 draw call 太多？优化之前怎么先确认方向？
>
> **什么时候看**：帧率不达标、场景越大越卡、加完后期或灯光后掉帧，又不知道该从哪下手时 ｜ **什么时候跳过**：场景还很简单、没遇到性能问题
> **知识链路**：[16 · 性能优化](</04-进阶特性/16 · 性能优化>) → **本篇 04 · 性能瓶颈怎么判断：CPU、GPU 与 draw call** → [03 · 性能剖析与调优](</09-生产级专题/03 · 性能剖析与调优>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [性能优化](</04-进阶特性/16 · 性能优化>) —— 知道 draw call、几何体合并、材质复用的基本概念
- [后期处理：给画面加滤镜](</04-进阶特性/13 · 后期处理>) —— 了解 `EffectComposer` 会带来额外的全屏 Pass

## 一句话心智模型

**一帧只有十几毫秒预算（60fps ≈ 16.7ms）。卡顿不是「Three.js 慢」，而是某一类工作超了预算：CPU 提交太多 draw call、GPU 顶点太多、像素填充太重，或者 JS 主线程被别的事占住。**

优化的第一步永远不是改代码，而是**量出来是哪一类**。

## 四类瓶颈怎么分

| 瓶颈 | 典型症状 | 怎么确认 | 主要解法 |
|---|---|---|---|
| **Draw call 太多**（CPU 提交瓶颈） | 物体数量多、每个都独立绘制；帧率低但三角形数不一定高 | `renderer.info.render.calls` 几百上千 | 合批：`InstancedMesh`、`BatchedMesh`、合并几何体、复用材质 |
| **三角形/顶点太多**（GPU 顶点瓶颈） | 模型极复杂；缩小窗口/降低分辨率帮助不大 | `renderer.info.render.triangles` 达数百万 | 减面、LOD、视锥剔除、隐藏远处物体 |
| **填充率爆了**（GPU 像素瓶颈） | 分辨率越高越卡、窗口拉大立刻卡；大量透明叠加、后期 Pass 多 | **把窗口拉大一倍** 立刻变卡；降 `setPixelRatio` 明显变流畅 | 降分辨率/像素比、减少全屏透明层与 Pass、简化高开销 shader |
| **JS 主线程超时**（非渲染逻辑） | 画面不复杂也卡；每隔一会儿掉一帧；交互回调慢 | Chrome Performance 面板看 Long Task、GC、`requestAnimationFrame` 间隔 | 动画循环里别 `new` 对象、别每帧更新整个 UI、拆分计算 |

前三类是渲染侧，第四类常被忽略：**就算 GPU 很闲，主线程每帧新生成了几百个数组/向量，GC 也能把帧率拖垮。**

## 第一步：把数字打出来

`renderer.info` 是内置的「计步器」，零成本就能看：

```js
let frames = 0

renderer.setAnimationLoop(() => {
  renderer.render(scene, camera)

  frames++
  if (frames % 120 === 0) {
    const { calls, triangles, points, lines } = renderer.info.render
    const { geometries, textures } = renderer.info.memory
    console.log({
      calls,          // 本帧 draw call 数
      triangles,      // 本帧三角形数
      points,         // 点精灵数量
      lines,          // 线段数量
      geometries,     // 当前驻留 GPU 的几何体数
      textures,       // 当前驻留 GPU 的纹理数
      programs: renderer.info.programs?.length ?? 0,
    })
  }
})
```

说明：

- `info.render` 的计数在每次 `render()` 开头清零（`info.autoReset` 默认 `true`），所以渲染完立刻读就是本帧数据；
- `info.memory.geometries / textures` 是当前缓存里的资源数，用来观察有没有只增不减；
- `info.programs` 是已编译的着色器程序列表，数量异常增长往往意味着不断制造新的材质变体。

配合 `Stats.js`（FPS / 每帧毫秒）先确认「是不是真卡、卡的是平均帧还是偶发长帧」，需要逐次绘制 / 逐条函数下钻时再用 Spector.js、Chrome DevTools。

## 第二步：两个快速分流实验

| 实验 | 现象 | 指向 |
|---|---|---|
| 把浏览器窗口拉大一倍 | 立刻明显变卡 | **填充率**（像素数量上去了） |
| 把浏览器窗口拉大一倍 | 几乎没变化 | 看 `calls` / `triangles` 决定是 draw call 还是顶点 |
| 把 `renderer.setPixelRatio(1)` | 明显变流畅 | 填充率或高 DPR 设备上像素太多 |
| 把一半物体 `visible = false` | 立刻流畅 | draw call / 顶点数问题（也可能是遮挡） |
| 隐藏物体毫无变化，但画面不复杂 | 仍卡、帧间隔抖动 | 查 **JS 主线程** 与 GC |

经验阈值（只作参考，以目标设备实测为准）：

- `calls`：几百以内比较稳；**超过 1000~2000** 要重点关注，移动端更低；
- `triangles`：桌面端百万级、移动端几十万级就需要开始警惕；
- 纹理：移动端尽量控制在 2K 及以下，注意物理内存占用 ≈ 宽 × 高 × 4 字节 × mipmap 系数。

## 对症下药

### Draw call 太多

- 大量相同几何体 + 相同材质 → **`InstancedMesh`**（一次绘制 N 个实例）；
- 不同几何体但相同材质 → **`BatchedMesh`** 或合并静态几何体（`BufferGeometryUtils.mergeGeometries`）；
- 复用材质与纹理，减少材质种类（渲染器会按材质排序，材质越杂切换越贵）；
- 静态背景合并成一块，避免几百个小物件各自一次绘制。

### 顶点/三角形太多

- 给模型做减面、使用 LOD（远距离低模）；
- 保留 `frustumCulled = true`（默认），别为了省事全局关掉视锥剔除；
- 视锥内仍然太多时，按距离/区域隐藏或懒加载（数字孪生大场景常用）。

### 填充率太高

- 限制设备像素比：`renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`，移动端可到 1.5；
- 少用大面积全屏透明层（透明物体叠加会重复读像素，产生 overdraw）；
- 阴影贴图、后期 Pass 都是额外渲染：控制投影灯数量、阴影贴图尺寸、Pass 数量；
- 高开销全屏效果在低端设备上可降级关闭。

### JS 主线程

- 动画循环里**不创建新对象**：`Vector3`、`Color`、数组在循环外创建后复用；
- 每帧不改 DOM / 不触发 Vue 响应式大对象更新；UI 状态变化按需节流；
- 重计算分帧或放进 Worker；先看 Performance 火焰图确认热点，再动手。

## 常见误区

::: warning 坑 1：不量就优化
凭感觉「应该是三角形太多」减面，结果真正原因是 2000 个独立 mesh 的 draw call，或者每帧在动画循环里 `new THREE.Vector3()`。先看 `renderer.info` 和 Performance 面板。
:::

::: warning 坑 2：只看平均 FPS
平均 55fps 但每两秒卡一下 200ms，体验依然很差。重点看**帧时间分布与长帧**，特别是 GC、场景切换、新材质编译造成的尖峰。
:::

::: warning 坑 3：把 DPR 当 1 用，或完全不限制
`devicePixelRatio = 3` 的手机上像素数是 1x 的 9 倍，填充率直接爆掉。用 `Math.min(devicePixelRatio, 2)` 起步。
:::

::: warning 坑 4：无限合并让剔除失效
把整个场景合并成一个巨型几何体，虽然 draw call 变成 1，但任何角落有变化都要整块重画，视锥剔除也救不了。**同类、相邻、静态**的物体才合并。
:::

::: warning 坑 5：频繁制造新的材质变体
动态增删投影灯、频繁改 `needsUpdate`、为每个物体创建不同配置的材质，都会触发新程序编译/切换，造成周期性卡顿。
:::

## 自检

- 窗口拉大一倍立刻卡，属于哪类瓶颈？→ 填充率（GPU 像素）。
- `renderer.info.render.calls` 看的是 CPU 还是 GPU？→ 本帧 draw call 次数，主要反映 CPU 提交开销。
- 为什么动画循环里 `new THREE.Vector3()` 会掉帧？→ 每帧分配内存，加重 GC，主线程出现长帧。
- 优化 draw call 的三种常用手段？→ `InstancedMesh`、`BatchedMesh`、合并静态几何体。

## 下一站

- [性能剖析与调优](</09-生产级专题/03 · 性能剖析与调优>) —— 完整工具链（Stats.js / Spector.js / DevTools）与逐项优化清单
- [glTF 优化管线](</09-生产级专题/02 · glTF 优化管线>) —— 从源头减小模型与纹理的体积和显存
- [API 05 · WebGLRenderer 全参数](</06-API速查手册/API 05 · WebGLRenderer 全参数>) —— `info`、`setPixelRatio`、`shadowMap` 等参数

**依据与校验**：Three.js r187 ｜ 官方 API：[官方文档](https://threejs.org/docs/pages/) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->

<!-- kb-backlinks -->

::: info 被这些文档引用
这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [03 · 常见错误速查](</00-学习路径/03 · 常见错误速查>)
- [13 · 后期处理](</04-进阶特性/13 · 后期处理>)
- [16 · 性能优化](</04-进阶特性/16 · 性能优化>)
- [02 · glTF 优化管线](</09-生产级专题/02 · glTF 优化管线>)
- [03 · 性能剖析与调优](</09-生产级专题/03 · 性能剖析与调优>)

:::
<!-- /kb-backlinks -->
