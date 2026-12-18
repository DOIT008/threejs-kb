---
type: reference
description: OrbitControls、MapControls、FlyControls、PointerLockControls、TransformControls 等控制器速查。
template: manual
---

# API 14 · 控制器全参考

> **查什么**：OrbitControls、MapControls、FlyControls、PointerLockControls、TransformControls 等控制器速查。 官方 API 可对照：[OrbitControls](https://threejs.org/docs/pages/OrbitControls.html) · [MapControls](https://threejs.org/docs/pages/MapControls.html) · [TrackballControls](https://threejs.org/docs/pages/TrackballControls.html) · [FlyControls](https://threejs.org/docs/pages/FlyControls.html) · [PointerLockControls](https://threejs.org/docs/pages/PointerLockControls.html) · [TransformControls](https://threejs.org/docs/pages/TransformControls.html) · [DragControls](https://threejs.org/docs/pages/DragControls.html)（便于后续版本升级比对）。
>
> **什么时候看**：选 Orbit / Fly / PointerLock / Transform 控制器或查参数时 ｜ **什么时候跳过**：还没加过鼠标控制——先看 [09 · 鼠标控制器](</03-动画与交互/09 · 鼠标控制器>)
> **知识链路**：[API 01 · 全局约定与常量](</06-API速查手册/API 01 · 全局约定与常量>) → **本篇 API 14 · 控制器全参考** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

所有控制器都在 `three/addons/controls/` 下。

## 前置知识
- 已理解相机靠 position + lookAt 摆位
- 想让用户拖拽旋转视角或漫游

## 常见误区
- 多个控制器同时 attach 同一 DOM——事件抢注，OrbitControls 与 PointerLock 互斥
- `controls.target` 忘了随场景更新——相机围着旧点转，新模型「没反应」

## 读后自检
- 能按需求选 Orbit / Fly / FirstPerson / Trackball 等控制器
- 知道 `enableDamping` 要每帧 `controls.update()` 才生效

## 下一站
- [鼠标交互与射线拾取](</03-动画与交互/10 · 鼠标交互与射线拾取>)——控制器与拾取共存
- [交互与拾取专题](</15-核心专题/03 · 交互与拾取专题>)——决策表
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 产品展示、模型查看，绕物体转 | `OrbitControls`，`target` 设为物体中心，`enableDamping = true` 时每帧 `update()` | 别用 `MapControls`——它默认左键平移、右键旋转，手感相反 |
| 看地图/平面图，要拖动平移 | `MapControls`（继承 OrbitControls，左键 PAN、右键 ROTATE） | 别用默认键位的 `OrbitControls`——看地图时左键旋转很别扭 |
| 第一人称游戏，鼠标看向+WASD 走 | `PointerLockControls`，`controls.lock()` 后用 `moveForward/moveRight` | 别用 `FirstPersonControls`——它较老，鼠标会移出窗口 |
| 自由飞行漫游、可翻滚 | `FlyControls`，`update(delta)` + `movementSpeed`/`rollSpeed` | 别用 `OrbitControls`——它始终盯住一个 target，没法自由飞 |
| 3D 编辑器，用 xyz 手柄改位置/旋转/缩放 | `TransformControls`：`transform.attach(mesh)`，并 `scene.add(transform.getHelper())` | 别用 `DragControls`——它只能整体拖，没有轴向和旋转/缩放手柄 |
| 直接抓着物体拖走（不显示手柄） | `DragControls`（内部基于 Raycaster） | 别用 `TransformControls`——它有可见手柄，不是"直接拖" |

::: warning 一个高频误区
加了 `TransformControls` 后拖手柄，轨道相机常会跟着一起转。要监听 `dragging-changed` 在拖拽时关掉 orbit：`transform.addEventListener('dragging-changed', e => { orbit.enabled = !e.value; })`。另外 r169+ 必须 `scene.add(transform.getHelper())`，直接 `scene.add(transform)` 会报错；开了 `enableDamping` 却忘了每帧 `controls.update()`，相机也会卡住不动。
:::

## 一、OrbitControls（轨道控制器）

```js
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const controls = new OrbitControls(camera, domElement);
```

### 构造参数

| 参数 | 说明 |
|---|---|
| `object` | 要控制的相机 |
| `domElement` | 监听事件的元素，默认 `document.body` |

### 属性（完整）

**状态**

| 属性 | 默认值 | 说明 |
|---|---|---|
| `enabled` | `true` | 总开关 |
| `target` | `(0,0,0)` | 围绕的点（`Vector3`）；**改变旋转中心就是改它**，见 [改变旋转中心](#orbit-target) |
| `object` | — | 被控制的相机 |
| `domElement` | — | 事件元素 |
| `state` | — | 当前状态（只读） |

**阻尼（惯性）**

| 属性 | 默认值 | 说明 |
|---|---|---|
| `enableDamping` | `false` | 启用惯性（手感更好） |
| `dampingFactor` | `0.05` | 阻尼系数，越小越顺滑 |

::: warning 注意
启用 `enableDamping` 后，**必须每帧调用 `controls.update()`**，否则阻尼效果失效甚至相机不动。
:::

**旋转**

| 属性 | 默认值 | 说明 |
|---|---|---|
| `enableRotate` | `true` | 允许旋转 |
| `rotateSpeed` | `1` | 旋转速度 |
| `autoRotate` | `false` | 自动旋转 |
| `autoRotateSpeed` | `2` | 自动旋转速度 |
| `minPolarAngle` | `0` | 最小极角（弧度，0=正上方） |
| `maxPolarAngle` | `π` | 最大极角（π=正下方） |
| `minAzimuthAngle` | `-Infinity` | 最小方位角 |
| `maxAzimuthAngle` | `Infinity` | 最大方位角 |

**缩放**

| 属性 | 默认值 | 说明 |
|---|---|---|
| `enableZoom` | `true` | 允许缩放 |
| `zoomSpeed` | `1` | 缩放速度 |
| `minDistance` | `0` | 最近距离（透视相机） |
| `maxDistance` | `Infinity` | 最远距离 |
| `minZoom` | `0` | 最小 zoom（正交相机） |
| `maxZoom` | `Infinity` | 最大 zoom |

**平移**

| 属性 | 默认值 | 说明 |
|---|---|---|
| `enablePan` | `true` | 允许平移 |
| `panSpeed` | `1` | 平移速度 |
| `screenSpacePanning` | `true` | 屏幕空间平移（false=沿世界 Y 轴） |
| `keyPanSpeed` | `7` | 键盘平移速度 |
| `maxTargetRadius` | `Infinity` | target 离原点的最大距离 |

**鼠标按键映射**

| 属性 | 默认值 | 说明 |
|---|---|---|
| `mouseButtons.LEFT` | `ROTATE` | 左键行为 |
| `mouseButtons.MIDDLE` | `DOLLY` | 中键行为 |
| `mouseButtons.RIGHT` | `PAN` | 右键行为 |

可选值：`THREE.MOUSE.ROTATE` / `DOLLY` / `PAN`

**触摸映射**

| 属性 | 默认值 | 说明 |
|---|---|---|
| `touches.ONE` | `ROTATE` | 单指 |
| `touches.TWO` | `DOLLY_PAN` | 双指 |

可选值：`TOUCH.ROTATE` / `PAN` / `DOLLY_PAN` / `DOLLY_ROTATE`

### 改变旋转中心（target） {#orbit-target}

OrbitControls **没有** `setTarget()` 方法。旋转中心就是 `target` 这个 `Vector3` 属性——改它的值，再调一次 `controls.update()` 让控制器重算内部球坐标。

它也常被称为**焦点（focus）**、**轴心**，或者「把相机定位到模型 / 让模型居中」——说的都是改 `target`，不是改相机位置。

```js
controls.target.set(0, 1.5, 0); // 直接给坐标
controls.update();             // 关键：不调这行，下次 update 会把相机拉回旧中心
```

**从模型自动取中心**（模型不在原点时最稳）：

```js
const box = new THREE.Box3().setFromObject(model);
const center = box.getCenter(new THREE.Vector3());
controls.target.copy(center);
camera.position.copy(center).add(new THREE.Vector3(5, 3, 8)); // 相机相对中心摆位
controls.update();
```

**平滑聚焦**（点击设备后把中心移过去）：

```js
const goal = box.getCenter(new THREE.Vector3());
renderer.setAnimationLoop(() => {
  controls.target.lerp(goal, 0.08); // 每帧靠近一点
  controls.update();
  renderer.render(scene, camera);
});
```

| 现象 | 原因 | 处理 |
|---|---|---|
| 找不到 `setTarget()` | 它没有这个方法，只有 `target` 属性 | 用 `target.set()` / `copy()` / `lerp()` |
| 改完 target 没反应 | 没调 `update()`，或开了阻尼却没每帧 `update()` | 改完立即 `update()`；开阻尼则放进动画循环 |
| 只改 `camera.position` 后视角被拉回 | 控制器内部记的是以 target 为中心的球坐标 | 同时改 `target` 和 `camera.position`，再 `update()` |
| 平移后旋转中心变了 | 右键平移（PAN）本来就会同时移动相机和 target | 想锁住中心就 `controls.enablePan = false` |
| 重置后 target 回到旧值 | `reset()` 恢复的是 `saveState()` 时的值 | 改完中心后重新 `saveState()` |
| target 被限制住 | `maxTargetRadius` 限制了离原点的距离 | 调大或设为 `Infinity` |

MapControls 继承 OrbitControls，`target` 用法完全相同。交互讲解见 [09 · 鼠标控制器](</03-动画与交互/09 · 鼠标控制器>)，实战中的点击聚焦见 [04 · 点击设备查看详情](</10-数字孪生与数字工厂/04 · 点击设备查看详情>)。

### 方法

| 方法 | 说明 |
|---|---|
| `update()` | 更新控制器（用阻尼时必须每帧调用） |
| `listenToKeyEvents(domElement)` | 监听键盘事件（方向键平移） |
| `stopListenToKeyEvents()` | 停止键盘监听 |
| `saveState()` | 保存当前状态 |
| `reset()` | 重置到保存的状态 |
| `dispose()` | 移除所有事件监听 |
| `getDistance()` / `getPolarAngle()` / `getAzimuthalAngle()` | 获取当前状态 |
| `connect(domElement)` / `disconnect()` | 连接/断开 DOM |

### 事件

| 事件 | 触发时机 |
|---|---|
| `'change'` | 相机变化时 |
| `'start'` | 用户开始交互 |
| `'end'` | 用户结束交互 |

```js
controls.addEventListener('change', () => renderer.render(scene, camera));
```

## 二、MapControls（地图控制器）

继承 OrbitControls，专为「俯视地图/平面图」调好默认按键——适合看地图、CAD、沙盘这类场景。属性方法完全相同，只是默认值不同。

```js
import { MapControls } from 'three/addons/controls/MapControls.js';
const controls = new MapControls(camera, renderer.domElement);
```

| 属性 | OrbitControls 默认 | MapControls 默认 | 说明 |
|---|---|---|---|
| `mouseButtons.LEFT` | `ROTATE` | `PAN` | 左键变成平移（拖地图） |
| `mouseButtons.MIDDLE` | `DOLLY` | `DOLLY` | 中键缩放 |
| `mouseButtons.RIGHT` | `PAN` | `ROTATE` | 右键变成旋转 |
| `touches.ONE` | `ROTATE` | `PAN` | 单指平移 |
| `touches.TWO` | `DOLLY_PAN` | `DOLLY_ROTATE` | 双指缩放+旋转 |
| `screenSpacePanning` | `true` | `false` | 默认贴着地面平移（地图不飘） |

::: tip 用哪个
看 3D 模型绕着转 → OrbitControls；看平面图拖动平移 → MapControls。想改回某颗键的功能，直接 `controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE`。
:::

## 三、FlyControls（飞行控制器）

像开飞机——WASD 前后左右，鼠标转向。

| 属性 | 默认值 | 说明 |
|---|---|---|
| `movementSpeed` | `1` | 移动速度 |
| `rollSpeed` | `0.005` | 翻滚速度 |
| `dragToLook` | `false` | 是否按住拖拽才转向 |
| `autoForward` | `false` | 自动前进 |

| 方法 | 说明 |
|---|---|
| `update(deltaTime)` | 每帧更新（需要传 delta） |
| `dispose()` | 清理 |

## 四、PointerLockControls（第一人称）

第一人称鼠标视角：点击锁定鼠标后，移动鼠标原地转头，常配合 WASD 移动。和 OrbitControls 的「绕物体转」完全不同——它是「人在场景里」。

```js
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
const controls = new PointerLockControls(camera, document.body);

document.body.addEventListener('click', () => controls.lock()); // 必须用户交互触发
controls.addEventListener('lock', () => console.log('已锁定'));
controls.addEventListener('unlock', () => console.log('已解锁'));

// 每帧根据按键移动（示例：前进）
if (controls.isLocked && keys.w) controls.moveForward(speed * dt);
```

| 方法 | 说明 |
|---|---|
| `lock()` / `unlock()` | 锁定/释放鼠标（**必须由用户点击触发**，浏览器策略） |
| `moveForward(distance)` / `moveRight(distance)` | 沿视线方向平移（保持在水平面） |
| `getObject()` | 返回被控制的相机（旧版 API） |
| `dispose()` | 清理事件监听 |

| 属性 | 说明 |
|---|---|
| `isLocked` | 当前是否锁定鼠标 |
| `minPolarAngle` / `maxPolarAngle` | 俯仰角限制（避免翻过头） |
| `pointerSpeed` | 鼠标灵敏度 |

::: warning 两个常见坑
1. `lock()` 必须在用户手势（点击）里调用，页面加载时直接调会被浏览器拒绝。
2. 它只管转头，**不管移动**——WASD 平移要自己监听键盘调 `moveForward()`/`moveRight()`，或配合碰撞检测。

完整示例见 [API 12 · Raycaster 与交互](</06-API速查手册/API 12 · Raycaster 与交互>)。
:::

## 五、TransformControls（变换工具）

编辑器风格的 xyz 轴操作手柄。

```js
import { TransformControls } from 'three/addons/controls/TransformControls.js';
const transform = new TransformControls(camera, renderer.domElement);
transform.attach(mesh);
scene.add(transform.getHelper()); // r169+ 需要用 getHelper()
```

| 属性/方法 | 说明 |
|---|---|
| `mode` | `'translate'` / `'rotate'` / `'scale'` |
| `space` | `'world'` / `'local'` |
| `size` | 手柄大小 |
| `translationSnap` / `rotationSnap` / `scaleSnap` | 吸附步长 |
| `showX` / `showY` / `showZ` | 显示哪些轴 |
| `attach(object)` / `detach()` | 附加/分离物体 |
| `getHelper()` | 获取要加入场景的辅助对象 |
| `axis` | 当前选中的轴 |
| `dragging` | 是否正在拖拽 |

```js
// 拖拽物体时禁用轨道控制，避免冲突
transform.addEventListener('dragging-changed', e => {
  orbit.enabled = !e.value;
});
```

## 六、其他控制器

这几个都在 `three/addons/controls/` 下，按需选用。

| 控制器 | 说明 | 典型场景 |
|---|---|---|
| `DragControls` | 基于 Raycaster 直接拖动物体，拖的是物体本身不是相机 | 编辑器里挪动物体 |
| `TrackballControls` | 轨迹球，**没有极角限制**，可以任意翻滚 | 需要翻转到模型背面 |
| `ArcballControls` | 弧球控制，带惯性、焦点缩放、触控手势 | 科学可视化、分子模型 |
| `FirstPersonControls` | 老式第一人称：鼠标看 + 键盘走，鼠标不锁定 | 简单的漫游（体验不如 PointerLock） |
| `DeviceOrientationControls` | 手机陀螺仪控制，转手机看场景 | 手机 AR/全景 |

### DragControls 用法

```js
import { DragControls } from 'three/addons/controls/DragControls.js';
const drag = new DragControls(objects, camera, renderer.domElement);
drag.addEventListener('dragstart', () => orbit.enabled = false); // 拖拽时禁轨道
drag.addEventListener('dragend',   () => orbit.enabled = true);
```

::: warning 控制器冲突
多个控制器同时监听同一个 DOM 元素会「抢事件」——拖拽物体时相机跟着转。解决办法：一个动作开始时禁用另一个（`orbit.enabled = false`），结束后恢复。TransformControls 和 OrbitControls 的配合也是这个套路。
:::

## 七、控制器选择速查

| 需求 | 控制器 |
|---|---|
| 产品展示、模型查看 | OrbitControls |
| 地图/平面图 | MapControls |
| 第一人称游戏 | PointerLockControls |
| 自由飞行漫游 | FlyControls |
| 3D 编辑器 | TransformControls + OrbitControls |
| 拖动物体 | DragControls |
| 分子/科学可视化 | ArcballControls |

::: details 附录：大白话、设计意图与关联

**大白话理解**

选控制器像选「相机怎么架」：`OrbitControls` 是把相机架在云台上绕一个点转（产品展示）；`MapControls` 是同一套云台但对调左右键，专门看地图；`PointerLockControls` 是戴上头显把鼠标锁死，第一人称走路；`FlyControls` 是开飞机自由飞。而 `TransformControls` 不动相机，是伸手去拖场景里的物体（编辑器手柄）。

**为什么这么设计**

控制器把鼠标/触摸输入翻译成相机运动。OrbitControls 覆盖 80% 的场景，但做地图、飞行、拖拽物体时各有专用控制器，选错交互会很别扭。

**怎么用这篇**

默认用 OrbitControls，需要平移地图换成 MapControls，做漫游用 PointerLockControls。同时启用多个控制器时注意用 enabled 互斥，别让它们抢事件。

**常见搭配**

- `OrbitControls` 要绑在 `renderer.domElement` 上才能收到鼠标/触摸事件，绑错元素就拖不动。
- 控制器改的是相机位置，构造时必须同时传 `camera` 和 `domElement`。
- `TransformControls.attach(object)` 才能把它挂到目标物体上； detach 后控件立即失效。

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [01 · 7 天学习路线图](</00-学习路径/01 · 7 天学习路线图>)
- [02 · API 速查总表](</00-学习路径/02 · API 速查总表>)
- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)
- [API 01 · 全局约定与常量](</06-API速查手册/API 01 · 全局约定与常量>)
- [案例 14 · 加载 GLTF 模型并播放动画](</12-更多实战案例/案例 14 · 加载 GLTF 模型并播放动画>)
- [案例 15 · 拖拽摆放物体](</12-更多实战案例/案例 15 · 拖拽摆放物体>)
- [案例 16 · 第一人称漫游](</12-更多实战案例/案例 16 · 第一人称漫游>)
- [案例 17 · 布料模拟](</12-更多实战案例/案例 17 · 布料模拟>)
- [案例 18 · 分形粒子树](</12-更多实战案例/案例 18 · 分形粒子树>)
- [案例 19 · 音频可视化](</12-更多实战案例/案例 19 · 音频可视化>)
- [案例 21 · 昼夜切换](</12-更多实战案例/案例 21 · 昼夜切换>)
- [案例 22 · 物理弹跳](</12-更多实战案例/案例 22 · 物理弹跳>)
- 另有 1 篇，见 [知识关系图](</00-学习路径/05 · 知识关系图>)

**依据与校验**：Three.js r187 ｜ OrbitControls 文档：[官方文档](https://threejs.org/docs/pages/OrbitControls.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
