---
type: reference
description: Mesh、Line、Points、Sprite、InstancedMesh、BatchedMesh、LOD 等可渲染物体速查。
template: manual
---

# API 15 · 物体类型全参考

> **查什么**：Mesh、Line、Points、Sprite、InstancedMesh、BatchedMesh、LOD 等可渲染物体速查。 官方 API 可对照：[Mesh](https://threejs.org/docs/pages/Mesh.html) · [Points](https://threejs.org/docs/pages/Points.html) · [Line](https://threejs.org/docs/pages/Line.html) · [LineSegments](https://threejs.org/docs/pages/LineSegments.html) · [LineLoop](https://threejs.org/docs/pages/LineLoop.html) · [Sprite](https://threejs.org/docs/pages/Sprite.html) · [InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) · [SkinnedMesh](https://threejs.org/docs/pages/SkinnedMesh.html) · [BatchedMesh](https://threejs.org/docs/pages/BatchedMesh.html) · [Bone](https://threejs.org/docs/pages/Bone.html) · [LOD](https://threejs.org/docs/pages/LOD.html)（便于后续版本升级比对）。
>
> **什么时候看**：在 Mesh / Line / Points / Sprite / InstancedMesh 等物体类型间选型时 ｜ **什么时候跳过**：还没建过 Mesh——先看 [05 · 几何体与材质](</02-核心概念/05 · 几何体与材质>)
> **知识链路**：[API 06 · 几何体全参考](</06-API速查手册/API 06 · 几何体全参考>) → **本篇 API 15 · 物体类型全参考** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 已理解 Mesh / Line / Points 三种渲染原语
- 想知道 Sprite / Line2 / 骨骼等扩展类型

## 常见误区
- LineBasicMaterial 的线宽在多数平台无效——要粗线得用 Line2 + LineMaterial
- Sprite 用了贴图却没设 `sizeAttenuation`——近大远小行为不符合预期

## 读后自检
- 能按「面片 / 线 / 点 / 公告板」需求选渲染原语
- 知道 Skeleton / SkinnedMesh 的 attach 与骨骼绑定流程

## 下一站
- [几何体全参考](</06-API速查手册/API 06 · 几何体全参考>)——Mesh 的几何来源
- [加载外部模型](</04-进阶特性/12 · 加载外部模型>)——SkinnedMesh 的资产来源
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 显示常规实心模型（Box/Sphere/GLTF） | `Mesh(geometry, material)` | 别用 `Points`——它只把顶点画成点，根本没有面 |
| 画网格线、轨迹、坐标轴线 | `Line` / `LineSegments` / `LineLoop`（虚线材质要先 `computeLineDistances()`） | 别用 `Mesh` 拼细长圆柱——线段更省，线宽交给材质控制 |
| 星星、雨滴、粒子系统 | `Points` + `PointsMaterial`（`size`、`sizeAttenuation`） | 别用一堆 `Sprite`——上千个 sprite 就是上千个 draw call |
| 永远朝向相机的标签/图标/火焰 | `Sprite(material)`，`center` 可调对齐点 | 别用 `Mesh` + 每帧 `lookAt(camera)`——sprite 自动面向相机，更省事 |
| 大量相同物体（1 万棵树、草） | `InstancedMesh(geometry, material, count)` + `setMatrixAt`，改完设 `instanceMatrix.needsUpdate = true` | 别建一万个 `Mesh`——draw call 爆炸，帧率直接崩 |
| 大量不同几何体/材质（城市里各种楼） | `BatchedMesh(maxInstanceCount, maxVertexCount, maxIndexCount, material)`，`addGeometry` + `addInstance` | 别用 `InstancedMesh`——它只能渲染同一种几何体+材质 |

::: warning 一个高频误区
改完 `InstancedMesh` 的 `setMatrixAt()` / `setColorAt()` 后，必须设 `instanced.instanceMatrix.needsUpdate = true`（颜色则 `instanceColor.needsUpdate = true`），否则 GPU 不知道数据变了，实例纹丝不动。另一个坑：实例矩阵要用 `dummy.updateMatrix()` 生成再 `setMatrixAt(i, dummy.matrix)`——直接改 `mesh.position` 不会自动同步到实例矩阵上。
:::

## 一、Mesh（网格）

```js
new THREE.Mesh(geometry, material)
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `geometry` | `BufferGeometry` | 几何体 |
| `material` | `Material` | 材质（可以是数组，配合 geometry.groups） |

### 属性

| 属性 | 说明 |
|---|---|
| `geometry` | 几何体 |
| `material` | 材质或材质数组 |
| `isMesh` | `true` |

继承 Object3D 的所有属性（position/rotation/scale/visible/castShadow 等）。

### 方法

| 方法 | 说明 |
|---|---|
| `raycast(raycaster, intersects)` | 射线检测（内部用） |

## 二、Line / LineSegments / LineLoop

```js
new THREE.Line(geometry, material)
new THREE.LineSegments(geometry, material)
new THREE.LineLoop(geometry, material)
```

| 类 | 说明 |
|---|---|
| `Line` | 把顶点依次连成一条线 |
| `LineSegments` | 每两个顶点连一条独立线段 |
| `LineLoop` | 首尾相连的闭合线 |

| 方法 | 说明 |
|---|---|
| `computeLineDistances()` | 计算线距离（虚线材质必须调用） |

```js
const geo = new THREE.BufferGeometry().setFromPoints([
  new THREE.Vector3(0,0,0),
  new THREE.Vector3(1,2,0),
  new THREE.Vector3(2,0,0)
]);
const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xff0000 }));
line.computeLineDistances(); // 用 LineDashedMaterial 时
```

## 三、Points（点/粒子）

```js
new THREE.Points(geometry, material)
```

几何体的**每个顶点渲染成一个点**，材质用 `PointsMaterial`。星空、粒子、点云都用它——一个 draw call 画几万个点，比几万个 Mesh 快得多。

### 构造

| 参数 | 说明 |
|---|---|
| `geometry` | 顶点几何体，通常用 `BufferGeometry` + `position` attribute |
| `material` | `PointsMaterial`（必配，默认是白色小方块） |

### 最小例子

```js
const positions = new Float32Array([ 0,0,0,  1,2,3,  -2,1,0 ]); // 三个点
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
const pts = new THREE.Points(geo, new THREE.PointsMaterial({
  color: 0xffffff, size: 0.1, sizeAttenuation: true,
  map: circleTexture, transparent: true, depthWrite: false
}));
scene.add(pts);
```

### 常用属性与方法

同 `Mesh`，有 `position` / `rotation` / `scale` / `visible` / `material` / `geometry` / `frustumCulled` 等。特殊的是：

| 项 | 说明 |
|---|---|
| `geometry.attributes.position` | 直接改顶点数据后要设 `needsUpdate = true` |
| `raycast` | 拾取用，需设 `raycaster.params.Points.threshold` 才点得中（默认是 1，太大容易误选） |

::: tip 关键参数在材质上
`PointsMaterial.size` 决定点大小、`sizeAttenuation` 决定远小近大、`map` 贴图把方块变成圆点。详细参数见 [API 08 · PointsMaterial](</06-API速查手册/API 08 · PBR 与特殊材质>)。
:::

::: warning 两个坑
1. **默认点是方块**：要有圆形/发光粒子，必须给 `map` 一张圆形渐变贴图并开 `transparent`。
2. **改顶点要标记更新**：动态更新粒子位置后设 `geometry.attributes.position.needsUpdate = true`，否则画面不变。
:::

## 四、Sprite（精灵）

```js
new THREE.Sprite(material)
```

永远面向相机的平面，做标签、图标、火焰。

| 属性 | 默认值 | 说明 |
|---|---|---|
| `material` | `SpriteMaterial` | 材质 |
| `center` | `(0.5,0.5)` | 对齐中心点 |

## 五、InstancedMesh（实例化网格）

一次 draw call 渲染大量相同物体。

```js
new THREE.InstancedMesh(geometry, material, count)
```

| 参数 | 说明 |
|---|---|
| `count` | 实例数量 |

### 属性

| 属性 | 说明 |
|---|---|
| `count` | 实际渲染的实例数（可动态改，<= 初始 count） |
| `instanceMatrix` | `InstancedBufferAttribute`，所有实例的变换矩阵 |
| `instanceColor` | `InstancedBufferAttribute \| null`，所有实例的颜色 |
| `morphTexture` | morph 目标纹理 |

### 方法

| 方法 | 说明 |
|---|---|
| `setMatrixAt(index, matrix)` | 设置第 i 个实例的变换 |
| `getMatrixAt(index, matrix)` | 读取变换 |
| `setColorAt(index, color)` | 设置第 i 个实例的颜色 |
| `getColorAt(index, color)` | 读取颜色 |
| `setMorphAt(index, mesh)` | 设置 morph |
| `computeBoundingBox()` / `computeBoundingSphere()` | 计算包围体 |
| `dispose()` | 释放 |

```js
const dummy = new THREE.Object3D();
for (let i = 0; i < count; i++) {
  dummy.position.set(/* ... */);
  dummy.updateMatrix();
  instanced.setMatrixAt(i, dummy.matrix);
}
instanced.instanceMatrix.needsUpdate = true; // 关键！
```

::: warning 注意
改完 `instanceMatrix` 或 `instanceColor` 必须设 `needsUpdate = true`，否则 GPU 不知道数据变了。
:::

## 六、BatchedMesh（批处理网格，r165+）

比 InstancedMesh 更灵活——可以在一个 draw call 里渲染**不同几何体、不同材质**的物体。

```js
new THREE.BatchedMesh(maxInstanceCount, maxVertexCount, maxIndexCount, material)
```

| 方法 | 说明 |
|---|---|
| `addGeometry(geometry, reservedVertexCount, reservedIndexCount)` | 添加几何体，返回 geometryId |
| `addInstance(geometryId)` | 添加实例，返回 instanceId |
| `setMatrixAt(instanceId, matrix)` | 设置变换 |
| `setColorAt(instanceId, color)` | 设置颜色 |
| `setVisibleAt(instanceId, visible)` | 单独控制可见性 |
| `deleteInstance(instanceId)` | 删除实例 |

适合需要大量不同模型的场景（比如一座城市里各种建筑）。

## 七、LOD（细节层级）

```js
const lod = new THREE.LOD();
```

| 属性/方法 | 说明 |
|---|---|
| `levels` | 层级数组 |
| `autoUpdate` | 是否自动切换（默认 true） |
| `addLevel(object, distance, hysteresis)` | 添加层级：距离 >= distance 时显示 |
| `getCurrentLevel()` | 当前层级索引 |
| `getObjectForDistance(distance)` | 指定距离用哪个物体 |
| `raycast()` | 只对当前层级检测 |

```js
lod.addLevel(highMesh, 0);
lod.addLevel(midMesh, 20);
lod.addLevel(lowMesh, 50);
scene.add(lod);
```

## 八、SkinnedMesh / Bone（骨骼动画）

```js
const skeleton = new THREE.Skeleton(bones);
const mesh = new THREE.SkinnedMesh(geometry, material);
mesh.bind(skeleton);
```

| SkinnedMesh 属性/方法 | 说明 |
|---|---|
| `skeleton` | 骨骼系统 |
| `bindMode` | `'attached'` / `'detached'` |
| `bind(skeleton, bindMatrix)` | 绑定 |
| `normalizeSkinWeights()` | 归一化蒙皮权重 |
| `applyBoneTransform(index, target)` | 骨骼变换（r187 的名字，注意不是 boneTransform） |

一般不需要手写——GLTFLoader 会自动创建。

## 九、Group / Object3D

见前面章节。

## 十、物体类型判断速查

| 判断属性 | 物体类型 |
|---|---|
| `isMesh` | Mesh / SkinnedMesh / InstancedMesh |
| `isInstancedMesh` | InstancedMesh |
| `isBatchedMesh` | BatchedMesh |
| `isLine` / `isLineSegments` / `isLineLoop` | 线 |
| `isPoints` | 粒子 |
| `isSprite` | 精灵 |
| `isLOD` | LOD |
| `isBone` | 骨骼 |
| `isSkinnedMesh` | 蒙皮网格 |
| `isLight` / `isCamera` / `isScene` | 灯 / 相机 / 场景 |

::: details 附录：大白话、设计意图与关联

**大白话理解**

挑物体类型像「画画选工具」：`Mesh` 是实心模型（立方体、人物），`Line` 是铅笔画的线（网格、轨迹），`Points` 是撒出去的星星点（粒子），`Sprite` 是永远正对你的便利贴（标签、火焰）。`InstancedMesh` 像印章——一次盖出成千上万个一模一样的（草、树）；`BatchedMesh` 是高级印章——一次能盖不同图案（一座城的各种建筑）。

**为什么这么设计**

除了最常见的 Mesh，Three.js 还有 Points、Line、Sprite、InstancedMesh 等不同物体类型，各自对应不同渲染方式。知道有哪些、各自适合什么，才能选对工具。

**怎么用这篇**

按需求查表：普通模型用 Mesh，大量相同物体用 InstancedMesh，粒子用 Points，始终面向相机的标签用 Sprite。骨骼和 LOD 是进阶功能，按需深入。

**常见搭配**

- 用一个临时 `Object3D` 当 dummy 算变换矩阵，再 `setMatrixAt(i, dummy.matrix)`，比直接写矩阵直观得多。
- 每个实例的位姿都存进 `InstancedMesh.instanceMatrix`，改完必须设 `needsUpdate = true`。
- `Box3.setFromObject(object)` 会自动遍历子物体算包围盒，做碰撞/相机聚焦时很好用。

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [02 · API 速查总表](</00-学习路径/02 · API 速查总表>)
- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)
- [API 06 · 几何体全参考](</06-API速查手册/API 06 · 几何体全参考>)
- [API 11 · 数学工具类全参考](</06-API速查手册/API 11 · 数学工具类全参考>)
- [06 · 粒子系统实验室](</11-交互实验室/06 · 粒子系统实验室>)
- [案例 15 · 拖拽摆放物体](</12-更多实战案例/案例 15 · 拖拽摆放物体>)
- [案例 18 · 分形粒子树](</12-更多实战案例/案例 18 · 分形粒子树>)
- [案例 19 · 音频可视化](</12-更多实战案例/案例 19 · 音频可视化>)
- [案例 21 · 昼夜切换](</12-更多实战案例/案例 21 · 昼夜切换>)
- [案例 22 · 物理弹跳](</12-更多实战案例/案例 22 · 物理弹跳>)

**依据与校验**：Three.js r187 ｜ Mesh 文档：[官方文档](https://threejs.org/docs/pages/Mesh.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
