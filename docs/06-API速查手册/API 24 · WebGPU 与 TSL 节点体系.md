---
type: reference
description: WebGPURenderer、NodeMaterial 家族、TSL 节点与 Compute 的体系地图与入口速查。
template: manual
---

# API 24 · WebGPU 与 TSL 节点体系

> **查什么**：WebGPURenderer、NodeMaterial 家族、TSL 节点与 Compute 的体系地图与入口速查。 官方 API 可对照：[WebGPURenderer](https://threejs.org/docs/pages/WebGPURenderer.html) · [Renderer](https://threejs.org/docs/pages/Renderer.html) · [NodeMaterial](https://threejs.org/docs/pages/NodeMaterial.html) · [官方 Manual · WebGPURenderer](https://threejs.org/manual/pages/webgpurenderer.html) · [官方 Manual · WebGPU Post-Processing](https://threejs.org/manual/pages/webgpu-postprocessing.html)（便于后续版本升级比对）。
>
> **什么时候看**：想了解 WebGPU 节点体系、NodeMaterial 或找 TSL 入口时 ｜ **什么时候跳过**：还在 WebGL 基础阶段——先看核心章节
> **知识链路**：[13 · 后期处理](</04-进阶特性/13 · 后期处理>) → **本篇 API 24 · WebGPU 与 TSL 节点体系** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 已熟练 WebGLRenderer + ShaderMaterial 路线
- 想跟进 r187 的 WebGPU / Node Material 新路线

## 常见误区
- 把 TSL 节点当 GLSL 字符串写——NodeMaterial 用节点图，`vec3` 思维要换成 `.r/.g/.b` 属性流
- WebGPURenderer 与 WebGLRenderer 混用同一场景——两条渲染器不能同时渲染一个场景

## 读后自检
- 能说清 GLSL 路线与 TSL 节点路线的分工
- 知道 NodeMaterial 的 `.set` / `attribute` / `texture` 节点入口

## 下一站
- [WebGPU 迁移实战](</09-生产级专题/04 · WebGPU 迁移实战>)——从 WebGL 项目平滑迁移的步骤与坑
- [渲染与后期专题](</15-核心专题/01 · 渲染与后期专题>)——WebGL 路线的横向汇总作为对照
## 这篇解决什么问题题

::: warning 和另一篇的分工
- 想**动手迁移**项目（改导入、加 `await renderer.init()`、兼容性清单、完整示例）→ 看 [09 · WebGPU 迁移实战](</09-生产级专题/04 · WebGPU 迁移实战>)
- 想**搞清这套体系的全貌**、知道某个 `*Node` / TSL 函数是干嘛的 → 看这篇

两篇互补，不重复。
:::

## 一、先看全景：三块拼图

WebGPU 这套体系由三层构成，从上到下：

```text
① WebGPURenderer（渲染器）
   替代 WebGLRenderer，默认走 WebGPU，不支持时自动回退 WebGL2
        │
② NodeMaterial（节点材质）
   MeshStandardNodeMaterial 等，材质属性由「节点」驱动
        │
③ TSL（Three.js Shading Language）
   用 JS 拼装着色器的函数/节点，自动翻译成 WGSL 或 GLSL
```

| 层 | 是什么 | 官网数量 | 你什么时候碰它 |
|---|---|---|---|
| WebGPURenderer | 新渲染器 + 管线 | ~38 个 Renderer 类 | 开始用 WebGPU 时 |
| NodeMaterial | 节点化材质 | 16 个 `*NodeMaterial` | 需要自定义材质效果时 |
| TSL | 着色器拼装语言 | 800+ 函数 / 147 Node 类 | 写泛光、噪声、后处理等效果时 |
| Compute | 计算着色器 | ComputeNode / Storage* 系列 | GPU 粒子、物理、大量并行计算 |

**关键认知**：这三层是「套娃」关系——WebGPURenderer 能渲染传统材质，但要用 TSL 就必须配 NodeMaterial；NodeMaterial 的属性值是 TSL 节点。你不必一次全用，可以从「只换渲染器」开始渐进迁移。

## 二、WebGPURenderer 与 Renderers 分类

### 核心类

| 类 | 作用 | 本库 |
|---|---|---|
| `WebGPURenderer` | 主渲染器，默认 WebGPU、自动回退 WebGL2 | [迁移实战](</09-生产级专题/04 · WebGPU 迁移实战>) |
| `Renderer` | WebGPU/WebGL 通用渲染器基类（WebGPURenderer 继承它） | 本篇 |
| `WebGLBackend` / `WebGPUBackend` | 底层后端（`forceWebGL: true` 走前者） | 官网专属 |
| `RenderPipeline` / `DirectRenderPipeline` | 渲染管线抽象 | 官网专属（进阶） |
| `PostProcessing` | WebGPU 版后期处理入口 | 官网专属 |
| `WebGPURenderer` 的 `info` | 渲染统计（对应 WebGLRenderer.info） | 官网专属 |

### 渲染目标与存储（Storage 系列）

WebGPU 比 WebGL 强的地方是**通用计算**，因此多了一批存储类：

| 类 | 作用 |
|---|---|
| `StorageBufferAttribute` / `StorageInstancedBufferAttribute` | 存在 GPU 显存、可被 compute shader 读写的数据 |
| `StorageTexture` / `Storage3DTexture` / `StorageArrayTexture` | 可被计算着色器写入的纹理 |
| `WebGLRenderTarget` / `WebGLCubeRenderTarget` / `WebGL3DRenderTarget` / `WebGLArrayRenderTarget` | 各类渲染目标（WebGPU 下也能用） |
| `CubeRenderTarget` | 立方体渲染目标抽象 |
| `WebXRManager` / `XRManager` | WebGPU 下的 XR 管理 |

::: tip 这些什么时候用
日常做展示页，你只会碰 `WebGPURenderer` 本身。Storage 系列是给「GPU 粒子」「GPU 物理」这类把计算搬到显卡的高级玩法用的——现在看个眼熟即可，用到时查官网。GPU 粒子的 CPU 替代方案见 [粒子系统](</04-进阶特性/15 · 粒子系统>)。
:::

## 三、NodeMaterial 家族（16 个）

传统材质 `MeshStandardMaterial` → 节点版就是 `MeshStandardNodeMaterial`，一一对应，**属性名基本一致**，所以迁移成本低。

| 传统材质 | 节点材质 | 说明 |
|---|---|---|
| `MeshBasicMaterial` | `MeshBasicNodeMaterial` | 不受光，最常用入门 |
| `MeshLambertMaterial` | `MeshLambertNodeMaterial` | 漫反射 |
| `MeshPhongMaterial` | `MeshPhongNodeMaterial` | 高光 |
| `MeshStandardMaterial` | `MeshStandardNodeMaterial` | PBR 标准（最常用） |
| `MeshPhysicalMaterial` | `MeshPhysicalNodeMaterial` | PBR 物理 |
| `MeshToonMaterial` | `MeshToonNodeMaterial` | 卡通 |
| `MeshMatcapMaterial` | `MeshMatcapNodeMaterial` | 材质捕获 |
| `MeshNormalMaterial` | `MeshNormalNodeMaterial` | 法线可视化 |
| `SpriteMaterial` | `SpriteNodeMaterial` | 精灵 |
| `PointsMaterial` | `PointsNodeMaterial` | 点 |
| `LineBasicMaterial` | `LineBasicNodeMaterial` | 线 |
| `LineDashedMaterial` | `LineDashedNodeMaterial` | 虚线 |
| `Line2` 用 | `Line2NodeMaterial` | 可调宽线 |
| `ShadowMaterial` | `ShadowNodeMaterial` | 只显示阴影 |
| — | `MeshSSSNodeMaterial` | 次表面散射（皮肤/玉石） |
| — | `VolumeNodeMaterial` | 体积渲染 |
| 所有节点材质基类 | `NodeMaterial` / `NodeMaterialInstance` | 自定义节点材质的起点 |

**用哪个**：从对应的传统材质名加 `Node` 后缀就是答案。想完全自定义效果，继承 `NodeMaterial` 自己拼节点。

::: warning 一个硬约束
**WebGPU 后端不认手写的 GLSL `ShaderMaterial`。** 你原来的 GLSL 自定义着色器在 WebGPU 下要么改成 TSL 节点材质，要么这部分物体继续走 WebGL 渲染器（混用两个渲染器复杂，一般建议全量迁 TSL）。这条在[迁移实战的兼容性清单](</09-生产级专题/04 · WebGPU 迁移实战>)里也有强调。
:::

## 四、TSL 是什么：用 JS 写着色器

TSL（Three.js Shading Language）让你**用 JavaScript 拼装着色器逻辑**，Three.js 自动翻译成 WGSL（WebGPU）或 GLSL（WebGL2）。写一次，两个后端都能跑。

```js
import { Fn, uniform, positionLocal, normalWorld, sin, time, mix, color, float } from 'three/tsl';

// uniform = 可从 JS 实时改的「旋钮」
const amp = uniform(0.5);
const baseColor = uniform(color('#336699'));

// Fn = 把一段着色器逻辑打包成函数
const pulse = Fn(() => {
  const wave = sin(positionLocal.y.mul(4).add(time.mul(2))).mul(amp);
  return mix(baseColor, color('#ff6600'), wave.add(0.5));
});

const material = new THREE.MeshStandardNodeMaterial();
material.colorNode = pulse();   // 把节点接到材质的颜色输入
// 改效果只需 amp.value = 0.8，不用重新编译 shader
```

### TSL 的四大类（官网 800+ 函数怎么归类）

| 类别 | 代表 | 作用 |
|---|---|---|
| **节点构造器** | `Fn` / `uniform` / `attribute` / `varying` / `texture` | 造节点、传数据 |
| **数学运算** | `add`/`sub`/`mul`/`div`、`sin`/`cos`、`mix`/`clamp`、`float`/`vec3`/`vec4` | 拼装数值计算（链式调用：`a.mul(2).add(1)`） |
| **内置变量** | `positionLocal`/`positionWorld`、`normalLocal`/`normalWorld`、`uv`、`time`、`screenUV`、`cameraPosition` | 访问顶点/片内/相机数据 |
| **节点类** | `MathNode`/`OperatorNode`/`TextureNode`/`AttributeNode` 等 147 个 | 节点的底层实现，一般不用直接 new |

::: tip TSL 写法要点
TSL 用「链式方法」而非函数嵌套：`positionLocal.y.mul(4).add(time.mul(2))` 等价于 GLSL 的 `position.y * 4.0 + time * 2.0`。`uniform()` 包装的值改 `.value` 就实时生效——这是它比手写 GLSL 传 uniform 直观的地方。入门实例见[迁移实战 4.2 节](</09-生产级专题/04 · WebGPU 迁移实战>)。
:::

### 常用节点速查（按用途）

| 想做的事 | 用哪些 TSL |
|---|---|
| 顶点动画/形变 | `positionLocal`、`positionWorld`、`normalLocal` + 数学节点 |
| 程序化纹理 | `uv`、`sin`/`cos`、`noise`（`mx_noise` 系列）、`mix` |
| 随时间变化 | `time`、`sin(time)` |
| 屏幕空间效果 | `screenUV`、`viewportUV`、`texture` |
| 法线相关 | `normalWorld`、`normalView`、`bumpMap`、`normalMap` |
| 颜色空间 | `color`、`sRGBTransferOETF`/`sRGBTransferEOTF` |
| 自定义函数 | `Fn(() => {...})` + `.toVar()`（声明可变局部变量） |
| 从几何体读属性 | `attribute('aName')`、`bufferAttribute(...)` |

## 五、Compute（计算着色器）：WebGPU 独有

WebGL 做不了的「在 GPU 上跑通用计算」，WebGPU 靠 Compute 实现。这是 r187 新增体系里最有想象力的部分。

| 类/函数 | 作用 |
|---|---|
| `ComputeNode` | 定义一个计算任务 |
| `compute(count)` | TSL 里创建 compute 节点（`Fn` 里写计算逻辑） |
| `StorageBufferAttribute` | 计算读写的 GPU 数据缓冲 |
| `instanceIndex` | 当前计算线程索引 |
| `renderer.compute(node)` | 执行计算（对应渲染的 `render()`） |

典型用途：十万级粒子的位置更新、GPU 排序、图像后处理。传统做法是把数据编码进纹理「假装」计算（见 [GPUComputationRenderer](</04-进阶特性/15 · 粒子系统>)),WebGPU 下用 Compute 更直接。

