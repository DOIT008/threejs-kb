---
type: reference
description: 按官网分类列出核心类与常用 Addons，并标注本库对应讲解篇章。
template: manual
---

# 官网 API 全索引

> **查什么**：按官网分类列出核心类与常用 Addons，并标注本库对应讲解篇章。
>
> **什么时候看**：想找某个类在官网文档的位置，或从 Addons 大全里看本库讲了哪些时 ｜ **什么时候跳过**：只查用法——直接用 [API 速查总表](</00-学习路径/02 · API 速查总表>)
> **知识链路**：[05 · 几何体与材质](</02-核心概念/05 · 几何体与材质>) → **本篇 06 · 官网 API 全索引** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

::: info 这篇解决什么问题
Three.js 官网（threejs.org/docs）的 API 列表按 Core / Helpers / Lights / Materials / Math / Objects / Textures / Addons 等分类，有几百个类。这篇把**官网能查到的核心类与常用 Addons 全部列出**，并标注本库在哪一篇讲了它——做到「官网有的，这里能查到；想深挖，一点就到详解」。基于 **r187** 官方文档分类整理。
:::

::: warning 覆盖口径（先说清楚）
本索引收录的是**官网 r187 核心 API + 高频 Addons**：共 129 个索引行，其中 122 行可直接跳到本库详解，7 行标为「官网专属」。官网全量文档还包含 Nodes（100+ 类）、TSL（数百个函数）、40+ 种格式加载器、49 个着色器等；本库对这些采用「体系地图 + 用到再查官网」的策略，不逐类展开。

一句话：**常用 API 基本全覆盖，官网全量 API 不是 1:1 复刻**。没找到的类先用右上搜索，搜不到再点官网链接。
:::

::: tip 大白话时间
这不是让你背 API 的清单，而是一张**地图**。官网 API 一样，你不需要全都记，只需要「知道有这回事、用的时候能查到、查到后知道去哪看详细用法和坑」。这篇就是那本索引。
:::

## 前置知识
- 知道 Three.js 官网文档按「类」组织，每类一个页面
- 想系统过一遍官方 API 或找某个类在官网的位置

## 常见误区
- 把索引当教程通读——它只是地图，深度内容在站内各篇
- 忽略「核心 API / 场景相机 / 几何体」分组：按分类定位比按字母翻快得多

## 读后自检
- 能按分类说出官网文档的组织方式
- 能根据类名（如 `GLTFLoader`）定位到对应官方页

## 下一站
- 按索引跳 [API 速查手册](</06-API速查手册/API 01 · 全局约定与常量>) 获取带中文注释的参数速查
- 官方页与站内篇对照读，官方页看签名、站内篇看坑
## 怎么用这张索引引

- 想找某个**核心类**（如 `Vector3`、`SpotLight`）→ 在下面「核心 API」按分类找，点「本库」列跳到详解
- 想找某个**扩展模块**（如 `OrbitControls`、`GLTFLoader`、`EffectComposer`）→ 看「官方 Addons」段
- 表里标「官网专属」的，是本库正文未展开、但官网有的类——多数是极小众类型，点官网链接即可
- WebGPU / TSL 那一大批节点类本库不逐个展开，用[API 24 体系地图](</06-API速查手册/API 24 · WebGPU 与 TSL 节点体系>)按类目定位
- 全库站内搜索（右上「搜索文档」）也能直接搜类名

## 一、核心 API（Core）

官网 Core 分类下的基础类。

