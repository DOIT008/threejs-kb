---
type: reference
description: Camera 基类与透视/正交/立方体/阵列相机的构造参数、属性与选择速查。
template: manual
---

# API 04 · 相机全参考

> **查什么**：Camera 基类与透视/正交/立方体/阵列相机的构造参数、属性与选择速查。 官方 API 可对照：[Camera](https://threejs.org/docs/pages/Camera.html) · [PerspectiveCamera](https://threejs.org/docs/pages/PerspectiveCamera.html) · [OrthographicCamera](https://threejs.org/docs/pages/OrthographicCamera.html) · [ArrayCamera](https://threejs.org/docs/pages/ArrayCamera.html) · [CubeCamera](https://threejs.org/docs/pages/CubeCamera.html)（便于后续版本升级比对）。
>
> **什么时候看**：选相机类型或调 fov / near / far 等投影参数时 ｜ **什么时候跳过**：还没理解相机是什么——先看 [04 · 三件套详解](</01-基础入门/04 · 三件套详解>)
> **知识链路**：[API 22 · 辅助器与场景增强](</06-API速查手册/API 22 · 辅助器与场景增强>) → **本篇 API 04 · 相机全参考** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 理解透视/正交的基本区别
- 会 `camera.position.set` 与 `lookAt`

## 常见误区
- 改了相机位置却没更新矩阵也没渲染——`updateMatrixWorld` 或等下一帧渲染
- 正交相机 `camera.left/right/top/bottom` 忘设导致画面被裁一半

## 读后自检
- 能根据「近大远小 / 平行投影」需求选 PerspectiveCamera 或 OrthographicCamera
- 知道 `aspect` 必须随窗口宽高比更新

## 下一站
- [Raycaster 与交互](</06-API速查手册/API 12 · Raycaster 与交互>)——相机是拾取的起点
- [控制器全参考](</06-API速查手册/API 14 · 控制器全参考>)——用控制器驱动相机
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 做游戏 / 展品浏览，要有纵深感 | `new THREE.PerspectiveCamera(60, innerWidth/innerHeight, 0.1, 100)` | 别用 `OrthographicCamera`——没有近大远小，画面像贴图 |
| 做建筑图纸 / 等距视角 / 2.5D / UI 叠加 | `new THREE.OrthographicCamera(-d*aspect, d*aspect, d, -d, 0.1, 100)` | 别用 `PerspectiveCamera`——近大远小会破坏等距测量感 |
| 产品展示怕广角变形 | `fov = 35~45`，改完调 `updateProjectionMatrix()` | 别用 `fov = 90`——鱼眼畸变，产品边缘被拉弯 |
| 窗口缩放后画面被拉伸 | 改 `camera.aspect` 后调 `camera.updateProjectionMatrix()` | 别只调 `renderer.setSize()`——投影矩阵不更新，画面依旧变形 |
| 远处表面闪烁（z-fighting） | 收紧 `near/far`，保持比值约小于 10000（如 `0.1~1000`） | 别用 `near=0.0001, far=100000`——深度精度不够 |
| 做反射球，一次生成周围环境贴图 | `new THREE.CubeCamera(0.1, 100, cubeRT)` + `cubeCam.update(renderer, scene)` | 别用普通相机渲染 6 次——CubeCamera 一次搞定并匹配立方体渲染目标 |

::: warning 一个高频误区
改完 `fov` / `aspect` / `near` / `far` / `zoom` 后忘记调 `updateProjectionMatrix()`，是最高频的坑——参数明明改了，画面却没变化，让人以为 API 坏了。`near/far` 比值也别超约 10000:1：设成 `near=0.1, far=100000` 会让深度缓冲精度骤降，远处的面互相穿插闪烁。正确做法是尽量收紧范围，场景只需看到 100 单位，`far` 就设 100~200，别偷懒填 2000。
:::

## 一、Camera（基类）

不直接使用，是所有相机的父类。

### 属性

| 属性 | 类型 | 说明 |
|---|---|---|
| `position` | `Vector3` | 相机位置（继承 Object3D） |
| `up` | `Vector3` | 上方方向，默认 `(0,1,0)` |
| `matrixWorldInverse` | `Matrix4` | 世界矩阵逆矩阵（视图矩阵），内部计算 |
| `projectionMatrix` | `Matrix4` | 投影矩阵 |
| `projectionMatrixInverse` | `Matrix4` | 投影矩阵逆矩阵 |
| `layers` | `Layers` | 渲染层：只有同层的物体才会被渲染 |
| `near` | `number` | 近裁剪面 |
| `far` | `number` | 远裁剪面 |
| `zoom` | `number` | 缩放倍数，默认 1 |
| `filmGauge` | `number` | 胶片尺寸，默认 35 |
| `filmOffset` | `number` | 胶片偏移，默认 0 |
| `view` | `object \| null` | 多视口偏移参数，由 setViewOffset 设置 |

### 方法

| 方法 | 参数 | 说明 |
|---|---|---|
| `lookAt(x,y,z)` | 三个数或 `Vector3` | 让相机看向目标（继承自 Object3D，修改 rotation） |
| `getWorldDirection(target)` | `Vector3` | 相机的朝向（看向的方向，-Z） |
| `updateMatrixWorld(force)` | `boolean` | 更新世界矩阵 |
| `updateWorldMatrix(updateParents, updateChildren, force)` | `boolean` | 更新自身与父子矩阵 |

::: warning 方法归属
`updateProjectionMatrix()`、`setFocalLength()`、`getFocalLength()`、`getEffectiveFOV()`、`getFilmWidth()`、`getFilmHeight()`、`setViewOffset()`、`clearViewOffset()` 定义在具体相机子类上，不在 Camera 基类。见下面的 PerspectiveCamera / OrthographicCamera 小节。
:::

## 二、PerspectiveCamera（透视相机）

```js
new THREE.PerspectiveCamera(fov, aspect, near, far)
```

### 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `fov` | `number` | 50 | 垂直视野角度（**度**，不是弧度），常用 35~75 |
| `aspect` | `number` | 1 | 宽高比，通常 `innerWidth / innerHeight` |
| `near` | `number` | 0.1 | 近裁剪面，比这更近的不渲染 |
| `far` | `number` | 2000 | 远裁剪面，比这更远的不渲染 |

### 特有属性（在基类基础上）

| 属性 | 类型 | 说明 |
|---|---|---|
| `fov` | `number` | 视野角度 |
| `aspect` | `number` | 宽高比 |
| `view` | `object \| null` | 视口偏移配置 |

### 特有方法

| 方法 | 参数 | 说明 |
|---|---|---|
| `setFocalLength(focalLength)` | `number` | 用毫米焦距设置 fov |
| `getFocalLength()` | — | 返回当前焦距（毫米） |
| `getEffectiveFOV()` | — | 考虑 zoom 后的实际垂直 fov |
| `getFilmWidth()` | — | 胶片宽度 |
| `getFilmHeight()` | — | 胶片高度 |
| `getViewBounds()` | — | 当前视口边界 |
| `getViewSize()` | — | 当前视口尺寸 |
| `setViewOffset(fullWidth, fullHeight, x, y, width, height)` | 6 个数字 | 设置视口偏移，做多屏拼接/分屏渲染 |
| `clearViewOffset()` | — | 清除视口偏移 |
| `updateProjectionMatrix()` | — | 改 fov/aspect/near/far/zoom 后调用 |

```js
const camera = new THREE.PerspectiveCamera(60, window.innerWidth/window.innerHeight, 0.1, 100);
camera.position.set(0, 2, 5);
camera.lookAt(0, 0, 0);

// 窗口变化时
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix(); // 必须！
  renderer.setSize(window.innerWidth, window.innerHeight);
});
```

::: warning 注意
`near` 和 `far` 的比值别超过约 10000:1，否则深度缓冲精度不够，会出现 z-fighting（表面闪烁）。`near=0.1, far=1000` 是安全范围。
:::

::: tip 看不见相机该加辅助器
调试相机视野、判断「画面里到底拍到了什么」时，把它画出来最直观：`scene.add(new THREE.CameraHelper(camera))` 会显示视锥（frustum）线框。移动/改了相机参数后要调 `cameraHelper.update()` 刷新。同理灯光的阴影相机用 `new THREE.CameraHelper(light.shadow.camera)` 看覆盖范围。完整的 Helper 家族见 [API 22 · 辅助器与场景增强](</06-API速查手册/API 22 · 辅助器与场景增强>)。
:::

## 三、OrthographicCamera（正交相机）

```js
new THREE.OrthographicCamera(left, right, top, bottom, near, far)
```

### 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `left` | `number` | -1 | 左边界 |
| `right` | `number` | 1 | 右边界 |
| `top` | `number` | 1 | 上边界 |
| `bottom` | `number` | -1 | 下边界 |
| `near` | `number` | 0.1 | 近裁剪面 |
| `far` | `number` | 2000 | 远裁剪面 |

### 特有属性

| 属性 | 类型 | 说明 |
|---|---|---|
| `left` / `right` / `top` / `bottom` | `number` | 视锥边界 |
| `view` | `object \| null` | 视口偏移 |

### 特有方法

| 方法 | 参数 | 说明 |
|---|---|---|
| `setViewOffset(fullWidth, fullHeight, x, y, width, height)` | 6 个数字 | 设置视口偏移 |
| `clearViewOffset()` | — | 清除视口偏移 |
| `updateProjectionMatrix()` | — | 改 left/right/top/bottom/near/far/zoom 后调用 |

```js
const aspect = window.innerWidth / window.innerHeight;
const d = 5; // 半高
const camera = new THREE.OrthographicCamera(-d*aspect, d*aspect, d, -d, 0.1, 100);
```

## 四、CubeCamera（立方体相机）

一次性渲染 6 个方向，生成环境贴图（做反射球常用）。

```js
new THREE.CubeCamera(near, far, renderTarget)
```

| 参数 | 类型 | 说明 |
|---|---|---|
| `near` | `number` | 近裁剪面 |
| `far` | `number` | 远裁剪面 |
| `renderTarget` | `WebGLCubeRenderTarget` | 立方体渲染目标 |

| 方法 | 参数 | 说明 |
|---|---|---|
| `update(renderer, scene)` | `WebGLRenderer, Scene` | 渲染 6 个面到 renderTarget |

```js
const cubeRT = new THREE.WebGLCubeRenderTarget(256);
const cubeCam = new THREE.CubeCamera(0.1, 100, cubeRT);
cubeCam.update(renderer, scene);
ball.material.envMap = cubeRT.texture;
```

## 五、ArrayCamera（相机数组）

一个相机对象里装多个子相机，一次 `render()` 把每个子相机画到屏幕的不同区域（viewport）。VR 双眼、分屏对比、多视角监控都用它。

```js
new THREE.ArrayCamera(cameras)
```

| 属性 | 说明 |
|---|---|
| `cameras` | 子相机数组，每个子相机要设 `viewport`（`Vector4`，含 x/y/宽/高，归一化 0~1） |
| `isArrayCamera` | 只读标识 |

### 用法示例

```js
const camL = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
const camR = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
camL.viewport = new THREE.Vector4(0,   0, 0.5, 1); // 左半屏
camR.viewport = new THREE.Vector4(0.5, 0, 0.5, 1); // 右半屏
const arrayCam = new THREE.ArrayCamera([camL, camR]);
renderer.render(scene, arrayCam); // 一次渲染两个视角
```

::: warning 注意
- 子相机的变换（position/rotation）不会自动同步——ArrayCamera 自身的矩阵变化会应用到渲染，但子相机各自的 `matrixWorld` 需要自己算好（VR 里由 WebXR 管理）。
- 普通项目分屏更常用「渲染两次 + `setViewport`/`setScissor`」，ArrayCamera 主要给 WebXR 和需要统一管理的多视角场景。
:::
| `isArrayCamera` | `true` |

## 六、相机选择速查

两种相机的视锥形状不同，直接决定了「近大远小」的有无——看图就明白为什么产品展示用透视、图纸用正交：

<svg viewBox="0 0 680 275" width="100%" style="max-width:680px;display:block;margin:16px auto" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <marker id="frustumArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M2 1L8 5L2 9" fill="none" stroke="var(--vp-c-brand-1)" stroke-width="1.5"/>
    </marker>
  </defs>
  <text x="175" y="20" text-anchor="middle" fill="var(--vp-c-text-1)" font-size="13" font-weight="600">透视相机 · PerspectiveCamera</text>
  <text x="505" y="20" text-anchor="middle" fill="var(--vp-c-text-1)" font-size="13" font-weight="600">正交相机 · OrthographicCamera</text>

  <polygon points="60,145 285,65 285,225" fill="var(--vp-c-bg-soft)" stroke="var(--vp-c-brand-1)" stroke-width="1.5"/>
  <line x1="125" y1="122" x2="125" y2="168" stroke="var(--vp-c-divider)" stroke-width="1.5"/>
  <circle cx="60" cy="145" r="4" fill="var(--vp-c-brand-1)"/>
  <rect x="145" y="140" width="10" height="10" fill="var(--vp-c-text-2)"/>
  <rect x="248" y="130" width="30" height="30" fill="var(--vp-c-text-2)"/>
  <text x="120" y="116" fill="var(--vp-c-text-2)" font-size="12">near</text>
  <text x="272" y="58" fill="var(--vp-c-text-2)" font-size="12">far</text>
  <text x="78" y="128" fill="var(--vp-c-text-1)" font-size="12">fov</text>
  <text x="172" y="256" text-anchor="middle" fill="var(--vp-c-text-2)" font-size="12">边缘发散 → 物体近大远小</text>

  <rect x="390" y="72" width="250" height="146" fill="var(--vp-c-bg-soft)" stroke="var(--vp-c-brand-1)" stroke-width="1.5"/>
  <line x1="455" y1="72" x2="455" y2="218" stroke="var(--vp-c-divider)" stroke-width="1.5"/>
  <line x1="595" y1="72" x2="595" y2="218" stroke="var(--vp-c-divider)" stroke-width="1.5"/>
  <rect x="468" y="129" width="28" height="28" fill="var(--vp-c-text-2)"/>
  <rect x="578" y="129" width="28" height="28" fill="var(--vp-c-text-2)"/>
  <text x="450" y="66" fill="var(--vp-c-text-2)" font-size="12">near</text>
  <text x="590" y="66" fill="var(--vp-c-text-2)" font-size="12">far</text>
  <text x="378" y="78" text-anchor="end" fill="var(--vp-c-text-2)" font-size="12">top</text>
  <text x="378" y="216" text-anchor="end" fill="var(--vp-c-text-2)" font-size="12">bottom</text>
  <text x="515" y="256" text-anchor="middle" fill="var(--vp-c-text-2)" font-size="12">边缘平行 → 远近一样大</text>
</svg>

| 需求 | 用哪个 |
|---|---|
| 常规 3D 场景、产品展示 | PerspectiveCamera |
| 建筑图纸、等距游戏、UI | OrthographicCamera |
| 实时反射/环境捕获 | CubeCamera |
| VR、分屏 | ArrayCamera |

::: details 附录：大白话、设计意图与关联

**大白话理解**

选相机就像选镜头：透视相机（PerspectiveCamera）是普通相机，有近大远小，适合游戏和现实场景；正交相机（OrthographicCamera）像工程制图仪的平行投影，1 米和 10 米的球一样大，适合建筑图纸和等距游戏。CubeCamera 则是「六面同时拍照的球」，专门用来生成环境反射贴图。

`fov` 是垂直方向能看多少度。数值越大，画面越「广角」，物体显得越小，边缘越容易变形。

产品展示常用 35~45（不变形），游戏常用 60~75（视野开阔），鱼眼效果用 90+。

正交相机**没有近大远小**——1 米远的球和 10 米远的球看起来一样大。

适合做：建筑图纸、等距视角游戏、2.5D 场景、UI 叠加层。

**为什么这么设计**

相机决定了观众从哪看、看到多少。透视相机的四个参数和正交相机的区别，直接影响画面观感；选错相机类型会让所有后续调整都事倍功半。

**怎么用这篇**

先用 PerspectiveCamera 做常规 3D 视图，做工程图或等距视角时才换 OrthographicCamera。改完 fov/aspect/near/far 记得调 updateProjectionMatrix，否则不生效。

**常见搭配**

- `Raycaster` 必须借相机的投影矩阵确定射线起点和方向，所以 `setFromCamera(ndc, camera)` 里的相机不能省。
- 控制器改的是相机位置，构造时必须同时传 `camera` 和 `domElement`。
- LOD 每帧按相机到物体的距离切换层级，`addLevel(object, distance)` 的距离就是这个阈值。

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [02 · API 速查总表](</00-学习路径/02 · API 速查总表>)
- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)
- [03 · 相机实验室](</11-交互实验室/03 · 相机实验室>)
- [案例 16 · 第一人称漫游](</12-更多实战案例/案例 16 · 第一人称漫游>)

**依据与校验**：Three.js r187 ｜ Camera 文档：[官方文档](https://threejs.org/docs/pages/Camera.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
