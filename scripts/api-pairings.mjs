// API 常见搭配数据源。
// 只收高频、重点组合；每条都要回答「为什么搭配」，不写空话。
// id 用于手册定位，a/b 用于在案例文档里自动识别组合。

export const PAIRS = [
  {
    id: 'texture-to-material',
    a: 'TextureLoader',
    b: 'MeshStandardMaterial',
    text: '`TextureLoader` 拿到纹理 → `MeshStandardMaterial.map` 贴到物体上；颜色贴图记着设 `colorSpace = SRGBColorSpace`。'
  },
  {
    id: 'rgbe-to-pmrem',
    a: 'HDRLoader',
    b: 'PMREMGenerator',
    text: '`HDRLoader` 读 HDR → `PMREMGenerator` 预处理成环境贴图 → 赋给 `scene.environment`，标准材质才有柔和 IBL（老代码里的 `RGBELoader` 自 r180 弃用）。'
  },
  {
    id: 'gltf-to-mixer',
    a: 'GLTFLoader',
    b: 'AnimationMixer',
    text: '`GLTFLoader` 拿到 `gltf.animations` → `AnimationMixer` 播放，模型里的动画片段才动得起来。'
  },
  {
    id: 'raycaster-to-vector2',
    a: 'Raycaster',
    b: 'Vector2',
    text: '鼠标事件先用 `Vector2` 转成 NDC（-1~1），再交给 `Raycaster.setFromCamera()`，拾取坐标才对。'
  },
  {
    id: 'raycaster-to-camera',
    a: 'Raycaster',
    b: 'PerspectiveCamera',
    text: '`Raycaster` 必须借相机的投影矩阵确定射线起点和方向，所以 `setFromCamera(ndc, camera)` 里的相机不能省。'
  },
  {
    id: 'raycaster-to-objects',
    a: 'Raycaster',
    b: 'Object3D',
    text: '射线要和物体求交：`intersectObjects(scene.children, true)` 的第二参数决定是否递归检查子物体。'
  },
  {
    id: 'orbit-to-dom',
    a: 'OrbitControls',
    b: 'WebGLRenderer',
    text: '`OrbitControls` 要绑在 `renderer.domElement` 上才能收到鼠标/触摸事件，绑错元素就拖不动。'
  },
  {
    id: 'orbit-to-camera',
    a: 'OrbitControls',
    b: 'PerspectiveCamera',
    text: '控制器改的是相机位置，构造时必须同时传 `camera` 和 `domElement`。'
  },
  {
    id: 'transform-to-object',
    a: 'TransformControls',
    b: 'Object3D',
    text: '`TransformControls.attach(object)` 才能把它挂到目标物体上； detach 后控件立即失效。'
  },
  {
    id: 'renderer-trio',
    a: 'WebGLRenderer',
    b: 'Scene',
    text: '渲染闭环就是 `renderer.render(scene, camera)`：渲染器、场景、相机三者缺一不可。'
  },
  {
    id: 'renderer-loop',
    a: 'WebGLRenderer',
    b: 'Clock',
    text: '`setAnimationLoop()` 负责持续出帧，`Clock.getDelta()` 负责拿到与帧率无关的时间步长，动画才不会忽快忽慢。'
  },
  {
    id: 'instanced-dummy',
    a: 'InstancedMesh',
    b: 'Object3D',
    text: '用一个临时 `Object3D` 当 dummy 算变换矩阵，再 `setMatrixAt(i, dummy.matrix)`，比直接写矩阵直观得多。'
  },
  {
    id: 'instanced-matrix',
    a: 'InstancedMesh',
    b: 'Matrix4',
    text: '每个实例的位姿都存进 `InstancedMesh.instanceMatrix`，改完必须设 `needsUpdate = true`。'
  },
  {
    id: 'geometry-attribute',
    a: 'BufferGeometry',
    b: 'BufferAttribute',
    text: '自定义几何体靠 `setAttribute()` 挂 `BufferAttribute`，position/normal/uv 都是这样喂给 GPU 的。'
  },
  {
    id: 'geometry-mesh',
    a: 'BufferGeometry',
    b: 'Mesh',
    text: '几何体只管形状，必须和材质一起 `new Mesh(geometry, material)` 才能进场景渲染。'
  },
  {
    id: 'standard-light',
    a: 'MeshStandardMaterial',
    b: 'AmbientLight',
    text: '`MeshStandardMaterial` 是受光材质，至少要有一盏灯或环境贴图；只有环境光时配合方向光才有明暗层次。'
  },
  {
    id: 'standard-env',
    a: 'MeshStandardMaterial',
    b: 'PMREMGenerator',
    text: '想让金属/光泽材质有真实反射，给 `scene.environment` 或材质 `envMap` 配 PMREM 处理过的环境贴图。'
  },
  {
    id: 'shader-uniforms',
    a: 'ShaderMaterial',
    b: 'Vector3',
    text: '`ShaderMaterial.uniforms` 是 JS 与 GLSL 的通道；每帧改 `uniforms.uTime.value`，GPU 才会收到新值。'
  },
  {
    id: 'onbeforecompile',
    a: 'onBeforeCompile',
    b: 'MeshStandardMaterial',
    text: '`onBeforeCompile` 让你在标准材质内置光照上改一小段 shader，比从零写 `ShaderMaterial` 省事得多。'
  },
  {
    id: 'composer-render',
    a: 'EffectComposer',
    b: 'RenderPass',
    text: '后期处理链第一棒通常是 `RenderPass`，它把场景先画进 composer 的渲染目标。'
  },
  {
    id: 'composer-bloom',
    a: 'EffectComposer',
    b: 'UnrealBloomPass',
    text: '`UnrealBloomPass` 要接在 `RenderPass` 之后，负责把亮部溢出成辉光。'
  },
  {
    id: 'composer-output',
    a: 'RenderPass',
    b: 'OutputPass',
    text: '链尾补一个 `OutputPass`，负责色彩空间转换与色调映射，否则画面容易发灰。'
  },
  {
    id: 'target-pass',
    a: 'WebGLRenderTarget',
    b: 'ShaderPass',
    text: '`WebGLRenderTarget` 先把场景画到离屏纹理，`ShaderPass` 再把这张纹理当输入做二次处理。'
  },
  {
    id: 'mixer-clip',
    a: 'AnimationMixer',
    b: 'AnimationClip',
    text: '`AnimationMixer.clipAction(clip)` 把动画片段包装成可播放的动作，再 `.play()`。'
  },
  {
    id: 'audio-listener',
    a: 'Audio',
    b: 'AudioListener',
    text: '声音要被听见，必须有 `AudioListener` 加入场景（通常挂在相机上），再 `listener.context.resume()`。'
  },
  {
    id: 'positional-listener',
    a: 'PositionalAudio',
    b: 'AudioListener',
    text: '`PositionalAudio` 挂在具体物体上才有空间感，但仍需要 `AudioListener` 提供听觉上下文。'
  },
  {
    id: 'lod-camera',
    a: 'LOD',
    b: 'PerspectiveCamera',
    text: 'LOD 每帧按相机到物体的距离切换层级，`addLevel(object, distance)` 的距离就是这个阈值。'
  },
  {
    id: 'curve-tube',
    a: 'CatmullRomCurve3',
    b: 'TubeGeometry',
    text: '先定义 `CatmullRomCurve3` 路径，再喂给 `TubeGeometry` 生成管道，比手写顶点省事。'
  },
  {
    id: 'curve-points',
    a: 'Curve',
    b: 'Points',
    text: '`curve.getPoints(n)` 采样出一串点，交给 `Points` 就能把路径可视化出来。'
  },
  {
    id: 'fog-scene',
    a: 'Fog',
    b: 'Scene',
    text: '雾要赋给 `scene.fog` 才会生效；`near/far` 之间距离越远，物体越融进雾色。'
  },
  {
    id: 'timer-clock',
    a: 'Timer',
    b: 'Clock',
    text: '`Timer.update(timestamp)` 直接吃 `setAnimationLoop` 给的时间戳，比自己维护 `Clock` 更省心。'
  },
  {
    id: 'box3-object',
    a: 'Box3',
    b: 'Object3D',
    text: '`Box3.setFromObject(object)` 会自动遍历子物体算包围盒，做碰撞/相机聚焦时很好用。'
  }
]