| 类 | 一句话 | 本库 |
|---|---|---|
| `Object3D` | 所有可摆放物体的基类，`add`/`position`/`rotation`/`scale` | [API 02](</06-API速查手册/API 02 · Object3D 全参考>) |
| `BufferAttribute` | 顶点属性的数据容器（位置/法线/UV/颜色） | [API 06 #float-array](</06-API速查手册/API 06 · 几何体全参考#float-array>) |
| `BufferGeometry` | 几何体基类，挂各种 attribute | [API 06](</06-API速查手册/API 06 · 几何体全参考>) |
| `Raycaster` | 射线投射，鼠标拾取的基石 | [API 12 #raycaster](</06-API速查手册/API 12 · Raycaster 与交互#raycaster>) |
| `Clock` / `Timer` | 时间工具；r187 主推 Timer | [API 19](</06-API速查手册/API 19 · 曲线与事件系统>)、[API 13](</06-API速查手册/API 13 · 动画系统全参考>) |
| `EventDispatcher` | 事件派发基类，`addEventListener` | [API 19](</06-API速查手册/API 19 · 曲线与事件系统>) |
| `Layers` | 图层，控制相机/光线看到哪些物体 | [API 03](</06-API速查手册/API 03 · Scene - Group - Layers>) |
| `Uniform` / `UniformsGroup` | 着色器 uniform 数据 | [API 21](</06-API速查手册/API 21 · 加载器与资源工具全参考>) |

## 二、场景与相机（Scenes / Cameras）

| 类 | 一句话 | 本库 |
|---|---|---|
| `Scene` | 场景根节点，装所有物体 | [API 03](</06-API速查手册/API 03 · Scene - Group - Layers>) |
| `Group` | 分组容器，批量变换 | [API 03](</06-API速查手册/API 03 · Scene - Group - Layers>) |
| `Fog` / `FogExp2` | 线性雾 / 指数雾 | [API 03](</06-API速查手册/API 03 · Scene - Group - Layers>) |
| `Camera` | 相机基类 | [API 04](</06-API速查手册/API 04 · 相机全参考>) |
| `PerspectiveCamera` | 透视相机（近大远小） | [API 04](</06-API速查手册/API 04 · 相机全参考>) |
| `OrthographicCamera` | 正交相机（远近等大） | [API 04](</06-API速查手册/API 04 · 相机全参考>) |
| `CubeCamera` | 六面相机，做实时反射 | [API 18](</06-API速查手册/API 18 · 渲染目标与调试>) |
| `ArrayCamera` | 多相机数组（VR 用） | [API 04](</06-API速查手册/API 04 · 相机全参考>) |
| `StereoCamera` | 立体相机（左右眼） | 官网专属（VR 进阶） |

## 三、几何体（Geometries）

| 类 | 一句话 | 本库 |
|---|---|---|
| `BoxGeometry` | 立方体 | [API 06](</06-API速查手册/API 06 · 几何体全参考>) |
| `PlaneGeometry` | 平面（有正反面） | [API 06](</06-API速查手册/API 06 · 几何体全参考>) |
| `SphereGeometry` / `CircleGeometry` | 球 / 圆 | [API 06](</06-API速查手册/API 06 · 几何体全参考>) |
| `CylinderGeometry` / `ConeGeometry` | 圆柱 / 圆锥 | [API 06](</06-API速查手册/API 06 · 几何体全参考>) |
| `TorusGeometry` / `TorusKnotGeometry` | 圆环 / 环面纽结 | [API 06](</06-API速查手册/API 06 · 几何体全参考>) |
| `CapsuleGeometry` | 胶囊体 | [API 06](</06-API速查手册/API 06 · 几何体全参考>) |
| `LatheGeometry` | 旋转成型（车削） | [API 06](</06-API速查手册/API 06 · 几何体全参考>) |
| `ExtrudeGeometry` / `ShapeGeometry` | 拉伸 / 2D 形状 | [API 06](</06-API速查手册/API 06 · 几何体全参考>) |
| `TubeGeometry` | 沿曲线管道 | [API 06](</06-API速查手册/API 06 · 几何体全参考>) |
| `EdgesGeometry` / `WireframeGeometry` | 边线 / 线框 | [API 06](</06-API速查手册/API 06 · 几何体全参考>) |
| `PolyhedronGeometry` 系列 | 多面体（二十/十二/八/四面体） | [API 06](</06-API速查手册/API 06 · 几何体全参考>) |
| `TextGeometry` | 3D 文字（Addon） | [API 06](</06-API速查手册/API 06 · 几何体全参考>)、[3D 文字篇](</04-进阶特性/17 · 3D 文字与字体>) |

## 四、材质（Materials）

| 类 | 一句话 | 本库 |
|---|---|---|
| `Material` | 材质基类（transparent/opacity/vertexColors 等） | [API 07](</06-API速查手册/API 07 · Material 基类与基础材质>) |
| `MeshBasicMaterial` | 基础材质（不受光） | [API 07](</06-API速查手册/API 07 · Material 基类与基础材质>) |
| `MeshLambertMaterial` / `MeshPhongMaterial` / `MeshToonMaterial` | 漫反射 / 高光 / 卡通 | [API 07](</06-API速查手册/API 07 · Material 基类与基础材质>) |
| `MeshStandardMaterial` / `MeshPhysicalMaterial` | PBR 标准 / 物理材质 | [API 08](</06-API速查手册/API 08 · PBR 与特殊材质>) |
| `MeshNormalMaterial` / `MeshDepthMaterial` / `MeshDistanceMaterial` | 法线 / 深度 / 距离（调试用） | [API 08](</06-API速查手册/API 08 · PBR 与特殊材质>) |
| `MeshMatcapMaterial` | 材质捕获（无需灯光） | [API 07](</06-API速查手册/API 07 · Material 基类与基础材质>) |
| `ShaderMaterial` / `RawShaderMaterial` | 自定义着色器 | [API 08](</06-API速查手册/API 08 · PBR 与特殊材质>)、[着色器篇](</04-进阶特性/14 · 着色器入门>) |
| `SpriteMaterial` / `PointsMaterial` | 精灵 / 点 | [API 08](</06-API速查手册/API 08 · PBR 与特殊材质>) |
| `LineBasicMaterial` / `LineDashedMaterial` | 线 / 虚线 | [API 08](</06-API速查手册/API 08 · PBR 与特殊材质>) |
| `ShadowMaterial` | 只显示阴影 | [API 07](</06-API速查手册/API 07 · Material 基类与基础材质>) |

## 五、纹理（Textures）

| 类 | 一句话 | 本库 |
|---|---|---|
| `Texture` | 纹理基类（channel/colorSpace/wrap/filter） | [API 10](</06-API速查手册/API 10 · 纹理与加载器全参考>) |
| `CanvasTexture` | 从 canvas 生成纹理 | [纹理篇](</04-进阶特性/11 · 纹理贴图>) |
| `CubeTexture` | 立方体贴图（天空盒/反射） | [API 10](</06-API速查手册/API 10 · 纹理与加载器全参考>) |
| `DataTexture` | 从像素数组生成纹理 | [API 18](</06-API速查手册/API 18 · 渲染目标与调试>) |
| `DepthTexture` | 深度纹理（SSAO/软粒子） | [API 18](</06-API速查手册/API 18 · 渲染目标与调试>) |
| `CompressedTexture` | 压缩纹理（KTX2/Basis） | [glTF 优化](</09-生产级专题/02 · glTF 优化管线>) |
| `VideoTexture` | 视频当纹理 | 官网专属（原理同 CanvasTexture） |
| `DataArrayTexture` / `Data3DTexture` | 纹理数组 / 3D 纹理 | 官网专属（体积渲染进阶） |

## 六、光照（Lights）

| 类 | 一句话 | 本库 |
|---|---|---|
| `Light` | 光照基类 | [API 09](</06-API速查手册/API 09 · 光照与阴影全参考>) |
| `AmbientLight` | 环境光 | [核心概念 07](</02-核心概念/07 · 光照与阴影>)、[API 09](</06-API速查手册/API 09 · 光照与阴影全参考>) |
| `DirectionalLight` | 平行光（太阳） | [API 09](</06-API速查手册/API 09 · 光照与阴影全参考>) |
| `PointLight` | 点光源（灯泡） | [API 09](</06-API速查手册/API 09 · 光照与阴影全参考>) |
| `SpotLight` | 聚光灯 | [API 09](</06-API速查手册/API 09 · 光照与阴影全参考>) |
| `HemisphereLight` | 半球光（天空/地面） | [API 09](</06-API速查手册/API 09 · 光照与阴影全参考>) |
| `RectAreaLight` | 面光源（灯管/窗） | [API 09](</06-API速查手册/API 09 · 光照与阴影全参考>) |
| `LightProbe` | 光照探针 | [API 09](</06-API速查手册/API 09 · 光照与阴影全参考>) |
| `LightShadow` 及各灯 Shadow | 阴影相机与参数 | [API 09](</06-API速查手册/API 09 · 光照与阴影全参考>) |

## 七、辅助器（Helpers）

| 类 | 一句话 | 本库 |
|---|---|---|
| `AxesHelper` | 坐标轴（红X绿Y蓝Z） | [API 18](</06-API速查手册/API 18 · 渲染目标与调试>) |
| `GridHelper` / `PolarGridHelper` | 网格 / 极坐标网格 | [API 18](</06-API速查手册/API 18 · 渲染目标与调试>) |
| `BoxHelper` / `Box3Helper` | 物体包围盒 / Box3 可视化 | [API 18](</06-API速查手册/API 18 · 渲染目标与调试>) |
| `CameraHelper` | 相机视锥 / 阴影相机范围 | [API 04](</06-API速查手册/API 04 · 相机全参考>)、[API 18](</06-API速查手册/API 18 · 渲染目标与调试>) |
| `ArrowHelper` | 箭头（方向/法线可视化） | [API 18](</06-API速查手册/API 18 · 渲染目标与调试>) |
| `PlaneHelper` | 平面可视化 | 官网专属（见 API 18 调试工具） |
| `DirectionalLightHelper` / `PointLightHelper` / `SpotLightHelper` / `HemisphereLightHelper` | 各灯光范围 | [API 09](</06-API速查手册/API 09 · 光照与阴影全参考>) |
| `RectAreaLightHelper` | 面光源范围（Addon） | [API 09](</06-API速查手册/API 09 · 光照与阴影全参考>) |
| `SkeletonHelper` | 骨骼可视化 | [API 18](</06-API速查手册/API 18 · 渲染目标与调试>) |
| `VertexNormalsHelper` / `FaceNormalsHelper` | 顶点/面法线（Addon） | [API 18](</06-API速查手册/API 18 · 渲染目标与调试>) |

## 八、物体（Objects）

| 类 | 一句话 | 本库 |
|---|---|---|
| `Mesh` | 网格（几何体+材质） | [核心概念 05](</02-核心概念/05 · 几何体与材质>) |
| `Line` / `LineLoop` / `LineSegments` | 线 / 闭合线 / 线段 | [API 15](</06-API速查手册/API 15 · 物体类型全参考>) |
| `Points` | 点云/粒子 | [API 15](</06-API速查手册/API 15 · 物体类型全参考>)、[粒子系统](</04-进阶特性/15 · 粒子系统>) |
| `Sprite` | 精灵（永远面向相机） | [API 15](</06-API速查手册/API 15 · 物体类型全参考>) |
| `InstancedMesh` | 实例化网格（大量重复物体） | [API 15](</06-API速查手册/API 15 · 物体类型全参考>) |
| `BatchedMesh` | 批处理网格 | [API 15](</06-API速查手册/API 15 · 物体类型全参考>) |
| `LOD` | 多细节层级 | [API 15](</06-API速查手册/API 15 · 物体类型全参考>) |
| `SkinnedMesh` / `Bone` / `Skeleton` | 蒙皮骨骼动画 | [API 15](</06-API速查手册/API 15 · 物体类型全参考>) |
| `ClippingGroup` | 裁剪组 | 官网专属 |

## 九、数学（Math）

| 类 | 一句话 | 本库 |
|---|---|---|
| `Vector2` / `Vector3` / `Vector4` | 向量 | [API 11](</06-API速查手册/API 11 · 数学工具类全参考>) |
| `Euler` | 欧拉角 | [API 11](</06-API速查手册/API 11 · 数学工具类全参考>) |
| `Quaternion` | 四元数（无万向锁） | [API 11](</06-API速查手册/API 11 · 数学工具类全参考>) |
| `Matrix3` / `Matrix4` / `Matrix2` | 矩阵 | [API 11](</06-API速查手册/API 11 · 数学工具类全参考>)、[API 20](</06-API速查手册/API 20 · 数学与几何工具全参考>) |
| `Color` | 颜色（sRGB/线性） | [API 11](</06-API速查手册/API 11 · 数学工具类全参考>) |
| `ColorManagement` | 全局色彩管理单例（开关/工作空间/转换） | [API 25](</06-API速查手册/API 25 · ColorManagement 全参考>)、[13-03 原理](</13-原理解释/03 · 色彩管理：为什么画面会偏暗偏色>) |
| `Box3` / `Box2` | 包围盒 | [API 11](</06-API速查手册/API 11 · 数学工具类全参考>)、[API 20](</06-API速查手册/API 20 · 数学与几何工具全参考>) |
| `Sphere` | 球（包围球） | [API 11](</06-API速查手册/API 11 · 数学工具类全参考>) |
| `Plane` | 平面 | [API 11](</06-API速查手册/API 11 · 数学工具类全参考>) |
| `Ray` | 射线 | [API 11](</06-API速查手册/API 11 · 数学工具类全参考>) |
| `Frustum` | 视锥（视锥剔除） | [API 11](</06-API速查手册/API 11 · 数学工具类全参考>) |
| `Line3` / `Triangle` | 线段 / 三角形 | [API 20](</06-API速查手册/API 20 · 数学与几何工具全参考>) |
| `Cylindrical` / `Spherical` | 柱坐标 / 球坐标 | [API 11](</06-API速查手册/API 11 · 数学工具类全参考>) |
| `SphericalHarmonics3` | 球谐函数（环境光） | [API 20](</06-API速查手册/API 20 · 数学与几何工具全参考>) |
| `MathUtils` | 数学工具函数（clamp/lerp/degToRad） | [API 11](</06-API速查手册/API 11 · 数学工具类全参考>) |
| `Interpolant` 系列 | 插值器 | [API 20](</06-API速查手册/API 20 · 数学与几何工具全参考>) |

## 十、曲线与路径（Extras / Curves）

| 类 | 一句话 | 本库 |
|---|---|---|
| `Curve` / `CurvePath` / `Path` | 曲线基类 / 曲线路径 / 2D 路径 | [API 19](</06-API速查手册/API 19 · 曲线与事件系统>)、[API 20](</06-API速查手册/API 20 · 数学与几何工具全参考>) |
| `Shape` / `ShapePath` | 形状 / 形状路径（挖洞） | [API 19](</06-API速查手册/API 19 · 曲线与事件系统>)、[API 20](</06-API速查手册/API 20 · 数学与几何工具全参考>) |
| `CatmullRomCurve3` | 光滑曲线（相机路径常用） | [API 19](</06-API速查手册/API 19 · 曲线与事件系统>) |
| `EllipseCurve` / `ArcCurve` | 椭圆弧 / 圆弧 | [API 19](</06-API速查手册/API 19 · 曲线与事件系统>) |
| `CubicBezierCurve3` / `QuadraticBezierCurve3` / `LineCurve3` | 3D 贝塞尔 / 二次 / 直线段 | [API 19](</06-API速查手册/API 19 · 曲线与事件系统>) |
| `SplineCurve` | 2D 样条曲线 | 官网专属（用法同 CatmullRomCurve3） |

## 十一、动画（Animation）

| 类 | 一句话 | 本库 |
|---|---|---|
| `AnimationMixer` | 动画混合器（播放 glTF 动画） | [API 13](</06-API速查手册/API 13 · 动画系统全参考>) |
| `AnimationClip` | 动画片段 | [API 13](</06-API速查手册/API 13 · 动画系统全参考>) |
| `AnimationAction` | 动画播放控制（play/pause/crossFade） | [API 13](</06-API速查手册/API 13 · 动画系统全参考>) |
| `KeyframeTrack` 系列 | 关键帧轨道 | [API 13](</06-API速查手册/API 13 · 动画系统全参考>) |
| `PropertyBinding` | 属性绑定 | [API 13](</06-API速查手册/API 13 · 动画系统全参考>) |
| `Timer` | 时间器（r187 新写法） | [动画循环篇 #animation-loop](</03-动画与交互/08 · 动画循环（r187 新写法）#animation-loop>) |

## 十二、音频（Audio）

| 类 | 一句话 | 本库 |
|---|---|---|
| `Audio` / `PositionalAudio` | 音频 / 3D 定位音频 | [API 17](</06-API速查手册/API 17 · 音频系统全参考>) |
| `AudioListener` / `AudioAnalyser` | 监听器 / 频谱分析（可视化用） | [API 17](</06-API速查手册/API 17 · 音频系统全参考>) |
| `AudioLoader` | 音频加载器（Addon） | [API 17](</06-API速查手册/API 17 · 音频系统全参考>) |

## 十三、加载器（Loaders，核心）

| 类 | 一句话 | 本库 |
|---|---|---|
| `TextureLoader` | 加载图片纹理 | [API 10](</06-API速查手册/API 10 · 纹理与加载器全参考>) |
| `FileLoader` / `ImageLoader` / `ImageBitmapLoader` | 底层文件/图片加载 | [API 21](</06-API速查手册/API 21 · 加载器与资源工具全参考>) |
| `LoadingManager` | 加载进度管理 | [API 10](</06-API速查手册/API 10 · 纹理与加载器全参考>) |
| `DataTextureLoader` / `CubeTextureLoader` | 数据纹理 / 立方体纹理加载 | [API 21](</06-API速查手册/API 21 · 加载器与资源工具全参考>) |
| `CompressedTextureLoader` | 压缩纹理加载 | [API 21](</06-API速查手册/API 21 · 加载器与资源工具全参考>) |

## 十四、官方 Addons（examples/jsm）

官网把大量扩展功能放在 Addons 里，用 `three/addons/...` 导入。下面是**本库有讲解的常用模块**；官网还有 40+ 种小众格式加载器（FBX/OBJ/STL 等）、TSL/WebGPU 节点类，用到时查官网即可。导出器、物理引擎、WebGPU/TSL 体系详见本节表格末尾及第十五节。

| 分类 | 常用模块 | 本库 |
|---|---|---|
| 控制器 | `OrbitControls` / `MapControls` / `FlyControls` / `DragControls` / `TransformControls` / `PointerLockControls` | [API 14](</06-API速查手册/API 14 · 控制器全参考>) |
| 模型加载 | `GLTFLoader` / `DRACOLoader` / `KTX2Loader` / `MeshoptDecoder` | [模型加载篇](</04-进阶特性/12 · 加载外部模型>)、[API 10](</06-API速查手册/API 10 · 纹理与加载器全参考>) |
| 后期处理 | `EffectComposer` / `RenderPass` / `UnrealBloomPass` / `OutputPass` / `ShaderPass` / `SSAOPass` / `OutlinePass` | [API 16](</06-API速查手册/API 16 · 后期处理全参考>)、[后期处理篇](</04-进阶特性/13 · 后期处理>) |
| 文字 | `FontLoader` / `TextGeometry` / `CSS2DRenderer` | [3D 文字篇](</04-进阶特性/17 · 3D 文字与字体>) |
| 几何工具 | `BufferGeometryUtils`（mergeGeometries 等） | [性能优化篇](</04-进阶特性/16 · 性能优化>) |
| 射线加速 | `three-mesh-bvh`（BVH） | [API 12](</06-API速查手册/API 12 · Raycaster 与交互>) |
| WebXR | `XRButton` / `ARButton` / `XRControllerModelFactory` | [WebGPU 迁移篇](</09-生产级专题/04 · WebGPU 迁移实战>) 提及 |
| 场景增强 | `Sky` / `Water` / `Reflector` | 官网专属（案例 03 星空、案例 05 海面有类似实现） |
| 宽线 | `Line2` / `LineMaterial` / `LineGeometry` | [API 15](</06-API速查手册/API 15 · 物体类型全参考>) |
| 天空盒生成 | `PMREMGenerator` | [API 21](</06-API速查手册/API 21 · 加载器与资源工具全参考>) |
| GPGPU | `GPUComputationRenderer` | [粒子系统篇](</04-进阶特性/15 · 粒子系统>) 提及 |
| **导出器** | `GLTFExporter` / `OBJExporter` / `STLExporter` / `PLYExporter` / `USDZExporter` / `DRACOExporter` / `EXRExporter` / `KTX2Exporter` | [API 23](</06-API速查手册/API 23 · 导出器全参考>) |
| **物理引擎** | `RapierPhysics` / `JoltPhysics` / `AmmoPhysics` | [物理引擎集成](</04-进阶特性/18 · 物理引擎集成>) |

## 十五、WebGPU 与 TSL 节点体系（r187 新增）

官网把新一代图形接口单列成一大块：Renderers 里的 `WebGPURenderer` 及管线类、Materials 里的 16 个 `*NodeMaterial`、独立的 Nodes（147 类）与 TSL（800+ 函数）命名空间。这批 API 数量庞大且演进快，本库不逐个展开，而是给一张体系地图。

| 分组 | 代表 | 本库 |
|---|---|---|
| 渲染器 | `WebGPURenderer` / `Renderer` / `RenderPipeline` / `PostProcessing` | [API 24 体系地图](</06-API速查手册/API 24 · WebGPU 与 TSL 节点体系>)、[迁移实战](</09-生产级专题/04 · WebGPU 迁移实战>) |
| 节点材质 | `MeshStandardNodeMaterial` 等 16 个 `*NodeMaterial` | [API 24 第三节](</06-API速查手册/API 24 · WebGPU 与 TSL 节点体系>) |
| TSL 语言 | `Fn` / `uniform` / `attribute` / `positionLocal` 等 | [API 24 第四节](</06-API速查手册/API 24 · WebGPU 与 TSL 节点体系>) |
| 计算着色器 | `ComputeNode` / `StorageBufferAttribute` / `compute()` | [API 24 第五节](</06-API速查手册/API 24 · WebGPU 与 TSL 节点体系>) |
| TSL 特效节点 | `BloomNode` / `GTAONode` / `SSGINode` 等 | [API 24 第六节](</06-API速查手册/API 24 · WebGPU 与 TSL 节点体系>) |

::: tip 没找到的类怎么办
1. 先用右上「搜索文档」搜类名——全库正文和代码都会被搜到。
2. 搜不到说明本库没展开，去 [three.js 官方文档](https://threejs.org/docs/) 查该类的参数与方法。
3. 如果你希望本库补上某个类的详解，欢迎反馈——这张索引会持续维护。
:::

::: details 附录：被引用与延伸阅读

**被这些文档引用**

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [API 22 · 辅助器与场景增强](</06-API速查手册/API 22 · 辅助器与场景增强>)
- [API 24 · WebGPU 与 TSL 节点体系](</06-API速查手册/API 24 · WebGPU 与 TSL 节点体系>)

**依据与校验**：Three.js r187 ｜ 官方手册：[官方文档](https://threejs.org/manual/) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
