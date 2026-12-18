---
type: reference
description: Raycaster 的构造参数、属性、方法、intersection 结果字段与性能选项速查。
template: manual
---

# API 12 · Raycaster 与交互

> **查什么**：`Raycaster` 的构造参数、属性、方法、拾取结果字段与性能选项。官方 API 可对照：[Raycaster](https://threejs.org/docs/pages/Raycaster.html) · [Vector2](https://threejs.org/docs/pages/Vector2.html) · [Object3D](https://threejs.org/docs/pages/Object3D.html) · [Mesh](https://threejs.org/docs/pages/Mesh.html)（便于后续版本升级比对）。
>
> **什么时候看**：已经在写拾取，要查某个参数、返回值或性能选项 ｜ **什么时候跳过**：还没做过一次射线拾取——先看教程 [10 · 鼠标交互与射线拾取](</03-动画与交互/10 · 鼠标交互与射线拾取>)
> **知识链路**：[09 · 鼠标控制器](</03-动画与交互/09 · 鼠标控制器>) → **本篇 API 12 · Raycaster 与交互** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

**一句话理解**：`Raycaster` 像一支从相机（或枪口、手指）射出的激光笔。`intersectObject` 是瞄一个靶，`intersectObjects` 是一排靶一起打；`Layers` 是给靶子分组、只让激光认某一组；`near/far` 是激光的有效射程；`threshold` 是给细线和点套一根“粗管”好瞄准。

## 前置知识
- 理解鼠标事件与 3D 坐标是两套坐标系
- 会 `event.clientX / clientY` 取鼠标位置

## 常见误区
- 直接拿 clientX 当 3D 坐标——必须先转 NDC（除以宽高、减 1、取反 y）
- `intersectObjects` 忘传第二参 `true`——子对象不递归，嵌套模型点不中

## 读后自检
- 能完整写出「鼠标 → NDC → Raycaster → hits[0]」链路
- 知道 `recursive` / `layers` / `firstHitOnly` 三个开关各解决什么

## 下一站
- [鼠标交互与射线拾取](</03-动画与交互/10 · 鼠标交互与射线拾取>)——完整交互实战
- [交互与拾取专题](</15-核心专题/03 · 交互与拾取专题>)——横向汇总
## Raycaster（射线投射器） {#raycaster}

```js
new THREE.Raycaster(origin, direction, near, far)
```

### 构造参数

| 参数 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `origin` | `Vector3` | `(0,0,0)` | 射线起点 |
| `direction` | `Vector3` | `(0,0,-1)` | 方向（单位向量） |
| `near` | `number` | `0` | 最近检测距离 |
| `far` | `number` | `Infinity` | 最远检测距离 |

### 属性

| 属性 | 说明 |
|---|---|
| `ray` | `Ray` 对象，可读写的起点和方向 |
| `near` / `far` | 检测距离范围 |
| `layers` | `Layers`，只检测匹配层的物体 |
| `params` | 各类物体的检测参数（见下） |
| `camera` | 由 `setFromCamera` 设置的相机 |

### params 详细配置

```js
raycaster.params = {
  Mesh: {},
  Line: { threshold: 1 },
  LOD: {},
  Points: { threshold: 1 },
  Sprite: {}
};
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `Line.threshold` | `1` | 线的检测半径（世界单位），线太细需要调大 |
| `Points.threshold` | `1` | 点的检测半径 |

线和点是没有「粗细」的数学概念，射线很难正好命中；`threshold` 给它们一个虚拟的「碰撞半径」——调大一点更容易点中。

### 方法

| 方法 | 参数 | 说明 |
|---|---|---|
| `set(origin, direction)` | `Vector3, Vector3` | 设置起点和方向 |
| `setFromCamera(coords, camera)` | `Vector2, Camera` | 从屏幕坐标设置（coords 是 -1~1 的 NDC） |
| `intersectObject(object, recursive, optionalTarget)` | `Object3D, boolean, Array` | 检测单个物体 |
| `intersectObjects(objects, recursive, optionalTarget)` | `Array, boolean, Array` | 检测多个物体 |
| `setFromXRController(controller)` | `Object3D` | 从 XR 控制器设置（r187+） |

### 检测结果（intersection 对象）

| 属性 | 说明 |
|---|---|
| `distance` | 到交点的距离 |
| `point` | 交点世界坐标 `Vector3` |
| `object` | 被击中的物体 |
| `face` | 三角面 `{a,b,c,normal,materialIndex}` |
| `faceIndex` | 面的索引 |
| `uv` / `uv1` / `uv2` / `uv3` | 各套 UV 坐标 |
| `normal` | 插值后的法线 |
| `instanceId` | InstancedMesh 的实例索引 |
| `barycoord` | 重心坐标 |

结果按**距离从近到远**排序，`[0]` 是最近的。

```js
const hits = raycaster.intersectObjects(scene.children, true);
hits.forEach(hit => {
  console.log(hit.object.name, hit.distance, hit.point);
});
```

## 最小示例：鼠标坐标转 NDC

`pointermove` 给的 `clientX/clientY` 是像素坐标，不能直接传给 `setFromCamera`；必须转成 -1~1 的 NDC，Y 轴还要翻转。

```js
const mouse = new THREE.Vector2();
window.addEventListener('pointermove', e => {
  mouse.x =  (e.clientX / window.innerWidth)  * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
});

// 检测：NDC → setFromCamera → intersectObjects，顺序不能反
raycaster.setFromCamera(mouse, camera);
const hits = raycaster.intersectObjects(objects, false);
```

**一个高频误区**：直接拿 `clientX/clientY` 传给 `setFromCamera` 会拾取错位；必须按上面先换算并翻转 Y。另外 `intersectObjects` 的结果按距离由近到远排序，`hits[0]` 才是最近命中——别拿最后一个当点击目标。

## 高频坑（用前扫一眼）

| 症状 | 原因 / 解决 |
|---|---|
| 点不中、位置偏移 | 用了 `clientX / innerWidth` 而不是画布的 `getBoundingClientRect()`；画布不占满窗口或有偏移时会偏更多；Y 轴忘了翻转会上下颠倒 |
| 点到背面 / 选错物体 | `hits[0]` 才是最近的命中；背面是否命中取决于材质的 `side` |
| 子物体 / 模型内层点不到 | `intersectObjects(objects, true)` 第二参数 `recursive` 没传；只测单个物体用 `intersectObject` |
| 细线、粒子点不中 | `threshold` 默认 1（世界单位），线和点没有粗细；调大 `raycaster.params.Line.threshold` / `Points.threshold` |
| 鼠标一动就卡 | 别在 `pointermove` 里做射线检测（一秒可能上百次）；放进动画循环每帧一次，或点击时算一次 |

## 性能：物体多时用 BVH

物体很多时，逐三角检测很慢。用 `three-mesh-bvh` 库加速——BVH（包围体层次）就像书的目录，不用一页页翻，先定位到大概章节再细找；它先定位大致区域再细找，是数量级加速，还能保留精度。

```bash
npm install three-mesh-bvh
```

```js
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

geometry.computeBoundsTree(); // 建 BVH
```

::: details 附录：选型速查、其他交互与关联

**选型速查：需求 → 用哪个**

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 鼠标点击/悬停拾取场景物体 | `raycaster.setFromCamera(ndc, camera)` + `intersectObjects(scene.children, true)` | 别对每个物体分别调 `intersectObject`——多个目标时代码繁琐、性能更差 |
| 只让部分物体可被点中（忽略地面、只点 UI 层） | 给目标 `obj.layers.enable(1)`，再设 `raycaster.layers.set(1)` | 别检测完再 `filter` 结果——`Layers` 在检测阶段就排除，更快更准 |
| 排除太近/太远的命中（忽略贴脸特效、只看 100 米内） | 设 `raycaster.near = 0.5; raycaster.far = 100` | 别检测完再按 `hit.distance` 筛——提前限定范围省去无用计算 |
| 细线/粒子怎么点都点不中 | 调大 `raycaster.params.Line.threshold` / `Points.threshold`（默认 1，按世界单位） | 别去改线的几何体——线和点没有粗细，只有阈值能给「碰撞半径」 |
| 百万面模型拾取卡顿 | 装 `three-mesh-bvh`，`geometry.computeBoundsTree()` + 覆盖 `Mesh.prototype.raycast` | 别靠降面数硬扛——BVH 才是数量级加速，还能保留精度 |
| 角色贴地、测两点距离 | 从脚底 `raycaster.set(origin, new THREE.Vector3(0,-1,0))`，取 `hits[0].point` | 别用包围盒猜地面高度——遇到斜面、台阶会算错 |

**射线应用速查**

| 用途 | 做法 |
|---|---|
| 鼠标悬停高亮 | pointermove + intersectObject |
| 点击拾取 | click + intersectObjects |
| 角色贴地 | 从脚底向下发射线检测地面 |
| 射击命中 | 从枪口沿朝向发射线 |
| 测量距离 | 点两次取 point 算距离 |
| 拖拽物体 | DragControls 或手动更新位置 |

**PointerLockControls（第一人称）**

```js
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

const controls = new PointerLockControls(camera, document.body);
controls.lock();   // 锁定鼠标（需用户交互触发）
controls.unlock(); // 解锁

// 事件
controls.addEventListener('lock', ...);
controls.addEventListener('unlock', ...);

// 移动
controls.moveForward(distance);
controls.moveRight(distance);
```

| 属性 | 说明 |
|---|---|
| `isLocked` | 是否锁定 |
| `minPolarAngle` / `maxPolarAngle` | 上下视角限制 |
| `pointerSpeed` | 鼠标灵敏度 |

**为什么这么设计 / 怎么用这篇**

射线拾取是 3D 交互的地基，但坐标换算和递归设置是两大高频坑——用错 `clientX` 直接点不准，Group 不传 `recursive` 就捡不到子物体。

照上面「鼠标坐标转 NDC」把像素换算写对，再调 `setFromCamera` 和 `intersectObjects`；物体多到卡时再看 BVH 那节做加速。

**常见搭配**

- 鼠标事件先用 `Vector2` 转成 NDC（-1~1），再交给 `Raycaster.setFromCamera()`，拾取坐标才对。
- `Raycaster` 必须借相机的投影矩阵确定射线起点和方向，所以 `setFromCamera(ndc, camera)` 里的相机不能省。
- 射线要和物体求交：`intersectObjects(scene.children, true)` 的第二参数决定是否递归检查子物体。

<!-- backlinks -->
**被这些文档引用**：[01 · 7 天学习路线图](</00-学习路径/01 · 7 天学习路线图>) · [02 · API 速查总表](</00-学习路径/02 · API 速查总表>) · [04 · 术语表](</00-学习路径/04 · 术语表>) · [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>) · [09 · 鼠标控制器](</03-动画与交互/09 · 鼠标控制器>) · [API 14 · 控制器全参考](</06-API速查手册/API 14 · 控制器全参考>) · [04 · 射线拾取实验室](</11-交互实验室/04 · 射线拾取实验室>) · [案例 15 · 拖拽摆放物体](</12-更多实战案例/案例 15 · 拖拽摆放物体>) · [案例 17 · 布料模拟](</12-更多实战案例/案例 17 · 布料模拟>) · [案例 22 · 物理弹跳](</12-更多实战案例/案例 22 · 物理弹跳>)
<!-- /backlinks -->

**依据与校验**：Three.js r187 ｜ Raycaster 文档：[官方文档](https://threejs.org/docs/pages/Raycaster.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
