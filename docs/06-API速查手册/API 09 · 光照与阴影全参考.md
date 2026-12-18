---
type: reference
description: 各类灯光（环境/半球/平行/点/聚光/面光）与阴影配置的参数速查。
template: manual
---

# API 09 · 光照与阴影全参考

> **查什么**：各类灯光（环境/半球/平行/点/聚光/面光）与阴影配置的参数速查。 官方 API 可对照：[Light](https://threejs.org/docs/pages/Light.html) · [AmbientLight](https://threejs.org/docs/pages/AmbientLight.html) · [DirectionalLight](https://threejs.org/docs/pages/DirectionalLight.html) · [PointLight](https://threejs.org/docs/pages/PointLight.html) · [SpotLight](https://threejs.org/docs/pages/SpotLight.html) · [HemisphereLight](https://threejs.org/docs/pages/HemisphereLight.html) · [RectAreaLight](https://threejs.org/docs/pages/RectAreaLight.html) · [LightShadow](https://threejs.org/docs/pages/LightShadow.html) · [DirectionalLightShadow](https://threejs.org/docs/pages/DirectionalLightShadow.html) · [PointLightShadow](https://threejs.org/docs/pages/PointLightShadow.html) · [SpotLightShadow](https://threejs.org/docs/pages/SpotLightShadow.html)（便于后续版本升级比对）。
>
> **什么时候看**：布光、调灯参数或配置阴影时 ｜ **什么时候跳过**：场景还没亮起来——先看 [07 · 光照与阴影](</02-核心概念/07 · 光照与阴影>)
> **知识链路**：[07 · 光照与阴影](</02-核心概念/07 · 光照与阴影>) → **本篇 API 09 · 光照与阴影全参考** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 已理解「灯进场景、材质受光」
- 会 AmbientLight / DirectionalLight 最基本用法

## 常见误区
- 阴影四开关只开一个——灯 castShadow、物体 castShadow、地面 receiveShadow、渲染器 shadowMap.enabled 缺一不可
- r155+ 物理光照下还按老教程写 intensity: 1——几乎看不见，要用 candela/lux 量级

## 读后自检
- 能按「补底光 / 天光 / 太阳 / 灯泡 / 追光 / 柔光箱」需求选灯
- 知道 PointLight 阴影是六面立方体、代价六倍，能用平行光就别用

## 下一站
- [PBR 与特殊材质](</06-API速查手册/API 08 · PBR 与特殊材质>)——灯光打在材质上的效果
- [光照实验室](</11-交互实验室/02 · 光照实验室>)——动手调灯看实时效果
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 补一层基础亮度，避免暗部死黑 | `new THREE.AmbientLight(0xffffff, 0.5)` | 别用 DirectionalLight 替代——它有方向，会让暗面全黑亮面过曝 |
| 模拟户外天光（上蓝下棕的自然过渡） | `new THREE.HemisphereLight(0x87ceeb, 0x444444, 1)` | 别用 AmbientLight——上下一个色，没有天空/地面的层次 |
| 模拟太阳光并投影整个场景 | `DirectionalLight` + `castShadow` + 调 `shadow.camera` 范围 + `target` 加入 scene | 别用 PointLight——向四面发光，模拟不了平行太阳光 |
| 灯泡 / 蜡烛，光向四周扩散 | `new THREE.PointLight(0xffaa55, 50, 10, 2)` | 别照老教程写 `intensity: 1`——r155+ 物理光照下几乎看不见 |
| 舞台追光 / 手电筒（锥形、边缘柔和） | `new THREE.SpotLight(0xffffff, 100, 0, Math.PI/6, 0.5, 2)` | 别用 PointLight——它照全向，没有锥形边界和 `penumbra` 柔边 |
| 摄影棚柔光箱 / 灯管，要均匀面光 | `RectAreaLight` + 先 `RectAreaLightUniformsLib.init()` | 别指望它投影——不支持阴影，且只支持 Standard / Physical 材质 |
| 看不见灯的位置/方向/光照范围，想调光 | 给灯加对应的 `XxxLightHelper`，再 `scene.add(helper)` | 别靠肉眼猜灯在哪——Helper 直接画出位置、方向和照射范围，调完要 `helper.update()` |

::: warning 一个高频误区
阴影要同时满足四个开关才出现（总闸 + 灯投影 + 物体投影 + 接收）：`renderer.shadowMap.enabled = true`、灯 `castShadow = true`、投影物体 `castShadow = true` 且接收者 `receiveShadow = true`。很多人只开一个就纳闷「怎么没影子」。更大的坑是点光源阴影：PointLight 要渲染 6 个面（立方体），代价是普通灯的 6 倍，移动端很容易掉帧——能用 DirectionalLight 或 SpotLight 模拟就别用 PointLight 投影。此外平行光阴影相机默认范围只有 ±5，场景大了远处物体没影子，要扩大 `shadow.camera.left/right/top/bottom`；表面条纹（shadow acne）优先调 `normalBias = 0.02`，比 `bias` 更不容易让影子脱节。
:::

## 一、Light（基类）

| 属性 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `color` | `Color` | `0xffffff` | 光颜色 |
| `intensity` | `number` | `1` | 强度 |
| `visible` | `boolean` | `true` | 开关 |
| `castShadow` | `boolean` | `false` | 是否投影 |
| `target` | `Object3D` | 新 Object3D | 照射目标（部分灯有） |
| `shadow` | `LightShadow` | — | 阴影配置 |

::: warning 物理光照单位
r155 起 Three.js 默认启用**物理正确光照**（`useLegacyLights` 已移除）。点光源/聚光灯的强度单位是坎德拉（candela），数值往往要设得很大（几十到几百），跟老教程的 `intensity: 1` 感觉完全不同。平行光和环境光不受影响。
:::

## 二、AmbientLight（环境光）

```js
new THREE.AmbientLight(color, intensity)
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `color` | `0xffffff` | 颜色 |
| `intensity` | `1` | 强度 |

均匀照亮所有物体，无方向、无阴影。只增加 `.color` 和 `.intensity`，没有额外属性。

## 三、HemisphereLight（半球光）

```js
new THREE.HemisphereLight(skyColor, groundColor, intensity)
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `skyColor` | `0xffffff` | 天空方向的颜色 |
| `groundColor` | `0x444444` | 地面方向的颜色 |
| `intensity` | `1` | 强度 |

| 额外属性 | 说明 |
|---|---|
| `.color` | 天空色（等同 skyColor） |
| `.groundColor` | 地面色 |
| `.position` | 方向由位置决定，默认 `(0,1,0)` |

## 四、DirectionalLight（平行光/太阳）

```js
new THREE.DirectionalLight(color, intensity)
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `color` | `0xffffff` | 颜色 |
| `intensity` | `1` | 强度 |

光线平行，从 `.position` 射向 `.target.position`。

| 额外属性 | 说明 |
|---|---|
| `.target` | 照射目标 Object3D，**必须 add 到 scene** 才生效 |
| `.shadow` | `DirectionalLightShadow`，正交相机阴影 |

```js
const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.position.set(5, 10, 5);
sun.target.position.set(0, 0, 0);
scene.add(sun, sun.target); // target 要加进场景！
```

## 五、PointLight（点光源）

```js
new THREE.PointLight(color, intensity, distance, decay)
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `color` | `0xffffff` | 颜色 |
| `intensity` | `1` | 强度（坎德拉，常需设几十~几百） |
| `distance` | `0` | 照射距离，0=无限远 |
| `decay` | `2` | 衰减指数，2=物理正确（平方反比） |

| 额外属性 | 说明 |
|---|---|
| `.power` | 光通量（流明），设置它会自动换算 intensity：`intensity = power / (4π)` |
| `.shadow` | `PointLightShadow`，立方体阴影（代价高：渲染 6 个面） |

## 六、SpotLight（聚光灯）

```js
new THREE.SpotLight(color, intensity, distance, angle, penumbra, decay)
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `color` | `0xffffff` | 颜色 |
| `intensity` | `1` | 强度 |
| `distance` | `0` | 照射距离 |
| `angle` | `Math.PI/3` | 光锥张角（弧度，最大 π/2） |
| `penumbra` | `0` | 边缘柔化 0~1，越大边缘越软 |
| `decay` | `2` | 衰减指数 |

| 额外属性 | 说明 |
|---|---|
| `.target` | 照射目标，要 add 到 scene |
| `.power` | 光通量 |
| `.map` | 聚光灯投影贴图（gobo 效果） |
| `.shadow` | `SpotLightShadow`，透视相机阴影 |

## 七、RectAreaLight（面光源）

```js
new THREE.RectAreaLight(color, intensity, width, height)
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `color` | `0xffffff` | 颜色 |
| `intensity` | `1` | 强度 |
| `width` | `1` | 宽度 |
| `height` | `1` | 高度 |

::: warning 注意
使用前**必须初始化**：

```js
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
RectAreaLightUniformsLib.init();
```

而且 RectAreaLight **不支持阴影**。只支持 MeshStandardMaterial 和 MeshPhysicalMaterial。
:::

## 八、LightProbe（光照探针）

用<strong>球谐函数（SH）</strong>存储环境光照信息的对象——比一张环境贴图更紧凑，给漫反射物体提供「来自四面八方的柔和光」。包括 `AmbientLightProbe`（均匀环境光）和 `HemisphereLightProbe`（天地两色）。

```js
new THREE.AmbientLightProbe(color, intensity)
new THREE.HemisphereLightProbe(skyColor, groundColor, intensity)
```

### 用法

```js
import { LightProbeGenerator } from 'three/addons/lights/LightProbeGenerator.js';

// 从立方体贴图或场景生成探针
const probe = await LightProbeGenerator.fromCubeTexture(cubeTexture);
scene.add(probe);
```

### 与 AmbientLight 的区别

| | AmbientLight | LightProbe |
|---|---|---|
| 光照模型 | 均匀单色，所有方向一样 | 球谐函数，有方向性的明暗变化 |
| 真实感 | 平，物体像被单色填充 | 更自然，能表现「光主要从某方向来」 |
| 数据来源 | 手动设颜色 | 通常从环境贴图/场景烘焙生成 |
| 适用 | 简单场景补光 | PBR 场景的高质量环境漫反射 |

::: tip 什么时候用
普通项目一盏 AmbientLight + 一盏方向光就够。做高质量 PBR、需要真实环境光又不想每帧采样大贴图时，LightProbe 更省——把环境贴图烘焙成探针，内存和采样都便宜。`scene.environment` 负责高光反射，LightProbe 负责漫反射，两者搭配效果最好。
:::

::: warning 别手动新建空探针
`new AmbientLightProbe()` 不带 SH 数据时等于没内容。真实用法是通过 `LightProbeGenerator` 从贴图/场景生成，或从 GLTF 加载烘焙好的探针。
:::

## 九、LightShadow（阴影基类）

所有阴影对象的基础配置：

| 属性 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `mapSize` | `Vector2` | `(512,512)` | 阴影贴图分辨率，越大越清晰越吃性能 |
| `camera` | `Camera` | 见下方（每盏灯不同） | 阴影相机，由灯自带，**不能替换**，只能改它内部的参数 |
| `bias` | `number` | `0` | 深度偏移，消除 shadow acne（常用 `-0.0001`） |
| `normalBias` | `number` | `0` | 法线方向偏移，更推荐（常用 `0.02`） |
| `radius` | `number` | `1` | 阴影模糊半径（PCF 下有效） |
| `blurSamples` | `number` | `8` | VSM 阴影的模糊采样数 |
| `intensity` | `number` | `1` | 阴影强度（r165+，0~1，可淡化阴影） |
| `autoUpdate` | `boolean` | `true` | 是否每帧更新 |
| `needsUpdate` | `boolean` | `false` | 手动标记更新 |

| 方法 | 说明 |
|---|---|
| `getFrameExtents()` | 返回阴影帧范围 |
| `getViewportCount()` | 视口数量（点光=6） |
| `dispose()` | 释放资源 |

### 各灯的 shadow.camera

每盏灯的 `shadow.camera` 是**灯自带的**，类型由灯决定，不能自己 `new` 一个替换。相机类型不同，能调的参数也不同：

| 灯 | 相机类型 | 覆盖范围怎么定 | 可调参数 |
|---|---|---|---|
| DirectionalLight | `OrthographicCamera` | `left/right/top/bottom`（默认 ±5） | `left/right/top/bottom`、`near/far`、`zoom` |
| SpotLight | `PerspectiveCamera` | `fov` 由灯的 `angle` × `shadow.focus` 自动算 | `near/far`；`fov` 别直接改（会被覆盖），改 `angle` 或 `shadow.focus` |
| PointLight | `PerspectiveCamera` ×6 | `fov` 固定 90°（立方体六面） | `near/far` |

相机类型不同，阴影覆盖的形状也不同——这是理解「谁能调 left/right」的关键：

<svg viewBox="0 0 680 270" width="100%" style="max-width:680px;display:block;margin:16px auto" xmlns="http://www.w3.org/2000/svg">
  <text x="340" y="18" text-anchor="middle" fill="var(--vp-c-text-2)" font-size="12">三种灯的阴影相机覆盖范围</text>

  <text x="115" y="46" text-anchor="middle" fill="var(--vp-c-text-1)" font-size="13" font-weight="600">平行光 · 正交方板</text>
  <line x1="55" y1="70" x2="100" y2="130" stroke="var(--vp-c-text-2)" stroke-width="1.5"/>
  <line x1="95" y1="70" x2="140" y2="130" stroke="var(--vp-c-text-2)" stroke-width="1.5"/>
  <line x1="135" y1="70" x2="180" y2="130" stroke="var(--vp-c-text-2)" stroke-width="1.5"/>
  <rect x="40" y="132" width="150" height="62" fill="var(--vp-c-bg-soft)" stroke="var(--vp-c-brand-1)" stroke-width="1.5"/>
  <text x="115" y="166" text-anchor="middle" fill="var(--vp-c-text-1)" font-size="12">left/right/top/bottom</text>
  <text x="115" y="220" text-anchor="middle" fill="var(--vp-c-text-2)" font-size="11">固定大小的方板</text>
  <text x="115" y="240" text-anchor="middle" fill="var(--vp-c-text-2)" font-size="11">场景大了要撑开四条边</text>

  <text x="340" y="46" text-anchor="middle" fill="var(--vp-c-text-1)" font-size="13" font-weight="600">聚光灯 · 透视光锥</text>
  <circle cx="340" cy="72" r="5" fill="var(--vp-c-brand-1)"/>
  <line x1="340" y1="77" x2="285" y2="185" stroke="var(--vp-c-brand-1)" stroke-width="1.5"/>
  <line x1="340" y1="77" x2="395" y2="185" stroke="var(--vp-c-brand-1)" stroke-width="1.5"/>
  <path d="M285 185 Q340 205 395 185" fill="none" stroke="var(--vp-c-divider)" stroke-width="1.5"/>
  <text x="340" y="140" text-anchor="middle" fill="var(--vp-c-text-1)" font-size="12">fov 由 angle 决定</text>
  <text x="340" y="220" text-anchor="middle" fill="var(--vp-c-text-2)" font-size="11">锥形，没有 left/right</text>
  <text x="340" y="240" text-anchor="middle" fill="var(--vp-c-text-2)" font-size="11">锥角靠 angle / focus 调</text>

  <text x="565" y="46" text-anchor="middle" fill="var(--vp-c-text-1)" font-size="13" font-weight="600">点光源 · 立方体六面</text>
  <rect x="525" y="95" width="80" height="80" fill="var(--vp-c-bg-soft)" stroke="var(--vp-c-brand-1)" stroke-width="1.5"/>
  <rect x="543" y="113" width="80" height="80" fill="none" stroke="var(--vp-c-divider)" stroke-width="1.5"/>
  <line x1="525" y1="95" x2="543" y2="113" stroke="var(--vp-c-divider)" stroke-width="1"/>
  <line x1="605" y1="95" x2="623" y2="113" stroke="var(--vp-c-divider)" stroke-width="1"/>
  <line x1="525" y1="175" x2="543" y2="193" stroke="var(--vp-c-divider)" stroke-width="1"/>
  <line x1="605" y1="175" x2="623" y2="193" stroke="var(--vp-c-divider)" stroke-width="1"/>
  <circle cx="565" cy="135" r="4" fill="var(--vp-c-brand-1)"/>
  <text x="565" y="220" text-anchor="middle" fill="var(--vp-c-text-2)" font-size="11">6 个 90° 透视相机</text>
  <text x="565" y="240" text-anchor="middle" fill="var(--vp-c-text-2)" font-size="11">全方位，只能调 near/far</text>
</svg>

::: warning 常见误解：透视相机没有 left/right
`left/right/top/bottom` 是**正交相机专属**的参数——只有平行光（DirectionalLight）的阴影相机才有。SpotLight、PointLight 用的是透视相机，**根本没有这四个属性**，写了也不生效。

聚光灯想改阴影覆盖范围，正确做法是调灯的 `angle`（光锥张角）或 `shadow.focus`（阴影相机 fov 占 angle 的比例，0~1），而不是去找 `left/right`。源码里 `updateMatrices()` 每帧会用 `2 × angle × focus` 重算 `fov`，所以直接改 `camera.fov` 会被覆盖。
:::

::: warning 改完相机参数要刷新投影矩阵
改了 `shadow.camera` 的 `left/right/top/bottom`、`fov`、`near`、`far` 或 `zoom` 之后，必须调一次 `light.shadow.camera.updateProjectionMatrix()`，否则改动不会生效（阴影范围还是旧的）。`mapSize` 则不需要。
:::

### 按灯抄：三种投影灯的阴影配置

能投影的只有三种灯。下面按灯给出「开箱即用」的数值——直接抄，再按场景微调：

| 灯 | `mapSize` 常用 | 相机关键设置 | 特有坑 |
|---|---|---|---|
| **DirectionalLight**（太阳） | 2048 | 正交范围撑开盖住场景 `left/right/top/bottom` | `target` 必须 `scene.add`，否则方向算不出来 |
| **SpotLight**（舞台灯） | 1024 | `angle` 定光锥、`near/far` 定深度 | `penumbra` 只柔化**光照**边缘，不柔化**阴影**边缘 |
| **PointLight**（灯泡） | 1024（×6 面） | `near` 别太小、`far` 定范围 | 6 个面 = 渲染 6 遍，最贵；移动端慎用 |

**① 平行光（DirectionalLight）—— 最常用**

```js
const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.position.set(10, 15, 10);
sun.target.position.set(0, 0, 0);
scene.add(sun, sun.target);            // target 一定要加进场景！
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -15;          // 正交范围要盖住整个场景
sun.shadow.camera.right = 15;
sun.shadow.camera.top = 15;
sun.shadow.camera.bottom = -15;
sun.shadow.camera.near = 0.5;
sun.shadow.camera.far = 50;
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias = 0.02;          // 消条纹，比 bias 温和
scene.add(sun);
```

::: warning 平行光的头号坑：target 忘了 add
`sun.target` 不在场景里时，它的世界矩阵不会更新，灯光方向会算错或不生效。记得 `scene.add(sun, sun.target)` 一起加。
:::

**② 聚光灯（SpotLight）—— 舞台/手电**

```js
const spot = new THREE.SpotLight(0xffffff, 100, 0, Math.PI / 6, 0.4, 2);
spot.position.set(0, 10, 0);
spot.target.position.set(0, 0, 0);
scene.add(spot, spot.target);          // 同平行光，target 要进场景
spot.castShadow = true;
spot.shadow.mapSize.set(1024, 1024);
spot.shadow.camera.near = 0.5;
spot.shadow.camera.far = 30;
spot.shadow.focus = 1;                 // 阴影 fov 占 angle 的比例
spot.shadow.radius = 3;                // 想柔化「阴影」边缘靠它，不是 penumbra
```

::: warning 聚光灯的两个坑
- **`penumbra` 不管阴影**：构造参数里的 `penumbra` 柔化的是**光照锥的明暗过渡**，影子边缘的软硬由 `shadow.radius`（PCF）或 `blurSamples`（VSM）决定。想让影子边缘变软，调后者。
- **`far` 可能被 `distance` 接管**：源码里 `shadow.camera.far = light.distance || camera.far`——灯的 `distance` 设了非 0 值时，会覆盖你设的 `shadow.camera.far`。想让影子更远，改灯的 `distance` 才有效。
:::

**③ 点光源（PointLight）—— 最贵**

```js
const bulb = new THREE.PointLight(0xffffff, 50, 0, 2);
bulb.position.set(0, 5, 0);
bulb.castShadow = true;
bulb.shadow.mapSize.set(1024, 1024);   // 每一面都是 1024²，共 6 张
bulb.shadow.camera.near = 0.5;         // 别设太小：fov 90° 下近处深度精度掉得快
bulb.shadow.camera.far = 30;
bulb.shadow.bias = -0.0001;
scene.add(bulb);
```

::: warning 点光源的坑：近裁剪面别贪小
点光源相机 `fov` 固定 90°（立方体六面），`near` 设得太小（比如 0.01）会让深度精度急剧下降，影子边缘出现锯齿和漏光。默认 `0.5` 通常够用。更重要的是**它渲染 6 遍场景**，移动端尽量别用它投影，改用平行光或聚光灯模拟。
:::

::: tip 三者的共同套路
不管哪种灯，起手都是四件事：`castShadow = true` → 设 `shadow.mapSize` → 调 `shadow.camera`（范围/near/far）→ 调 `normalBias`/`bias` 消条纹。区别只在相机类型和特有坑上——平行光要撑开正交范围、聚光灯要小心 `penumbra` 与 `distance`、点光源要控制代价。
:::

## 十、灯光性能排序

从快到慢：`AmbientLight` < `HemisphereLight` < `DirectionalLight` < `SpotLight` < `RectAreaLight` < `PointLight`

投影的灯更贵（每盏要额外渲染一遍场景），点光源阴影最贵（6 个面）。移动端建议最多 1~2 盏投影灯。

## 十一、灯光辅助器（调试用）

灯本身是看不见的——它在哪、朝哪照、照多远，光靠画面很难判断。Three.js 给每种灯配了 Helper，直接把位置、方向、范围和阴影相机画出来，是调光和排查「为什么没影子」最有效的工具。

| 灯 | 对应 Helper | 画出什么 |
|---|---|---|
| `DirectionalLight` | `DirectionalLightHelper(light, size?)` | 光源平面 + 指向 target 的连线 |
| `PointLight` | `PointLightHelper(light, sphereSize?)` | 一个小网格球标出位置 |
| `SpotLight` | `SpotLightHelper(light)` | 光锥，能直观看到 `angle` 张角 |
| `HemisphereLight` | `HemisphereLightHelper(light, size?)` | 上下两色的方向示意 |
| `RectAreaLight` | `RectAreaLightHelper(light)` | 一个矩形面框 |
| 任意投影灯的阴影 | `CameraHelper(light.shadow.camera)` | 阴影相机的视锥范围（排查「远处没影子」必加） |

```js
const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.castShadow = true;
scene.add(sun, sun.target);

const helper = new THREE.DirectionalLightHelper(sun, 1);
const shadowHelper = new THREE.CameraHelper(sun.shadow.camera);
scene.add(helper, shadowHelper); // 看阴影覆盖范围

// 灯或 target 移动后，必须手动刷新对应 helper：
sun.position.set(10, 15, 10);
sun.target.position.set(0, 0, 0);
helper.update();        // Directional / Spot / Point / Hemisphere 都有 update()
shadowHelper.update();  // CameraHelper 也要更新
```

::: warning 三个必踩的坑
1. **移动灯后要 `helper.update()`**：Helper 只在创建时画一次快照，之后你改 `light.position` 或 `target.position`，画面里的辅助线不会自己跟——必须手动调，否则会误以为灯没动。
2. **`RectAreaLightHelper` 在 addons 里，且要挂到灯上**：`import { RectAreaLightHelper } from 'three/addons/helpers/RectAreaLightHelper.js'`，然后 `light.add(new RectAreaLightHelper(light))`——它跟随灯的变换，加在 scene 上会错位。它是唯一没有 `update()` 的灯 Helper，灯变了它自动跟。
3. **Helper 只用于调试，发布前删掉**：它们是实打实的 draw call 和几何体，`scene.remove(helper)` 后记得 `helper.dispose()` 释放资源。完整的 Helper 家族（坐标轴、网格、法线、包围盒等）见 [API 22 · 辅助器与场景增强](</06-API速查手册/API 22 · 辅助器与场景增强>)；渲染调试相关的辅助工具另见 [API 18 · 渲染目标与调试](</06-API速查手册/API 18 · 渲染目标与调试>)。
:::

::: details 附录：大白话、设计意图与关联

**大白话理解**

布光像在摄影棚打灯——AmbientLight 是「环境底光」（整个屋子均匀亮），DirectionalLight 是「太阳」（平行光、能投影），PointLight 是「灯泡」（向四面八方照），SpotLight 是「聚光灯」（锥形光束），RectAreaLight 是「柔光箱」（面光源）。阴影则是灯照不到的地方，要凑齐四个开关才会出现。

平行光的影子范围像**一块固定大小的方板**（正交相机），场景大了板子盖不住，要把 `left/right/top/bottom` 撑开。

聚光灯的影子范围像**手电筒的光锥**（透视相机），锥角多大由 `angle` 决定，没有"方板的四条边"可调——这就是它没有 left/right 的原因。

`bias` 和 `normalBias` 用来消除物体表面的条纹（shadow acne）。优先调 `normalBias`（从 0.02 开始），它比 bias 更不容易让影子「脱节」。

**为什么这么设计**

灯光的种类和参数决定了场景氛围，阴影配置则是最容易漏开关的地方。这篇把各类灯和阴影子对象集中列出，避免你为了「为什么没影子」翻遍整个文档。

**怎么用这篇**

按「一、常用灯光」挑灯，按阴影那节检查四个开关是否齐全——灯 castShadow、物体 castShadow、地面 receiveShadow、渲染器 shadowMap.enabled。

**被这些文档引用**

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [01 · 7 天学习路线图](</00-学习路径/01 · 7 天学习路线图>)
- [02 · API 速查总表](</00-学习路径/02 · API 速查总表>)
- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)
- [07 · 光照与阴影](</02-核心概念/07 · 光照与阴影>)
- [02 · 光照实验室](</11-交互实验室/02 · 光照实验室>)
- [案例 14 · 加载 GLTF 模型并播放动画](</12-更多实战案例/案例 14 · 加载 GLTF 模型并播放动画>)
- [案例 21 · 昼夜切换](</12-更多实战案例/案例 21 · 昼夜切换>)
- [案例 22 · 物理弹跳](</12-更多实战案例/案例 22 · 物理弹跳>)

**依据与校验**：Three.js r187 ｜ Light 文档：[官方文档](https://threejs.org/docs/pages/Light.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
