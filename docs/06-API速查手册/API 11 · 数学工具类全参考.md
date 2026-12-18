---
type: reference
description: Vector、Color、Euler、Quaternion、Matrix、Box3、Sphere 等数学类的构造与方法速查。
template: manual
---

# API 11 · 数学工具类全参考

> **查什么**：Vector、Color、Euler、Quaternion、Matrix、Box3、Sphere 等数学类的构造与方法速查。 官方 API 可对照：[Vector2](https://threejs.org/docs/pages/Vector2.html) · [Vector3](https://threejs.org/docs/pages/Vector3.html) · [Vector4](https://threejs.org/docs/pages/Vector4.html) · [Matrix3](https://threejs.org/docs/pages/Matrix3.html) · [Matrix4](https://threejs.org/docs/pages/Matrix4.html) · [Quaternion](https://threejs.org/docs/pages/Quaternion.html) · [Euler](https://threejs.org/docs/pages/Euler.html) · [Color](https://threejs.org/docs/pages/Color.html) · [Box3](https://threejs.org/docs/pages/Box3.html) · [Box2](https://threejs.org/docs/pages/Box2.html) · [Sphere](https://threejs.org/docs/pages/Sphere.html) · [Plane](https://threejs.org/docs/pages/Plane.html) · [Ray](https://threejs.org/docs/pages/Ray.html) · [Frustum](https://threejs.org/docs/pages/Frustum.html) · [MathUtils](https://threejs.org/docs/pages/MathUtils.html)（便于后续版本升级比对）。
>
> **什么时候看**：做向量运算、旋转四元数、矩阵变换或包围盒判断时 ｜ **什么时候跳过**：还没用过 Vector3——先看 [06 · 坐标与变换](</02-核心概念/06 · 坐标与变换>)
> **知识链路**：[11 · 纹理贴图](</04-进阶特性/11 · 纹理贴图>) → **本篇 API 11 · 数学工具类全参考** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 会向量加减与点乘的直觉含义
- 想让物体沿路径移动、做碰撞检测或自写几何体

## 常见误区
- 把 `Vector3.applyMatrix4` 与 `applyQuaternion` 混用——前者含平移，后者只转朝向
- 矩阵忘了传齐次坐标 w：`Vector4` 之外 vec3 会被补 1，投影矩阵前要手动补

## 读后自检
- 能说清 Vector2/3/4、Matrix3/4、Quaternion、Color 各自的使用场景
- 知道 lerp / damp / degToRad 这些高频工具函数的签名

## 下一站
- [几何体全参考](</06-API速查手册/API 06 · 几何体全参考>)——自造几何体靠数学类
- [数学与几何工具](</06-API速查手册/API 20 · 数学与几何工具全参考>)——曲线与路径的数学
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 存一个位置/方向、做加减和归一化 | `Vector3`（`set` / `normalize` / `distanceTo`） | 别用 `Euler`——它存的是角度不是坐标，没有长度概念 |
| 绕轴旋转、要平滑插值不抖动 | `Quaternion.setFromAxisAngle(axis, angle)` + `slerp(qb, t)` | 别对 `Euler` 的 x/y/z 分别 lerp——三轴独立插值会走捷径、产生翻滚 |
| 第一人称相机，怕抬头低头时画面翻转 | `Euler` 用 `'YXZ'` 顺序，或相机直接用 `quaternion` | 别用默认 `'XYZ'`——俯仰接近 ±90° 会万向节死锁、突然翻面 |
| 一次性应用多个变换、给 shader 传矩阵 | `Matrix4`（`compose(pos, quat, scale)` / `makePerspective(...)`） | 别手动逐点算旋转——又慢又容易漏掉平移 |
| 碰撞检测、判断物体是否进相机视锥 | `Box3.setFromObject(obj).intersectsBox(...)`，或 `Frustum.setFromProjectionMatrix(m).intersectsObject(obj)` | 别逐三角比较——包围盒/包围球是粗筛，快几个数量级 |
| 帧率无关的平滑跟随 | `MathUtils.damp(x, y, lambda, delta)` | 别用固定系数的 `lerp(x, y, 0.1)`——不同帧率下移动速度会变 |

::: warning 一个高频误区
`Vector3` 的绝大多数方法（`normalize()`、`add()`、`multiplyScalar()` 等）都是**原地修改并返回自身**，不会新建向量。所以 `a = b.normalize()` 之后 `b` 也变成了单位向量；想保留原值要写 `a = b.clone().normalize()`。链式调用里尤其容易踩——后面以为还是"原向量"的变量其实早被改掉了。
:::

## 一、Vector2

```js
new THREE.Vector2(x, y)
```

### 属性

| 属性 | 说明 |
|---|---|
| `x` / `y` | 分量 |

### 方法

| 方法 | 说明 |
|---|---|
| `set(x,y)` / `setX(x)` / `setY(y)` | 设置 |
| `copy(v)` / `clone()` | 复制 / 克隆 |
| `add(v)` / `addScalar(s)` / `addVectors(a,b)` | 加法 |
| `sub(v)` / `subVectors(a,b)` | 减法 |
| `multiply(v)` / `multiplyScalar(s)` | 乘法 |
| `divide(v)` / `divideScalar(s)` | 除法 |
| `negate()` | 取反 |
| `dot(v)` | 点积 |
| `cross(v)` | 叉积（返回标量） |
| `length()` / `lengthSq()` | 长度 |
| `normalize()` | 归一化长度为 1 |
| `distanceTo(v)` / `distanceToSquared(v)` | 距离 / 距离平方 |
| `angleTo(v)` | 夹角（弧度） |
| `lerp(v, alpha)` / `lerpVectors(v1,v2,alpha)` | 线性插值 |
| `clamp(min, max)` | 限制范围 |
| `min(v)` / `max(v)` | 逐分量取小/大 |
| `round()` / `floor()` / `ceil()` | 取整 |
| `equals(v)` | 比较 |
| `fromArray(arr, offset)` / `toArray(arr, offset)` | 数组转换 |

::: tip Vector2 没有的方法
`setFromPoints`、`project`、`unproject`、`transformDirection`、`setFromMatrixPosition` 这些是 **Vector3 专属**——Vector2 是 2D 向量，没有 z 分量和这些 3D 运算。
:::

## 二、Vector3（最常用）

```js
new THREE.Vector3(x, y, z)
```

### 属性

| 属性 | 说明 |
|---|---|
| `x` / `y` / `z` | 分量 |

### 方法（在 Vector2 基础上）

| 方法 | 说明 |
|---|---|
| `cross(v)` | 叉积（返回 Vector3） |
| `crossVectors(a,b)` | 叉积到自身 |
| `applyMatrix3(m)` / `applyMatrix4(m)` | 应用矩阵变换 |
| `applyQuaternion(q)` | 应用四元数旋转 |
| `project(camera)` | 投影到 NDC（-1~1 屏幕坐标） |
| `unproject(camera)` | 从 NDC 反投影到世界 |
| `transformDirection(m)` | 变换方向（不含平移） |
| `setFromMatrixPosition(m)` / `setFromMatrixScale(m)` / `setFromMatrixColumn(m,i)` | 从矩阵提取 |
| `setFromCylindricalCoords(radius,theta,y)` | 柱坐标 |
| `setFromSphericalCoords(radius,phi,theta)` | 球坐标 |
| `setFromEuler(e)` | 从欧拉角 |
| `setLength(l)` | 设置长度 |
| `setScalar(s)` | 三分量都设为 s |

```js
const v = new THREE.Vector3(1, 0, 0);
v.normalize();                    // 单位向量
v.applyQuaternion(mesh.quaternion); // 按物体旋转
const screen = v.clone().project(camera); // 转屏幕坐标
```

::: tip 这几个什么时候用
- **`project(camera)` / `unproject(camera)`**：3D 坐标 ↔ 屏幕坐标的桥梁。想把一个 3D 物体的位置转成屏幕像素（做 HTML 标签跟随、UI 指向 3D 物体）用 `project`；反过来从屏幕点还原到 3D 空间用 `unproject`（射线拾取的底层原理）。
- **`applyQuaternion(q)`**：把一个点/方向按物体的旋转转过去。比如算「物体local空间某个偏移点在世界哪」时用它。
- **`setFromMatrixPosition(m)` / `setFromMatrixScale(m)`**：从变换矩阵里单独提取位置或缩放，做矩阵分解、动画插值时用。
- **`cross()` / `crossVectors()`**：求两个向量的叉积，得到垂直于它们的法线。算平面法线、判断左右方向时用。
- **`lerp(v, alpha)`**：两向量间插值，`alpha` 0→1。做平滑跟随、相机缓动的基础。
:::

## 三、Vector4

四维向量 `(x, y, z, w)`，比 Vector3 多一个 `w` 分量。

```js
new THREE.Vector4(x, y, z, w)
```

| 属性 | 默认值 | 说明 |
|---|---|---|
| `x` / `y` / `z` / `w` | `0` | 四个分量 |

### 常用方法

方法与 Vector3 基本对应（`set`、`copy`、`add`、`sub`、`multiplyScalar`、`length`、`normalize`、`dot`、`distanceTo`、`lerp`、`equals`、`toArray`、`fromArray` 等），另外有：

| 方法 | 说明 |
|---|---|
| `setW(w)` / `getW()` | 单独读写 w 分量 |
| `applyMatrix4(m)` | 用 4×4 矩阵变换（按齐次坐标计算，w 会参与） |
| `fromArray(array, offset)` / `toArray(array, offset)` | 数组互转 |

### w 分量干什么用

| 场景 | w 的含义 |
|---|---|
| 齐次坐标 | 透视除法用，位置向量 w=1、方向向量 w=0 |
| 四元数存储 | 用 Vector4 装 `(x,y,z,w)` 传给 shader uniform |
| Shader 传参 | `uniform vec4` 对应 Vector4，如同时传 RGBA 颜色 |

::: tip 什么时候用
日常 3D 开发 Vector3 占 95%，Vector4 主要在两个地方出现：一是给自定义着色器传 `vec4` 类型的 uniform，二是处理齐次坐标/投影数学。看到 `w` 别慌，普通位置变换里它恒为 1。
:::

**参考**：[Vector3](#二、vector3-最常用)、[Quaternion](#六、quaternion-四元数)

## 四、Color（颜色）

```js
new THREE.Color(r, g, b)  // 或 0xRRGGBB、'#rrggbb'、'rgb()'、颜色名
```

### 属性

| 属性 | 说明 |
|---|---|
| `r` / `g` / `b` | 分量，0~1 |

### 方法

| 方法 | 说明 |
|---|---|
| `set(value)` / `set(r,g,b)` | 万能设置，入参规则见下方速查表 |
| `setHex(hex, colorSpace)` | 十六进制 |
| `setRGB(r,g,b, colorSpace)` | RGB 浮点 |
| `setHSL(h,s,l, colorSpace)` | HSL |
| `setStyle(style, colorSpace)` | CSS 字符串 |
| `getHex(colorSpace)` | 取十六进制整数 |
| `getHexString(colorSpace)` | 取十六进制字符串 |
| `getStyle(colorSpace)` | 取 CSS 字符串 |
| `getHSL(target, colorSpace)` | 取 HSL |
| `offsetHSL(h,s,l)` | 偏移 HSL |
| `lerp(color, alpha)` / `lerpColors(c1,c2,alpha)` | 插值 |
| `multiply(c)` / `multiplyScalar(s)` | 乘法 |
| `add(c)` / `addColors(a,b)` / `sub(c)` | 加减 |
| `setScalar(s)` / `addScalar(s)` | 标量操作 |
| `clone()` / `copy(c)` / `equals(c)` | 克隆/复制/比较 |
| `convertSRGBToLinear()` / `convertLinearToSRGB()` | 颜色空间转换 |
| `toArray()` / `fromArray()` | 数组转换 |

```js
const c = new THREE.Color(0x42b883);
c.offsetHSL(0, 0, 0.1);      // 亮 10%
const hex = c.getHexString(); // '42b883'
```

### `set()` 入参速查（高频坑）

`material.color.set(value)` 是改颜色的主入口——`material.color` 本身就是一个 `THREE.Color` 对象。`set()` 是**按入参个数和类型自动分流**的，源码里就是三个 if：

| 你传什么 | 走哪条分支 | 颜色空间 | 例子 |
|---|---|---|---|
| 另一个 `Color` | `copy()` 复制分量 | 原样继承 | `c.set(otherColor)` |
| 数字 | `setHex()` | **按 sRGB 输入** | `c.set(0xff0000)` |
| 字符串 | `setStyle()` | **按 sRGB 输入** | `c.set('#f00')`、`c.set('red')`、`c.set('rgb(255,0,0)')` |
| 三个数字 | `setRGB(r,g,b)` | **按线性输入**（默认） | `c.set(1, 0, 0)` |

::: warning 两个高频坑
1. **传错类型会静默失效**：`set()` 只认 Color / 数字 / 字符串。传 `undefined`、`null`、对象、数组等，源码三个 if 都不命中——**不报错、也不改色**，排查时极容易懵。数据来源不确定时先判空或转类型。
2. **颜色空间不一致**：`.set(0x808080)` 和 `.setRGB(0.5,0.5,0.5)` 视觉上**不一样**——前者按 sRGB 输入（转成线性约 0.216），后者直接当线性 0.5，明显更亮。想让浮点也按 sRGB 输入，补第四参 `.setRGB(r,g,b,THREE.SRGBColorSpace)`。这套规则在 [API 01 · 颜色空间](</06-API速查手册/API 01 · 全局约定与常量>) 和 [11 · 纹理贴图](</04-进阶特性/11 · 纹理贴图>) 也有讲。
:::

::: tip 改完颜色不用 `needsUpdate = true`
颜色是 uniform，每帧都会上传，`.set()` 完直接生效。只有**换贴图 / 改 defines / 重编译 shader** 那类操作才需要 `material.needsUpdate = true`（例外：`InstancedMesh` 的 `instanceColor.needsUpdate`，见 [API 15](</06-API速查手册/API 15 · 物体类型全参考>)）。另外 `set()` 是原地改同一个对象，想留原色先 `.clone()`。
:::

## 五、Euler（欧拉角）

```js
new THREE.Euler(x, y, z, order)
```

### 属性

| 属性 | 说明 |
|---|---|
| `x` / `y` / `z` | 弧度 |
| `order` | 旋转顺序，默认 `'XYZ'`，可选 `'YXZ'`、`'ZYX'` 等 12 种 |
| `isEuler` | `true` |

### 方法

| 方法 | 说明 |
|---|---|
| `set(x,y,z,order)` | 设置 |
| `setFromQuaternion(q, order, update)` | 从四元数转换 |
| `setFromRotationMatrix(m, order, update)` | 从矩阵转换 |
| `setFromVector3(v, order)` | 从 Vector3 |
| `reorder(newOrder)` | 改变顺序但保持朝向 |
| `copy()` / `clone()` / `equals()` | 复制等 |
| `toArray()` / `fromArray()` | 数组转换 |

::: warning `set(x,y,z,order)` 省略 order 会保留原顺序
源码里是 `order = this._order`——**不传第 4 个参数时，沿用该 Euler 当前的 order，不会重置成默认 `'XYZ'`**。比如相机设过 `camera.rotation.order = 'YXZ'`，之后再调 `camera.rotation.set(0, 0, 0)`，order 仍是 `'YXZ'`。想连顺序一起重置就显式传第 4 参。另外三个角都是**弧度**，填度数前先 `degToRad()`。
:::

## 六、Quaternion（四元数）

```js
new THREE.Quaternion(x, y, z, w)
```

### 属性

| 属性 | 说明 |
|---|---|
| `x` / `y` / `z` / `w` | 分量 |

### 方法

| 方法 | 说明 |
|---|---|
| `set(x,y,z,w)` / `identity()` | 设置/单位化 |
| `setFromAxisAngle(axis, angle)` | 轴角表示 |
| `setFromEuler(e)` | 从欧拉角 |
| `setFromRotationMatrix(m)` | 从旋转矩阵 |
| `setFromUnitVectors(vFrom, vTo)` | 从一个方向转到另一个 |
| `angleTo(q)` | 夹角 |
| `multiply(q)` / `premultiply(q)` | 乘法（复合旋转） |
| `multiplyQuaternions(a,b)` | 两四元数相乘 |
| `slerp(qb, t)` / `slerpQuaternions(qa,qb,t)` | **球面插值**（平滑旋转） |
| `normalize()` | 归一化 |
| `conjugate()` | 共轭（求逆就用它——r187 已移除 `inverse()`，别再写 `quaternion.inverse()`） |
| `rotateTowards(q, step)` | 朝目标旋转有限步长 |

```js
// 平滑转向目标
mesh.quaternion.slerp(targetQuaternion, 0.1);
```

::: warning `set(x,y,z,w)` 直接写四元数分量很危险
分量顺序是 **(x, y, z, w)**——**w 在最后**（和数学教材常见写法相反），而且 `set()` 只原样赋值、**不自动归一化**。手填的分量模长不是 1，旋转就会缩放、拉伸模型。日常几乎不要直接 `set()`，改用 `setFromAxisAngle()`、`setFromEuler()`、`setFromUnitVectors()` 这些会自动算对的方法。
:::

## 七、Matrix4（4×4 矩阵）

### 属性

| 属性 | 说明 |
|---|---|
| `elements` | `number[16]`，列主序存储 |

### 方法

| 方法 | 说明 |
|---|---|
| `identity()` | 单位矩阵 |
| `set(...)` / `fromArray(arr)` / `toArray()` | 设置/转换 |
| `copy(m)` / `clone()` / `equals(m)` | 复制等 |
| `multiply(m)` / `multiplyMatrices(a,b)` / `premultiply(m)` | 矩阵乘法 |
| `makeTranslation(x,y,z)` | 平移矩阵 |
| `makeRotationX/Y/Z(theta)` | 旋转矩阵 |
| `makeRotationAxis(axis, angle)` | 绕任意轴旋转 |
| `makeScale(x,y,z)` | 缩放矩阵 |
| `makeShear(xy,xz,yx,yz,zx,zy)` | 错切 |
| `makePerspective(left,right,top,bottom,near,far,coordinateSystem)` | 透视投影 |
| `makeOrthographic(left,right,top,bottom,near,far,coordinateSystem)` | 正交投影 |
| `lookAt(eye, target, up)` | 视图矩阵 |
| `invert()` | 求逆 |
| `transpose()` | 转置 |
| `determinant()` | 行列式 |
| `decompose(position, quaternion, scale)` | 分解变换 |
| `compose(position, quaternion, scale)` | 组合变换 |
| `extractBasis(target)` / `extractRotation(m)` | 提取基 / 提取旋转（r187 没有 extractPosition/extractScale，别混 Matrix3 的那套） |

## 八、Matrix3

3×3 矩阵，主要用途是**法线变换**——渲染器自动算好的 `normalMatrix` 就是 Matrix3。

```js
new THREE.Matrix3()  // 或 new THREE.Matrix3().set(n11,n12,n13, n21,n22,n23, n31,n32,n33)
```

::: warning 构造参数顺序（易错）
`set()` 按**行优先**收参数（第一行三个数），但内部 `elements` 数组是**列优先**存储。照着数学书写 `set(11,12,13, 21,22,23, 31,32,33)` 就对了，别直接读 `elements` 当矩阵看。
:::

### 常用方法

| 方法 | 说明 |
|---|---|
| `set(n11,…n33)` / `identity()` | 设置九个值 / 单位矩阵 |
| `copy(m)` / `clone()` | 复制 |
| `setFromMatrix4(m)` | 从 4×4 矩阵取左上 3×3 |
| `getNormalMatrix(m4)` | 从模型矩阵求法线矩阵（逆转置） |
| `multiply(m)` / `premultiply(m)` / `multiplyMatrices(a,b)` | 矩阵乘法 |
| `multiplyScalar(s)` | 每个元素乘标量 |
| `invert()` / `transpose()` / `determinant()` | 求逆 / 转置 / 行列式 |
| `extractBasis(xAxis, yAxis, zAxis)` | 取出三条基向量 |
| `setUvTransform(tx,ty,sx,sy,rotation,cx,cy)` | 设 UV 变换（贴图偏移/旋转/缩放） |
| `makeTranslation(x,y)` / `makeRotation(theta)` / `makeScale(x,y)` | 生成平移/旋转/缩放矩阵 |
| `equals(m)` / `fromArray` / `toArray` | 比较与数组互转 |

::: warning r187 弃用方法
`scale(sx,sy)`、`rotate(theta)`、`translate(tx,ty)` 这三个从 r167 起标记弃用，请改用 `makeScale()` / `makeRotation()` / `makeTranslation()` 的乘法组合。
:::

### 什么时候用

日常很少直接 new Matrix3——法线变换渲染器自动做了。真正用到它的场景：自定义着色器里手写法线变换、计算 UV 变换矩阵、或做 2D 仿射变换数学。

## 九、Box3（包围盒）

```js
new THREE.Box3(min, max)
```

| 属性 | 说明 |
|---|---|
| `min` / `max` | `Vector3`，最小/最大点 |

| 方法 | 说明 |
|---|---|
| `setFromObject(object, precise)` | 从物体计算包围盒（含子物体） |
| `setFromPoints(points)` | 从点集 |
| `setFromCenterAndSize(center, size)` | 从中心+尺寸 |
| `getCenter(target)` / `getSize(target)` | 中心 / 尺寸 |
| `expandByPoint(p)` / `expandByVector(v)` / `expandByScalar(s)` | 扩展 |
| `containsPoint(p)` / `containsBox(box)` | 包含判断 |
| `intersectsBox(box)` / `intersectsSphere(sphere)` / `intersectsPlane(plane)` | 相交判断 |
| `clampPoint(point, target)` | 限制点在盒内 |
| `distanceToPoint(p)` | 距离 |
| `union(box)` / `intersect(box)` | 并集 / 交集 |
| `translate(offset)` / `applyMatrix4(m)` | 平移 / 变换 |

## 十、Sphere（包围球）

```js
new THREE.Sphere(center, radius)
```

| 方法 | 说明 |
|---|---|
| `set(center, radius)` | 设置 |
| `setFromPoints(points, optionalCenter)` | 从点集 |
| `center`（属性） / `getBoundingBox(target)` | 球心 `Vector3`（直接读/改） / 包围盒 |
| `containsPoint(p)` / `intersectsSphere(s)` / `intersectsBox(box)` / `intersectsPlane(p)` | 判断 |
| `clampPoint(p, target)` / `distanceToPoint(p)` | 限制/距离 |
| `translate(offset)` / `applyMatrix4(m)` | 变换 |

## 十一、Ray / Plane / Frustum

### Ray（射线）

`origin`（起点）、`direction`（方向，单位向量）。

方法：`set(origin,direction)`、`at(t,target)`、`recast(t)`、`closestPointToPoint(point,target)`、`distanceToPoint(point)`、`intersectBox(box,target)`、`intersectSphere(sphere,target)`、`intersectPlane(plane,target)`、`intersectTriangle(a,b,c,backfaceCulling,target)`

### Plane（平面）

`normal`（法线）、`constant`（到原点距离）。

方法：`setFromNormalAndCoplanarPoint(normal,point)`、`setFromCoplanarPoints(a,b,c)`、`normalize()`、`distanceToPoint(point)`、`intersectLine(line,target)`、`projectPoint(point,target)`

### Frustum（视锥）

用于视锥剔除。方法：`setFromProjectionMatrix(m)`、`intersectsObject(object)`、`intersectsSphere(sphere)`、`intersectsBox(box)`、`containsPoint(point)`

## 十二、Cylindrical / Spherical（柱坐标/球坐标）

| Cylindrical | 说明 |
|---|---|
| `radius` / `theta` / `y` | 半径、角度、高度 |
| `setFromVector3(v)` / `setFromCartesianCoords(x,y,z)` | 转换 |

| Spherical | 说明 |
|---|---|
| `radius` / `phi` / `theta` | 半径、极角、方位角 |
| `setFromVector3(v)` / `setFromCartesianCoords(x,y,z)` | 转换 |

## 十三、MathUtils（数学工具）

全部是静态函数，无需实例化：

| 函数 | 说明 |
|---|---|
| `MathUtils.degToRad(deg)` | 度 → 弧度 |
| `MathUtils.radToDeg(rad)` | 弧度 → 度 |
| `MathUtils.lerp(x, y, t)` | 线性插值 |
| `MathUtils.clamp(value, min, max)` | 限制范围 |
| `MathUtils.euclideanModulo(n, m)` | 欧几里得取模（负数也对） |
| `MathUtils.mapLinear(x, a1, a2, b1, b2)` | 区间映射 |
| `MathUtils.smoothstep(x, min, max)` | 平滑过渡（0~1） |
| `MathUtils.smootherstep(x, min, max)` | 更平滑过渡 |
| `MathUtils.pingpong(x, length)` | 往返运动 |
| `MathUtils.randInt(low, high)` | 随机整数 |
| `MathUtils.randFloat(low, high)` | 随机浮点 |
| `MathUtils.randFloatSpread(range)` | `-range/2` ~ `range/2` |
| `MathUtils.seededRandom(s)` | 可重复的伪随机 |
| `MathUtils.ceilPowerOfTwo(x)` | 向上取 2 的幂 |
| `MathUtils.isPowerOfTwo(n)` | 是否 2 的幂 |
| `MathUtils.generateUUID()` | 生成 UUID |
| `MathUtils.damp(x, y, lambda, dt)` | 帧率无关的阻尼插值（很实用） |

```js
// 帧率无关的平滑跟随（推荐！）
camera.position.x = MathUtils.damp(camera.position.x, target.x, 5, delta);
```

### 别手写，用内置

这些运算 Three.js 都有现成 API，手写既啰嗦又容易错（尤其边界和帧率问题）：

| 手写代码 | 直接用内置 | 备注 |
|---|---|---|
| `geometry.computeBoundingBox()` + 反向 `translate()` | `geometry.center()` | 几何体居中，TextGeometry 必用 |
| `Math.max(min, Math.min(max, v))` | `MathUtils.clamp(v, min, max)` | 限制范围，边界更清晰 |
| `d * Math.PI / 180` | `MathUtils.degToRad(d)` | 度转弧度 |
| `r * 180 / Math.PI` | `MathUtils.radToDeg(r)` | 弧度转度 |
| `a + (b - a) * t` | `MathUtils.lerp(a, b, t)` | 线性插值 |
| 固定 `t` 的 lerp 平滑跟随 | `MathUtils.damp(a, b, lambda, delta)` | 帧率无关，手感一致 |
| `lo + Math.random() * (hi - lo)` | `MathUtils.randFloat(lo, hi)` | 随机浮点；整数用 `randInt` |
| `Math.sqrt(a.x² + a.y² + ...)` | `vector.length()` / `a.distanceTo(b)` | 向量长度与距离 |
| 循环遍历所有子物体 | `object.traverse(fn)` | 深度优先遍历整棵子树 |

::: tip 不是所有手写都该替换
教学场景手写是为了讲清原理（比如缓动实验室里 `startX + (endX - startX) * k` 展示插值公式），这种保留手写有意义。真正该换的是**实用代码里重复造轮子**的情况。
:::

::: details 附录：大白话、设计意图与关联

**大白话理解**

把搭 3D 场景想成量房装修：`Vector3` 是量位置的卷尺，`Euler` 是量角度的量角器（但会"万向节死锁"卡住），`Quaternion` 是飞船用的陀螺仪、转起来不打结，`Matrix4` 把平移+旋转+缩放打包成一张货运单一次算完；`Box3` 和 `Sphere` 是给家具套的纸箱和气球，用来快速判断"碰没碰着"。

`applyMatrix4` 用于**位置**变换（含平移旋转缩放），`transformDirection` 用于**方向**变换（只旋转缩放，不平移）。法线向量用后者。

旋转顺序很重要：先绕 X 转再绕 Y，和反过来结果不同。做第一人称相机用 `'YXZ'`（先左右后上下），能避免万向节死锁导致的怪异翻转。

**为什么这么设计**

向量、矩阵、四元数、欧拉角是所有 3D 计算的底层语言。搞不清 Quaternion 和 Euler 的区别、什么时候该用 lerp，很多高级效果和动画都写不出来。

**怎么用这篇**

Vector3 和 Matrix4 是最高频的两个，先把它们的方法表过一遍。做平滑动画回到 lerp，做无万向节死锁的旋转用 Quaternion。

**常见搭配**

- 鼠标事件先用 `Vector2` 转成 NDC（-1~1），再交给 `Raycaster.setFromCamera()`，拾取坐标才对。
- `ShaderMaterial.uniforms` 是 JS 与 GLSL 的通道；每帧改 `uniforms.uTime.value`，GPU 才会收到新值。

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [02 · API 速查总表](</00-学习路径/02 · API 速查总表>)
- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)
- [18 · 物理引擎集成](</04-进阶特性/18 · 物理引擎集成>)
- [API 01 · 全局约定与常量](</06-API速查手册/API 01 · 全局约定与常量>)
- [03 · 设备状态与实时数据驱动](</10-数字孪生与数字工厂/03 · 设备状态与实时数据驱动>)
- [05 · 动画缓动实验室](</11-交互实验室/05 · 动画缓动实验室>)
- [案例 15 · 拖拽摆放物体](</12-更多实战案例/案例 15 · 拖拽摆放物体>)
- [案例 16 · 第一人称漫游](</12-更多实战案例/案例 16 · 第一人称漫游>)
- [案例 17 · 布料模拟](</12-更多实战案例/案例 17 · 布料模拟>)
- [案例 18 · 分形粒子树](</12-更多实战案例/案例 18 · 分形粒子树>)
- [案例 19 · 音频可视化](</12-更多实战案例/案例 19 · 音频可视化>)
- [案例 20 · 多点触控手势](</12-更多实战案例/案例 20 · 多点触控手势>)
- 另有 2 篇，见 [知识关系图](</00-学习路径/05 · 知识关系图>)

**依据与校验**：Three.js r187 ｜ Vector2 文档：[官方文档](https://threejs.org/docs/pages/Vector2.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
