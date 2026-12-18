---
type: reference
description: BufferGeometry、BufferAttribute 与全部内置几何体的构造参数速查。
template: manual
---

# API 06 · 几何体全参考

> **查什么**：BufferGeometry、BufferAttribute 与全部内置几何体的构造参数速查。 官方 API 可对照：[BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html) · [BufferAttribute](https://threejs.org/docs/pages/BufferAttribute.html) · [BoxGeometry](https://threejs.org/docs/pages/BoxGeometry.html) · [SphereGeometry](https://threejs.org/docs/pages/SphereGeometry.html) · [PlaneGeometry](https://threejs.org/docs/pages/PlaneGeometry.html) · [CylinderGeometry](https://threejs.org/docs/pages/CylinderGeometry.html) · [TorusGeometry](https://threejs.org/docs/pages/TorusGeometry.html) · [ExtrudeGeometry](https://threejs.org/docs/pages/ExtrudeGeometry.html) · [LatheGeometry](https://threejs.org/docs/pages/LatheGeometry.html) · [TubeGeometry](https://threejs.org/docs/pages/TubeGeometry.html)（便于后续版本升级比对）。
>
> **什么时候看**：选内置几何体、查构造参数或自定义 BufferGeometry 时 ｜ **什么时候跳过**：还没用过任何几何体——先看 [05 · 几何体与材质](</02-核心概念/05 · 几何体与材质>)
> **知识链路**：[05 · 几何体与材质](</02-核心概念/05 · 几何体与材质>) → **本篇 API 06 · 几何体全参考** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 知道「几何体 = 顶点 + 索引」，与材质分离
- 会 `new THREE.BoxGeometry(1,1,1)`

## 常见误区
- 把已弃用的 `Geometry` 写进新代码——r125 起只有 BufferGeometry
- 修改顶点后忘 `geometry.attributes.position.needsUpdate = true`

## 读后自检
- 能说出内置几何体的构造参数含义（分段数决定平滑度）
- 知道 `mergeVertices` / `toNonIndexed` 什么时候用

## 下一站
- [材质基类](</06-API速查手册/API 07 · Material 基类与基础材质>)——几何体穿上材质才可见
- [数学工具类](</06-API速查手册/API 11 · 数学工具类全参考>)——自己造几何体需要向量运算
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 摆标准方块 / 球 / 圆柱 | `new THREE.BoxGeometry(1,1,1)`、`SphereGeometry(1,32,16)` | 别手写 BufferGeometry 顶点——内置几何体已算好法线和 UV |
| 做自定义形状（地形 / 异形面） | `new THREE.BufferGeometry()` + `setAttribute('position', new THREE.BufferAttribute(arr, 3))` + `computeVertexNormals()` | 别硬套内置几何体——参数化形状表达不了任意拓扑 |
| 改了顶点数据要让 GPU 更新 | `attribute.needsUpdate = true` | 别只改 `attribute.array`——不设 needsUpdate，GPU 不会重传，画面不变 |
| 一个几何体分区域用不同材质 | `geometry.addGroup(start, count, materialIndex)` + `new Mesh(geo, [matA, matB])` | 别叠多个 Mesh——分组一次提交且共享同一几何体 |
| 只画外轮廓做描边 | `new THREE.EdgesGeometry(geometry, 1)` + `LineSegments` | 别用 `WireframeGeometry`——它连三角面的对角线都画，不是想要的外轮廓 |
| 摆几千个相同物体（草 / 星星） | `new THREE.InstancedMesh(geo, mat, count)`（详见 [API 15](</06-API速查手册/API 15 · 物体类型全参考>)） | 别 `new Mesh` 几千次——每次一个 draw call，帧率被拖垮；几何体各不相同时用 `BatchedMesh` |

::: warning 一个高频误区
两个常见坑：一是改了 `BufferAttribute.array` 里的数据却忘了设 `attribute.needsUpdate = true`，GPU 不会重新上传，画面毫无变化，让人以为 API 失效；二是切换场景时只 `scene.remove(mesh)` 而不调 `geometry.dispose()`，GPU 显存不会自动回收，反复切换会持续泄漏直到页面崩溃。另外内置几何体的分段数别无脑拉满——`SphereGeometry` 默认 32×16 通常够用，设成 128×64 会让三角形数暴涨。
:::

## 一、BufferGeometry（基类）

所有几何体的基类，也是自定义几何体的方式。

### 构造

```js
const geometry = new THREE.BufferGeometry();
```

### 属性

| 属性 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `attributes` | `object` | `{}` | 所有属性数据，如 `position`、`normal`、`uv` |
| `index` | `BufferAttribute \| null` | `null` | 索引数据（复用顶点） |
| `groups` | `Array` | `[]` | 分组，用于多材质 |
| `boundingBox` | `Box3 \| null` | `null` | 包围盒（需 compute 后才有效） |
| `boundingSphere` | `Sphere \| null` | `null` | 包围球（视锥剔除用） |
| `drawRange` | `object` | `{start:0, count:Infinity}` | 只绘制指定范围的顶点 |
| `userData` | `object` | `{}` | 自定义数据 |

### 方法

| 方法 | 参数 | 说明 |
|---|---|---|
| `setAttribute(name, attribute)` | `string, BufferAttribute` | 设置顶点属性 |
| `getAttribute(name)` | `string` | 获取属性 |
| `deleteAttribute(name)` | `string` | 删除属性 |
| `hasAttribute(name)` | `string` | 是否存在某属性 |
| `setIndex(index)` | `BufferAttribute \| number[]` | 设置索引 |
| `getIndex()` | — | 获取索引 |
| `computeVertexNormals()` | — | 根据位置计算法线 |
| `computeBoundingBox()` | — | 计算包围盒 |
| `computeBoundingSphere()` | — | 计算包围球 |
| `computeTangents()` | — | 计算切线（法线贴图需要） |
| `center()` | — | 把几何体移到原点（居中） |
| `translate(x,y,z)` | `number...` | 平移所有顶点 |
| `rotateX/Y/Z(angle)` | `number` | 旋转所有顶点 |
| `scale(x,y,z)` | `number...` | 缩放所有顶点 |
| `applyMatrix4(matrix)` | `Matrix4` | 应用变换矩阵（原地修改顶点） |
| `addGroup(start, count, materialIndex)` | `number...` | 添加材质分组 |
| `clearGroups()` | — | 清空分组 |
| `setDrawRange(start, count)` | `number...` | 设置绘制范围 |
| `clone()` | — | 克隆几何体（深拷贝数据） |
| `copy(source)` | `BufferGeometry` | 复制 |
| `toJSON()` | — | 序列化 |
| `dispose()` | — | **释放 GPU 显存** |

::: tip 这几个什么时候用
- **`computeVertexNormals()`**：自己用 `setAttribute('position', ...)` 手搓几何体后，必须调它算法线，否则光照全是黑的。
- **`computeBoundingBox()` / `computeBoundingSphere()`**：改过顶点位置后调一次，更新包围盒/球。做射线拾取、视锥剔除、碰撞检测时 Three.js 靠它判断，不更新会「明明看得见却被剔掉」。
- **`computeTangents()`**：用**法线贴图**前要调（且几何体必须有 `uv` 和 `normal`），否则法线贴图算不出正确的切线空间。
- **`center()`**：模型导入后不在原点、想让它居中，一行 `geometry.center()` 搞定，不用手算包围盒再平移。
- **`translate() / rotateX() / applyMatrix4()`**：**直接改顶点数据**（永久生效），和 `mesh.position`（改物体变换、不动顶点）是两回事。要合并几何体、烘焙变换时用前者。
- **`setDrawRange()`**：只画几何体的一部分顶点/索引，做进度揭示、分段绘制时用。
- **`dispose()`**：几何体不再用时释放显存。删物体时 `scene.remove()` 不够，必须补上它，否则切几次场景就泄漏。
:::

### 内置属性名

| 名称 | 分量数 | 说明 |
|---|---|---|
| `position` | 3 | 顶点位置（必需） |
| `normal` | 3 | 法线（光照需要） |
| `uv` | 2 | 纹理坐标 |
| `uv1` / `uv2` / `uv3` | 2 | 多套 UV（aoMap 用 uv1） |
| `color` | 3 或 4 | 顶点颜色 |
| `tangent` | 4 | 切线（法线贴图） |

::: warning uv2 的老写法在 r187 会失效
很多老教程这么写，想给 AO 贴图准备第二套 UV：

```js
// ❌ 老写法：r187 下 aoMap 默认走 channel 0（uv），这份 uv2 用不上
geometry.setAttribute('uv2', new THREE.Float32BufferAttribute(geometry.attributes.uv.array, 2))
```

r187 用 `texture.channel` 决定贴图读哪套 UV（`0→uv`、`1→uv1`、`2→uv2`），且「第二套」标准名已改成 **`uv1`**。正确写法是给贴图显式指定通道：

```js
// ✅ 新写法
geometry.setAttribute('uv1', new THREE.Float32BufferAttribute(geometry.attributes.uv.array, 2))
aoTexture.channel = 1;  // 告诉 AO 贴图去读 uv1
```
:::

**参考**：[材质贴图配套属性](</06-API速查手册/API 07 · Material 基类与基础材质>)

### 自定义几何体模板

```js
const geo = new THREE.BufferGeometry();
const positions = new Float32Array([
  -1,-1,0,  1,-1,0,  0,1,0  // 三角形的三个顶点
]);
const indices = [0, 1, 2];

geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
geo.setIndex(indices);
geo.computeVertexNormals();
geo.computeBoundingSphere();
```

::: warning 注意
删除/替换几何体时，务必调用旧几何体的 `dispose()` 释放显存，否则内存泄漏。
:::

## 二、BufferAttribute

```js
new THREE.BufferAttribute(array, itemSize, normalized)
```

| 参数 | 类型 | 说明 |
|---|---|---|
| `array` | `TypedArray` | 数据数组（Float32Array 等） |
| `itemSize` | `number` | 每个顶点占几个分量（position=3, uv=2） |
| `normalized` | `boolean` | 是否归一化到 0~1（用于整数类型） |

| 方法 | 说明 |
|---|---|
| `setX/Y/Z/W(index, value)` | 设置分量 |
| `getX/Y/Z/W(index)` | 读取分量 |
| `setUsage(usage)` | 设置用途（StaticDrawUsage 等） |
| `needsUpdate = true` | **改数据后必须设**，通知 GPU 更新 |
| `clone()` / `copy()` | 克隆 / 复制 |
| `array` | 只读访问底层数组 |

### 先搞懂 Float32Array：顶点数据为什么不用普通数组 {#float-array}

新手写自定义几何体，第一个撞上的就是 `new Float32Array([...])`——明明用普通数组 `[1, 2, 3]` 更顺手，为什么非要套一层？这是整个 BufferGeometry 体系的地基，值得先讲透。

**三个为什么**：

1. **为什么不用普通数组**：GPU 和 JS 是两套内存。上传数据时，普通 JS 数组得先逐个转换再拷贝，慢；`Float32Array` 的内存布局和 GPU 要求的一致，可以整块传输。
2. **为什么是 32 位（float32）不是 64 位**：显卡着色器原生算 32 位单精度浮点。用 JS 默认的 64 位双精度（Number）反而要降级转换，还多占一倍显存。float32 精度约 7 位有效数字，做 3D 坐标够用。
3. **为什么长度是 `count * 3`**：位置是三维向量，每个顶点 3 个数，第 i 个顶点的数据就在 `array[i*3]`、`array[i*3+1]`、`array[i*3+2]`。这就是构造时 `itemSize=3` 的含义——Three.js 按它把一维数组切成一组组顶点。

**各种 TypedArray 分别用在哪**（不是所有属性都用 Float32Array）：

| 数组类型 | 典型用途 | 说明 |
|---|---|---|
| `Float32Array` | 顶点位置、法线、UV、颜色 | 默认选择，浮点属性几乎都用它 |
| `Uint16Array` | 顶点索引（`setIndex`） | 顶点数 < 65535 时够用，省显存；传普通数组时 Three.js 会自动选 |
| `Uint32Array` | 顶点索引 | 索引值 ≥ 65535（大网格）时 Three.js 自动升级到它 |
| `Uint8Array` + `normalized: true` | 颜色、UV 等 | 整数 0~255 自动映射成着色器里的 0~1，比 float32 省 4 倍显存 |
| `Float32BufferAttribute` | 上面所有浮点场景 | **便捷类**，直接传普通数组即可，内部自动 `new Float32Array(...)` |

所以前面的自定义模板可以简化——不必手动 `new Float32Array`：

```js
// 等价写法：便捷类帮你转成 TypedArray
geometry.setAttribute('position', new THREE.Float32BufferAttribute([
  -1,-1,0,  1,-1,0,  0,1,0
], 3));
// 索引传普通数组，Three.js 自动挑 Uint16/Uint32
geometry.setIndex([0, 1, 2]);
```

::: warning 高频坑
- **长度必须是 `itemSize` 的整数倍**：position 用 `itemSize=3`，数组长度就得是 3 的倍数，否则最后几个数凑不成顶点，渲染错位。
- **定长，不能 `push` / `splice`**：TypedArray 建好长度就固定了。粒子系统想"加粒子"得预先开够空间，用重置代替增删（见 [粒子系统的粒子池](</04-进阶特性/15 · 粒子系统>)）。
- **大坐标精度会抖**：float32 只有约 7 位有效数字，场景坐标到几十万时相邻位置会并到同一个值、物体抖动。超大模型要「相机相对原点」（把场景移到相机附近再渲染），别硬扛大坐标。
- **`normalized` 只对整数类型有意义**：给 `Float32Array` 设 `normalized: true` 不起作用；它是把 `Uint8Array` 的 0~255 映射到 0~1 用的。
:::

## 三、内置几何体完整参数

### BoxGeometry（立方体）

```js
new THREE.BoxGeometry(width, height, depth, widthSegments, heightSegments, depthSegments)
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `width` | 1 | X 方向宽度 |
| `height` | 1 | Y 方向高度 |
| `depth` | 1 | Z 方向深度 |
| `widthSegments` | 1 | X 方向分段数 |
| `heightSegments` | 1 | Y 方向分段数 |
| `depthSegments` | 1 | Z 方向分段数 |

::: tip 分段数什么时候才调
默认 1 就够——Box 六个面本来就是平的，分段不会让它更圆滑。只有在**顶点着色器里做形变**（波浪、弯曲）或需要**更细的射线检测/碰撞网格**时才调高，如 `new THREE.BoxGeometry(1,1,1, 32,32,32)`。无脑拉满只会白白堆顶点。
:::

### SphereGeometry（球体）

```js
new THREE.SphereGeometry(radius, widthSegments, heightSegments, phiStart, phiLength, thetaStart, thetaLength)
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `radius` | 1 | 半径 |
| `widthSegments` | 32 | 水平分段（经线数） |
| `heightSegments` | 16 | 垂直分段（纬线数） |
| `phiStart` | 0 | 水平起始角（弧度） |
| `phiLength` | `2π` | 水平跨度 |
| `thetaStart` | 0 | 垂直起始角 |
| `thetaLength` | `π` | 垂直跨度 |

::: tip 半球的画法
`new THREE.SphereGeometry(1, 32, 16, 0, Math.PI*2, 0, Math.PI/2)` —— thetaLength 设 π/2 就是上半球。
:::

### PlaneGeometry（平面）

```js
new THREE.PlaneGeometry(width, height, widthSegments, heightSegments)
```

默认 1×1，躺在 XY 平面、面朝 **+Z**。

::: tip 有正反面：为什么从背面看会消失
平面也有正反面——由三角形**顶点绕序**和**法线**决定，跟有没有厚度无关。默认正面朝 +Z、顶点逆时针排列、法线 `(0,0,1)`；材质默认 `side = FrontSide` 只画正面，从背面（-Z）看会被**背面剔除**，画面里直接消失。

```js
// 做地面：转成水平、法线朝 +Y，相机在上方俯视正好看到正面
mesh.rotation.x = -Math.PI / 2;

// 做布料 / 海面 / 双面墙：两面都要看见
new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
```

`side` 三选一：`FrontSide`（默认，只画正面）/ `DoubleSide`（薄片两面都要画）/ `BackSide`（只画背面，从内部看球体内壁时用）。光照也按法线算，翻面会连明暗一起变。
:::

::: warning 两个坑
- **负缩放会翻面**：`mesh.scale.x = -1` 做镜像会反转绕序，正面变背面、物体消失——设 `DoubleSide` 或重算法线。
- **`BackSide` 不是"双面"**：它只画背面，正面反而消失。想两面都看见只能是 `DoubleSide`。
:::

### CylinderGeometry（圆柱）

```js
new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments, heightSegments, openEnded, thetaStart, thetaLength)
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `radiusTop` | 1 | 顶面半径 |
| `radiusBottom` | 1 | 底面半径 |
| `height` | 1 | 高 |
| `radialSegments` | 32 | 圆周分段 |
| `heightSegments` | 1 | 高度分段 |
| `openEnded` | `false` | 是否无顶底盖 |
| `thetaStart` / `thetaLength` | `0` / `2π` | 圆周起止角 |

::: tip 圆锥 / 圆台
顶面半径 0 = 圆锥；顶底半径不同 = 圆台。
:::

### ConeGeometry（圆锥）

```js
new THREE.ConeGeometry(radius, height, radialSegments, heightSegments, openEnded, thetaStart, thetaLength)
```

等价于 `CylinderGeometry(0, radius, height, ...)`。默认半径 1、高 1。

### TorusGeometry（圆环/甜甜圈）

```js
new THREE.TorusGeometry(radius, tube, radialSegments, tubularSegments, arc)
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `radius` | 1 | 环中心到管中心的距离 |
| `tube` | 0.4 | 管的半径 |
| `radialSegments` | 12 | 管截面分段 |
| `tubularSegments` | 48 | 环周分段 |
| `arc` | `2π` | 圆环跨度（可做部分环） |

::: tip 做部分环
`arc` 设成 `Math.PI` 就是半环，设成 `Math.PI * 1.5` 是 3/4 环——做进度条、表盘刻度时直接改它，不用自己去裁整环。
:::

### TorusKnotGeometry（环面扭结）

```js
new THREE.TorusKnotGeometry(radius, tube, tubularSegments, radialSegments, p, q)
```

默认：`radius=1, tube=0.4, tubularSegments=64, radialSegments=8, p=2, q=3`。`p`、`q` 控制缠绕方式，改它能得到各种奇妙形状。

### 多面体家族

```js
new THREE.IcosahedronGeometry(radius, detail)   // 二十面体
new THREE.DodecahedronGeometry(radius, detail)  // 十二面体
new THREE.OctahedronGeometry(radius, detail)    // 八面体
new THREE.TetrahedronGeometry(radius, detail)   // 四面体
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `radius` | 1 | 外接球半径 |
| `detail` | 0 | 细分等级：0=棱角分明，1/2/3 越细分越接近球 |

### 圆与环

```js
new THREE.CircleGeometry(radius, segments, thetaStart, thetaLength)  // 实心圆盘
new THREE.RingGeometry(innerRadius, outerRadius, thetaSegments, phiSegments, thetaStart, thetaLength) // 圆环
```

::: tip 做饼图 / 圆环图
两个几何体都支持 `thetaStart` + `thetaLength` 截取扇形——这是做饼图、仪表盘圆环的直接手段，不用手写顶点。和 PlaneGeometry 一样，默认面朝 +Z，做地面/平铺 UI 记得 `rotation.x = -Math.PI / 2`；从背面看会消失就设 `DoubleSide`。
:::

### CapsuleGeometry（胶囊体）

```js
new THREE.CapsuleGeometry(radius, length, capSegments, radialSegments)
```

默认：`radius=1, length=1, capSegments=4, radialSegments=8`。

### LatheGeometry（旋转体）

```js
new THREE.LatheGeometry(points, segments, phiStart, phiLength)
```

| 参数 | 说明 |
|---|---|
| `points` | `Vector2[]`，轮廓线（旋转轴是 Y 轴） |
| `segments` | 旋转分段数，默认 12 |
| `phiStart` / `phiLength` | 起止角 |

```js
const points = [];
for (let i = 0; i < 10; i++) points.push(new THREE.Vector2(Math.sin(i*0.2)*2+2, i));
const vase = new THREE.Mesh(new THREE.LatheGeometry(points), material);
```

### ExtrudeGeometry（挤出）

```js
new THREE.ExtrudeGeometry(shapes, options)
```

| options | 默认值 | 说明 |
|---|---|---|
| `depth` | 1 | 挤出深度 |
| `bevelEnabled` | `true` | 是否倒角 |
| `bevelThickness` | 0.2 | 倒角厚度 |
| `bevelSize` | 0.1 | 倒角大小 |
| `bevelSegments` | 3 | 倒角分段 |
| `steps` | 1 | 挤出步数 |
| `curveSegments` | 12 | 曲线分段 |

::: tip 用 Shape 挖洞（做带孔的零件 / 文字）
先画外轮廓 `Shape`，把内孔作为 `Path` 加到 `shape.holes`，再喂给 ExtrudeGeometry——这就是文字「口/日/回」能镂空、机械零件能打孔的原理：

```js
const shape = new THREE.Shape();
shape.absarc(0, 0, 5, 0, Math.PI * 2);        // 外圆
const hole = new THREE.Path();
hole.absarc(0, 0, 2, 0, Math.PI * 2, true);   // 内孔（顺时针）
shape.holes.push(hole);
const geo = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
```

注意内孔路径要**反向**（顺时针），否则洞填不满。倒角虽好看，但会显著增加顶点数，长文字慎用。
:::

### TubeGeometry（管道）

```js
new THREE.TubeGeometry(path, tubularSegments, radius, radialSegments, closed)
```

| 参数 | 默认值 | 说明 |
|---|---|---|
| `path` | — | `Curve` 对象（如 CatmullRomCurve3） |
| `tubularSegments` | 64 | 沿路径分段 |
| `radius` | 1 | 管半径 |
| `radialSegments` | 8 | 截面分段 |
| `closed` | `false` | 是否闭合 |

### ShapeGeometry / TextGeometry

```js
new THREE.ShapeGeometry(shapes, curveSegments) // 2D 形状
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
new THREE.TextGeometry(text, { font, size, depth, curveSegments, bevelEnabled }) // 3D 文字（需先加载字体）
```

#### TextGeometry 参数详解

`TextGeometry` 继承 `ExtrudeGeometry`——前半段参数控制「字长什么样」，后半段控制「怎么挤出」。全部参数如下（默认值取自 r187 源码）：

| 参数 | 类型 | 默认值 | 作用 | 调参提示 |
|---|---|---|---|---|
| `font` | `Font` | 必填 | 字体对象，由 `FontLoader.parse()` 或 `load()` 得到 | 不传会生成空几何体；字形表里没有的字符会被**静默忽略** |
| `size` | `number` | `100` | 字号，单位是字体的设计单位 | 不是屏幕像素！字体 resolution 通常是 1000，`size: 1` 的字高约 1 个世界单位 |
| `depth` | `number` | `50` | 沿 Z 轴的挤出厚度 | `0` 是纯平 2D 字；做立体字常设 `0.2~0.6`（配合 `size: 1`） |
| `curveSegments` | `number` | `12` | 曲线细分段数 | 边缘锯齿就调高（8~12 够用）；越高顶点越多 |
| `steps` | `number` | `1` | 沿深度方向的分段数 | 一般不用动；要做沿厚度方向的形变才调高 |
| `bevelEnabled` | `boolean` | `false` | 是否开启倒角 | 开倒角才有边缘高光，是「精致感」的来源 |
| `bevelThickness` | `number` | `10` | 倒角向里陷入的深度 | 相对 `size` 取值，常设 `0.02~0.05` |
| `bevelSize` | `number` | `8` | 倒角向外扩出的距离 | 太大会让字糊成一团 |
| `bevelOffset` | `number` | `0` | 倒角相对轮廓的起始偏移 | 负值让倒角内缩，几乎用不到 |
| `bevelSegments` | `number` | `3` | 倒角的层数 | 1~3 足够，再多肉眼难分辨 |
| `direction` | `string` | `'ltr'` | 文字方向：`ltr` / `rtl` / `tb` | 做竖排或阿拉伯语时用 |
| `extrudePath` | `Curve` | `null` | 沿一条 3D 曲线挤出 | 开启后**不支持倒角**；做沿弧线排列的文字 |
| `UVGenerator` | `Object` | 内置 | 自定义 UV 生成规则 | 需要给文字贴特殊纹理时才改 |

::: warning 默认值的「单位陷阱」
`size` 默认 100、`depth` 默认 50、`bevelThickness` 默认 10——这些是 typeface 字体的**设计单位**，不是世界单位。直接照抄会得到一个巨大以至于看不见的字。实际项目要么按 `size: 1` 这类小值重设所有参数，要么整体 `scale` 缩小。案例 13 用的是 `size: 2.2 / depth: 0.6 / bevelThickness: 0.08` 这套协调的小值。
:::

::: tip 想跑起来看效果
TextGeometry 需要配合 FontLoader 加载字体，还有「字体文件不在 npm 包里」「中文显示不了」等坑。完整可跑示例见 [案例 13 · 3D 立体文字](</07-实战案例集/案例 13 · 3D 立体文字>)，方案选型见 [3D 文字与字体](</04-进阶特性/17 · 3D 文字与字体>)；想拖动滑块实时看每个参数的效果，去 [字体实验室](</11-交互实验室/08 · 字体实验室>)。
:::

### EdgesGeometry / WireframeGeometry

```js
new THREE.EdgesGeometry(geometry, thresholdAngle) // 只保留夹角大于阈值的边
new THREE.WireframeGeometry(geometry)             // 所有边
```

配合 `LineSegments` 做描边效果。

## 四、几何体选择速查

| 想要 | 用这个 |
|---|---|
| 方块 / 盒子 | BoxGeometry |
| 球 / 半球 | SphereGeometry |
| 平面 / 地面 | PlaneGeometry |
| 柱子 / 圆锥 / 圆台 | CylinderGeometry / ConeGeometry |
| 甜甜圈 | TorusGeometry |
| 花瓶 / 旋转对称体 | LatheGeometry |
| 自定义 2D 形状挤出 | ExtrudeGeometry |
| 沿路径的管子 | TubeGeometry |
| 3D 文字 | TextGeometry |
| 只要边框 | EdgesGeometry |

::: details 附录：大白话、设计意图与关联

**大白话理解**

把几何体想成「积木的形状模具」——BufferGeometry 是能自己捏泥巴的散装零件（`position`、`normal`、`uv` 属性），内置几何体是现成的标准积木（盒子、球、圆柱），拿来即用。要重复摆一千个相同积木时，改用 InstancedMesh 一次提交，而不是造一千个 Mesh。

`Float32Array` 是 JavaScript 的**类型化数组（TypedArray）**：一段连续内存里的 32 位浮点数。普通数组 `[1, 2, 3]` 是 JS 对象，元素东一块西一块存着，还带各种额外信息；`Float32Array` 则像一排紧挨着的格子，每个格子固定 4 字节，里面只有数字。

GPU 要的就是这种「整齐、连续、纯数字」的内存块——它能整块拷过去，不用逐个拆 JS 对象。所以 Three.js 的顶点数据全都用它。

**为什么这么设计**

几何体决定了物体的形状。内置几何体覆盖大多数常见形状，BufferGeometry 则是自定义形状的入口。搞清楚参数表和顶点数据结构，才知道该用现成的还是自己造。

**怎么用这篇**

先从内置几何体表里找有没有现成形状，有的话直接传参用。没有再往下看 BufferGeometry 和 BufferAttribute，自己写顶点时务必注意索引和 needsUpdate。

**常见搭配**

- 自定义几何体靠 `setAttribute()` 挂 `BufferAttribute`，position/normal/uv 都是这样喂给 GPU 的。
- 几何体只管形状，必须和材质一起 `new Mesh(geometry, material)` 才能进场景渲染。
- 先定义 `CatmullRomCurve3` 路径，再喂给 `TubeGeometry` 生成管道，比手写顶点省事。

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [01 · 7 天学习路线图](</00-学习路径/01 · 7 天学习路线图>)
- [02 · API 速查总表](</00-学习路径/02 · API 速查总表>)
- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)
- [05 · 几何体与材质](</02-核心概念/05 · 几何体与材质>)
- [11 · 纹理贴图](</04-进阶特性/11 · 纹理贴图>)
- [17 · 3D 文字与字体](</04-进阶特性/17 · 3D 文字与字体>)
- [API 07 · Material 基类与基础材质](</06-API速查手册/API 07 · Material 基类与基础材质>)
- [案例 13 · 3D 立体文字](</07-实战案例集/案例 13 · 3D 立体文字>)
- [06 · 粒子系统实验室](</11-交互实验室/06 · 粒子系统实验室>)
- [08 · 字体实验室](</11-交互实验室/08 · 字体实验室>)
- [案例 15 · 拖拽摆放物体](</12-更多实战案例/案例 15 · 拖拽摆放物体>)
- [案例 16 · 第一人称漫游](</12-更多实战案例/案例 16 · 第一人称漫游>)
- 另有 7 篇，见 [知识关系图](</00-学习路径/05 · 知识关系图>)

**依据与校验**：Three.js r187 ｜ BufferGeometry 文档：[官方文档](https://threejs.org/docs/pages/BufferGeometry.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
