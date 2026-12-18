import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { isTypedPage } from './typed-page.mjs'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(scriptDir, '..')

const TOP_START = '<!-- deep-dive-guide:start -->'
const TOP_END = '<!-- deep-dive-guide:end -->'
const REVIEW_START = '<!-- deep-dive-review:start -->'
const REVIEW_END = '<!-- deep-dive-review:end -->'

const L = {
  first: ['第一个 3D 场景', '/01-基础入门/03 · 第一个 3D 场景'],
  trio: ['三件套详解', '/01-基础入门/04 · 三件套详解'],
  geo: ['几何体与材质', '/02-核心概念/05 · 几何体与材质'],
  transform: ['坐标与变换', '/02-核心概念/06 · 坐标与变换'],
  light: ['光照与阴影', '/02-核心概念/07 · 光照与阴影'],
  loop: ['动画循环（r187 新写法）', '/03-动画与交互/08 · 动画循环（r187 新写法）'],
  ray: ['鼠标交互与射线拾取', '/03-动画与交互/10 · 鼠标交互与射线拾取'],
  texture: ['纹理贴图', '/04-进阶特性/11 · 纹理贴图'],
  model: ['加载外部模型', '/04-进阶特性/12 · 加载外部模型'],
  post: ['后期处理', '/04-进阶特性/13 · 后期处理'],
  shader: ['着色器入门', '/04-进阶特性/14 · 着色器入门'],
  memory: ['内存管理与泄漏排查', '/09-生产级专题/01 · 内存管理与泄漏排查'],
  gltf: ['glTF 优化管线', '/09-生产级专题/02 · glTF 优化管线'],
  perf: ['性能剖析与调优', '/09-生产级专题/03 · 性能剖析与调优'],
  vue: ['Vue3 响应式避坑专章', '/08-Vue3集成案例/Vue3-09 · 响应式避坑专章']
}

