---
type: reference
description: WebGLRenderer 构造参数、常用属性与方法、渲染统计与能力检测速查。
template: manual
---

# API 05 · WebGLRenderer 全参数

> **查什么**：WebGLRenderer 构造参数、常用属性与方法、渲染统计与能力检测速查。 官方 API 可对照：[WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html) · [WebGLRenderTarget](https://threejs.org/docs/pages/WebGLRenderTarget.html) · [Scene](https://threejs.org/docs/pages/Scene.html) · [Camera](https://threejs.org/docs/pages/Camera.html)（便于后续版本升级比对）。
>
> **什么时候看**：调渲染器参数（抗锯齿/像素比/阴影/色调映射）或查渲染统计时 ｜ **什么时候跳过**：还没跑起第一个场景——先看 [03 · 第一个 3D 场景](</01-基础入门/03 · 第一个 3D 场景>)
> **知识链路**：[API 18 · 渲染目标与调试](</06-API速查手册/API 18 · 渲染目标与调试>) → **本篇 API 05 · WebGLRenderer 全参数** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 已理解渲染循环：场景 + 相机 → 屏幕
- 遇到画面偏色、抗锯齿、阴影开关等渲染级问题

## 常见误区
- 只改 `renderer.outputColorSpace` 不看材质输入色彩空间——色彩链路两端都要对
- `antialias: true` 与后期处理同时开：后期链里抗锯齿要在 Pass 里另配

## 读后自检
- 能说出 `setSize` / `setPixelRatio` / `outputColorSpace` / `toneMapping` 各自解决什么
- 知道 shadowMap / stencil / logarithmicDepthBuffer 什么时候需要开

## 下一站
- [材质基类](</06-API速查手册/API 07 · Material 基类与基础材质>)——渲染器输出的就是材质的效果
- [渲染目标与调试](</06-API速查手册/API 18 · 渲染目标与调试>)——离屏渲染与 renderer.info
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 页面背景透明，露出背后的 CSS | `new THREE.WebGLRenderer({ alpha: true })`（其默认 clearAlpha 已为 `0`） | 别只设 `alpha: false` 却想要透明——那种情况下 clearAlpha 是 `1`， canvas 背景不透明 |
| 边缘锯齿明显，想更平滑 | `new THREE.WebGLRenderer({ antialias: true })` | 别指望 `setPixelRatio`——像素比提升清晰度但不消除几何边缘锯齿 |
| 高清屏画面模糊 | `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))` | 别直接传 `devicePixelRatio`——3x/4x 屏像素量翻几倍，帧率暴跌 |
| 要让物体投下阴影 | `renderer.shadowMap.enabled = true` + 灯和物体 `castShadow` + 接收者 `receiveShadow` | 别只开 `enabled`——四个开关缺一个就看不到影子 |
| 高光一片死白，没有层次 | `renderer.toneMapping = THREE.ACESFilmicToneMapping` + `toneMappingExposure = 1.2` | 别用默认 `NoToneMapping`——高光被直接裁成纯白 |
| 把 canvas 内容存成图片 | `{ preserveDrawingBuffer: true }` 后调 `canvas.toDataURL()` | 别用默认 `false`——缓冲在合成后被清空，截出来全黑 |

::: warning 一个高频误区
最高频的是「阴影只开一个开关就以为完事」——`renderer.shadowMap.enabled = true` 只是总闸，还必须灯 `castShadow = true`、投影物体 `castShadow = true`、接收者 `receiveShadow = true`，三缺一都看不到影子。其次是 `setPixelRatio`：直接填 `window.devicePixelRatio` 在高分屏（3x/4x）上会让像素量翻几倍到十几倍，帧率暴跌，应使用 `Math.min(devicePixelRatio, 2)` 封顶。另外 `preserveDrawingBuffer: true` 会常驻显存、拖慢渲染，只在需要截图时打开。
:::

## 一、构造

```js
const renderer = new THREE.WebGLRenderer(parameters)
```

### 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `canvas` | `HTMLCanvasElement` | 自动创建 | 指定已有 canvas 元素 |
| `context` | `WebGLRenderingContext` | `null` | 指定已有 WebGL 上下文 |
| `alpha` | `boolean` | `false` | canvas 是否带 alpha 通道（透明背景） |
| `antialias` | `boolean` | `false` | 抗锯齿，边缘更平滑，有性能开销 |
| `depth` | `boolean` | `true` | 是否启用深度缓冲 |
| `stencil` | `boolean` | `false` | 是否启用模板缓冲 |
| `premultipliedAlpha` | `boolean` | `true` | 预乘 alpha |
| `preserveDrawingBuffer` | `boolean` | `false` | 保留绘图缓冲（截图需要设 true） |
| `powerPreference` | `string` | `'default'` | `'high-performance'` / `'low-power'` / `'default'` |
| `failIfMajorPerformanceCaveat` | `boolean` | `false` | 性能不足时是否失败 |
| `logarithmicDepthBuffer` | `boolean` | `false` | 对数深度缓冲，解决超大场景精度 |

```js
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance'
});
```

## 二、核心属性

| 属性 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `domElement` | `HTMLCanvasElement` | — | 只读，渲染用的 canvas |
| `autoClear` | `boolean` | `true` | 每帧渲染前自动清屏 |
| `autoClearColor` | `boolean` | `true` | 自动清颜色缓冲 |
| `autoClearDepth` | `boolean` | `true` | 自动清深度缓冲 |
| `autoClearStencil` | `boolean` | `true` | 自动清模板缓冲 |
| `sortObjects` | `boolean` | `true` | 按材质/深度排序，减少状态切换 |
| `shadowMap` | `WebGLShadowMap` | — | 阴影配置对象（见下） |
| `outputColorSpace` | `string` | `SRGBColorSpace` | 输出颜色空间 |
| `toneMapping` | `constant` | `NoToneMapping` | 色调映射 |
| `toneMappingExposure` | `number` | `1` | 曝光度 |
| `localClippingEnabled` | `boolean` | `false` | 是否启用局部裁剪 |
| `clippingPlanes` | `Plane[]` | `[]` | 全局裁剪平面 |
| `info` | `object` | — | 渲染统计（见下） |
| `capabilities` | `object` | — | 硬件能力（见下） |
| `properties` | `object` | — | 内部属性缓存 |
| `state` | `object` | — | 内部 WebGL 状态 |
| `extensions` | `object` | — | WebGL 扩展管理 |
| `xr` | `WebXRManager` | — | XR/VR 管理 |

### shadowMap 子对象

| 属性 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `enabled` | `boolean` | `false` | 阴影总开关 |
| `autoUpdate` | `boolean` | `true` | 每帧重算阴影 |
| `needsUpdate` | `boolean` | `false` | 手动标记需要更新阴影 |
| `type` | `constant` | `PCFShadowMap` | 阴影算法 |

## 三、核心方法

### 截图 / 导出画面为图片（toDataURL） {#canvas-screenshot}

想把当前画面**截图导出成 PNG**，必须在构造时开 `preserveDrawingBuffer: true`，否则缓冲在合成后被清空，截出来是全黑。

```js
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
// 需要截图时（例如点按钮）
const dataURL = renderer.domElement.toDataURL('image/png');
const a = document.createElement('a');
a.href = dataURL;
a.download = 'snapshot.png';
a.click();
```

这个开关会常驻显存、拖慢渲染，**只在需要截图的页面开**。要导出模型数据（glTF/USDZ）而不是画面图片，见 [API 23 · 导出器全参考](</06-API速查手册/API 23 · 导出器全参考>)。

### 尺寸

| 方法 | 参数 | 说明 |
|---|---|---|
| `setSize(width, height, updateStyle)` | `number, number, boolean` | 设置画布尺寸；`updateStyle=true` 时同时设 CSS 样式 |
| `getSize(target)` | `Vector2` | 读取当前尺寸到 target |
| `setPixelRatio(value)` | `number` | 设置像素比（高清屏适配） |
| `getPixelRatio()` | — | 返回当前像素比 |
| `getDrawingBufferSize(target)` | `Vector2` | 绘图缓冲区实际尺寸（含像素比） |
| `setViewport(x, y, width, height)` | 4 个数字 | 设置视口 |
| `setScissor(x, y, width, height)` | 4 个数字 | 设置裁剪区域 |
| `setScissorTest(boolean)` | `boolean` | 开关裁剪测试 |

::: warning setSize 的第三个参数 updateStyle：画布模糊/变形的隐形坑
`setSize(w, h)` 默认会**同时改 canvas 的 CSS 样式**（equiv 于设 `canvas.style.width/height`），让绘图缓冲区和显示尺寸一致。但在两种情况下这会坏事儿：

- **用 CSS 控制 canvas 尺寸**（如 `canvas { width:100%; height:100% }` 或框架里给了样式）时，Three.js 写的内联 `style` 会**覆盖你的 CSS**，导致布局被撑破或拉伸变形。这时传第三个参数 `false`：`renderer.setSize(w, h, false)`——只改缓冲区、不动 CSS，尺寸完全交给样式表。
- **父容器尺寸变化时**：容器实际大小要用 `clientWidth/clientHeight` 读，别用 `window.innerWidth`，否则侧边栏/分栏布局下 canvas 会比容器大。

```js
// 容器自适应 + 不覆盖 CSS 的正确写法
const w = container.clientWidth, h = container.clientHeight;
renderer.setSize(w, h, false);   // 关键：false 不碰 style
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
// CSS 里给 canvas: width:100%; height:100%; display:block
```

**症状对照**：canvas 明明设对了却模糊 → 缓冲区尺寸没跟上；画面被拉伸变形 → 缓冲区宽高比和 CSS 显示宽高比不一致，多半是 `updateStyle` 与 CSS 打架。Vue 里的完整写法见 [Vue3-01 · 自适应容器](</08-Vue3集成案例/Vue3-01 · 组件里的第一个 3D 场景#fit-container>)。
:::

::: tip 这几个什么时候用
平时单画面渲染，这三个都用不上。它们是为**一个 canvas 画多个画面**准备的：

- **分屏**（双人游戏左右各一台相机）：`setViewport` 指定画到哪块，`render` 两次各画一半。
- **小地图**：主画面画完，用 `setViewport` + `setScissor` 把小地图画到角落。
- **`setScissorTest`** 是剪裁开关，设了 scissor 必须先 `setScissorTest(true)` 才生效，画完记得关掉。

```js
renderer.setScissorTest(true);
renderer.setViewport(0, 0, w / 2, h);   // 左半屏
renderer.setScissor(0, 0, w / 2, h);
renderer.render(scene, cameraL);
renderer.setViewport(w / 2, 0, w / 2, h); // 右半屏
renderer.setScissor(w / 2, 0, w / 2, h);
renderer.render(scene, cameraR);
renderer.setScissorTest(false);
```

`getDrawingBufferSize()` 拿的是**乘过像素比的实际像素尺寸**（比如 CSS 800×600、pixelRatio=2 → 1600×1200），做截图、读像素时用它，别用 `getSize()`。
:::

### 渲染

| 方法 | 参数 | 说明 |
|---|---|---|
| `render(scene, camera)` | `Scene, Camera` | 渲染一帧 |
| `setAnimationLoop(callback)` | `Function \| null` | 设置动画循环；传 null 停止 |
| `compile(scene, camera, targetScene)` | `Scene, Camera, Scene` | 预编译着色器（减少卡顿） |
| `compileAsync(scene, camera, targetScene)` | 同上 | 异步预编译，返回 Promise |
| `clear(color, depth, stencil)` | `boolean...` | 清空缓冲 |
| `clearColor()` / `clearDepth()` / `clearStencil()` | — | 清指定缓冲 |
| `setClearColor(color, alpha)` | `Color, number` | 设置清屏颜色 |
| `getClearColor(target)` | `Color` | 读取清屏颜色 |
| `getClearAlpha()` | — | 读取清屏透明度 |
| `setRenderTarget(rt, activeCubeFace, activeMipmapLevel)` | `RenderTarget, number, number` | 切换到渲染目标 |
| `getRenderTarget()` | — | 返回当前渲染目标 |
| `copyFramebufferToTexture(...)` | 多参数 | 复制帧缓冲到纹理 |
| `copyTextureToTexture(...)` | 多参数 | 纹理间复制 |
| `readRenderTargetPixels(rt, x, y, w, h, buffer, activeCubeFaceIndex)` | 多参数 | 读取渲染目标像素 |

::: tip 这几个什么时候用
- **`compile()` / `compileAsync()`**：解决**首帧卡顿**。模型或场景第一次出现时，GPU 要现编译 shader，会卡一下。进场景前先 `await renderer.compileAsync(scene, camera)` 把 shader 提前编译好，玩家就感觉不到。做加载进度条时尤其有用。
- **`setAnimationLoop()` vs `requestAnimationFrame()`**：日常写动画两者都行，但**做 VR/XR 必须用 `setAnimationLoop()`**——它能拿到头显的刷新节奏。另外要停止直接传 `null`，比 `cancelAnimationFrame` 好管理。
- **`setClearColor()` / `clear()`**：一般不用管，渲染器每帧自动清屏。只有**自己控制多遍渲染**（离屏、后期处理）时才手动设清屏色和清缓冲。
- **`setRenderTarget()`**：切换到离屏渲染目标，镜面反射、后期处理、把画面当贴图都用得上，详见 [API 18](</06-API速查手册/API 18 · 渲染目标与调试>)。别忘了渲染完切回 `null`。
:::

### 生命周期

| 方法 | 说明 |
|---|---|
| `dispose()` | 释放渲染器资源 |
| `forceContextLoss()` | 强制丢失 WebGL 上下文（测试用） |
| `forceContextRestore()` | 恢复上下文 |
| `getContext()` | 返回底层 WebGL 上下文 |
| `getContextAttributes()` | 返回上下文属性 |

::: tip 这几个什么时候用
- **`dispose()`**：组件卸载、离开页面时调，释放 GPU 资源。Vue/React 里在 `onUnmounted` 调它，配合 [路由切换与资源清理](</08-Vue3集成案例/Vue3-08 · 路由切换与资源清理>)。
- **`forceContextLoss()`**：**平时别用**。它是主动丢弃 WebGL 上下文，专门用来测试「资源到底释放干净没有」——调用后如果显存没降，说明有泄漏。正常业务代码不碰。
:::

## 四、info 渲染统计

```js
console.log(renderer.info);
```

| 字段 | 说明 |
|---|---|
| `info.render.frame` | 已渲染帧数 |
| `info.render.calls` | draw call 次数（**性能关键指标**） |
| `info.render.triangles` | 三角形数量 |
| `info.render.points` | 点数量 |
| `info.render.lines` | 线数量 |
| `info.memory.geometries` | 已上传的几何体数 |
| `info.memory.textures` | 已上传的纹理数 |
| `info.programs` | 着色器程序数组 |
| `info.autoReset` | 是否每帧自动重置统计（默认 true） |
| `info.reset()` | 手动重置统计 |

## 五、capabilities 硬件能力

| 属性 | 说明 |
|---|---|
| `isWebGL2` | 是否 WebGL 2（r163 起强制） |
| `maxTextures` | 最大纹理单元数 |
| `maxTextureSize` | 最大纹理尺寸 |
| `maxCubemapSize` | 最大立方体贴图尺寸 |
| `maxAttributes` | 最大顶点属性数 |
| `maxVertexUniforms` | 最大顶点 uniform 数 |
| `maxVaryings` | 最大 varying 数 |
| `maxFragmentUniforms` | 最大片元 uniform 数 |
| `vertexTextures` | 是否支持顶点纹理 |
| `maxSamples` | 最大多重采样数 |
| `precision` | 着色器精度（`highp`/`mediump`/`lowp`） |
| `getMaxAnisotropy()` | 最大各向异性过滤级别 |

```js
texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
```

## 六、WebGPURenderer（r187 新方向）

```js
import * as THREE from 'three/webgpu';
const renderer = new THREE.WebGPURenderer({ antialias: true });
await renderer.init(); // 异步初始化！
renderer.setAnimationLoop(animate); // 推荐：在循环里渲染会自动初始化
```

| 构造参数 | 说明 |
|---|---|
| `antialias` / `alpha` / `canvas` | 同 WebGLRenderer |
| `forceWebGL` | 强制使用 WebGL 后端 |
| `powerPreference` | 电源偏好 |

| 方法 | 说明 |
|---|---|
| `init()` | 异步初始化后端 |
| `renderAsync(scene, camera)` | 异步渲染 |
| `computeAsync(node, count)` | 执行计算着色器 |
| `render(scene, camera)` | 同步渲染（需先 init） |

::: warning 注意
WebGPURenderer **只支持 Node Material**——传统 `ShaderMaterial` 和 `onBeforeCompile` 在它上面不生效。要移植到 TSL。它会自动回退到 WebGL 2，所以一套代码全平台能跑。
:::

::: details 附录：大白话、设计意图与关联

**大白话理解**

把 WebGLRenderer 想成「照片冲洗店」——你拍好的场景和相机交给它，它负责输出画面。`antialias`、`setPixelRatio`、`shadowMap`、`toneMapping` 就是冲洗时选的画质档位、分辨率、要不要加阴影、调色风格，档位越高越好看也越费性能。

**为什么这么设计**

渲染器是把 3D 场景算成 2D 画面的最后一环，也是性能开关最集中的地方。antialias、pixelRatio、shadowMap、toneMapping 各自影响画质或帧率，不了解就会在「糊」和「卡」之间反复横跳。

**怎么用这篇**

从构造参数表挑需要的开，重点掌握 setSize、setPixelRatio、shadowMap 三项。想截图才开 preserveDrawingBuffer，平时别开——它会常驻显存拖慢渲染。

**常见搭配**

- 渲染闭环就是 `renderer.render(scene, camera)`：渲染器、场景、相机三者缺一不可。
- `setAnimationLoop()` 负责持续出帧，`Clock.getDelta()` 负责拿到与帧率无关的时间步长，动画才不会忽快忽慢。
- `OrbitControls` 要绑在 `renderer.domElement` 上才能收到鼠标/触摸事件，绑错元素就拖不动。

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [01 · 7 天学习路线图](</00-学习路径/01 · 7 天学习路线图>)
- [02 · API 速查总表](</00-学习路径/02 · API 速查总表>)
- [API 18 · 渲染目标与调试](</06-API速查手册/API 18 · 渲染目标与调试>)
- [案例 14 · 加载 GLTF 模型并播放动画](</12-更多实战案例/案例 14 · 加载 GLTF 模型并播放动画>)
- [案例 16 · 第一人称漫游](</12-更多实战案例/案例 16 · 第一人称漫游>)
- [案例 20 · 多点触控手势](</12-更多实战案例/案例 20 · 多点触控手势>)
- [案例 21 · 昼夜切换](</12-更多实战案例/案例 21 · 昼夜切换>)
- [案例 23 · 后期处理自定义 ShaderPass](</12-更多实战案例/案例 23 · 后期处理自定义 ShaderPass>)

**依据与校验**：Three.js r187 ｜ WebGLRenderer 文档：[官方文档](https://threejs.org/docs/pages/WebGLRenderer.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
