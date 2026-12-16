// 「现象 → 知识」映射：常见错误速查表每一行的症状词、别名与应跳转的相关篇。
// 被 inject-symptom-links.mjs / build-search-index.mjs / gen-relation-map.mjs 共用，避免三处口径不一致。
// 用法：作为数据源 import，不单独执行。

const A = '06-API速查手册/'
const P = (dir, name) => `${dir}/${name}.md`

export const SYMPTOMS = [
  { id: 1, keywords: ['CORS', '跨域', 'file 协议', '资源加载失败'], routes: [P('01-基础入门', '02 · 把环境搭起来'), P('04-进阶特性', "12 · 加载外部模型"), A + 'API 21 · 加载器与资源工具全参考.md'] },
  { id: 2, keywords: ['黑屏', '白屏', '没画面', '页面空白'], routes: [P('01-基础入门', '03 · 第一个 3D 场景'), P('05-实战与排错', '18 · 常见问题排错')] },
  { id: 3, keywords: ['黑屏', '相机', '物体看不见', '视锥'], routes: [P('01-基础入门', '03 · 第一个 3D 场景'), A + 'API 04 · 相机全参考.md'] },
  { id: 4, keywords: ['模型看不见', 'gltf', '包围盒', '视锥'], routes: [P('04-进阶特性', '12 · 加载外部模型'), A + 'API 21 · 加载器与资源工具全参考.md'] },
  { id: 5, keywords: ['材质全黑', '受光', '法线', 'MeshBasicMaterial'], routes: [P('02-核心概念', '05 · 几何体与材质'), P('02-核心概念', '07 · 光照与阴影'), A + 'API 07 · Material 基类与基础材质.md'] },
  { id: 6, keywords: ['阴影锯齿', 'shadow.mapSize', '阴影模糊'], routes: [P('02-核心概念', '07 · 光照与阴影'), A + 'API 09 · 光照与阴影全参考.md'] },
  { id: 7, keywords: ['内存涨', '内存泄漏', 'dispose', '越用越卡'], routes: [P('09-生产级专题', '01 · 内存管理与泄漏排查'), P('13-原理解释', '04 · 性能瓶颈怎么判断：CPU、GPU 与 draw call')] },
  { id: 8, keywords: ['裸导入', 'importmap', 'module specifier'], routes: [P('01-基础入门', '02 · 把环境搭起来'), P('05-实战与排错', '18 · 常见问题排错')] },
  { id: 9, keywords: ['Cannot find module', '没装依赖', 'npm'], routes: [P('01-基础入门', '02 · 把环境搭起来')] },
  { id: 10, keywords: ['context lost', 'GPU 资源', '上下文丢失'], routes: [P('09-生产级专题', '01 · 内存管理与泄漏排查'), A + 'API 05 · WebGLRenderer 全参数.md'] },
  { id: 11, keywords: ['纹理上下颠倒', 'flipY', '纹理倒置'], routes: [P('04-进阶特性', '11 · 纹理贴图'), A + 'API 10 · 纹理与加载器全参考.md'] },
  { id: 12, keywords: ['颜色偏暗', '发灰', 'sRGB', 'colorSpace'], routes: [P('13-原理解释', '03 · 色彩管理：为什么画面会偏暗偏色'), P('04-进阶特性', '11 · 纹理贴图')] },
  { id: 13, keywords: ['相机参数没反应', 'updateProjectionMatrix', '投影矩阵'], routes: [A + 'API 04 · 相机全参考.md', P('11-交互实验室', '03 · 相机实验室')] },
  { id: 14, keywords: ['画面拉伸', 'resize', '缩放变形'], routes: [A + 'API 04 · 相机全参考.md', P('05-实战与排错', '18 · 常见问题排错')] },
  { id: 15, keywords: ['背面看不见', 'DoubleSide', '单面材质'], routes: [P('02-核心概念', '05 · 几何体与材质'), A + 'API 07 · Material 基类与基础材质.md'] },
  { id: 16, keywords: ['z-fighting', '闪烁', 'polygonOffset', '深度精度'], routes: [P('13-原理解释', '01 · 为什么用场景图：父子关系与矩阵更新'), A + 'API 02 · Object3D 全参考.md'] },
  { id: 17, keywords: ['点击没反应', '射线拾取', '拾取', 'NDC'], routes: [P('03-动画与交互', '10 · 鼠标交互与射线拾取'), P('11-交互实验室', '04 · 射线拾取实验室'), A + 'API 12 · Raycaster 与交互.md'] },
  { id: 18, keywords: ['gltf 动画不动', 'mixer.update', '动画不播放'], routes: [P('04-进阶特性', '12 · 加载外部模型'), A + 'API 13 · 动画系统全参考.md'] },
  { id: 19, keywords: ['阴影不出现', 'castShadow', 'shadowMap'], routes: [P('02-核心概念', '07 · 光照与阴影'), A + 'API 09 · 光照与阴影全参考.md'] },
  { id: 20, keywords: ['透明排序', 'renderOrder', 'depthWrite', '半透明穿插'], routes: [A + 'API 08 · PBR 与特殊材质.md', P('13-原理解释', '02 · 材质与着色器怎么分工')] },
  { id: 21, keywords: ['纹理模糊', '马赛克', 'mipmap', '过滤方式'], routes: [P('04-进阶特性', '11 · 纹理贴图'), A + 'API 10 · 纹理与加载器全参考.md'] },
  { id: 22, keywords: ['卡顿', '掉帧', 'draw call', '性能'], routes: [P('09-生产级专题', '03 · 性能剖析与调优'), P('13-原理解释', '04 · 性能瓶颈怎么判断：CPU、GPU 与 draw call'), P('04-进阶特性', '16 · 性能优化')] },
  { id: 23, keywords: ['OrbitControls', 'addons', '控制器导入报错'], routes: [P('03-动画与交互', '09 · 鼠标控制器'), A + 'API 14 · 控制器全参考.md'] },
  { id: 24, keywords: ['后期处理全黑', 'composer', 'EffectComposer'], routes: [P('04-进阶特性', '13 · 后期处理'), A + 'API 16 · 后期处理全参考.md'] },
  { id: 25, keywords: ['THREE is not defined', 'script 标签', '模块方式'], routes: [P('01-基础入门', '03 · 第一个 3D 场景'), P('05-实战与排错', '18 · 常见问题排错')] },
  { id: 26, keywords: ['部署 404', 'base', '资源路径'], routes: [P('05-实战与排错', '18 · 常见问题排错'), P('01-基础入门', '02 · 把环境搭起来')] },
  { id: 27, keywords: ['needsUpdate', '顶点数据', '形状不变'], routes: [A + 'API 06 · 几何体全参考.md', P('02-核心概念', '05 · 几何体与材质')] },
  { id: 28, keywords: ['透明背景', 'alpha', 'setClearColor'], routes: [A + 'API 05 · WebGLRenderer 全参数.md', P('05-实战与排错', '18 · 常见问题排错')] },
  { id: 29, keywords: ['万向锁', 'Quaternion', '欧拉角'], routes: [A + 'API 11 · 数学工具类全参考.md', P('02-核心概念', '06 · 坐标与变换')] },
  { id: 30, keywords: ['颜色偏暗', 'toneMapping', 'outputColorSpace', '偏亮'], routes: [P('13-原理解释', '03 · 色彩管理：为什么画面会偏暗偏色'), A + 'API 05 · WebGLRenderer 全参数.md'] },
  { id: 31, keywords: ['动画速度', 'delta', '固定步长'], routes: [P('03-动画与交互', '08 · 动画循环（r187 新写法）'), A + 'API 13 · 动画系统全参考.md'] },
  { id: 32, keywords: ['后台回来跳一下', 'delta 上限', '动画跳帧'], routes: [P('03-动画与交互', '08 · 动画循环（r187 新写法）'), A + 'API 13 · 动画系统全参考.md'] },
  { id: 33, keywords: ['加载进度', 'Content-Length', '卡在 0%'], routes: [P('04-进阶特性', '12 · 加载外部模型'), A + 'API 21 · 加载器与资源工具全参考.md'] },
  { id: 34, keywords: ['纹理加载', 'onLoad', 'no image data'], routes: [P('04-进阶特性', '11 · 纹理贴图'), A + 'API 10 · 纹理与加载器全参考.md'] },
  { id: 35, keywords: ['线段', '点云', 'LineBasicMaterial', 'PointsMaterial'], routes: [P('02-核心概念', '05 · 几何体与材质'), A + 'API 15 · 物体类型全参考.md'] },
  { id: 36, keywords: ['traverse', '遍历', '调用栈溢出'], routes: [P('13-原理解释', '01 · 为什么用场景图：父子关系与矩阵更新'), A + 'API 02 · Object3D 全参考.md'] },
]

// 用页面短标题显示，避免表格里塞满「NN · 」前缀
export function shortTitle(rel) {
  return String(rel).split('/').at(-1).replace(/\.md$/, '')
}