const guides = [
  {
    no: '01',
    file: 'docs/01-基础入门/03 · 第一个 3D 场景.md',
    label: '渲染闭环',
    goal: '把「场景 → 相机 → 渲染器 → 物体 → 循环」变成肌肉记忆，并知道 render() 内部到底做了什么。',
    essence: 'Three.js 不是一次性把 3D 变出来，而是每帧重新回答三个问题：谁在哪里、谁看得见、按什么顺序画。',
    model: [
      'Scene 保存对象关系，Camera 提供视图与投影，Renderer 把前两者翻译成 GPU 指令。',
      '改 position / rotation / scale 不会立刻画出来，下一帧 render() 才重新计算矩阵并提交。',
      'render() 与动画是两件事：render() 画一帧，setAnimationLoop() 负责一直画。'
    ],
    experiment: `\`\`\`js
let frames = 0
renderer.setAnimationLoop(() => {
  cube.rotation.y += 0.01
  renderer.render(scene, camera)
  if (++frames === 1) console.log(renderer.info.render.calls) // 通常是 1
})
\`\`\``,
    table: [
      ['页面全黑', 'canvas 是否挂载、相机是否贴在物体上、near/far 是否把物体裁掉'],
      ['只显示一帧', '是否只调用了 render() 却没有启动循环'],
      ['改了参数没反应', '相机参数是否调用 updateProjectionMatrix()，物体是否在下一帧被渲染'],
      ['一万个物体很卡', '每个 Mesh 至少一次 draw call，数量本身就成了瓶颈']
    ],
    checklist: [
      'canvas 已 appendChild 到页面',
      '相机与物体保持合理距离，near/far 覆盖物体',
      'resize 时同时更新 aspect 与 renderer size',
      '组件或页面卸载时调用 setAnimationLoop(null)'
    ],
    avoid: '别在入门阶段用 MeshStandardMaterial 却不给光源，那样只会得到黑色物体；先用 MeshBasicMaterial 建立反馈。',
    links: [L.trio, L.loop]
  },
  {
    no: '02',
    file: 'docs/01-基础入门/04 · 三件套详解.md',
    label: '职责边界',
    goal: '分清 Scene、Camera、Renderer 各自负责什么，避免把状态、视角和绘制混成一团。',
    essence: 'Scene 管“世界里有什么”，Camera 管“从哪看、看多宽”，Renderer 管“怎么画到画布上”。',
    model: [
      'Scene 是一棵树，父子关系决定变换继承与可见性传播。',
      'Camera 的本质是两个矩阵：视图矩阵决定站位，投影矩阵决定透视或正交。',
      'Renderer 持有 WebGL 状态、画布尺寸、色彩空间、阴影开关和渲染目标。'
    ],
    experiment: `\`\`\`js
// 同一个场景，透视与正交的差别一眼可见
const perspective = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 100)
const ortho = new THREE.OrthographicCamera(-3, 3, 3, -3, 0.1, 100)
perspective.position.z = 6
ortho.position.z = 6
// 切换相机后必须重设尺寸关系
ortho.updateProjectionMatrix()
\`\`\``,
    table: [
      ['物体突然不见', '相机 near/far、物体是否在视锥内、父级 visible 是否为 false'],
      ['窗口缩放后变形', 'camera.aspect 是否更新并调用 updateProjectionMatrix()'],
      ['高清屏模糊', 'setPixelRatio() 是否按设备像素比设置'],
      ['透明物体排序怪', '透明物体按距离排序，必要时手动设置 renderOrder']
    ],
    checklist: [
      '相机 aspect 与画布尺寸同步',
      'renderer.setPixelRatio(Math.min(devicePixelRatio, 2))',
      '颜色与色调映射按项目统一设置',
      '只在初始化时创建一次 renderer'
    ],
    avoid: '不要把 HTML UI 塞进 Scene，也不要在每次路由进入时 new 一个 WebGLRenderer。',
    links: [L.first, L.light]
  },
  {
    no: '03',
    file: 'docs/02-核心概念/05 · 几何体与材质.md',
    label: '数据加规则',
    goal: '理解 Mesh = Geometry + Material，并知道什么时候该改顶点、什么时候该改材质参数。',
    essence: '几何体提供顶点数据，材质提供 GPU 程序与参数；Mesh 只是把两者绑在一起。',
    model: [
      'BufferGeometry 的核心属性是 position、normal、uv 与 index。',
      '运行时改顶点后要设置 needsUpdate，改形状后还要重算法线与包围体。',
      '材质决定光怎么算、透明怎么混、深度是否写入。'
    ],
    experiment: `\`\`\`js
const pos = geometry.attributes.position
pos.setY(0, 1.2)
pos.needsUpdate = true
geometry.computeVertexNormals()
geometry.computeBoundingSphere() // 否则可能被视锥误剔除
\`\`\``,
    table: [
      ['顶点改了没动', '漏了 attribute.needsUpdate = true'],
      ['模型全黑', '法线缺失、法线方向错误，或材质需要光源却没打光'],
      ['透明物体穿帮', 'depthWrite / transparent / renderOrder 组合不对'],
      ['边缘太棱角', '几何体分段数太少，或该用平滑法线']
    ],
    checklist: [
      '相同几何体尽量复用',
      '改顶点后同步 needsUpdate、法线与包围体',
      '透明物体单独检查 depthWrite 与排序',
      '不再使用的 geometry/material 调用 dispose()'
    ],
    avoid: '不要给成百上千个相同物体各建一份几何体和材质；那是 InstancedMesh 的活。',
    links: [L.texture, L.perf]
  },
  {
    no: '04',
    file: 'docs/02-核心概念/06 · 坐标与变换.md',
    label: '局部到世界',
    goal: '把 position / rotation / scale 与矩阵链对应起来，彻底搞懂父子关系和旋转顺序。',
    essence: '你设置的是局部变换，最终显示的是从根节点一路乘下来的世界矩阵。',
    model: [
      '每个 Object3D 都有自己的局部矩阵与 matrixWorld。',
      '欧拉角直观但受旋转顺序影响；四元数适合平滑插值与避免万向节死锁。',
      'Group 不是“图层”，而是会传递变换的父节点。'
    ],
    experiment: `\`\`\`js
const group = new THREE.Group()
group.position.x = 3
group.add(mesh)
const world = new THREE.Vector3()
mesh.getWorldPosition(world) // (3 + mesh.position.x, ...)
\`\`\``,
    table: [
      ['旋转方向不对', '角度是否用了弧度，rotation.order 是否符合预期'],
      ['子物体没跟父级动', '是否 add 到了正确的父节点'],
      ['lookAt 朝向偏 90 度', '模型正面是否朝 +Z'],
      ['镜像后看不见', '负缩放翻转了三角形绕序，考虑 DoubleSide']
    ],
    checklist: [
      '统一单位，例如全部按米思考',
      '第一人称相机用 YXZ 并给俯仰留余量',
      '隐藏用 visible = false，不用 scale = 0',
      '一段动画里只选 rotation 或 quaternion 一种写法'
    ],
    avoid: '不要直接 lerp 四元数，旋转插值用 slerp；也不要在导入动画后随便改 rotation.order。',
    links: [L.trio, L.ray]
  },
  {
    no: '05',
    file: 'docs/02-核心概念/07 · 光照与阴影.md',
    label: '光照与阴影',
    goal: '理解光照是“材质响应光源”，阴影是“从光源视角再画一遍深度图”。',
    essence: '光源给的是能量，材质决定怎么响应；阴影不是物体自带属性，而是一张从光源角度看世界的深度图。',
    model: [
      '环境光与半球光负责打底，平行光/点光/聚光负责方向与层次。',
      'castShadow 表示“我会投影”，receiveShadow 表示“我接收别人的影子”。',
      'shadow.camera 决定阴影覆盖范围，mapSize 决定精度，bias 决定如何消除条纹。'
    ],
    experiment: `\`\`\`js
light.castShadow = true
light.shadow.mapSize.set(2048, 2048)
light.shadow.bias = -0.0005 // 从 0 开始微调，观察条纹与漂浮
light.shadow.camera.near = 0.5
light.shadow.camera.far = 30
\`\`\``,
    table: [
      ['场景全黑', '没有光源，或材质不受光照影响'],
      ['阴影锯齿', 'mapSize 太小、PCF 半径不合适'],
      ['阴影边缘有条纹', 'shadow bias 需要微调'],
      ['阴影消失', 'shadow.camera 没覆盖到物体或光源']
    ],
    checklist: [
      '只让必要物体 castShadow',
      '把 shadow.camera 收紧到有效范围',
      'bias 小幅调整，避免过大造成漂浮',
      '移动端降低 mapSize 或关闭次要阴影'
    ],
    avoid: '不要打开四五个投影灯；每盏投影灯都意味着额外一轮场景渲染。',
    links: [L.geo, L.perf]
  },
  {
    no: '06',
    file: 'docs/03-动画与交互/08 · 动画循环（r187 新写法）.md',
    label: '时间驱动',
    goal: '把动画从“每帧加一点”改成“按时间推进”，让不同刷新率下速度一致。',
    essence: '动画状态应由 delta time 推进；帧率只是采样频率，不该决定运动速度。',
    model: [
      'setAnimationLoop() 是 r187 推荐入口，原生兼容 XR。',
      'Clock.getDelta() 给出上一帧间隔，Mixer、Tween、物理都应以秒为单位。',
      '标签页切回时 delta 可能很大，必要时 clamp。'
    ],
    experiment: `\`\`\`js
const clock = new THREE.Clock()
renderer.setAnimationLoop(() => {
  const delta = Math.min(clock.getDelta(), 0.05)
  cube.rotation.y += delta * 1.5 // 每秒 1.5 弧度，与帧率无关
  mixer.update(delta)
  renderer.render(scene, camera)
})
\`\`\``,
    table: [
      ['卡顿时物体变慢', '用了“每帧固定加值”而不是 delta'],
      ['切后台回来跳一大步', 'delta 未做上限处理'],
      ['模型自带动画不动', 'AnimationMixer 没有 update(delta)'],
      ['组件卸载后还在渲染', '没有 setAnimationLoop(null)']
    ],
    checklist: [
      '时间统一用秒',
      'delta 设置合理上限',
      '页面隐藏时可暂停循环',
      '卸载时停止循环并释放资源'
    ],
    avoid: '不要用 setTimeout / setInterval 驱动 3D 动画，它们与屏幕刷新不同步。',
    links: [L.first, L.ray]
  },
  {
    no: '07',
    file: 'docs/03-动画与交互/10 · 鼠标交互与射线拾取.md',
    label: '屏幕到世界',
    goal: '掌握 Raycaster 的坐标转换与相交结果，做到“点哪中哪”且不会拖慢页面。',
    essence: '拾取不是鼠标“碰到了”物体，而是从相机穿过屏幕点发射一条射线，按距离排序求交。',
    model: [
      '鼠标坐标要先转成 -1 到 1 的标准化设备坐标。',
      'intersectObjects() 返回按距离排序的结果，第一个通常就是最前面的物体。',
      'hit 里包含 point、face、uv、distance 和 object，足够支撑绝大多数交互。'
    ],
    experiment: `\`\`\`js
const rect = renderer.domElement.getBoundingClientRect()
pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
raycaster.setFromCamera(pointer, camera)
const hits = raycaster.intersectObjects(pickables, true)
console.log(hits[0]?.point, hits[0]?.uv)
\`\`\``,
    table: [
      ['点不中或偏移', '用了 window 尺寸而非 canvas 的 getBoundingClientRect()'],
      ['点到背面', '材质 side 设置与预期不一致'],
      ['子物体拾取不到', 'intersectObjects 第二参数是否需要 recursive'],
      ['鼠标移动很卡', '每次 pointermove 都对整棵场景树 raycast']
    ],
    checklist: [
      '用 canvas 的实际矩形计算 NDC',
      '只检测候选对象组',
      '高频事件做节流',
      '控制器与事件监听在卸载时清理'
    ],
    avoid: '不要在动画循环里无条件 raycast 整个 scene；交互触发时算一次通常就够了。',
    links: [L.transform, L.vue]
  },
  {
    no: '08',
    file: 'docs/04-进阶特性/11 · 纹理贴图.md',
    label: '采样与色彩',
    goal: '搞清楚 UV、mipmap、过滤与 colorSpace，解决“贴图发灰、拉伸、闪烁”的老三样问题。',
    essence: '纹理是按 UV 采样的数据；颜色贴图走 sRGB，法线/粗糙度等数据贴图必须走线性。',
    model: [
      'wrapS / wrapT 决定超出 0–1 后如何重复或夹取。',
      'minFilter 与 mipmap 决定远处纹理是否稳定。',
      'anisotropy 改善斜视角清晰度，但会吃性能。'
    ],
    experiment: `\`\`\`js
const colorMap = loader.load('/color.jpg')
colorMap.colorSpace = THREE.SRGBColorSpace
const normalMap = loader.load('/normal.jpg')
// normalMap 保持 NoColorSpace，千万别设成 sRGB
\`\`\``,
    table: [
      ['颜色发灰或过亮', 'colorMap 的 colorSpace 设置错误'],
      ['纹理拉伸', 'UV 比例、repeat 或模型缩放不一致'],
      ['远处闪烁', '未启用 mipmap 或 anisotropy 太低'],
      ['边缘有接缝', 'wrapS / wrapT 与纹理本身不匹配']
    ],
    checklist: [
      '颜色贴图 sRGB，数据贴图线性',
      '生成 mipmap 并按设备能力设置 anisotropy',
      '重复纹理检查 wrap 与 repeat',
      '不用的纹理调用 dispose()'
    ],
    avoid: '不要把法线贴图、粗糙度贴图设置成 sRGB，否则光照结果会系统性偏差。',
    links: [L.geo, L.shader]
  },
  {
    no: '09',
    file: 'docs/04-进阶特性/12 · 加载外部模型.md',
    label: '加载不是一行',
    goal: '从“能加载”进阶到“加载得稳”：路径、尺寸、动画、解码器、缓存与释放都要考虑到。',
    essence: 'GLTFLoader 只负责解析并回调，真正的项目还要处理归一化、动画、进度、错误、缓存和销毁。',
    model: [
      'glTF 可以带场景树、材质、纹理、动画、骨骼与相机。',
      '用 LoadingManager 统一进度，用 Promise 封装避免回调套娃。',
      '用 Box3 计算尺寸并归一化，能屏蔽上游建模单位不一致。'
    ],
    experiment: `\`\`\`js
const box = new THREE.Box3().setFromObject(model)
const size = box.getSize(new THREE.Vector3())
const center = box.getCenter(new THREE.Vector3())
model.position.sub(center)
model.scale.setScalar(2 / Math.max(size.x, size.y, size.z))
\`\`\``,
    table: [
      ['模型 404', '路径是否相对 base，静态资源是否部署到位'],
      ['加载后一片黑', '材质、光照、贴图 colorSpace 是否异常'],
      ['动画不播', 'AnimationMixer 是否 update(delta)'],
      ['每次进入都重新下载', '没有缓存 Promise 或 HTTP 缓存策略']
    ],
    checklist: [
      '统一模型单位与朝向',
      '缓存加载 Promise，避免重复请求',
      '提供进度条与失败兜底',
      '卸载时释放模型资源'
    ],
    avoid: '别在组件每次挂载时 new TextureLoader 重新加载同一张图。',
    links: [L.gltf, L.memory]
  },
  {
    no: '10',
    file: 'docs/04-进阶特性/13 · 后期处理.md',
    label: '离屏再合成',
    goal: '理解 EffectComposer 的渲染目标与 Pass 链，知道辉光、色调映射和尺寸同步该放哪。',
    essence: '后期处理是先把场景画进一张离屏图，再用一串 Pass 逐屏加工，最后才输出到屏幕。',
    model: [
      'RenderPass 负责产生原始画面，ShaderPass / BloomPass 负责加工，OutputPass 负责输出转换。',
      'Pass 顺序会改变结果，尤其是色调映射与辉光的先后。',
      'composer 也有自己的尺寸和像素比，resize 时必须同步。'
    ],
    experiment: `\`\`\`js
composer.addPass(new RenderPass(scene, camera))
composer.addPass(bloomPass)
composer.addPass(new OutputPass()) // 放在最后，先注释掉看颜色差别
// resize 时
composer.setSize(innerWidth, innerHeight)
\`\`\``,
    table: [
      ['画面全黑', '漏了 RenderPass，或最后一个 Pass 没有 renderToScreen'],
      ['颜色偏暗', 'OutputPass / toneMapping 顺序不对'],
      ['辉光糊成一片', 'threshold 太低、strength 太大'],
      ['后期一开就卡', '多个全屏 Pass 与高分辨率叠加']
    ],
    checklist: [
      'RenderPass 在前，OutputPass 在后',
      'resize 同步 renderer 与 composer',
      '移动端降低分辨率或关闭部分 Pass',
      '卸载时 composer.dispose()'
    ],
    avoid: '不要为了轻微发光堆五六个 Pass；先确认一个 BloomPass 能不能解决。',
    links: [L.shader, L.perf]
  },
  {
    no: '11',
    file: 'docs/04-进阶特性/14 · 着色器入门.md',
    label: 'GPU 并行程序',
    goal: '把 Shader 从“黑魔法”还原成一条数据流：顶点定点、片元上色、varying 负责插值。',
    essence: '顶点着色器决定画在哪，片元着色器决定什么颜色；uniform 是全局输入，varying 是两者之间的插值桥梁。',
    model: [
      'attribute 是每个顶点一份，uniform 是所有顶点/像素共享一份。',
      'GLSL 对类型极严格，1 和 1.0 不是一回事。',
      'onBeforeCompile 改内置材质的一小块，ShaderMaterial 则是完全自定义。'
    ],
    experiment: `\`\`\`js
// 故意把 10.0 写成 10，观察控制台编译错误，再改回来
float wave = sin(vUv.y * 10.0 + uTime * 2.0) * 0.5 + 0.5;
\`\`\``,
    table: [
      ['黑屏或洋红', 'shader 编译失败，去控制台看 GLSL 错误'],
      ['undeclared identifier', 'uniform/varying 两边声明不一致，或变量用得太早'],
      ['改了不生效', 'customProgramCacheKey 没变，Three.js 复用了旧 shader'],
      ['移动端挂掉', 'varying 过多或精度设置不兼容']
    ],
    checklist: [
      '先跑通最简 ShaderMaterial',
      '所有浮点字面量写小数点',
      '打印 shader.vertexShader 找 include 位置',
      'WebGPU 项目改用 TSL / Node Material'
    ],
    avoid: '不要在 WebGPURenderer 上期待 onBeforeCompile 继续生效。',
    links: [L.texture, L.post]
  },
  {
    no: '12',
    file: 'docs/09-生产级专题/01 · 内存管理与泄漏排查.md',
    label: 'GPU 资源生命周期',
    goal: '建立“谁创建谁释放”的反射：scene.remove 只是摘引用，dispose 才是通知 GPU 退租。',
    essence: 'JS 对象会被垃圾回收，GPU 资源不会；显存里的 geometry、texture、program 必须显式释放。',
    model: [
      'renderer.info.memory 是基线秤，进出场景后数字应回到原值。',
      '共享资源要用 Set 去重，避免一个场景 dispose 掉另一个场景还在用的资源。',
      '泄漏通常不在 JS 堆，而在事件监听、循环、定时器和 GPU 资源四条链上。'
    ],
    experiment: `\`\`\`js
function logMemory(label) {
  const { geometries, textures } = renderer.info.memory
  console.log(label, geometries, textures, renderer.info.programs?.length ?? 0)
}
logMemory('进入前')
enterScene()
disposeScene()
logMemory('销毁后') // 应回到基线
\`\`\``,
    table: [
      ['显存只涨不降', '漏 dispose geometry / material / texture'],
      ['切场景后变黑', '共享资源被错误释放'],
      ['卸载后还在渲染', '动画循环没有 setAnimationLoop(null)'],
      ['反复切页后 context lost', '每次挂载都新建 renderer 且未释放']
    ],
    checklist: [
      '停止循环、摘监听、清定时器',
      '用 Set 去重后 dispose 所有 GPU 资源',
      '释放 composer、controls、render target、骨骼',
      '用 renderer.info 验证回到基线'
    ],
    avoid: '不要把 renderer 也交给响应式系统托管；它应该是普通变量并在卸载钩子中显式清理。',
    links: [L.model, L.perf]
  },
  {
    no: '13',
    file: 'docs/09-生产级专题/02 · glTF 优化管线.md',
    label: '从模型到资产',
    goal: '把 glTF 当成生产资产而非文件：先审查，再删减、压缩、分载，最后建立缓存与兜底。',
    essence: '优化顺序应是先删无用数据，再压几何，再压纹理，最后才是加载策略；顺序反了往往白干。',
    model: [
      'inspect 看顶点数、纹理尺寸、材质数量与 draw call。',
      'Draco / Meshopt 压几何，KTX2 / Basis 压纹理。',
      'LOD 与懒加载解决的是“用不到就别加载、远了就少画”。'
    ],
    experiment: `\`\`\`bash
gltf-transform inspect model.glb
gltf-transform optimize model.glb model.optimized.glb --compress draco
gltf-transform inspect model.optimized.glb
\`\`\``,
    table: [
      ['体积很小但加载慢', '解码器路径、纹理上传或网络缓存问题'],
      ['手机发热', '纹理过大、mipmap 缺失或 anisotropy 过高'],
      ['模型明显变形', 'simplify 过度或量化参数不当'],
      ['Draco 报错', '解码器文件未部署或跨域配置错误']
    ],
    checklist: [
      '保留原始模型备份',
      '先 inspect 再决定优化项',
      '纹理尺寸与 mipmap 按设备预算控制',
      '解码器本地化并配置缓存'
    ],
    avoid: '不要一上来把 simplify 调到 0.1；先定义视觉预算，再逐步减面。',
    links: [L.model, L.memory]
  },
  {
    no: '14',
    file: 'docs/09-生产级专题/03 · 性能剖析与调优.md',
    label: '先测量后动手',
    goal: '把“感觉卡”变成可定位的瓶颈：CPU 提交、GPU 绘制、填充率或内存泄漏。',
    essence: '性能问题先分类再优化；优化错方向，代码写得再漂亮也不会变快。',
    model: [
      'renderer.info.render.calls 高，通常说明提交与合批是瓶颈。',
      '三角形数与 shader 复杂度高，通常落在 GPU 绘制成本。',
      '降低分辨率立刻变快，基本就是填充率或带宽问题。'
    ],
    experiment: `\`\`\`js
console.log({
  calls: renderer.info.render.calls,
  triangles: renderer.info.render.triangles,
  geometries: renderer.info.memory.geometries,
  textures: renderer.info.memory.textures
})
// 再把 setPixelRatio 临时改为 0.5 对比帧时间
\`\`\``,
    table: [
      ['降分辨率立刻变快', '填充率或带宽瓶颈'],
      ['calls 高达几千', '合批不足，考虑 InstancedMesh / BatchedMesh'],
      ['三角形数百万', 'LOD、减面或视锥剔除'],
      ['内存曲线阶梯上涨', '资源泄漏，而不是单纯性能问题']
    ],
    checklist: [
      '先建立同一设备的性能基线',
      '每次只改一个变量再测',
      '定义 calls / triangles / 纹理内存的预算',
      '准备移动端降级策略'
    ],
    avoid: '不要凭“感觉卡”直接重写渲染循环；先用工具拿到数字。',
    links: [L.light, L.memory, L.post]
  },
  {
    no: '15',
    file: 'docs/08-Vue3集成案例/Vue3-09 · 响应式避坑专章.md',
    label: '框架边界',
    goal: '划清 Vue 响应式与 Three.js 实例的边界：UI 状态交给 ref，Three 对象留在普通变量里。',
    essence: 'Vue 的 Proxy 会包住 Three 实例，破坏内部引用与 this 语义；Three 对象应由普通变量管理，ref 只承载 UI 状态。',
    model: [
      'scene、camera、renderer、mixer 用 let 保存，不进 reactive。',
      'loading、progress、selectedId 这类 UI 状态才用 ref。',
      'onMounted 创建，onBeforeUnmount 按同一顺序反向清理。'
    ],
    experiment: `\`\`\`js
// 反例：const state = reactive({ scene })
// 正例：
let scene, camera, renderer
const ready = ref(false)
onMounted(() => {
  scene = new THREE.Scene()
  ready.value = true
})
\`\`\``,
    table: [
      ['画面不更新或行为诡异', 'Three 实例被 reactive 代理'],
      ['路由切走后还在渲染', 'onBeforeUnmount 没有停止循环'],
      ['滑杆拖动卡顿', '每帧写入 ref 触发 Vue 更新'],
      ['拾取位置偏移', '用了 window 尺寸而非容器尺寸']
    ],
    checklist: [
      'Three 实例不进 reactive',
      '循环里不写 ref，UI 更新节流',
      '事件监听与定时器成对清理',
      'Pinia 只存元数据，不存场景对象'
    ],
    avoid: '不要 watch 整个 scene；要观察状态，就观察你自己定义的 selectedId / progress。',
    links: [L.ray, L.memory]
  }
]

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function upsertBetween(md, start, end, block, position) {
  const re = new RegExp(`${escapeRegExp(start)}[\\s\\S]*?${escapeRegExp(end)}`)
  if (re.test(md)) return md.replace(re, block)
  if (position === 'top') {
    const lines = md.split('\n')
    const titleIndex = lines.findIndex((line) => line.startsWith('# '))
    lines.splice(titleIndex + 1, 0, '', block)
    return lines.join('\n')
  }
  return `${md.trimEnd()}\n\n${block}\n`
}

