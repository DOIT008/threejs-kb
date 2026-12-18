---
type: reference
description: ArrowHelper、PlaneHelper、Sky、Water、Reflector 与宽线等辅助工具速查。
template: manual
---

# API 22 · 辅助器与场景增强

> **查什么**：ArrowHelper、PlaneHelper、Sky、Water、Reflector 与宽线等辅助工具速查。 官方 API 可对照：[ArrowHelper](https://threejs.org/docs/pages/ArrowHelper.html)、[PlaneHelper](https://threejs.org/docs/pages/PlaneHelper.html) · [Sky](https://threejs.org/docs/#examples/en/objects/Sky)、[Water](https://threejs.org/docs/#examples/en/objects/Water)、[Reflector](https://threejs.org/docs/#examples/en/objects/Reflector) · [Line2](https://threejs.org/docs/#examples/en/lines/Line2)（便于后续版本升级比对）。
>
> **什么时候看**：要加调试辅助器或天空、水面、镜面等现成场景增强时 ｜ **什么时候跳过**：还在搭基础场景——先从核心章节开始
> **知识链路**：[API 04 · 相机全参考](</06-API速查手册/API 04 · 相机全参考>) → **本篇 API 22 · 辅助器与场景增强** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 已理解调试图形需要可视化帮手
- 想加网格地面、坐标轴、包围盒辅助观察

## 常见误区
- Helper 忘了随对象销毁——`gridHelper` 等要手动 remove 并 dispose
- AxesHelper 长度固定——缩放场景后看不清，要用 `setSize` 或自定义

## 读后自检
- 能按调试需求选 Axes / Grid / Box3 /camera helpers
- 知道 Helper 不参与渲染输出，只进调试视图

## 下一站
- [第一个 3D 场景](</01-基础入门/03 · 第一个 3D 场景>)——Helper 的入门用法
- [核心概念 · 坐标与变换](</02-核心概念/06 · 坐标与变换>)——辅助器背后的场景结构
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
|---|---|---|
| 画一根箭头表示方向/法线/速度 | `ArrowHelper(dir, origin, length, color)` | 别用 `Line` + 手搓锥体——方向要自己算，易错 |
| 可视化一个 `Plane`（碰撞面/切割面） | `PlaneHelper(plane, size, color)` | 别用大 `PlaneGeometry` 半透明贴——不贴合 plane 的实际方程 |
| 真实天空、日出日落 | Addon `Sky` + 调 `sunPosition` | 别用纯色 `scene.background`——没有大气散射，不像天空 |
| 会反光/有波纹的水面 | Addon `Water` | 别用普通 `MeshStandardMaterial` 平面——没有动态法线反射 |
| 镜面反射（地面、墙面） | Addon `Reflector` | 别用 `envMap` 假反射——`Reflector` 是真实时反射 |
| 线要粗一点（>1px） | Addon `Line2` + `LineGeometry` + `LineMaterial` | 别用 `LineBasicMaterial.linewidth`——WebGL 下无效，恒 1px |

## 一、ArrowHelper（箭头辅助器）

可视化方向向量——法线、速度、力、坐标轴都常用。

```js
const dir = new THREE.Vector3(1, 2, 0).normalize(); // 方向必须归一化
const origin = new THREE.Vector3(0, 0, 0);
const arrow = new THREE.ArrowHelper(
  dir,       // 方向（单位向量）
  origin,    // 起点
  3,         // 长度
  0xffff00,  // 颜色
  0.4,       // 箭头头部长度（可选）
  0.2        // 箭头头部宽度（可选）
);
scene.add(arrow);

// 运行时改方向/长度
arrow.setDirection(newDir.normalize());
arrow.setLength(5, 0.5, 0.3);
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `dir` | `(0,0,1)` | 方向，**必须归一化** |
| `origin` | `(0,0,0)` | 起点 |
| `length` | `1` | 长度 |
| `color` | `0xffff00` | 颜色 |
| `headLength` | `length * 0.2` | 箭头头长 |
| `headWidth` | `headLength * 0.2` | 箭头头宽 |

::: warning 两个坑
1. **方向没归一化**：`dir` 传入非单位向量，箭头长度会不对（内部按向量模长缩放）。养成习惯先 `.normalize()`。
2. **它是 Object3D**：`ArrowHelper` 有 `position`/`line`/`cone` 子对象，改朝向用 `setDirection()`，别直接改 `rotation`（容易和内部 quaternion 打架）。
:::

## 二、PlaneHelper（平面辅助器）

把一个数学 `Plane` 画出来——调试碰撞面、切割面、反射面时很直观。

```js
const plane = new THREE.Plane(new THREE.Vector3(1, 1, 0).normalize(), 3);
const helper = new THREE.PlaneHelper(plane, 5, 0xffff00);
scene.add(helper);

// plane 变了，helper 不会自动跟着变，需手动同步
helper.updateMatrixWorld(true);
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `plane` | — | `Plane` 实例（法线 + 常数） |
| `size` | `1` | 正方形边长 |
| `hex` | `0xffff00` | 颜色 |

::: warning 注意
- `Plane` 的第二个参数是**有符号距离**（法线方向为正），画出来位置和你直觉可能相反——位置不对先检查法线方向。
- helper 只在创建时读一次 plane 数据，运行时改了 plane 要重建或自己同步，不会自动刷新。
:::

## 三、Sky（真实天空）

Addon，做大气散射天空——日出、日落、蓝天都靠它，比纯色背景真实得多。

```js
import { Sky } from 'three/addons/objects/Sky.js';

const sky = new Sky();
sky.scale.setScalar(10000); // 天空球要足够大
scene.add(sky);

const u = sky.material.uniforms;
u.turbidity.value = 10;        // 浑浊度（0-20，越大越朦胧）
u.rayleigh.value = 2;          // 瑞利散射（影响蓝色浓度）
u.mieCoefficient.value = 0.005;// 米氏散射（影响光晕）
u.mieDirectionalG.value = 0.8; // 太阳光晕方向性

// 设太阳位置并同步到场景灯光
const sun = new THREE.Vector3();
const phi = THREE.MathUtils.degToRad(90 - elevation); // elevation=太阳高度角
const theta = THREE.MathUtils.degToRad(azimuth);
sun.setFromSphericalCoords(1, phi, theta);
u.sunPosition.value.copy(sun);
```

::: warning 坑
- `scale` 必须大（官网示例 10000），小了天空球会包住相机导致看不到。
- `sunPosition` 变了要**同时**更新你的 `DirectionalLight.position`，否则天空和光照对不上。
- 颜色发灰/发白通常是没配 `renderer.toneMapping = ACESFilmicToneMapping` 和合适的 `toneMappingExposure`——Sky 依赖色调映射。
:::

## 四、Water（动态水面）

Addon，带法线扰动和反射的水面——案例 05「波浪海面」是手写版，这个是官网现成版。

```js
import { Water } from 'three/addons/objects/Water.js';

const waterGeo = new THREE.PlaneGeometry(10000, 10000);
const water = new Water(waterGeo, {
  textureWidth: 512,
  textureHeight: 512,
  waterNormals: new THREE.TextureLoader().load('waternormals.jpg', t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  }),
  sunDirection: new THREE.Vector3(),
  sunColor: 0xffffff,
  waterColor: 0x001e0f,
  distortionScale: 3.7,
  fog: scene.fog !== undefined
});
water.rotation.x = -Math.PI / 2; // 平面躺平
scene.add(water);

// 每帧流动
water.material.uniforms['time'].value += 1 / 60;
```

::: warning 坑
- **必须有法线贴图**（`waternormals.jpg`），官网示例自带，忘了加载水面是死的/全黑。
- `rotation.x = -Math.PI / 2` 别漏——不转就是竖着的墙。
- `fog` 参数要和场景一致，否则水面不受雾影响，远处很突兀。
- 性能：`textureWidth/Height` 别开太大（512 够用），反射是离屏渲染，很大会掉帧。
:::

## 五、Reflector（实时镜面反射）

Addon，把任意平面变成真实的镜子——镜面地板、反光墙。

```js
import { Reflector } from 'three/addons/objects/Reflector.js';

const mirror = new Reflector(new THREE.PlaneGeometry(10, 10), {
  clipBias: 0.003,
  textureWidth: window.innerWidth * window.devicePixelRatio,
  textureHeight: window.innerHeight * window.devicePixelRatio,
  color: 0x777777
});
mirror.rotation.x = -Math.PI / 2;
scene.add(mirror);
```

::: warning 坑
- 每个 `Reflector` 都要**额外渲染一遍场景**（离屏相机），放多个会成倍掉帧——能用一个大镜子就别用多个。
- `clipBias` 用来消除反射边缘的闪烁/伪影，出现接缝时微调它（0.001~0.01）。
- 反射纹理尺寸跟着 `devicePixelRatio` 走会很大，移动端建议降一半。
:::

## 六、Line2 / LineMaterial / LineGeometry（可调宽的线）

普通 `Line` 的线宽 `linewidth` 在 WebGL 下**基本无效**（恒 1px，这是 WebGL 规范限制）。要粗线必须用这三个 Addon 配套。

```js
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';

const positions = [0, 0, 0, 10, 0, 0, 10, 10, 0]; // x,y,z 依次排列
const geometry = new LineGeometry();
geometry.setPositions(positions);

const material = new LineMaterial({
  color: 0xffffff,
  linewidth: 5,          // 像素宽度（此时有效！）
  worldUnits: false      // false=屏幕像素，true=世界单位
});
material.resolution.set(window.innerWidth, window.innerHeight); // 关键！

const line = new Line2(geometry, material);
line.computeLineDistances(); // 虚线才需要，实线可省
scene.add(line);

// resize 时必须同步分辨率，否则线宽错乱
window.addEventListener('resize', () => {
  material.resolution.set(window.innerWidth, window.innerHeight);
});
```

| 类 | 作用 |
|---|---|
| `LineGeometry` | 存线段的位置/颜色，用 `setPositions()` 而非 `setAttribute` |
| `LineMaterial` | `linewidth`、`worldUnits`、`dashed` 等 |
| `Line2` | 单条折线（还有 `LineSegments2` 画离散线段） |

::: warning 三个必踩的坑
1. **忘记设 `material.resolution`**：不设线宽完全不对，且 resize 后要重设——这是最高频坑。
2. 用错了几何体：`LineGeometry` 要配 `Line2`，`LineSegmentsGeometry` 配 `LineSegments2`，混用不显示。
3. `linewidth` 在 `worldUnits: false`（默认）时是**屏幕像素**，改为 `true` 时是世界单位，两者视觉差很多，别混。
:::

## 常见坑速查

| 症状 | 原因 | 修法 |
|---|---|---|
| 箭头长度不对 | `dir` 没归一化 | `dir.normalize()` |
| 天空是纯色/发灰 | 没设太阳位置或没开色调映射 | 设 `sunPosition` + `ACESFilmicToneMapping` |
| 水面全黑/不动 | 缺法线贴图 / 没每帧加 `time` | 加载 `waterNormals` + 每帧 `time += δ` |
| 镜子很卡 | 多个 Reflector 或纹理太大 | 减少镜子数量、降纹理分辨率 |
| 粗线没变粗 | 用了普通 `LineBasicMaterial` / 没设 resolution | 换 `Line2` 三件套 + `material.resolution` |
| 辅助器留在场景里掉帧 | 调试完没删 | 生产构建时移除 helper，`scene.remove(helper)` |

**参考**：[API 18 · 调试工具](</06-API速查手册/API 18 · 渲染目标与调试>)（更多 Helper 与调试材质）、[官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)

::: details 附录：大白话、设计意图与关联

**大白话理解**

这篇收的是官网能查到、但前面 API 篇散着讲或没展开的几类工具：**辅助器**是「调试用的尺子」（画箭头、画平面边界），**场景增强**是「现成的天空/水面/镜子」（不用自己写 shader），**宽线**是「能调粗细的线」（普通 `Line` 的线宽在多数浏览器里恒为 1px，调不动）。都是"用的时候查一下就能省半天"的东西。

**为什么这么设计**

这些类大多来自官网的 `examples/jsm`（Addons），不是核心库——因为它们偏"具体效果"，不是人人都要用，放进核心会让库变大。但它们解决的是高频需求（天空、水、反射、宽线），所以官网单独列出来，本库也补成一篇让你不用翻官网英文文档。

**怎么用这篇**

按需求查上面的表，找到类后看下面对应小节的**最小可跑代码 + 坑**。辅助器类调试完记得 `scene.remove` 或只在开发时加，别留在生产场景里白占 draw call。

**被这些文档引用**

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [API 04 · 相机全参考](</06-API速查手册/API 04 · 相机全参考>)
- [API 09 · 光照与阴影全参考](</06-API速查手册/API 09 · 光照与阴影全参考>)

**依据与校验**：Three.js r187 ｜ ArrowHelper 文档：[官方文档](https://threejs.org/docs/pages/ArrowHelper.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