::: warning 注意
Compute 需要浏览器真正支持 WebGPU（不能靠 WebGL2 回退）。用它之前先确认 `WebGPURenderer` 没回退。这块目前 API 演进快，具体以官网当前文档为准。
:::

## 六、官方 Addons 里的 WebGPU/TSL 扩展

官网 Addons 还列了一批 TSL 节点扩展，用到时知道去哪找：

| 分类 | 代表 | 作用 |
|---|---|---|
| TSL 特效节点 | `BloomNode`、`GTAONode`、`SSGINode`、`DoF`/`DepthOfFieldNode`、`GodraysNode` | 用节点体系实现后期效果 |
| 材质扩展 | `WoodNodeMaterial`、`LDrawConditionalLineMaterial` | 特殊材质 |
| 光照 | `VXGINode` / `VXGIVolume`（体素全局光照）、`ClusteredLighting` | 高级光照 |
| CSM | `CSMShadowNode` | 级联阴影的 WebGPU 版本 |
| 转译器 | `Transpiler`、`WebGPURenderer` 的 GLSL→TSL 工具 | 辅助迁移 |

::: tip 怎么找到它们
这些类的完整列表在[官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)的 Addons 段有指向。真要深挖某个节点类的参数，直接点官网链接——本库不会逐个展开这 200+ 个类（那样只会注水和过时）。
:::

