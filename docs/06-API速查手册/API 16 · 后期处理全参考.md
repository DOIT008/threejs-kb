---
type: reference
description: EffectComposer、RenderPass 及常用 Pass 与立体效果的参数用法速查。
template: manual
---

# API 16 · 后期处理全参考

> **查什么**：EffectComposer、RenderPass 及常用 Pass 与立体效果的参数用法速查。 官方 API 可对照：[EffectComposer](https://threejs.org/docs/pages/EffectComposer.html) · [RenderPass](https://threejs.org/docs/pages/RenderPass.html) · [ShaderPass](https://threejs.org/docs/pages/ShaderPass.html) · [UnrealBloomPass](https://threejs.org/docs/pages/UnrealBloomPass.html) · [OutputPass](https://threejs.org/docs/pages/OutputPass.html) · [SMAAPass](https://threejs.org/docs/pages/SMAAPass.html) · [FilmPass](https://threejs.org/docs/pages/FilmPass.html) · [GlitchPass](https://threejs.org/docs/pages/GlitchPass.html) · [AfterimagePass](https://threejs.org/docs/pages/AfterimagePass.html) · [StereoEffect](https://threejs.org/docs/pages/StereoEffect.html) · [StereoCamera](https://threejs.org/docs/pages/StereoCamera.html) · [AnaglyphEffect](https://threejs.org/docs/pages/AnaglyphEffect.html)（便于后续版本升级比对）。
>
> **什么时候看**：组合 EffectComposer 与各个 Pass、查参数时 ｜ **什么时候跳过**：还没用过后期处理——先看 [13 · 后期处理](</04-进阶特性/13 · 后期处理>)
> **知识链路**：[04 · WebGPU 迁移实战](</09-生产级专题/04 · WebGPU 迁移实战>) → **本篇 API 16 · 后期处理全参考** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 已理解「直接渲染」与「后期链」两条出图路径
- 会 `renderer.render(scene, camera)`

## 常见误区
- Pass 顺序随意排——Bloom 应放在 OutputPass 之前，色彩空间转换只能最后做一次
- 忘了 `composer.setSize`——窗口 resize 只调 renderer 时后期链分辨率不变

## 读后自检
- 能说出 EffectComposer / RenderPass / 各类 Pass / OutputPass 的分工
- 知道「为什么我的画面发灰」多半是 OutputPass 缺失或顺序错

## 下一站
- [后期处理](</04-进阶特性/13 · 后期处理>)——完整实战与常见链
- [渲染与后期专题](</15-核心专题/01 · 渲染与后期专题>)——两条路径横向汇总
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 给场景加辉光（霓虹、发光字） | 顺序：`RenderPass` → `UnrealBloomPass(res, strength, radius, threshold)` → `OutputPass`，调 `threshold` 只让亮部发光 | 别把 `OutputPass` 放到 bloom 前面——顺序反了颜色空间会错 |
| 自定义画面滤镜（黑白、色差、扭曲） | `ShaderPass({ uniforms, vertexShader, fragmentShader })`，输入纹理 uniform 默认叫 `tDiffuse` | 别去改 `renderer` 的输出设置——效果要在 Pass 链里做 |
| 角色描边/选中高亮 | `OutlinePass(resolution, scene, camera, selectedObjects)`，设 `edgeStrength`/`visibleEdgeColor` | 别用 bloom 代替——bloom 是发光，不是描边轮廓 |
| 景深（背景虚化） | `BokehPass(scene, camera, { focus, aperture, maxblur })` | 别随便拿 `ShaderPass` 糊一下——景深要深度信息，BokehPass 才带 |
| 开了 composer 后锯齿变明显 | 末尾加 `new SMAAPass()` 或 `new ShaderPass(FXAAShader)` | 别只指望 `antialias: true`——用了 composer 后它不再作用于最终输出 |
| 切到 composer 后画面发灰/偏暗 | 最后加 `OutputPass()`（r152+ 负责 sRGB 转换与色调映射） | 别指望 `renderer.outputColorSpace` 自动处理——链里必须显式加 OutputPass |

::: warning 一个高频误区
用了 `EffectComposer` 后，必须把动画循环里的 `renderer.render(scene, camera)` 换成 `composer.render()`，否则后期效果完全不生效（等于没接流水线）。另外 Pass 数量控制在 2~3 个，堆太多手机会卡；`RenderPass` 必须第一个、`OutputPass` 必须最后一个。窗口 resize 时别忘了 `composer.setSize(w, h)`，否则画面会被拉伸模糊。
:::

## 一、EffectComposer（合成器）

```js
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
const composer = new EffectComposer(renderer, renderTarget);
```

| 参数 | 说明 |
|---|---|
| `renderer` | 渲染器 |
| `renderTarget` | 可选，自定义渲染目标 |

### 属性

| 属性 | 说明 |
|---|---|
| `renderTarget1` / `renderTarget2` | 两个乒乓缓冲 |
| `writeBuffer` / `readBuffer` | 当前写/读缓冲 |
| `passes` | Pass 数组 |
| `copyPass` | 内部拷贝 Pass |
| `renderToScreen` | 是否渲染到屏幕 |

### 方法

| 方法 | 说明 |
|---|---|
| `addPass(pass)` | 添加 Pass |
| `insertPass(pass, index)` | 插入到指定位置 |
| `removePass(pass)` | 移除 |
| `render(deltaTime)` | 执行所有 Pass |
| `setSize(width, height)` | 设置尺寸 |
| `setPixelRatio(value)` | 设置像素比 |
| `reset(renderTarget)` | 重置 |
| `dispose()` | 释放 |

## 二、Pass（基类）

所有 Pass 的父类。

| 属性 | 默认值 | 说明 |
|---|---|---|
| `enabled` | `true` | 是否启用 |
| `needsSwap` | `true` | 渲染后是否交换缓冲 |
| `clear` | `false` | 渲染前是否清屏 |
| `renderToScreen` | `false` | 是否直接渲染到屏幕 |

| 方法 | 说明 |
|---|---|
| `render(renderer, writeBuffer, readBuffer, deltaTime, maskActive)` | 执行渲染 |
| `setSize(width, height)` | 尺寸变化 |
| `dispose()` | 释放 |

## 三、常用 Pass 详解

### RenderPass（场景渲染）

```js
new THREE.RenderPass(scene, camera, overrideMaterial, clearColor, clearAlpha)
```

| 参数 | 说明 |
|---|---|
| `scene` / `camera` | 场景和相机 |
| `overrideMaterial` | 覆盖材质 |
| `clearColor` / `clearAlpha` | 清屏颜色 |

必须是**第一个** Pass。

### OutputPass（输出）

```js
new THREE.OutputPass()
```

无参数。做最终的颜色空间转换和色调映射。r152+ 建议作为**最后一个** Pass。

### UnrealBloomPass（泛光）

```js
new THREE.UnrealBloomPass(resolution, strength, radius, threshold)
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `resolution` | — | `Vector2`，分辨率 |
| `strength` | `1` | 泛光强度 |
| `radius` | `0` | 扩散半径 |
| `threshold` | `0` | 亮度阈值（超过才发光） |

| 属性 | 说明 |
|---|---|
| `strength` / `radius` / `threshold` | 可运行时调整 |
| `highPassUniforms` | 高通滤波参数 |

### BokehPass（景深）

```js
new THREE.BokehPass(scene, camera, params)
```

| params | 默认值 | 说明 |
|---|---|---|
| `focus` | `1` | 对焦距离 |
| `aperture` | `0.025` | 光圈（越大越糊） |
| `maxblur` | `1` | 最大模糊量 |
| `width` / `height` | 窗口尺寸 | 分辨率 |

### OutlinePass（描边）

```js
new THREE.OutlinePass(resolution, scene, camera, selectedObjects)
```

| 属性 | 默认值 | 说明 |
|---|---|---|
| `selectedObjects` | `[]` | 要描边的物体 |
| `edgeStrength` | `3` | 边缘强度 |
| `edgeGlow` | `0` | 发光强度 |
| `edgeThickness` | `1` | 边缘厚度 |
| `pulsePeriod` | `0` | 脉冲周期（0=不闪） |
| `visibleEdgeColor` | `0xffffff` | 可见边颜色 |
| `hiddenEdgeColor` | `0x190a05` | 被遮挡边颜色 |
| `usePatternTexture` | `false` | 图案纹理 |

### ShaderPass（自定义着色器 Pass）

```js
new THREE.ShaderPass(shader, textureID)
```

| 参数 | 说明 |
|---|---|
| `shader` | `{ uniforms, vertexShader, fragmentShader }` |
| `textureID` | 输入纹理的 uniform 名，默认 `'tDiffuse'` |

| 属性 | 说明 |
|---|---|
| `uniforms` | 着色器 uniform |
| `material` | ShaderMaterial |

### FXAA / SMAA（抗锯齿）

::: tip 先搞懂在解决什么
**锯齿**是斜线边缘上的「台阶」——屏幕像素是方的，一条斜边只能一格一格地近似，看着像楼梯。抗锯齿就是消除这些台阶。

没上后期处理时，渲染器自带的 `antialias: true`（MSAA）就够了；**一旦用了 `EffectComposer`，场景先被画进一张离屏纹理，MSAA 就不再作用到最终输出**，锯齿会重新明显起来——所以要在 Pass 链末尾补一个抗锯齿 Pass。这里两种都是「画完之后再修图」的屏幕空间方案，不重新渲染几何：

- **FXAA**（Fast Approximate AA）：扫一遍成品图，靠亮度对比找边缘、就地模糊掉台阶。只有一个全屏 pass，**最快、最省**，但会让整体略微发糊，细线和文字容易变软。
- **SMAA**（Subpixel Morphological AA）：同样找边缘，但用边缘模式匹配 + 亚像素重建，保住细节的能力更好、更锐利。代价是内部要多张 render target 和查找纹理，**比 FXAA 贵**，但仍远低于 MSAA 的多重采样。

怎么选：性能紧张或移动端到此为止就用 FXAA；追求画质、边缘干净就用 SMAA。两者都放在 Pass 链**末尾**（`OutputPass` 前后看效果，通常抗锯齿放在它之前）。真要几何级精度，就别走屏幕空间方案——直接给 composer 的 render target 开 MSAA（自定义带 `samples` 的 `WebGLRenderTarget` 传进 `EffectComposer`）。
:::

```js
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
const fxaa = new ShaderPass(FXAAShader);
fxaa.material.uniforms.resolution.value.set(1 / w, 1 / h); // 传像素尺寸的倒数

import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
const smaa = new SMAAPass(); // r187 构造无参数，内部尺寸由 composer.setSize() 驱动
```

::: warning r187 的两个坑
- **`SMAAPass` 已经不收 `w, h`**：老教程里的 `new SMAAPass(w, h)` 在 r187 是无效参数（源码构造签名就是空的），尺寸在 `composer.addPass()` / `composer.setSize()` 时由合成器调用 `pass.setSize()` 传入。自己手写 `new SMAAPass(256, 256)` 不会报错，但那两个数被忽略。
- **FXAA 的 `resolution` 要手动设**：`EffectComposer` 虽然会调 `setSize()`，但 `ShaderPass` 不会替你更新自定义 uniform 里的 `resolution`，不设就用 shader 默认值 `(1/1024, 1/512)`，分辨率不对时抗锯齿会发糊或失效。窗口 resize 时要重设一次。
:::

### 其他 Pass

| Pass | 效果 |
|---|---|
| `FilmPass` | 胶片颗粒、扫描线 |
| `GlitchPass` | 故障/干扰 |
| `DotScreenPass` | 网点印刷 |
| `HalftonePass` | 半色调 |
| `RGBShiftShader` | RGB 色差 |
| `BleachBypassShader` | 漂白旁路 |
| `AfterimagePass` | 运动残影 |
| `SSAOPass` | 屏幕空间环境光遮蔽 |
| `SAOPass` | 改进的 AO |
| `GTAOPass` | 高质量 AO |
| `SSRPass` | 屏幕空间反射 |
| `LuminosityHighPassShader` | 亮度高通（Bloom 内部用） |
| `ClearPass` / `TexturePass` | 清屏 / 贴图 |

## 四、立体效果（StereoEffect / AnaglyphEffect）

### StereoEffect（左右分屏）

```js
import { StereoEffect } from 'three/addons/effects/StereoEffect.js';

const effect = new StereoEffect(renderer);     // 只传 renderer
effect.setSize(width, height);                  // 同步尺寸
effect.setEyeSeparation(0.064);                 // 瞳距，默认 0.064（世界单位）
effect.render(scene, camera);                   // 替代 renderer.render()
```

| 方法 | 参数 | 说明 |
|---|---|---|
| `constructor(renderer)` | `WebGLRenderer` | 仅支持 WebGLRenderer，WebGPU 用 `StereoPassNode` |
| `setEyeSeparation(eyeSep)` | `number` | 瞳距（左右眼相机间距），默认 `0.064`；**注意是方法，不是属性** |
| `setSize(width, height)` | `number, number` | 逻辑像素尺寸，内部调 `renderer.setSize()` |
| `render(scene, camera)` | `Scene, Camera` | 渲染左右两眼，替代 `renderer.render()` |

**内部机制**：持有一个 `StereoCamera`（`aspect` 固定 `0.5`），`render()` 时依次给左半屏 / 右半屏设置 scissor + viewport，各渲染一次。瞳距要与场景尺度同比例，否则立体感不明显。

::: warning r187 API 变更（照抄老教程会失效）
老版本写作 `effect.eyeSeparation = 0.3` / `effect.fov = 60`——这两个属性在 r187 **已移除**，改为 `setEyeSeparation()` 方法，`fov` 直接取传入相机的值。旧写法不报错但完全不起作用。
:::

### StereoCamera（立体相机，StereoEffect 内部用）

```js
import { StereoCamera } from 'three';
const stereo = new StereoCamera();
stereo.update(camera);   // 用普通相机更新左右眼相机
// stereo.cameraL / stereo.cameraR 可单独取用
```

| 属性 | 默认值 | 说明 |
|---|---|---|
| `aspect` | `1`（StereoEffect 内设为 `0.5`） | 每只眼的宽高比 |
| `eyeSep` | `0.064` | 瞳距，世界单位（真人约 64mm） |
| `cameraL` / `cameraR` | `PerspectiveCamera` | 左 / 右眼相机，由 `update()` 驱动 |

| 方法 | 说明 |
|---|---|
| `update(camera)` | 根据普通透视相机更新左右眼的投影与位置 |

### AnaglyphEffect（红蓝眼镜）

```js
import { AnaglyphEffect } from 'three/addons/effects/AnaglyphEffect.js';

const effect = new AnaglyphEffect(renderer, width, height); // 后两参可选，默认 512
effect.setSize(width, height);
effect.render(scene, camera);
effect.dispose();          // 用完释放（StereoEffect 无此方法）
```

| 成员 | 默认值 | 说明 |
|---|---|---|
| `eyeSep` | `0.064` | 瞳距，世界单位 |
| `planeDistance` | `0.5` | 零视差平面距离；近处的物体浮出屏幕，远处的内凹 |
| `setSize(w, h)` | — | 同步尺寸（含内部渲染目标） |
| `render(scene, camera)` | — | 渲染红蓝合成图 |
| `dispose()` | — | 释放渲染目标与材质 |

| 方案 | 输出 | 观看设备 |
|---|---|---|
| **StereoEffect** | 左右并排两张图 | VR 头显 / 偏振 3D 屏 |
| **AnaglyphEffect** | 红青叠色一张图 | 红蓝纸眼镜（成本低） |

两者都仅支持 `WebGLRenderer`，WebGPU 分别用 `StereoPassNode` / `AnaglyphPassNode`。

## 五、标准组合模板

```js
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(w,h), 1.2, 0.4, 0.85));
composer.addPass(new OutputPass());

