---
type: reference
description: Standard、Physical、Normal、Depth、Distance、Shader、RawShader 材质速查。
template: manual
---

# API 08 · PBR 与特殊材质

> **查什么**：Standard、Physical、Normal、Depth、Distance、Shader、RawShader 材质速查。 官方 API 可对照：[MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html) · [MeshPhysicalMaterial](https://threejs.org/docs/pages/MeshPhysicalMaterial.html) · [MeshNormalMaterial](https://threejs.org/docs/pages/MeshNormalMaterial.html) · [MeshDepthMaterial](https://threejs.org/docs/pages/MeshDepthMaterial.html) · [MeshDistanceMaterial](https://threejs.org/docs/pages/MeshDistanceMaterial.html) · [ShaderMaterial](https://threejs.org/docs/pages/ShaderMaterial.html) · [RawShaderMaterial](https://threejs.org/docs/pages/RawShaderMaterial.html) · [SpriteMaterial](https://threejs.org/docs/pages/SpriteMaterial.html) · [PointsMaterial](https://threejs.org/docs/pages/PointsMaterial.html) · [LineBasicMaterial](https://threejs.org/docs/pages/LineBasicMaterial.html) · [LineDashedMaterial](https://threejs.org/docs/pages/LineDashedMaterial.html)（便于后续版本升级比对）。
>
> **什么时候看**：调 Standard / Physical 材质，或用法线/深度/着色器材质时 ｜ **什么时候跳过**：还没用过 Standard 材质——先看 [API 07 · 基础材质](</06-API速查手册/API 07 · Material 基类与基础材质>)
> **知识链路**：[05 · 几何体与材质](</02-核心概念/05 · 几何体与材质>) → **本篇 API 08 · PBR 与特殊材质** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 已理解 MeshStandardMaterial 的 metalness / roughness 基本用法
- 想选 Standard / Physical / ShaderMaterial 等特殊材质

## 常见误区
- 金属材质没配环境贴图——metalness=1 无 envMap 时接近黑铁色
- 在 ShaderMaterial 里重复声明 position/uv——内置声明自动注入，重复会 redefinition 报错

## 读后自检
- 能根据需求在 Standard / Physical / Shader / RawShader 之间选型
- 知道 onBeforeCompile「小改内置着色器」比从零写 ShaderMaterial 省事

## 下一站
- [GLSL 教程 07 · 在 Three.js 中写 ShaderMaterial](</14-GLSL教程/07 · 在 Three.js 中写 ShaderMaterial>)——自定义着色器正主
- [光照与阴影](</06-API速查手册/API 09 · 光照与阴影全参考>)——PBR 材质靠什么受光
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 日常物体（塑料 / 木头 / 石头 / 金属） | `new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0 })` | 别用 Phong——非物理正确，参数不直观、反射不真实 |
| 真实玻璃，要能看到并折射背后 | `new THREE.MeshPhysicalMaterial({ transmission: 1, thickness: 0.5, ior: 1.5, transparent: true })` | 别用 `opacity: 0.5`——那只是变淡，不会折射背后，玻璃感全无 |
| 车漆 / 光亮保护层 | `clearcoat: 1, clearcoatRoughness: 0.05` + `metalness: 0.9` | 别用普通 Standard——没有清漆层，少了那层罩光高光 |
| 肥皂泡 / 油膜 / 虹彩 | `iridescence: 1, iridescenceIOR: 1.3` | 别靠 `envMap` 硬凑——虹彩是随视角变色的薄膜干涉，贴图做不出来 |
| 布料 / 天鹅绒柔光 | `sheen: 1, sheenColor: 0xffcccc, sheenRoughness: 1` | 别用高 roughness 的 Standard——那只是哑光，没有布料边缘柔光 |
| 检查法线是否翻转 / 确认物体在不在画面 | `new THREE.MeshNormalMaterial()` | 别用 Standard——它依赖光照，法线错误不容易看出来 |
| 深度可视化 / 自定义阴影 | `new THREE.MeshDepthMaterial()` + `scene.overrideMaterial` | 别自己写 shader——内置材质已经处理了深度打包格式 |
| 点光源阴影 | `new THREE.MeshDistanceMaterial()` | 别用 DepthMaterial——它按相机深度算，点光源要的是到光源距离 |
| 完全自定义着色效果 | `new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader })` | 别硬改 Standard——能 `onBeforeCompile` 小改就别从零写 |
| 粒子系统 / 星点 | `new THREE.PointsMaterial({ size, sizeAttenuation })` | 别用一堆小 Mesh——draw call 会炸 |
| 标签 / 图标 / 火焰 billboard | `new THREE.SpriteMaterial({ map })` | 别用 PlaneGeometry——Sprite 自动永远面向相机 |

::: warning 一个高频误区
`transmission` 和 `opacity` 不是一回事：`opacity` 只是把物体整体变淡（alpha 混合），背后不会折射；`transmission` 是真实透射，会采样并折射背后的场景，计算昂贵，还必须配合 `transparent: true`、`thickness`（厚度）和 `ior`（折射率）才有玻璃感。另一个坑是 `metalness` 乱设中间值——非金属永远是 0，金属永远是 1，只有带锈过渡才用 0~1 之间；把塑料设成 0.5 会不伦不类。Physical 比 Standard 贵，别全场景无脑用它。
:::

## 一、MeshStandardMaterial（物理标准材质）

日常开发的默认选择，物理正确渲染（PBR）。

```js
new THREE.MeshStandardMaterial(parameters)
```

### 核心参数

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `color` | `Color` | `0xffffff` | 基础颜色 |
| `roughness` | `number` | `1` | 粗糙度：0=镜面，1=完全哑光 |
| `metalness` | `number` | `0` | 金属度：0=非金属，1=金属 |
| `roughnessMap` | `Texture` | `null` | 粗糙度贴图（乘到 roughness 上） |
| `metalnessMap` | `Texture` | `null` | 金属度贴图 |
| `map` | `Texture` | `null` | 颜色贴图 |
| `normalMap` | `Texture` | `null` | 法线贴图 |
| `normalScale` | `Vector2` | `(1,1)` | 法线强度 |
| `bumpMap` / `bumpScale` | `Texture / number` | `null / 1` | 凹凸贴图 |
| `displacementMap` / `displacementScale` / `displacementBias` | — | `null / 1 / 0` | 位移贴图 |
| `aoMap` / `aoMapIntensity` | `Texture / number` | `null / 1` | AO 贴图（需要 uv1） |
| `lightMap` / `lightMapIntensity` | `Texture / number` | `null / 1` | 光照贴图（需要 uv1） |
| `emissive` | `Color` | `0x000000` | 自发光颜色 |
| `emissiveMap` | `Texture` | `null` | 自发光贴图 |
| `emissiveIntensity` | `number` | `1` | 自发光强度 |
| `alphaMap` | `Texture` | `null` | 透明度贴图 |
| `envMap` | `Texture` | `null` | 环境贴图（scene.environment 会自动提供） |
| `envMapIntensity` | `number` | `1` | 环境反射强度 |
| `flatShading` | `boolean` | `false` | 平面着色 |

## 二、MeshPhysicalMaterial（物理增强材质）

继承 Standard，增加高级特性——玻璃、车漆、布料。

### 新增参数

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `clearcoat` | `number` | `0` | 清漆层强度（车漆的光亮外层） |
| `clearcoatRoughness` | `number` | `0` | 清漆层粗糙度 |
| `clearcoatMap` / `clearcoatRoughnessMap` / `clearcoatNormalMap` | `Texture` | `null` | 清漆相关贴图 |
| `sheen` | `number` | `0` | 织物柔光（布料效果） |
| `sheenColor` | `Color` | `0x000000` | 柔光颜色 |
| `sheenRoughness` | `number` | `1` | 柔光粗糙度 |
| `transmission` | `number` | `0` | **透射**——玻璃效果的关键参数 |
| `thickness` | `number` | `0` | 材质厚度（影响折射） |
| `attenuationColor` | `Color` | `0xffffff` | 光穿过材质后的衰减色 |
| `attenuationDistance` | `number` | `Infinity` | 衰减距离 |
| `ior` | `number` | `1.5` | 折射率（玻璃 1.5、水 1.33、钻石 2.4） |
| `iridescence` | `number` | `0` | 虹彩效果（肥皂泡、油膜） |
| `iridescenceIOR` | `number` | `1.3` | 虹彩折射率 |
| `iridescenceThicknessMinimum` / `iridescenceThicknessMaximum` | `number` | `100` / `400` | 虹彩厚度最小/最大值（纳米）；r187 起取代已弃用的 `iridescenceThicknessRange` 数组 |
| `specularIntensity` | `number` | `1` | 镜面反射强度 |
| `specularColor` | `Color` | `0xffffff` | 镜面反射颜色 |
| `anisotropy` | `number` | `0` | 各向异性（拉丝金属） |
| `anisotropyRotation` | `number` | `0` | 各向异性方向 |
| `dispersion` | `number` | `0` | 色散（r168+，棱镜分光效果） |
| `retroreflectivity` | `number` | `0` | 逆反射（r171+，回归反射材料） |

### 玻璃效果配方

```js
new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  metalness: 0,
  roughness: 0,
  transmission: 1,    // 关键：完全透射
  thickness: 0.5,     // 有厚度才有折射
  ior: 1.5,           // 玻璃的折射率
  transparent: true,
  envMapIntensity: 1
});
```

### 车漆效果配方

```js
new THREE.MeshPhysicalMaterial({
  color: 0xff0000,
  metalness: 0.9,
  roughness: 0.3,
  clearcoat: 1,           // 清漆层
  clearcoatRoughness: 0.05
});
```

::: warning 注意
`transmission` 需要配合 `transparent: true`。它和 `opacity` 不同——`opacity` 只是变淡，`transmission` 会真实折射背后的物体，计算更贵。折射率 `ior` 的真实取值可查[维基百科折射率列表](https://en.wikipedia.org/wiki/List_of_refractive_indices)。
:::

## 三、MeshNormalMaterial（法线材质）

按法线方向染色，输出彩虹色。不需要光照，调试神器。

| 参数 | 默认值 | 说明 |
|---|---|---|
| `normalMap` / `normalScale` | `null / (1,1)` | 法线贴图（改变用于染色的法线） |
| `bumpMap` / `bumpScale` | `null / 1` | 凹凸贴图 |
| `displacementMap` / `displacementScale` / `displacementBias` | `null / 1 / 0` | 位移贴图 |
| `flatShading` | `false` | 平面着色 |
| `wireframe` | `false` | 线框 |
| `fog` | `true` | 受雾影响 |

```js
const debugMat = new THREE.MeshNormalMaterial();
```

::: tip 调试用途
- 看法线是否翻转（颜色异常说明法线错了）
- 看模型朝向
- 快速确认物体在不在画面里
:::

## 四、MeshDepthMaterial（深度材质）

按到相机的距离染色（近白远黑）。常用于深度可视化、自定义阴影贴图。

| 参数 | 默认值 | 说明 |
|---|---|---|
| `depthPacking` | `BasicDepthPacking` | `BasicDepthPacking`（单通道）或 `RGBADepthPacking`（四通道打包） |
| `map` / `alphaMap` | `null` | 颜色/透明度贴图（用于镂空深度） |
| `displacementMap` / `displacementScale` / `displacementBias` | `null / 1 / 0` | 位移贴图 |
| `wireframe` / `wireframeLinewidth` | `false / 1` | 线框 |

### 用法

```js
scene.overrideMaterial = new THREE.MeshDepthMaterial(); // 全场景改为深度显示
scene.overrideMaterial = null; // 还原
```

::: tip 什么时候用
做后期景深、自己实现阴影 pass、或调试深度缓冲时。自定义阴影贴图要设 `customDepthMaterial`，并把 `depthPacking` 设成 `RGBADepthPacking` 才能装进高精度深度。
:::

## 五、MeshDistanceMaterial（距离材质）

类似 DepthMaterial，但记录的是**片元到点光源的距离**，而不是到相机的深度——专门用于**点光源阴影**（PointLightShadow）。

| 参数 | 默认值 | 说明 |
|---|---|---|
| `map` / `alphaMap` | `null` | 颜色/透明度贴图 |
| `displacementMap` / `displacementScale` / `displacementBias` | `null / 1 / 0` | 位移贴图 |

::: tip 为什么单独一个材质
点光源向四面八方发光，阴影贴图是立方体（cube map），每个面存「到光源的距离」而不是线性深度。普通 DepthMaterial 按相机深度算，用在这里会得到错误阴影。一般不用手动建——Three.js 的点光源阴影会自动用它。只有给点光源自定义阴影几何体时才需要设 `customDistanceMaterial`。
:::

## 六、ShaderMaterial（自定义着色器）

自己写 GLSL 着色器的入口，同时保留 Three.js 的内置变量注入和大部分渲染管线（雾、裁剪、光照 uniform）。

```js
new THREE.ShaderMaterial(parameters)
```

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `uniforms` | `object` | `{}` | `{ uName: { value: ... } }` 传给 GPU 的变量 |
| `vertexShader` | `string` | 默认着色器 | 顶点着色器 GLSL 代码 |
| `fragmentShader` | `string` | 默认着色器 | 片元着色器 GLSL 代码 |
| `defines` | `object` | `{}` | 预编译宏定义 |
| `lights` | `boolean` | `false` | 是否注入光照 uniform |
| `clipping` | `boolean` | `false` | 是否支持裁剪 |
| `fog` | `boolean` | `false` | 是否支持雾 |
| `extensions` | `object` | `{}` | WebGL 扩展开关 |
| `glslVersion` | `constant` | `null` | `GLSL1` / `GLSL3` |
| `wireframe` / `wireframeLinewidth` | `boolean / number` | `false / 1` | 线框 |
| `linewidth` | `number` | `1` | 线宽 |
| `forceSinglePass` | `boolean` | `true` | 双面时是否强制单遍渲染 |
| `transparent` / `depthTest` / `depthWrite` | — | 同基类 | 透明度与深度 |

内置 uniform（自动提供）：`projectionMatrix`、`modelViewMatrix`、`modelMatrix`、`viewMatrix`、`normalMatrix`、`cameraPosition`

内置 attribute：`position`、`normal`、`uv`

::: tip 最小例子
```js
const mat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 } },
  vertexShader: `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform float uTime; void main(){ gl_FragColor = vec4(abs(sin(uTime)),0.5,0.8,1.0); }`,
});
// 每帧: mat.uniforms.uTime.value = clock.getElapsedTime();
```
:::

::: warning 能小改就别从零写
只是想在标准材质上改一小段（比如扭曲 UV），用基类的 `onBeforeCompile` 比从零写 ShaderMaterial 省事得多——光照、阴影、色调映射都帮你处理好了。ShaderMaterial 里这些都要自己管。
:::

## 七、RawShaderMaterial（裸着色器材质）

比 ShaderMaterial 更底层——**不会自动注入**内置 uniform 和 attribute，全部要自己声明（包括 `projectionMatrix`、`position` 这些）。适合完全掌控着色器、或对齐旧版 GLSL 代码。

::: tip 与 ShaderMaterial 的区别（一句话）
ShaderMaterial 自动注入 `position`/`uv`/矩阵与精度限定符；RawShaderMaterial 什么都不加，`attribute`、`uniform`、`precision` 全自己写。日常项目优先 ShaderMaterial，要完全掌控或移植已有 GLSL 才用 RawShaderMaterial。
:::

完整可跑示例、逐行注释与选型细节见 [GLSL 教程 · 在 Three.js 中写 ShaderMaterial（第 21/22 章）](</14-GLSL教程/07 · 在 Three.js 中写 ShaderMaterial#ch22>)。

## 八、PointsMaterial（点材质）

用于 `THREE.Points`——把一堆顶点画成点，粒子系统、星空的标配。

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `color` | `Color` | `0xffffff` | 点颜色 |
| `size` | `number` | `1` | 点大小（像素） |
| `sizeAttenuation` | `boolean` | `true` | 是否远小近大（透视衰减） |
| `map` / `alphaMap` | `Texture` | `null` | 点贴图（做圆形/发光粒子） |
| `fog` | `boolean` | `true` | 受雾影响 |
| `vertexColors` | `boolean` | `false` | 启用顶点颜色（基类属性） |

::: tip 圆形粒子怎么来
默认点是个方块。给它一张中间亮、边缘透明的圆形贴图（`map`），配合 `transparent: true` 和 `depthWrite: false`，就成圆形光点——这是星空、烟花的标准做法。
:::

## 九、SpriteMaterial（精灵材质）

配合 `THREE.Sprite` 使用，精灵永远正对相机（billboard），做标签、图标、火焰、光晕。

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `color` | `Color` | `0xffffff` | 颜色（乘以贴图） |
| `map` | `Texture` | `null` | 精灵贴图 |
| `alphaMap` | `Texture` | `null` | 透明度贴图 |
| `rotation` | `number` | `0` | 精灵旋转（弧度） |
| `sizeAttenuation` | `boolean` | `true` | 是否远小近大 |
| `transparent` | `boolean` | `true` | 默认开启 |
| `fog` | `boolean` | `true` | 受雾影响 |

::: tip Sprite vs CSS2D
Sprite 是 WebGL 里的图，会被物体遮挡、有透视缩放；CSS2DRenderer 的标签是 HTML 元素，永远浮在最上层、不被遮挡。要标签跟着 3D 位置移动且能被挡住，用 Sprite；要清晰的文字 UI，用 CSS2D。
:::

## 十、LineBasicMaterial / LineDashedMaterial（线材质）

画 `THREE.Line` / `THREE.LineSegments` 的材质。

| LineBasicMaterial | 默认值 | 说明 |
|---|---|---|
| `color` | `0xffffff` | 线颜色 |
| `map` | `null` | 线贴图 |
| `linewidth` | `1` | 线宽（多数平台只支持 1） |
| `linecap` / `linejoin` | `'round'` | 端点/连接样式 |
| `vertexColors` | `false` | 顶点颜色（基类属性） |
| `fog` | `true` | 受雾影响 |

| LineDashedMaterial 新增 | 默认值 | 说明 |
|---|---|---|
| `scale` | `1` | 虚线缩放 |
| `dashSize` | `3` | 虚线段长度 |
| `gapSize` | `1` | 间隔长度 |

::: warning 两个必知的坑
1. 用虚线材质**必须**调用 `line.computeLineDistances()`，否则显示成实线。
2. `linewidth > 1` 在多数 WebGL 平台无效（规范限制），要粗线得用 `Line2`/`LineGeometry`（addons）。
:::

## 延伸阅读

- [交互实验室 · 材质实验室](</11-交互实验室/01 · 交互演示总览>) —— 对着滑块亲手拖一遍 roughness / metalness，把这张参数表里的数字和真实光泽变化一一对应起来
- [API 07 · 基础材质](</06-API速查手册/API 07 · Material 基类与基础材质>) —— Basic / Lambert / Phong / Matcap / Toon / Shadow 的完整参数在这篇

::: details 附录：大白话、设计意图与关联

**大白话理解**

把 Standard 想成「日常通用漆」——调 `roughness`（粗糙度）和 `metalness`（金属度）就能调出塑料、木头、金属。Physical 则是「高级定制漆」，多了清漆（车漆）、透射（玻璃）、虹彩（肥皂泡）这些特殊工艺。普通物体用通用漆就够，只有要玻璃、车漆时才升级。剩下的都是「专用工具」：Normal 查法线、Depth/Distance 做深度与阴影、Shader 自己写着色器、Points/Sprite/Line 画粒子和线。

**roughness（粗糙度）和 metalness（金属度）是 PBR 的核心：**

| 材质 | roughness | metalness |
|---|---|---|
| 塑料 | 0.5~0.8 | 0 |
| 橡胶 | 0.9~1 | 0 |
| 镜面金属 | 0.05~0.2 | 1 |
| 磨砂金属 | 0.4~0.6 | 1 |
| 木头/石头 | 0.7~1 | 0 |

记住一条：**非金属 metalness 永远是 0，金属永远是 1，中间值只用于过渡（比如带锈的铁）。**

**为什么这么设计**

PBR 材质让物体有真实的金属、粗糙、透光质感，是现代 3D 画面的主力。搞懂 metalness 和 roughness 两个参数，就能调出绝大多数写实材质。

**怎么用这篇**

先拿 MeshStandardMaterial 调 metalness/roughness 找感觉，需要清漆、透射等高级效果再换 MeshPhysicalMaterial。调试看 Normal/Depth，自定义效果用 Shader，粒子/标签/线用对应的专用材质。

**常见搭配**

- `MeshStandardMaterial` 是受光材质，至少要有一盏灯或环境贴图；只有环境光时配合方向光才有明暗层次。
- 想让金属/光泽材质有真实反射，给 `scene.environment` 或材质 `envMap` 配 PMREM 处理过的环境贴图。
- `onBeforeCompile` 让你在标准材质内置光照上改一小段 shader，比从零写 `ShaderMaterial` 省事得多。

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [01 · 7 天学习路线图](</00-学习路径/01 · 7 天学习路线图>)
- [02 · API 速查总表](</00-学习路径/02 · API 速查总表>)
- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)
- [05 · 几何体与材质](</02-核心概念/05 · 几何体与材质>)
- [API 15 · 物体类型全参考](</06-API速查手册/API 15 · 物体类型全参考>)
- [02 · 光照实验室](</11-交互实验室/02 · 光照实验室>)
- [06 · 粒子系统实验室](</11-交互实验室/06 · 粒子系统实验室>)
- [案例 20 · 多点触控手势](</12-更多实战案例/案例 20 · 多点触控手势>)
- [案例 23 · 后期处理自定义 ShaderPass](</12-更多实战案例/案例 23 · 后期处理自定义 ShaderPass>)

**依据与校验**：Three.js r187 ｜ MeshStandardMaterial 文档：[官方文档](https://threejs.org/docs/pages/MeshStandardMaterial.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
