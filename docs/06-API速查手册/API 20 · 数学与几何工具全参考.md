---
type: reference
description: Line3、Triangle、Spherical、Cylindrical、Interpolant、Shape 等工具类速查。
template: manual
---

# API 20 · 数学与几何工具全参考

> **查什么**：Line3、Triangle、Spherical、Cylindrical、Interpolant、Shape 等工具类速查。 官方 API 可对照：[Line3](https://threejs.org/docs/pages/Line3.html) · [Triangle](https://threejs.org/docs/pages/Triangle.html) · [Spherical](https://threejs.org/docs/pages/Spherical.html) · [Cylindrical](https://threejs.org/docs/pages/Cylindrical.html) · [Matrix2](https://threejs.org/docs/pages/Matrix2.html) · [SphericalHarmonics3](https://threejs.org/docs/pages/SphericalHarmonics3.html) · [Interpolant](https://threejs.org/docs/pages/Interpolant.html) · [LinearInterpolant](https://threejs.org/docs/pages/LinearInterpolant.html) · [CubicInterpolant](https://threejs.org/docs/pages/CubicInterpolant.html) · [DiscreteInterpolant](https://threejs.org/docs/pages/DiscreteInterpolant.html) · [BezierInterpolant](https://threejs.org/docs/pages/BezierInterpolant.html) · [QuaternionLinearInterpolant](https://threejs.org/docs/pages/QuaternionLinearInterpolant.html) · [Path](https://threejs.org/docs/pages/Path.html) · [ShapePath](https://threejs.org/docs/pages/ShapePath.html) · [ShapeUtils](https://threejs.org/docs/pages/ShapeUtils.html) · [CurvePath](https://threejs.org/docs/pages/CurvePath.html)（便于后续版本升级比对）。
>
> **什么时候看**：需要线段、三角形、球坐标、插值或 2D 路径等工具类时 ｜ **什么时候跳过**：只做常规向量计算——看 [API 11 · 数学工具类](</06-API速查手册/API 11 · 数学工具类全参考>)
> **知识链路**：[06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>) → **本篇 API 20 · 数学与几何工具全参考** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 已会 Vector3 基础运算
- 想生成程序化地形、包围盒或形状合并

## 常见误区
- `ConvexHull` 输入少于 4 点会报错——先判空
- `BufferGeometryUtils.mergeGeometries` 忘了统一 attribute——顶点色/UV 缺失直接崩

## 读后自检
- 能说清 ConvexHull / Box3 / Shape / Path 各自的几何用途
- 知道 mergeGeometries 前要先 `mergeVertices` 或统一 attributes

## 下一站
- [几何体全参考](</06-API速查手册/API 06 · 几何体全参考>)——这些工具产出的几何体去向
- [数学工具类](</06-API速查手册/API 11 · 数学工具类全参考>)——向量矩阵底座
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 相机绕目标做球面环绕 | `Spherical.setFromVector3(offset)` 改 `theta/phi` 再 `setFromSpherical` 转回 Vector3 | 别手动算 `sin/cos`——球坐标封装好了极角限制（`makeSafe`），自己算容易在极点翻面 |
| 表达"绕轴一圈 + 沿轴移动" | `Cylindrical`（`radius/theta/y`） | 别用 Spherical——球面坐标没有独立的"高度"概念 |
| 判断点是否在三角形内、求重心坐标 | `Triangle.getBarycoord(point, a, b, c, target)` / `containsPoint` | 别自己写叉积判断——重心坐标还能量插值，官方实现处理了退化情况 |
| 点到线段的最近点、两线段距离 | `Line3.closestPointToPoint()` / `closestPointToPointParameter()` | 别用 `Vector3.distanceTo`——它只算点到点，不是点到线段 |
| 用 2×2 矩阵做 UV 变换、坐标映射 | `Matrix2` | 别用 `Matrix4`——2D 变换用 4×4 是杀鸡用牛刀，还容易把 z 分量搅进来 |
| 做平滑动画插值、自定义动画曲线 | `CubicInterpolant` / `LinearInterpolant` 等 | 别自己写 `lerp` —— 关键帧动画需要按时间轴取值，Interpolant 已经处理好了查找和边界 |
| 画一条由多段直线/曲线组成的 2D 路径 | `Path`（`moveTo/lineTo/quadraticCurveTo/bezierCurveTo`） | 别用单条 `Curve`——它只能表达一条连续曲线，画折线要自己拼 |
| 把带洞的 2D 轮廓拆成可挤出的形状 | `ShapePath.toShapes()` + `ShapeUtils.triangulateShape()` | 别指望 `ExtrudeGeometry` 自己处理洞——先要 `toShapes` 把轮廓和洞分好组 |

::: warning 一个高频误区
球面坐标的两个角容易搞反：`phi` 是**极角**（从 +Y 轴往下量，0 在正上方，π 在正下方），`theta` 是**方位角**（绕 Y 轴水平旋转）。写轨道相机时如果相机突然在上下极点翻转，是 `phi` 撞到了 0 或 π，用 `spherical.makeSafe()` 把它夹到 `(EPS, π-EPS)` 之间。另外这些几何类大多**不会自动更新**——`Line3` 的 start/end 是普通 `Vector3`，改完直接生效；但 `Spherical` 改完角度必须 `setFromSpherical` 才会写回 `Vector3`。
:::

## 一、Line3（线段）

两点之间的线段，用来做"点到线段的距离""射线与线段相交"这类几何计算。

```js
new THREE.Line3(start = new Vector3(), end = new Vector3())
```

### 属性

| 属性 | 说明 |
|---|---|
| `start` | 起点 `Vector3` |
| `end` | 终点 `Vector3` |

### 方法

| 方法 | 说明 |
|---|---|
| `set(start, end)` | 重设两端点 |
| `getCenter(target)` | 中点 |
| `delta(target)` | 方向向量（end - start，**未归一化**） |
| `distance()` / `distanceSq()` | 线段长度 / 长度平方 |
| `closestPointToPoint(point, clampToLine, target)` | 线段上离该点最近的点；`clampToLine=true` 时限制在线段内 |
| `closestPointToPointParameter(point, clampToLine)` | 最近点的参数 t（0=起点，1=终点） |
| `at(t, target)` | 参数位置上的点（t 超范围就是线段延长线上） |
| `equals(line)` / `clone()` / `copy(line)` | 比较/克隆/复制 |

```js
const segment = new THREE.Line3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(10, 0, 0))
const near = segment.closestPointToPoint(new THREE.Vector3(5, 3, 0), true, new THREE.Vector3())
// near = (5, 0, 0)：垂足落在线段上
```

## 二、Triangle（三角形）

三个 `Vector3` 组成的三角形，做拾取细化、重心坐标插值、面法线计算时用。

```js
new THREE.Triangle(a = new Vector3(), b = new Vector3(), c = new Vector3())
```

### 实例方法

| 方法 | 说明 |
|---|---|
| `set(a, b, c)` / `clone()` / `copy(t)` | 设置/克隆/复制 |
| `getArea()` | 面积 |
| `getMidpoint(target)` | 重心（三顶点之和除以 3） |
| `getNormal(target)` | 单位法线，方向按 a→b→c 的绕序 |
| `getPlane(target)` | 所在平面 `Plane` |
| `getBarycoord(point, target)` | 点的重心坐标 `(u,v,w)`，三者和为 1 |
| `containsPoint(point)` | 点是否在三角形内（含边界） |
| `closestPointToPoint(point, target)` | 三角形上离该点最近的点 |

### 静态方法（直接用 `THREE.Triangle.xxx`）

| 方法 | 说明 |
|---|---|
| `Triangle.getNormal(a,b,c,target)` | 不建实例直接求法线 |
| `Triangle.getBarycoord(point,a,b,c,target)` | 不建实例直接求重心坐标 |
| `Triangle.containsPoint(point,a,b,c)` | 点是否在三角形内 |
| `Triangle.getInterpolation(point,a,b,c,p1,p2,p3,target)` | 用重心坐标插值三个属性（可以做顶点色插值） |
| `Triangle.getInterpolatedAttribute(point,a,b,c,attributeName,target)` | 按属性名插值（position/normal/uv 等） |
| `Triangle.isFrontFacing(a,b,c,backfaceCulling)` | 判断是否正面朝向 |

```js
const tri = new THREE.Triangle(
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(0, 1, 0)
)
tri.getArea()      // 0.5
tri.getNormal(new THREE.Vector3())  // (0, 0, 1)
tri.containsPoint(new THREE.Vector3(0.2, 0.2, 0))  // true
```

## 三、Spherical / Cylindrical（球坐标与圆柱坐标）

### Spherical

| 属性 | 说明 |
|---|---|
| `radius` | 到原点的距离 |
| `phi` | 极角（从 +Y 轴起算，0..π） |
| `theta` | 方位角（绕 Y 轴，0..2π） |

| 方法 | 说明 |
|---|---|
| `set(radius, phi, theta)` | 设置 |
| `setFromCartesianCoords(x, y, z)` | 直接从 x/y/z 换算（`setFromVector3` 只是它的别名） |
| `makeSafe()` | 把 `phi` 夹到 `(EPS, π-EPS)`，避免极点翻转 |
| `copy(s)` / `clone()` | 复制 / 克隆 |

### Cylindrical

| 属性 | 说明 |
|---|---|
| `radius` | 到 Y 轴的水平距离 |
| `theta` | 绕 Y 轴的角度 |
| `y` | 高度 |

| 方法 | 说明 |
|---|---|
| `set(radius, theta, y)` | 设置 |
| `setFromVector3(vec)` | 从直角坐标换算 |

```js
// 轨道相机常用写法：把相机相对目标的位置转成球坐标再改角度
const offset = camera.position.clone().sub(target)
const sph = new THREE.Spherical().setFromVector3(offset)
sph.theta += 0.01          // 水平环绕
sph.phi = THREE.MathUtils.clamp(sph.phi, 0.1, Math.PI - 0.1) // 限制俯仰，用内置 clamp
camera.position.copy(new THREE.Vector3().setFromSpherical(sph).add(target))
camera.lookAt(target)
```

## 四、Matrix2（2×2 矩阵）

用于 2D 坐标变换、UV 矩阵动画（比如纹理旋转/缩放）。

::: warning 一个容易踩的坑
r187 的 `Matrix2` 是个"轻量"类——**只有 4 个方法**（`set`/`identity`/`fromArray` + 构造函数），没有 `multiply`、`invert`、`transpose` 这些 Matrix3/Matrix4 有的运算。想要矩阵运算请用 `Matrix4` 或直接操作 `elements` 数组。
:::

```js
new THREE.Matrix2(n11, n12, n21, n22)  // 传参按行优先；不传则是单位矩阵
```

| 成员 | 说明 |
|---|---|
| `elements` | 列优先的 4 元素数组 `[e11, e21, e12, e22]` |
| `set(n11,n12,n21,n22)` | 按行设置（注意内部按列存储） |
| `identity()` | 设为单位矩阵 |
| `fromArray(arr, offset)` | 从数组填充（列优先） |

```js
const m = new THREE.Matrix2()
m.set(1, 2, 3, 4)   // 行优先传参
m.elements           // [1, 3, 2, 4] 列优先存储
```

## 五、SphericalHarmonics3（球谐函数）

光照探针（LightProbe）和间接光的底层数据结构，用 9 个系数表示球面光照分布。绝大多数项目不用直接碰它，但看懂 LightProbe 的参数时需要。

| 属性/方法 | 说明 |
|---|---|
| `coefficients` | 长度为 9 的 `Vector3` 数组 |
| `set(coefficients)` / `zero()` | 设置/清零 |
| `getAt(direction, target)` | 取某方向的辐照度 |
| `getIrradianceAt(direction, target)` | 取某方向的漫反射辐照度 |
| `add(sh)` / `addScaledSH(sh, s)` / `scale(s)` / `lerp(sh, alpha)` | 加减、缩放、插值 |
| `fromArray(arr, offset)` / `toArray(arr, offset)` | 数组互转 |

## 六、Interpolant 家族（动画插值引擎）

`KeyframeTrack` 内部靠这些类在关键帧之间取值。理解它们，才知道为什么动画有"线性/平滑/阶梯"的区别。

| 类 | 插值方式 | 典型用途 |
|---|---|---|
| `LinearInterpolant` | 相邻关键帧线性插值 | 默认，位置/缩放 |
| `CubicInterpolant` | 三次平滑插值 | 需要平滑加减速的曲线动画 |
| `DiscreteInterpolant` | 阶梯（保持上一个值） | 布尔值、枚举状态切换 |
| `QuaternionLinearInterpolant` | 四元数球面插值（slerp） | 旋转动画，避免万向节死锁 |
| `BezierInterpolant` | 贝塞尔曲线插值 | 自定义缓动 |

构造方式一致：

```js
new THREE.LinearInterpolant(parameterPositions, sampleValues, sampleSize, resultBuffer)
const value = interpolant.evaluate(t)  // t 是时间参数，返回插值结果
```

::: tip 不用直接 new
实际项目里通过 `AnimationClip` + `KeyframeTrack` 让 `AnimationMixer` 自动选插值器即可。这一节的价值在于：当你看到动画"跳变"或" rotation 插值走捷径"时，知道去查哪个插值器。
:::

## 七、Path / ShapePath / ShapeUtils（2D 路径与轮廓）

### Path

继承 `CurvePath`，用来描述一条由直线和曲线拼成的 2D 路径。

| 方法 | 说明 |
|---|---|
| `moveTo(x,y)` | 移动起点 |
| `lineTo(x,y)` | 画直线 |
| `quadraticCurveTo(cx,cy,x,y)` | 二次贝塞尔 |
| `bezierCurveTo(c1x,c1y,c2x,c2y,x,y)` | 三次贝塞尔 |
| `splineThru(pts)` | 穿过一串点的平滑曲线 |
| `arc(aX,aY,r,aStartAngle,aEndAngle,clockwise)` | 圆弧 |
| `absarc(...)` / `absellipse(...)` | 绝对坐标的圆弧/椭圆弧 |
| `closePath()` | 闭合 |
| `getPoints(divisions)` / `getSpacedPoints(divisions)` | 取采样点 |

### ShapePath

管理多条 `Path`，主要用来把"外轮廓 + 洞"转成 `Shape[]` 交给 `ExtrudeGeometry`。

| 属性/方法 | 说明 |
|---|---|
| `subPaths` | 所有子路径 |
| `currentPath` | 当前正在画的路径 |
| `moveTo/lineTo/bezierCurveTo/...` | 同 Path 的绘图方法 |
| `toShapes(isCCW, noHoles)` | 转成 `Shape[]`，自动识别洞 |

### ShapeUtils（静态工具）

| 方法 | 说明 |
|---|---|
| `ShapeUtils.area(contour)` | 多边形面积 |
| `ShapeUtils.isClockWise(contour)` | 是否顺时针 |
| `ShapeUtils.triangulateShape(contour, holes)` | 三角化（返回三角形顶点索引） |
| — | r187 的 `removeDupEndPts` 是模块内部函数，不是 `ShapeUtils` 公开方法 |

```js
const path = new THREE.ShapePath()
path.moveTo(0, 0)
path.lineTo(4, 0)
path.lineTo(4, 4)
path.lineTo(0, 4)
path.closePath()
const shapes = path.toShapes()          // 带洞的轮廓会正确拆成 Shape + holes
const geo = new THREE.ExtrudeGeometry(shapes, { depth: 1 })
```

::: details 附录：大白话、设计意图与关联

**大白话理解**

`Vector3` 是直角坐标（x/y/z），`Spherical` 是球面坐标（距离 + 两个角度），`Cylindrical` 是圆柱坐标（半径 + 角度 + 高度）——同一位置三种说法，就像同一个地址可以写"经纬度"也可以写"某路某号"。`Line3` 是"两点之间的线段"，`Triangle` 是"三个点组成的三角形"，专门回答"点在线段上吗""三角形面积多大"这类几何题。`Interpolant` 家族则是动画背后的插值引擎——你写 `mixer.update()` 时，它就在算"这一帧该取哪个中间值"。

**为什么这么设计**

Vector3 解决不了所有几何问题：点在线段上吗、点在三角形内吗、相机绕目标怎么转、动画插值怎么算——这些都有专门的类。它们大多是 Three.js 内部在用的工具，你能直接拿来用，省掉自己写叉积和三角函数。

**怎么用这篇**

做轨道相机就用 Spherical（记得 makeSafe 防极点翻转），做拾取细化用 Triangle.getBarycoord，画 2D 路径用 Path。Interpolant 家族不用手动 new——理解它只是为了看懂动画为什么会"跳变"或"平滑"。

**被这些文档引用**

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)

**依据与校验**：Three.js r187 ｜ Line3 文档：[官方文档](https://threejs.org/docs/pages/Line3.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