renderer.setAnimationLoop(() => {
  composer.render(); // 注意：不是 renderer.render()
});
```

::: warning 注意
用了 EffectComposer 后：
1. 用 `composer.render()` 替代 `renderer.render()`
2. 最后一个 Pass 加 `OutputPass`（负责 sRGB 转换和色调映射）
3. Pass 数量控制在 2~3 个，多了手机会卡
:::

::: details 附录：大白话、设计意图与关联

**大白话理解**

后期处理像一条「照片流水线」：`EffectComposer` 是传送带，`RenderPass` 是第一步"把 3D 场景拍成底片"，`UnrealBloomPass` 是给亮部加辉光的滤镜，`ShaderPass` 是你自己调的滤镜，`OutputPass` 是最后一步"冲印成照片"（sRGB 转换 + 色调映射）。Pass 的先后顺序就是工序顺序，不能乱排。

这一节的两个类和 `EffectComposer` **不是一套东西**。它们属于 `three/addons/effects/`，直接包住 `renderer`，用 `effect.render(scene, camera)` 替代 `renderer.render(scene, camera)`。想做 VR / 3D 眼镜效果时找它们，别往 Pass 链里塞。

**为什么这么设计**

后期处理通过串联多个 Pass 实现泛光、色调、抗锯齿等整体效果。理解 EffectComposer 的合成流程和 Pass 的先后顺序，才能叠加效果而不出怪画面。

**怎么用这篇**

先用 RenderPass + OutputPass 搭最小链路，再按需插入 UnrealBloomPass 等效果。StereoEffect、AnaglyphEffect 是做立体视觉时才用的，走的是另一条渲染路径。

**常见搭配**

- 后期处理链第一棒通常是 `RenderPass`，它把场景先画进 composer 的渲染目标。
- `UnrealBloomPass` 要接在 `RenderPass` 之后，负责把亮部溢出成辉光。
- 链尾补一个 `OutputPass`，负责色彩空间转换与色调映射，否则画面容易发灰。

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [01 · 7 天学习路线图](</00-学习路径/01 · 7 天学习路线图>)
- [02 · API 速查总表](</00-学习路径/02 · API 速查总表>)
- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)
- [04 · WebGPU 迁移实战](</09-生产级专题/04 · WebGPU 迁移实战>)
- [07 · 后期辉光实验室](</11-交互实验室/07 · 后期辉光实验室>)
- [案例 23 · 后期处理自定义 ShaderPass](</12-更多实战案例/案例 23 · 后期处理自定义 ShaderPass>)

**依据与校验**：Three.js r187 ｜ EffectComposer 文档：[官方文档](https://threejs.org/docs/pages/EffectComposer.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