function renderLinks(links) {
  return links.map(([title, href]) => `- [${title}](<${href}>)`).join('\n')
}

function renderTopBlock(guide) {
  return [
    TOP_START,
    `> **精读专题 ${guide.no} / ${guides.length} · ${guide.label}**`,
    `> 路线定位：${guide.goal}`,
    `> 读完验收：能用自己的话解释「${guide.essence}」，并完成下面的最小实验。`,
    TOP_END
  ].join('\n')
}

function renderReviewBlock(guide) {
  return [
    REVIEW_START,
    '## 精读验收：这一篇到底讲透了什么',
    '',
    '::: tip 一句话本质',
    guide.essence,
    ':::',
    '',
    '### 心智模型',
    '',
    ...guide.model.map((item) => `- ${item}`),
    '',
    '### 最小验证实验',
    '',
    guide.experiment,
    '',
    '### 出错时怎么定位',
    '',
    '| 症状 | 先查什么 |',
    '|---|---|',
    ...guide.table.map(([symptom, check]) => `| ${symptom} | ${check} |`),
    '',
    '### 生产检查清单',
    '',
    ...guide.checklist.map((item) => `- [ ] ${item}`),
    '',
    '### 什么时候不该这么做',
    '',
    guide.avoid,
    '',
    '### 串联阅读',
    '',
    renderLinks(guide.links),
    REVIEW_END
  ].join('\n')
}

let changed = 0
let typedSkipped = 0
for (const guide of guides) {
  const absolute = path.join(root, guide.file)
  if (!fs.existsSync(absolute)) throw new Error(`找不到文档：${guide.file}`)
  const original = fs.readFileSync(absolute, 'utf8')
  // 手写模板页（frontmatter 带 type:）不再注入精读块，避免覆盖已按类型重写的正文
  if (isTypedPage(original)) { typedSkipped++; continue }
  let updated = upsertBetween(original, TOP_START, TOP_END, renderTopBlock(guide), 'top')
  updated = upsertBetween(updated, REVIEW_START, REVIEW_END, renderReviewBlock(guide), 'end')
  if (updated !== original) {
    fs.writeFileSync(absolute, updated)
    changed += 1
  }
}

console.log(`精读专题注入完成：${guides.length} 篇，本次改动 ${changed} 篇，跳过手写模板页 ${typedSkipped} 篇。`)