// API 手册文件名 → 要展示的搭配 id（最多 3 组，避免模板噪音）
export const API_TARGETS = {
  'API 03 · Scene - Group - Layers': ['fog-scene', 'renderer-trio'],
  'API 04 · 相机全参考': ['raycaster-to-camera', 'orbit-to-camera', 'lod-camera'],
  'API 05 · WebGLRenderer 全参数': ['renderer-trio', 'renderer-loop', 'orbit-to-dom'],
  'API 06 · 几何体全参考': ['geometry-attribute', 'geometry-mesh', 'curve-tube'],
  'API 08 · PBR 与特殊材质': ['standard-light', 'standard-env', 'onbeforecompile'],
  'API 10 · 纹理与加载器全参考': ['texture-to-material', 'rgbe-to-pmrem'],
  'API 11 · 数学工具类全参考': ['raycaster-to-vector2', 'shader-uniforms'],
  'API 12 · Raycaster 与交互': ['raycaster-to-vector2', 'raycaster-to-camera', 'raycaster-to-objects'],
  'API 13 · 动画系统全参考': ['gltf-to-mixer', 'mixer-clip', 'timer-clock'],
  'API 14 · 控制器全参考': ['orbit-to-dom', 'orbit-to-camera', 'transform-to-object'],
  'API 15 · 物体类型全参考': ['instanced-dummy', 'instanced-matrix', 'box3-object'],
  'API 16 · 后期处理全参考': ['composer-render', 'composer-bloom', 'composer-output'],
  'API 17 · 音频系统全参考': ['audio-listener', 'positional-listener'],
  'API 19 · 曲线与事件系统': ['curve-tube', 'curve-points'],
  'API 21 · 加载器与资源工具全参考': ['gltf-to-mixer', 'rgbe-to-pmrem']
}
