// 全站文档元数据：type（Diátaxis 四类）· description（一句话用途）· level（难度，参考页不标）
// 供 scripts/add-page-meta.mjs 写入各篇 frontmatter；后续新增文档在这里登记即可。
export const pageMeta = {
  // —— 00 学习路径 ——
  '00-学习路径/01 · 7 天学习路线图.md': { type: 'guide', level: '入门', description: '按天拆好的 7 天学习路线，每天有目标、必读章节和勾选清单。' },
  '00-学习路径/02 · API 速查总表.md': { type: 'reference', description: '按类别速查 Three.js 常用类的用途、构造与常用方法，并链接到详细手册。' },
  '00-学习路径/03 · 常见错误速查.md': { type: 'reference', description: '把高频报错与黑屏问题按「错误信息 → 原因 → 修复」整理成对照表。' },
  '00-学习路径/04 · 术语表.md': { type: 'reference', description: 'Three.js 与 3D 高频术语的中英文对照和大白话解释。' },
  '00-学习路径/05 · 知识关系图.md': { type: 'reference', description: '汇总全站正文引用关系：哪些 API 被谁引用、常用搭配与主题知识链。' },
  '00-学习路径/06 · 官网 API 全索引.md': { type: 'reference', description: '按官网分类列出核心类与常用 Addons，并标注本库对应讲解篇章。' },

  // —— 01 基础入门 ——
  '01-基础入门/01 · Three.js 是个啥.md': { type: 'explanation', level: '入门', description: 'Three.js 是什么、能做什么，以及开始学习前需要准备什么。' },
  '01-基础入门/02 · 把环境搭起来.md': { type: 'tutorial', level: '入门', description: '用 CDN 或 npm + Vite 搭好环境，并验证第一段 Three.js 代码跑通。' },
  '01-基础入门/03 · 第一个 3D 场景.md': { type: 'tutorial', level: '入门', description: '逐个拆解一个最小可运行的旋转方块场景。' },
  '01-基础入门/04 · 三件套详解.md': { type: 'tutorial', level: '入门', description: '讲清 Scene、Camera、Renderer 各自的职责与配合方式。' },

  // —— 02 核心概念 ——
  '02-核心概念/05 · 几何体与材质.md': { type: 'tutorial', level: '入门', description: '认识内置几何体、BufferGeometry 与常用材质，学会在运行时修改物体。' },
  '02-核心概念/06 · 坐标与变换.md': { type: 'explanation', level: '入门', template: 'manual', description: '讲清局部变换与世界矩阵、坐标系方向、旋转顺序、四元数与父子关系。' },
  '02-核心概念/07 · 光照与阴影.md': { type: 'tutorial', level: '入门', description: '认识常用灯光类型，配置阴影并了解光照性能开销。' },

  // —— 03 动画与交互 ——
  '03-动画与交互/08 · 动画循环（r187 新写法）.md': { type: 'tutorial', level: '入门', description: '用 setAnimationLoop + Timer 写动画循环，理解 delta 与常用缓动。' },
  '03-动画与交互/09 · 鼠标控制器.md': { type: 'tutorial', level: '入门', description: 'OrbitControls 等控制器的选择、共存、移动端适配与销毁。' },
  '03-动画与交互/10 · 鼠标交互与射线拾取.md': { type: 'tutorial', level: '进阶', template: 'manual', description: '用 Raycaster 实现鼠标悬停高亮、点击拾取与 userData 业务事件。' },

  // —— 04 进阶特性 ——
  '04-进阶特性/11 · 纹理贴图.md': { type: 'tutorial', level: '进阶', description: '加载图片纹理与程序化纹理，掌握贴图类型、属性与环境贴图。' },
  '04-进阶特性/12 · 加载外部模型.md': { type: 'tutorial', level: '进阶', description: '加载 glTF 等外部模型、播放自带动画，并用 Draco 或加载管理器处理资源。' },
  '04-进阶特性/13 · 后期处理.md': { type: 'tutorial', level: '进阶', description: '用 EffectComposer 与常用 Pass 给画面加泛光、景深等滤镜效果。' },
  '04-进阶特性/14 · 着色器入门.md': { type: 'tutorial', level: '进阶', description: '从 ShaderMaterial 最小例子理解 GLSL 着色器与 Node Material 方向。' },
  '04-进阶特性/15 · 粒子系统.md': { type: 'tutorial', level: '进阶', description: '先选对粒子实现路线，再用 Points 做星空、烟雾与魔法特效。' },
  '04-进阶特性/16 · 性能优化.md': { type: 'tutorial', level: '进阶', description: '先测量再优化：InstancedMesh、几何体合并、LOD 与渲染器设置。' },
  '04-进阶特性/17 · 3D 文字与字体.md': { type: 'tutorial', level: '进阶', description: '对比 TextGeometry 立体字与 CSS2DRenderer 标签，解决中文显示与性能问题。' },
  '04-进阶特性/18 · 物理引擎集成.md': { type: 'guide', level: '进阶', description: '物理引擎选型、官方封装的通用套路、同步循环与摩擦/阻尼等进阶配方。' },

  // —— 05 实战与排错 ——
  '05-实战与排错/17 · 完整实战项目.md': { type: 'tutorial', level: '实战', description: '把前面所学串起来做一个能跑的完整 3D 场景，并知道怎么继续改造。' },
  '05-实战与排错/18 · 常见问题排错.md': { type: 'guide', level: '实战', description: '黑屏、变形、闪烁、阴影条纹等常见问题的分层定位与修复方法。' },
  '05-实战与排错/19 · 学习资源与路线.md': { type: 'guide', level: '入门', description: '整理官方资源、进阶路线、框架集成与能力自测题。' },

  // —— 06 API 速查手册 ——
  '06-API速查手册/API 01 · 全局约定与常量.md': { type: 'reference', description: '颜色写法、色彩空间、混合模式、面朝向、色调映射与阴影类型等全局常量速查。' },
  '06-API速查手册/API 02 · Object3D 全参考.md': { type: 'reference', description: 'Object3D 的构造、属性、变换/遍历/查找方法与常用事件速查。' },
  '06-API速查手册/API 03 · Scene - Group - Layers.md': { type: 'reference', description: 'Scene、Fog、Group、Layers 的构造、属性、方法与分层渲染用法。' },
  '06-API速查手册/API 04 · 相机全参考.md': { type: 'reference', description: 'Camera 基类与透视/正交/立方体/阵列相机的构造参数、属性与选择速查。' },
  '06-API速查手册/API 05 · WebGLRenderer 全参数.md': { type: 'reference', description: 'WebGLRenderer 构造参数、常用属性与方法、渲染统计与能力检测速查。' },
  '06-API速查手册/API 06 · 几何体全参考.md': { type: 'reference', description: 'BufferGeometry、BufferAttribute 与全部内置几何体的构造参数速查。' },
  '06-API速查手册/API 07 · Material 基类与基础材质.md': { type: 'reference', description: 'Material 基类及 Basic、Lambert、Phong、Matcap、Toon、Shadow 等基础材质速查。' },
  '06-API速查手册/API 08 · PBR 与特殊材质.md': { type: 'reference', description: 'Standard、Physical、Normal、Depth、Distance、Shader、RawShader 材质速查。' },
  '06-API速查手册/API 09 · 光照与阴影全参考.md': { type: 'reference', description: '各类灯光（环境/半球/平行/点/聚光/面光）与阴影配置的参数速查。' },
  '06-API速查手册/API 10 · 纹理与加载器全参考.md': { type: 'reference', description: 'Texture 基类、纹理子类、Loader 基类与常用加载器的参数用法速查。' },
  '06-API速查手册/API 11 · 数学工具类全参考.md': { type: 'reference', description: 'Vector、Color、Euler、Quaternion、Matrix、Box3、Sphere 等数学类的构造与方法速查。' },
  '06-API速查手册/API 12 · Raycaster 与交互.md': { type: 'reference', template: 'manual', description: 'Raycaster 的构造参数、属性、方法、intersection 结果字段与性能选项速查。' },
  '06-API速查手册/API 13 · 动画系统全参考.md': { type: 'reference', description: 'Timer、AnimationMixer、AnimationClip、AnimationAction、KeyframeTrack 等动画系统速查。' },
  '06-API速查手册/API 14 · 控制器全参考.md': { type: 'reference', description: 'OrbitControls、MapControls、FlyControls、PointerLockControls、TransformControls 等控制器速查。' },
  '06-API速查手册/API 15 · 物体类型全参考.md': { type: 'reference', description: 'Mesh、Line、Points、Sprite、InstancedMesh、BatchedMesh、LOD 等可渲染物体速查。' },
  '06-API速查手册/API 16 · 后期处理全参考.md': { type: 'reference', description: 'EffectComposer、RenderPass 及常用 Pass 与立体效果的参数用法速查。' },
  '06-API速查手册/API 17 · 音频系统全参考.md': { type: 'reference', description: 'AudioListener、Audio、PositionalAudio、AudioAnalyser、AudioLoader 的用法速查。' },
  '06-API速查手册/API 18 · 渲染目标与调试.md': { type: 'reference', description: 'WebGLRenderTarget、CubeRenderTarget、DepthTexture、DataTexture 与调试工具速查。' },
  '06-API速查手册/API 19 · 曲线与事件系统.md': { type: 'reference', description: 'Curve 家族、EventDispatcher、Clock 与核心内存管理清单速查。' },
  '06-API速查手册/API 20 · 数学与几何工具全参考.md': { type: 'reference', description: 'Line3、Triangle、Spherical、Cylindrical、Interpolant、Shape 等工具类速查。' },
  '06-API速查手册/API 21 · 加载器与资源工具全参考.md': { type: 'reference', description: '专用加载器、Uniform、PMREMGenerator 与渲染目标家族的参数用法速查。' },
  '06-API速查手册/API 22 · 辅助器与场景增强.md': { type: 'reference', description: 'ArrowHelper、PlaneHelper、Sky、Water、Reflector 与宽线等辅助工具速查。' },
  '06-API速查手册/API 23 · 导出器全参考.md': { type: 'reference', description: 'GLTF、OBJ、STL、PLY、USDZ、DRACO 等导出器的用法与参数速查。' },
  '06-API速查手册/API 24 · WebGPU 与 TSL 节点体系.md': { type: 'reference', description: 'WebGPURenderer、NodeMaterial 家族、TSL 节点与 Compute 的体系地图与入口速查。' },

  // —— 07 实战案例集 ——
  '07-实战案例集/案例 00 · 怎么用这些例子.md': { type: 'guide', level: '入门', description: '案例集的打开方式、本地运行方式与所有案例共用的代码骨架。' },
  '07-实战案例集/案例 01 · 会呼吸的变色星球.md': { type: 'tutorial', level: '入门', description: '球体随呼吸缩放并平滑变色，理解动画循环、缓动与 HSL 颜色。' },
  '07-实战案例集/案例 02 · 鼠标拖拽的甜甜圈.md': { type: 'tutorial', level: '入门', description: '用 OrbitControls 拖拽旋转视角，配灯光与简单几何体。' },
  '07-实战案例集/案例 03 · 星空穿越.md': { type: 'tutorial', level: '入门', description: '用 Points 粒子星空向前飞掠，做出穿越宇宙的速度感。' },
  '07-实战案例集/案例 04 · 弹跳球与真实阴影.md': { type: 'tutorial', level: '入门', description: '小球上下弹跳，平行光投射实时阴影。' },
  '07-实战案例集/案例 05 · 会起伏的波浪海面.md': { type: 'tutorial', level: '入门', description: '顶点动画让平面网格像海浪一样起伏。' },
  '07-实战案例集/案例 06 · 迷你太阳系.md': { type: 'tutorial', level: '入门', description: '行星绕太阳公转，演示层级 Group 与旋转。' },
  '07-实战案例集/案例 07 · 键盘控制的小车.md': { type: 'tutorial', level: '入门', description: '键盘事件驱动小车移动与转向。' },
  '07-实战案例集/案例 08 · 点击让物体爆炸.md': { type: 'tutorial', level: '入门', description: 'Raycaster 点击拾取后让物体碎成粒子飞散。' },
  '07-实战案例集/案例 09 · 霓虹发光城市.md': { type: 'tutorial', level: '进阶', description: 'UnrealBloomPass 泛光加发光材质搭建霓虹城市。' },
  '07-实战案例集/案例 10 · 脉冲万花筒.md': { type: 'tutorial', level: '进阶', description: '用 ShaderMaterial 自定义着色器做脉冲万花筒。' },
  '07-实战案例集/案例 11 · 烟花秀.md': { type: 'tutorial', level: '进阶', description: '用 Points 粒子模拟烟花升空与爆炸。' },
  '07-实战案例集/案例 12 · 水晶球折射.md': { type: 'tutorial', level: '进阶', description: 'MeshPhysicalMaterial 的透射与折射做出水晶球。' },
  '07-实战案例集/案例 13 · 3D 立体文字.md': { type: 'tutorial', level: '进阶', description: 'TextGeometry 挤出立体文字并旋转展示。' },

  // —— 08 Vue3 集成案例 ——
  '08-Vue3集成案例/Vue3-00 · 怎么用这些案例.md': { type: 'guide', level: '进阶', description: 'Vue3 项目集成 Three.js 的环境准备、三条铁律与案例清单。' },
  '08-Vue3集成案例/Vue3-01 · 组件里的第一个 3D 场景.md': { type: 'tutorial', level: '进阶', description: '在 Vue3 组件中挂载场景、相机与渲染器的最小示例。' },
  '08-Vue3集成案例/Vue3-02 · 滑杆控制面板联动 3D.md': { type: 'tutorial', level: '进阶', description: '用 Vue 滑杆控制面板实时联动 3D 场景参数。' },
  '08-Vue3集成案例/Vue3-03 · 组件化拆分与 provide-inject.md': { type: 'tutorial', level: '进阶', description: '组件化拆分场景画布与场景内容，用 provide/inject 共享 Three 对象。' },
  '08-Vue3集成案例/Vue3-04 · 用 composable 复用渲染循环.md': { type: 'tutorial', level: '进阶', description: '用 useThree composable 复用创建、resize、动画与清理逻辑。' },
  '08-Vue3集成案例/Vue3-05 · 点击拾取联动 UI.md': { type: 'tutorial', level: '进阶', description: 'Raycaster 拾取 3D 物体后通过 emit 联动 Vue 界面。' },
  '08-Vue3集成案例/Vue3-06 · Pinia 管理场景状态.md': { type: 'tutorial', level: '进阶', description: '用 Pinia 管理跨组件的场景状态（只放普通配置，不放 Three 对象）。' },
  '08-Vue3集成案例/Vue3-07 · GLTF 加载与进度条.md': { type: 'tutorial', level: '进阶', description: 'GLTFLoader 加载模型并接入加载进度条。' },
  '08-Vue3集成案例/Vue3-08 · 路由切换与资源清理.md': { type: 'tutorial', level: '进阶', description: '路由切换时在 onUnmounted 正确 dispose，避免显存泄漏。' },
  '08-Vue3集成案例/Vue3-09 · 响应式避坑专章.md': { type: 'guide', level: '进阶', description: 'Vue3 reactive 包裹 Three.js 对象的典型坑与诊断清单。' },
  '08-Vue3集成案例/Vue3-10 · 完整实战 3D 产品配置器.md': { type: 'tutorial', level: '实战', description: '综合运用 composable、Pinia 与拾取，实现 3D 产品配置器。' },

  // —— 09 生产级专题 ——
  '09-生产级专题/01 · 内存管理与泄漏排查.md': { type: 'guide', level: '实战', template: 'manual', description: '排查并彻底释放 Three.js 的 GPU 资源——dispose 清单、disposeScene 工具函数与验证方法。' },
  '09-生产级专题/02 · glTF 优化管线.md': { type: 'guide', level: '进阶', description: '用 Draco、Meshopt、KTX2、LOD 等手段压缩和优化 glTF 模型加载。' },
  '09-生产级专题/03 · 性能剖析与调优.md': { type: 'guide', level: '进阶', description: '定位 CPU、GPU、draw call 瓶颈并系统调优性能。' },
  '09-生产级专题/04 · WebGPU 迁移实战.md': { type: 'guide', level: '进阶', description: '从 WebGLRenderer 渐进迁移到 WebGPURenderer 的步骤与兼容清单。' },
  '09-生产级专题/05 · Three.js 版本升级预案.md': { type: 'guide', level: '进阶', description: 'Three.js 版本升级的三层管理、校验清单与防漂移方法。' },

  // —— 10 数字孪生与数字工厂 ——
  '10-数字孪生与数字工厂/01 · 数字孪生是什么.md': { type: 'explanation', level: '入门', description: '数字孪生与普通 3D 可视化的区别、核心特征与技术栈全景。' },
  '10-数字孪生与数字工厂/02 · 三维场景搭建与产线布局.md': { type: 'tutorial', level: '进阶', description: '用 JSON 布局数据与 InstancedMesh 搭建车间、产线与设备。' },
  '10-数字孪生与数字工厂/03 · 设备状态与实时数据驱动.md': { type: 'tutorial', level: '进阶', description: '用 WebSocket/MQTT 模拟数据流，驱动设备状态颜色与动画。' },
  '10-数字孪生与数字工厂/04 · 点击设备查看详情.md': { type: 'tutorial', level: '进阶', description: '射线拾取设备、高亮并联动 HTML 信息面板与相机聚焦。' },
  '10-数字孪生与数字工厂/05 · 报警与动画效果.md': { type: 'tutorial', level: '进阶', description: '报警分级与自发光、跑马灯、粒子、屏幕闪烁等告警特效。' },
  '10-数字孪生与数字工厂/06 · 数据看板与图表联动.md': { type: 'tutorial', level: '进阶', description: '用纯 CSS 绘制看板图表并与 3D 场景双向联动。' },
  '10-数字孪生与数字工厂/07 · Vue3 数字工厂完整实战.md': { type: 'tutorial', level: '实战', description: 'Vue3 + Pinia 拆分工厂场景、看板、面板与报警列表的完整项目骨架。' },
  '10-数字孪生与数字工厂/08 · 从演示到落地.md': { type: 'guide', level: '实战', description: '数字孪生从演示到生产落地：协议对接、数据架构、模型轻量化与多租户。' },

  // —— 11 交互实验室 ——
  '11-交互实验室/01 · 交互演示总览.md': { type: 'guide', level: '入门', description: '交互实验室总览：材质、几何体、变换实验室与 Playground 入口。' },
  '11-交互实验室/02 · 光照实验室.md': { type: 'tutorial', level: '入门', description: '拖动滑块对比环境光、平行光、点光源的布光效果。' },
  '11-交互实验室/03 · 相机实验室.md': { type: 'tutorial', level: '入门', description: '透视与正交相机对比，调整 fov、near、far 观察变化。' },
  '11-交互实验室/04 · 射线拾取实验室.md': { type: 'tutorial', level: '进阶', description: '交互式体验射线拾取的三步流程与 NDC 读数。' },
  '11-交互实验室/05 · 动画缓动实验室.md': { type: 'tutorial', level: '入门', description: '对比各缓动曲线的速度变化与代码用法。' },
  '11-交互实验室/06 · 粒子系统实验室.md': { type: 'tutorial', level: '进阶', description: '调整粒子数量、大小、颜色与运动模式观察效果。' },
  '11-交互实验室/07 · 后期辉光实验室.md': { type: 'tutorial', level: '进阶', description: '调节 Bloom 参数，理解辉光为何生效或失效。' },
  '11-交互实验室/08 · 字体实验室.md': { type: 'tutorial', level: '进阶', description: '对比 TextGeometry 立体字与 CSS2DRenderer 标签两条路线。' },

  // —— 12 更多实战案例 ——
  '12-更多实战案例/案例 14 · 加载 GLTF 模型并播放动画.md': { type: 'tutorial', level: '进阶', description: '加载带骨骼动画的 GLTF 模型，用 AnimationMixer 切换与暂停动作。' },
  '12-更多实战案例/案例 15 · 拖拽摆放物体.md': { type: 'tutorial', level: '进阶', description: '射线拾取加拖拽物体并吸附到地面网格。' },
  '12-更多实战案例/案例 16 · 第一人称漫游.md': { type: 'tutorial', level: '进阶', description: 'PointerLockControls 加键盘 WASD 实现第一人称漫游与碰撞。' },
  '12-更多实战案例/案例 17 · 布料模拟.md': { type: 'tutorial', level: '进阶', description: '用顶点约束与风力模拟可拖拽的布料。' },
  '12-更多实战案例/案例 18 · 分形粒子树.md': { type: 'tutorial', level: '进阶', description: '递归生成分形树，周围粒子叶片飘落。' },
  '12-更多实战案例/案例 19 · 音频可视化.md': { type: 'tutorial', level: '进阶', description: '用 AudioAnalyser 频谱数据驱动环形光柱随音乐跳动。' },
  '12-更多实战案例/案例 20 · 多点触控手势.md': { type: 'tutorial', level: '进阶', description: '触摸手势控制模型旋转、缩放与旋转，并兼容桌面端。' },
  '12-更多实战案例/案例 21 · 昼夜切换.md': { type: 'tutorial', level: '进阶', description: '滑杆控制时间，太阳东升西落、天空与窗灯随昼夜渐变。' },
  '12-更多实战案例/案例 22 · 物理弹跳.md': { type: 'tutorial', level: '进阶', description: '用物理引擎模拟小球弹跳、碰撞与点击施加冲量。' },
  '12-更多实战案例/案例 23 · 后期处理自定义 ShaderPass.md': { type: 'tutorial', level: '进阶', description: '自定义 ShaderPass 实现 CRT 扫描线与故障错位效果。' }
}
