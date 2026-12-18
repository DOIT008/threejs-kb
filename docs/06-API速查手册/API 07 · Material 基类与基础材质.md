---
type: reference
description: Material 基类及 Basic、Lambert、Phong、Matcap、Toon、Shadow 等基础材质速查。
template: manual
---

# API 07 · Material 基类与基础材质

> **查什么**：Material 基类及 Basic、Lambert、Phong、Matcap、Toon、Shadow 等基础材质速查。 官方 API 可对照：[Material](https://threejs.org/docs/pages/Material.html) · [MeshBasicMaterial](https://threejs.org/docs/pages/MeshBasicMaterial.html) · [MeshLambertMaterial](https://threejs.org/docs/pages/MeshLambertMaterial.html) · [MeshPhongMaterial](https://threejs.org/docs/pages/MeshPhongMaterial.html) · [MeshMatcapMaterial](https://threejs.org/docs/pages/MeshMatcapMaterial.html) · [MeshToonMaterial](https://threejs.org/docs/pages/MeshToonMaterial.html) · [MeshNormalMaterial](https://threejs.org/docs/pages/MeshNormalMaterial.html) · [MeshDepthMaterial](https://threejs.org/docs/pages/MeshDepthMaterial.html) · [ShadowMaterial](https://threejs.org/docs/pages/ShadowMaterial.html)（便于后续版本升级比对）。
>
> **什么时候看**：在 Basic / Lambert / Phong / Matcap / Toon 等基础材质间选型或查参数时 ｜ **什么时候跳过**：还不了解材质概念——先看 [05 · 几何体与材质](</02-核心概念/05 · 几何体与材质>)
> **知识链路**：[05 · 几何体与材质](</02-核心概念/05 · 几何体与材质>) → **本篇 API 07 · Material 基类与基础材质** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 已理解「几何体定义形状、材质定义外观」
- 会用 MeshBasicMaterial / MeshLambertMaterial / MeshPhongMaterial

## 常见误区
- 以为材质参数改了立刻生效——共享材质实例时一处改全局变，要克隆再改
- 忘记材质与贴图的色彩空间声明（texture.colorSpace）

## 读后自检
- 能说出 MeshBasic/Lambert/Phong/Standard 的光照差异与适用场景
- 知道 `needsUpdate` 只对「换贴图对象」必要，改 uniform/颜色不需要

## 下一站
- [PBR 与特殊材质](</06-API速查手册/API 08 · PBR 与特殊材质>)——Standard/Physical 与自定义着色器材质
- [纹理与加载器](</06-API速查手册/API 10 · 纹理与加载器全参考>)——材质的大部分参数在贴图上
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 调试红线框 / UI / 图标 / 发光体 | `new THREE.MeshBasicMaterial({ color: 0xff0000, wireframe: true })` | 别用 StandardMaterial——受光照影响，调试颜色会被光改变 |
| 低配设备 / 大量简单物体 | `new THREE.MeshLambertMaterial({ color: 0x42b883 })` | 别用 Phong——多算高光，低配上没必要 |
| 经典塑料 / 金属高光 | `new THREE.MeshPhongMaterial({ specular: 0x111111, shininess: 30 })` | 别用 Lambert——没有高光点，塑料感出不来 |
| 快速出高级质感 / 模型预览 / 不吃光照 | `new THREE.MeshMatcapMaterial({ matcap })` | 别用 Standard——要打光调环境，Matcap 一张贴图就够 |
| 卡通 / 赛璐璐风格 | `new THREE.MeshToonMaterial({ gradientMap })` | 别用 Phong——高光是连续渐变，卡通要硬边色阶 |
| 只显示阴影的地面 | `new THREE.ShadowMaterial({ opacity: 0.5 })` | 别用 Standard 假装——它会把地面本身也画出来 |
| 日常首选，不确定用什么 | `new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0 })` | 别默认 Basic——它不受光，场景会像贴纸一样平 |
| 做镂空（叶子 / 栅栏），要快 | `material.alphaTest = 0.5` + 设置 `alphaMap` | 别用 `transparent: true` + `opacity`——透明要排序，镂空用 alphaTest 丢弃像素更快 |
| 半透明显示（玻璃罩 / 幽灵） | `material.transparent = true; material.opacity = 0.5` | 别只设 `opacity: 0.5`——不设 transparent，物体依旧完全不透明 |

::: warning 一个高频误区
最高频的坑是只设 `opacity: 0.5` 却忘了 `transparent: true`——物体完全不透明，让人以为 opacity 失效。其次是拿 `transparent` 当「镂空」用：真要挖洞（叶子、铁丝网）应该用 `alphaTest` 配合 `alphaMap`，它直接丢弃 alpha 低于阈值的像素，无需排序、也不会有半透明穿插错误；`transparent` 要按深度排序，物体多了容易穿插闪烁。半透明物体还常配合 `depthWrite = false` 避免遮挡后面的透明物。
:::

## 一、Material（基类）

所有材质的父类，下面的属性各种材质通用。

### 构造

```js
const material = new THREE.Material();
```

### 通用属性

| 属性 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `id` | `number` | 自动 | 只读，唯一 ID |
| `uuid` | `string` | 自动 | 只读 |
| `name` | `string` | `''` | 材质名 |
| `type` | `string` | `'Material'` | 只读，类型标识 |
| `color` | `Color` | 白色 | 材质颜色（部分材质有）；是 Color 对象，改色用 `color.set(0xff0000)`，**别整体赋值 `color = 0xff0000`**（不报错但颜色不对） |
| `opacity` | `number` | `1` | 透明度 0~1 |
| `transparent` | `boolean` | `false` | 是否启用透明（改 opacity 必须开这个） |
| `alphaTest` | `number` | `0` | alpha 阈值，低于它的像素被丢弃（做镂空，比 transparent 快） |
| `alphaHash` | `boolean` | `false` | 用哈希抖动模拟透明（r155+，无需排序） |
| `side` | `constant` | `FrontSide` | 渲染哪面 |
| `depthTest` | `boolean` | `true` | 是否做深度测试 |
| `depthWrite` | `boolean` | `true` | 是否写入深度缓冲（透明物体常设 false） |
| `depthFunc` | `constant` | `LessEqualDepth` | 深度比较函数 |
| `blending` | `constant` | `NormalBlending` | 混合模式 |
| `blendSrc` / `blendDst` | `constant` | — | 自定义混合因子 |
| `blendEquation` | `constant` | `AddEquation` | 混合方程 |
| `blendSrcAlpha` / `blendDstAlpha` / `blendEquationAlpha` | `constant` | `null` | 单独设置 alpha 通道混合 |
| `premultipliedAlpha` | `boolean` | `false` | 预乘 alpha |
| `wireframe` | `boolean` | `false` | 线框模式 |
| `wireframeLinewidth` | `number` | `1` | 线宽（多数平台只支持 1） |
| `flatShading` | `boolean` | `false` | 平面着色（每个面一个法线，有棱角感） |
| `fog` | `boolean` | `true` | 是否受场景雾影响 |
| `lightMapIntensity` | `number` | `1` | 光照贴图强度 |
| `aoMapIntensity` | `number` | `1` | AO 贴图强度 |
| `toneMapped` | `boolean` | `true` | 是否参与色调映射（发光物体常设 false） |
| `visible` | `boolean` | `true` | 材质是否可见 |
| `clippingPlanes` | `Plane[]` | `null` | 局部裁剪平面 |
| `clipIntersection` | `boolean` | `false` | 裁剪相交/相交取反 |
| `clipShadows` | `boolean` | `false` | 裁剪是否影响阴影 |
| `shadowSide` | `constant \| null` | `null` | 阴影渲染用哪面 |
| `needsUpdate` | `boolean` | `false` | 设 true 时重新编译着色器；换贴图 / 改 `defines` 后要打，改颜色 / 数值 / 透明度不用（自动生效） |
| `version` | `number` | 0 | 只读，每次 needsUpdate 会 +1 |
| `userData` | `object` | `{}` | 自定义数据 |

### 方法

| 方法 | 说明 |
|---|---|
| `clone()` | 克隆材质（深拷贝，纹理是浅拷贝） |
| `copy(source)` | 从源材质复制 |
| `dispose()` | 释放资源 |
| `toJSON(meta)` | 序列化 |
| `setValues(values)` | 批量设置属性（构造函数内部用） |
| `onBeforeCompile(shader, renderer)` | 编译前回调，可注入自定义 GLSL |
| `customProgramCacheKey()` | 自定义着色器缓存键 |

```js
// 用 setValues 批量设置
material.setValues({ color: 0xff0000, transparent: true, opacity: 0.5 });

// 注入自定义着色器（WebGL）
material.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace('...', '...');
};
```

### 贴图配套属性速查（r187）

挂贴图只是第一步——大多数贴图还要配一个「开关 / 强度 / 颜色空间」才生效。只挂不配，轻则没效果，重则颜色发灰。这张表覆盖 90% 的日常用法：

| 贴图 | 必须配套设置 | 读取通道 | 颜色空间 | 高频坑 |
|---|---|---|---|---|
| `map` 颜色 | `color` 保持默认白（白×贴图=原色）；贴图设 `SRGBColorSpace` | RGB | **sRGB** | 忘记设 sRGB → 画面发灰发暗 |
| `normalMap` 法线 | `normalScale`（默认 1,1，太强调小到 0.5）；几何体要有 `uv` | RGB | 线性 | 凹凸方向反了 → `normalScale.y = -1` |
| `roughnessMap` 粗糙度 | `roughness` 作乘数（默认 1）；要有 `uv` | **G** | 线性 | 和金属度共用一张图时只读 G |
| `metalnessMap` 金属度 | `metalness` 作乘数；非金属模型这项设 0 更准 | **B** | 线性 | 与粗糙共用一张图时只读 B |
| `aoMap` 环境遮蔽 | `aoMapIntensity`；**还要第二套 UV**（`channel = 1` → `uv1`，见 [API 06](</06-API速查手册/API 06 · 几何体全参考>)） | **R** | 线性 | 不配 UV → 完全没效果，最高频坑 |
| `emissiveMap` 自发光 | `emissive` **必须设成非黑**（默认黑会把发光吃掉）+ `emissiveIntensity`；贴图设 sRGB | RGB | **sRGB** | 只挂图不设 `emissive` → 一片黑 |
| `displacementMap` 位移 | `displacementScale` / `displacementBias`；几何体**分段数要够** | R（`.x`） | 线性 | 分段少 → 位移出棱角或没变化 |
| `alphaMap` 透明度 | `transparent: true` 或 `alphaTest`；`opacity` 作乘数 | **G** | 线性 | 不设 `transparent` → 完全不透明 |

**一个省显存技巧**：`aoMap`(R)、`roughnessMap`(G)、`metalnessMap`(B) 读的是同一张图的不同通道，所以业界把它们打包成一张 **ORM / ARM 图**：

```js
const orm = loader.load('/textures/wood_orm.jpg'); // 线性，别设 sRGB
material.aoMap = orm;          // 读 R
material.roughnessMap = orm;   // 读 G
material.metalnessMap = orm;   // 读 B
// 三张贴图 → 一个文件、一次采样
```

::: warning 颜色贴图 vs 数据贴图
只有颜色类（`map`、`emissiveMap`）设 `THREE.SRGBColorSpace`；法线 / 粗糙 / 金属 / AO / 位移 / 透明都是**数据**，保持默认线性。设错了颜色会偏亮或偏暗。
:::

## 二、MeshBasicMaterial（基础材质）

不受光照影响的纯色/纯贴图材质。相当于「自带颜色、不吃饭」——再黑的房间它也照常显示，所以调试和 UI 最爱用它。

```js
new THREE.MeshBasicMaterial(parameters)
```

### 完整参数

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `color` | `Color` | `0xffffff` | 颜色，会乘以 `map` 的像素色 |
| `map` | `Texture` | `null` | 颜色贴图 |
| `lightMap` | `Texture` | `null` | 光照贴图（需第二套 UV） |
| `lightMapIntensity` | `number` | `1` | 光照贴图强度 |
| `aoMap` | `Texture` | `null` | 环境光遮蔽贴图 |
| `aoMapIntensity` | `number` | `1` | AO 强度 |
| `specularMap` | `Texture` | `null` | 高光贴图（Basic 上作用有限） |
| `alphaMap` | `Texture` | `null` | 透明度贴图 |
| `envMap` | `Texture` | `null` | 环境反射贴图（立方体贴图） |
| `envMapRotation` | `Euler` | `(0,0,0)` | 环境贴图旋转，r168+ |
| `combine` | `constant` | `MultiplyOperation` | envMap 与颜色混合方式：`MultiplyOperation` / `MixOperation` / `AddOperation` |
| `reflectivity` | `number` | `1` | 反射强度 |
| `refractionRatio` | `number` | `0.98` | 折射比 |
| `wireframe` | `boolean` | `false` | 线框 |
| `wireframeLinewidth` | `number` | `1` | 线宽（多数平台只支持 1） |
| `wireframeLinecap` / `wireframeLinejoin` | `string` | `'round'` | 线端点/连接样式 |
| `fog` | `boolean` | `true` | 受雾影响 |
| `toneMapped` | `boolean` | `true` | 参与色调映射（做发光体常设 `false` 保住亮度） |

### 场景与踩坑

- **典型用途**：调试线框、UI 元素、图标、发光体、天空盒。
- **发光体**：想让物体「 self-lit 」不受光影响，用 Basic + `toneMapped: false` 最省事。
- **别拿它当普通物体**：Basic 不受光，整个场景会平得像贴纸。仅在确实不需要光照时才用。

## 三、MeshLambertMaterial（兰伯特材质）

便宜的漫反射材质，无高光。逐顶点计算光照，是「最省钱的吃光材质」。适合低配设备或大量简单物体。

```js
new THREE.MeshLambertMaterial(parameters)
```

### 完整参数

在基类与 Basic 的贴图参数（`map`、`lightMap`、`aoMap`、`alphaMap`、`envMap`、`bumpMap`、`normalMap`、`displacementMap` 等）基础上，主要增加：

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `color` | `Color` | `0xffffff` | 基础颜色 |
| `emissive` | `Color` | `0x000000` | 自发光颜色（不受光照，直接加上去） |
| `emissiveMap` | `Texture` | `null` | 自发光贴图 |
| `emissiveIntensity` | `number` | `1` | 自发光强度 |
| `envMapIntensity` | `number` | `1` | 环境贴图强度 |
| `flatShading` | `boolean` | `false` | 平面着色，有棱角感 |
| `wireframe` | `boolean` | `false` | 线框 |

### 场景与踩坑

- **典型用途**：低配设备、大量简单物体、只需明暗不需高光的场景。
- **没有高光**：塑料、金属的高光感它做不出来，别硬凑。
- **自发光不会照亮别人**：`emissive` 只是让自己亮，不会给周围物体打光——要真打光得加灯。

## 四、MeshPhongMaterial（冯氏材质）

经典高光材质，逐像素计算镜面反射，塑料和「老式金属」质感的主力。

```js
new THREE.MeshPhongMaterial(parameters)
```

### 完整参数

在 Lambert 的全部参数基础上，主要增加：

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `specular` | `Color` | `0x111111` | 高光颜色，越亮高光越白 |
| `shininess` | `number` | `30` | 高光锐利度，越大高光点越小越亮 |
| `specularMap` | `Texture` | `null` | 高光强度贴图（哪里亮哪里不亮） |
| `bumpMap` / `bumpScale` | `Texture / number` | `null / 1` | 凹凸贴图（只改光照不改顶点） |
| `normalMap` / `normalMapType` / `normalScale` | — | `null / TangentSpaceNormalMap / (1,1)` | 法线贴图，比 bumpMap 更精确 |
| `displacementMap` / `displacementScale` / `displacementBias` | — | `null / 1 / 0` | 位移贴图，**真改顶点位置** |
| `envMap` | `Texture` | `null` | 环境贴图 |
| `combine` | `constant` | `MultiplyOperation` | 混合方式：`MultiplyOperation` / `MixOperation` / `AddOperation` |
| `reflectivity` | `number` | `1` | 反射率 |
| `envMapIntensity` | `number` | `1` | 环境贴图强度 |

### 场景与踩坑

- **典型用途**：经典塑料、陶瓷、老式金属光泽。
- **非物理正确**：高光是「画」出来的，不遵守能量守恒——新项目优先用 `MeshStandardMaterial`。
- **`shininess` 别太大**：几百以上高光点小到几乎看不见，一般 30~100 够用。
- **bump vs normal vs displacement**：bump 只骗光照、normal 换法线、displacement 真移动顶点（要有足够细分才看得出）。

## 五、MeshMatcapMaterial（材质捕捉材质）

用一张烘焙好光影的球形贴图（MatCap / Lit Sphere）直接贴到物体上，就有高级材质感。**完全不吃光照、性能极高**——你说它常用一点没错，模型预览、雕塑展示、速写风全靠它。

```js
new THREE.MeshMatcapMaterial({ matcap: texture })
```

### 完整参数

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `color` | `Color` | `0xffffff` | 颜色，会乘以 matcap 采样结果 |
| `matcap` | `Texture` | `null` | **核心参数**：MatCap 贴图（球形烘焙光照） |
| `map` | `Texture` | `null` | 颜色贴图，与 matcap 相乘 |
| `alphaMap` | `Texture` | `null` | 透明度贴图 |
| `bumpMap` / `bumpScale` | `Texture / number` | `null / 1` | 凹凸贴图 |
| `normalMap` / `normalMapType` / `normalScale` | — | `null / TangentSpaceNormalMap / (1,1)` | 法线贴图 |
| `displacementMap` / `displacementScale` / `displacementBias` | — | `null / 1 / 0` | 位移贴图 |
| `flatShading` | `boolean` | `false` | 平面着色 |
| `wireframe` | `boolean` | `false` | 线框 |
| `fog` | `boolean` | `true` | 受雾影响 |

### 用法示例

```js
const loader = new THREE.TextureLoader();
const matcap = loader.load('/matcaps/clay.png');
matcap.colorSpace = THREE.SRGBColorSpace; // LDR 贴图必须设 SRGB

const material = new THREE.MeshMatcapMaterial({ matcap });
```

::: warning 三个必须知道的边界
1. **不吃光照**：MatCap 贴图里已烘焙好光影，场景里加多少灯都不影响它。想换光照效果就换贴图。
2. **不自阴影、不接收阴影**：它能把影子投给别的物体（castShadow 有效），但自己不会被照亮、也不会接收阴影——源码明确写了这条。
3. **colorSpace 别忘**：LDR 贴图（png/jpg/webp）设 `SRGBColorSpace`，HDR（exr）设 `LinearSRGBColorSpace`，否则明暗不对。
:::

### matcap 贴图从哪来

- 现成资源站搜「matcap texture」，有金属、陶瓷、黏土等大量免费贴图（通常 256/512 正方形）。
- 自己从 3D 软件（Blender 等）烘焙一张球体光照。
- 关键是贴图必须是「球状光照」的圆形图，随便一张方图贴上去不会有正确效果。

### 场景

模型快速预览、雕塑展示、插画/速写渲染风、移动端省性能——凡是「不需要动态光照、又要好看」的场合。

## 六、MeshToonMaterial（卡通材质）

赛璐璐（cel shading）风格：把连续光照压成几档硬边色块，动画、卡通风必备。

```js
new THREE.MeshToonMaterial({ gradientMap: gradientTexture })
```

### 完整参数

在 Lambert 的贴图与光照参数基础上，核心是：

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `color` | `Color` | `0xffffff` | 基础颜色 |
| `gradientMap` | `Texture` | `null` | **核心参数**：色阶梯度贴图，决定分几档明暗 |
| `map` | `Texture` | `null` | 颜色贴图 |
| `emissive` / `emissiveMap` / `emissiveIntensity` | — | `0x000000 / null / 1` | 自发光 |
| `alphaMap` | `Texture` | `null` | 透明度贴图 |
| `bumpMap` / `normalMap` / `displacementMap` | — | `null` | 凹凸/法线/位移贴图 |
| `flatShading` | `boolean` | `false` | 平面着色 |

### 色阶梯度贴图

`gradientMap` 是一张极窄的竖条图（如 4×1），每个像素代表一档明暗。**必须把过滤设为 `NearestFilter`**，否则色阶会被插值成渐变，卡通感全无——这是源码里特别强调的：

```js
const colors = new Uint8Array([ 60, 130, 200, 255 ]); // 4 档：暗→亮
const gradientMap = new THREE.DataTexture(colors, colors.length, 1, THREE.RedFormat);
gradientMap.minFilter = THREE.NearestFilter; // 关键：不插值
gradientMap.magFilter = THREE.NearestFilter;
gradientMap.needsUpdate = true;

const material = new THREE.MeshToonMaterial({ color: 0x42b883, gradientMap });
```

### 场景与踩坑

- **典型用途**：卡通角色、赛璐璐动画、风格化场景。
- **必须给 gradientMap**：不设的话明暗过渡接近普通材质，卡通效果不明显。
- **`NearestFilter` 是灵魂**：用默认线性过滤会把硬边抹成渐变，白做。
- **需要光照**：和 Basic 不同，Toon 依赖灯光才能分档——场景里至少要有方向光。

## 七、ShadowMaterial（阴影专用材质）

只显示阴影、其余部分完全透明的材质。做「阴影投在地面上，但地面本身不可见」这种效果最直接——常见于把模型悬浮在页面上的展示。

```js
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(10, 10),
  new THREE.ShadowMaterial({ opacity: 0.5 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
```

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `color` | `Color` | `0x000000` | 阴影颜色 |
| `opacity` | `number` | `1` | 阴影深浅（源码默认 `transparent: true`） |
| `transparent` | `boolean` | `true` | 默认开启，不用手动设 |
| `fog` | `boolean` | `true` | 受雾影响 |

::: tip 用法
配合 `renderer.shadowMap.enabled = true`、灯光的 `castShadow`、接收面 `receiveShadow = true` 一起用。地面平面要转平（`rotation.x = -Math.PI/2`），否则阴影是竖着的。
:::

## 八、法线贴图类型

| 常量 | 说明 |
|---|---|
| `THREE.TangentSpaceNormalMap` | 切线空间（默认，最常用） |
| `THREE.ObjectSpaceNormalMap` | 物体空间 |

## 九、材质性能对比

| 材质 | 计算量 | 高光 | 物理正确 | 场景 |
|---|---|---|---|---|
| MeshBasicMaterial | 最低 | ❌ | ❌ | 调试、UI、发光 |
| MeshLambertMaterial | 低 | ❌ | ❌ | 低配设备、简单场景 |
| MeshPhongMaterial | 中 | ✅ | ❌ | 经典塑料/金属感 |
| MeshMatcapMaterial | 低 | 烘焙 | ❌ | 快速预览、雕塑感 |
| MeshToonMaterial | 低 | 色阶 | ❌ | 卡通、赛璐璐 |
| ShadowMaterial | 低 | ❌ | ❌ | 只显示阴影的地面 |
| MeshStandardMaterial | 中高 | ✅ | ✅ | **日常首选** |
| MeshPhysicalMaterial | 高 | ✅ | ✅ | 玻璃、车漆 |

::: tip 选择建议
不确定用什么就选 `MeshStandardMaterial`——物理正确、效果真实、参数直观。只有明确需要极致性能时才降级到 Lambert，需要特殊效果（玻璃/清漆）时才升级到 Physical。想快速出好看的非写实效果，Matcap（质感）和 Toon（卡通）性价比最高。
:::

::: details 附录：大白话、设计意图与关联

**大白话理解**

选材质就像给物体挑「外衣面料」——Basic 是自带颜料的贴纸（不吃饭也亮），Lambert 是便宜的棉布（吃光但没光泽），Phong 是有光泽的塑料，Matcap 是印好光影的贴花（贴上去就有高级质感，还不吃饭），Toon 是赛璐璐动画的色块，Standard 是物理正确的万能面料。想让外衣半透明，还得同时调 `transparent` 和 `opacity` 两个旋钮。

`transparent` 和 `opacity` 必须**一起用**。只设 `opacity: 0.5` 而不设 `transparent: true`，物体还是完全不透明——这是超高频的新手坑。

Lambert 是最简单的「吃光」材质——光从正面照就亮，斜着照就暗，没有高光点。计算量小，适合大量物体或低端手机。想要塑料高光得用 Phong 或 Standard。

**为什么这么设计**

材质决定物体表面怎么被照亮和呈现。基础材质不依赖光照、性能最好，适合调试和特殊效果；理解基类的公共属性，换任何材质都能快速上手。

**怎么用这篇**

调试阶段先用 MeshBasicMaterial 确认形状和位置对不对，再换需要光照的材质看最终效果。想快速出质感用 Matcap，做卡通用 Toon。透明、双面、线框这几个常用属性在基类表里，按需开启。

**被这些文档引用**

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [01 · 7 天学习路线图](</00-学习路径/01 · 7 天学习路线图>)
- [02 · API 速查总表](</00-学习路径/02 · API 速查总表>)
- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)
- [05 · 几何体与材质](</02-核心概念/05 · 几何体与材质>)
- [11 · 纹理贴图](</04-进阶特性/11 · 纹理贴图>)
- [API 06 · 几何体全参考](</06-API速查手册/API 06 · 几何体全参考>)
- [API 08 · PBR 与特殊材质](</06-API速查手册/API 08 · PBR 与特殊材质>)
- [API 18 · 渲染目标与调试](</06-API速查手册/API 18 · 渲染目标与调试>)
- [案例 15 · 拖拽摆放物体](</12-更多实战案例/案例 15 · 拖拽摆放物体>)
- [案例 17 · 布料模拟](</12-更多实战案例/案例 17 · 布料模拟>)

**依据与校验**：Three.js r187 ｜ Material 文档：[官方文档](https://threejs.org/docs/pages/Material.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