## 速查：我该从哪里入手

| 你的情况 | 建议 |
|---|---|
| 想试试 WebGPU，但项目是老 WebGL | 先读[迁移实战](</09-生产级专题/04 · WebGPU 迁移实战>)，只换渲染器 + `await init()` |
| 想自定义一个材质效果 | 用对应 `NodeMaterial` + TSL 的 `colorNode`/`positionNode` |
| 想知道某个 `*Node` 是干嘛的 | 本篇第三/四节按类目查，或直接官网搜类名 |
| 想做 GPU 粒子/大数据计算 | 本篇第五节 Compute + 底层 Storage 系列 |
| 想做后期特效 | Addons 的 TSL 特效节点，或[后期处理篇](</04-进阶特性/13 · 后期处理>) |

## 常见坑速查

| 现象 | 原因 | 解法 |
|---|---|---|
| 渲染报错「called before backend initialized」 | 忘了 `await renderer.init()` | 创建后先 `await renderer.init()` 再 render |
| 自定义 GLSL shader 在 WebGPU 下失效 | WebGPU 后端不认 GLSL | 改写 TSL 节点材质 |
| Compute 相关代码不生效 | 浏览器 WebGPU 不可用、已回退 WebGL2 | 检测后端，Compute 必须有真 WebGPU |
| 官网 Node 类太多不知道看哪个 | 大多不用直接 new | 用 TSL 函数（`Fn`/`uniform`/`attribute`）即可 |
| TSL 链式调用看不懂 | 习惯了 GLSL 函数嵌套写法 | `.mul().add()` 就是 `*` `+`，见第四节 |

::: details 附录：大白话、设计意图与关联

**大白话理解**

官网 WebGPU 分类下有 **147 个 `*Node` 类 + 800 多个 TSL 函数**，加上 Renderers 里的 WebGPURenderer / RenderPipeline / 各种 Storage 纹理……一大片看着就劝退。这篇不教你逐个背，而是给你一张**地图**：这批东西分成几堆、各管什么、用到时去哪查。这样就做到了「官网能查到的类，这里至少知道它是干什么的」。

## 精读验收

学完这篇你应该能回答：

1. WebGPU 这套体系的三层是什么？彼此什么关系？
2. `MeshStandardMaterial` 对应的节点材质叫什么？为什么迁移成本低？
3. TSL 的四大类是什么？`uniform()` 包的变量为什么要改 `.value`？
4. WebGPU 比 WebGL 多了什么独有能力？需要什么前提？
5. 这篇和「WebGPU 迁移实战」分别该什么时候看？

**被这些文档引用**
这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [04 · 术语表](</00-学习路径/04 · 术语表>)
- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)

**依据与校验**：Three.js r187 ｜ WebGPURenderer 文档：[官方文档](https://threejs.org/docs/pages/WebGPURenderer.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->








:::
