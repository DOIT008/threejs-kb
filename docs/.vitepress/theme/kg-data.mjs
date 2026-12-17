/**
 * 语义级知识图谱数据（概念级）。
 *
 * 覆盖数学、计算机图形学、Three.js API、底层原理、工程实战五类概念，
 * 节点的 doc 必须指向站内真实文档（构建后由脚本校验）。
 *
 * 三种语义关系：
 * - prereq    前置依赖：读懂 to 之前先懂 from（学习依赖网络）
 * - related   相关 / 易混：常一起用或容易混淆（概念关系网络）
 * - principle 原理深入：to 解释了 from 背后的底层机制（原理关系网络）
 */

// 分类（对应截图左侧的知识集群）
export const DOMAINS = [
  { id: 'math',        name: '数学基础',       color: '#38bdf8' },
  { id: 'graphics',    name: '计算机图形学',   color: '#818cf8' },
  { id: 'three',       name: 'Three.js 核心',  color: '#22d3ee' },
  { id: 'advance',     name: '进阶特性',       color: '#34d399' },
  { id: 'engineering', name: '工程实战',       color: '#fbbf24' },
  { id: 'principle',   name: '底层原理',       color: '#f472b6' },
]

const A = '/06-API速查手册/'
const P = (dir, name) => `/${dir}/${name}`

export const NODES = [
  // ── 数学基础 ──
  { id: 'vector',   name: '向量 Vector',      domain: 'math', doc: A + 'API 11 · 数学工具类全参考' },
  { id: 'matrix',   name: '矩阵 Matrix',      domain: 'math', doc: A + 'API 11 · 数学工具类全参考' },
  { id: 'quaternion',name: '四元数 Quaternion',domain: 'math', doc: A + 'API 11 · 数学工具类全参考' },
  { id: 'euler',    name: '欧拉角 Euler',     domain: 'math', doc: A + 'API 11 · 数学工具类全参考' },
  { id: 'interp',   name: '插值 Lerp/Slerp',  domain: 'math', doc: A + 'API 11 · 数学工具类全参考' },

  // ── 计算机图形学 ──
  { id: 'coord',    name: '坐标空间',         domain: 'graphics', doc: P('02-核心概念', '06 · 坐标与变换') },
  { id: 'projection',name: '投影变换',        domain: 'graphics', doc: A + 'API 04 · 相机全参考' },
  { id: 'uv',       name: 'UV 与法线',        domain: 'graphics', doc: A + 'API 06 · 几何体全参考' },
  { id: 'pipeline', name: '渲染管线',         domain: 'graphics', doc: P('13-原理解释', '04 · 性能瓶颈怎么判断：CPU、GPU 与 draw call') },
  { id: 'depth',    name: '深度测试与裁剪',   domain: 'graphics', doc: P('13-原理解释', '01 · 为什么用场景图：父子关系与矩阵更新') },
  { id: 'frustum',  name: '视锥剔除',         domain: 'graphics', doc: A + 'API 04 · 相机全参考' },

  // ── Three.js 核心 ──
  { id: 'scene',    name: '场景 Scene',       domain: 'three', doc: A + 'API 03 · Scene - Group - Layers' },
  { id: 'camera',   name: '相机 Camera',      domain: 'three', doc: A + 'API 04 · 相机全参考' },
  { id: 'renderer', name: '渲染器 Renderer',  domain: 'three', doc: A + 'API 05 · WebGLRenderer 全参数' },
  { id: 'object3d', name: 'Object3D 物体',    domain: 'three', doc: A + 'API 02 · Object3D 全参考' },
  { id: 'geometry', name: '几何体 Geometry',  domain: 'three', doc: A + 'API 06 · 几何体全参考' },
  { id: 'material', name: '材质 Material',    domain: 'three', doc: A + 'API 07 · Material 基类与基础材质' },
  { id: 'light',    name: '光照 Light',       domain: 'three', doc: P('02-核心概念', '07 · 光照与阴影') },
  { id: 'shadow',   name: '阴影 Shadow',      domain: 'three', doc: A + 'API 09 · 光照与阴影全参考' },
  { id: 'texture',  name: '纹理 Texture',     domain: 'three', doc: P('04-进阶特性', '11 · 纹理贴图') },
  { id: 'loop',     name: '动画循环',         domain: 'three', doc: P('03-动画与交互', '08 · 动画循环（r187 新写法）') },

  // ── 进阶特性 ──
  { id: 'pbr',      name: 'PBR 材质',         domain: 'advance', doc: A + 'API 08 · PBR 与特殊材质' },
  { id: 'envmap',   name: '环境贴图',         domain: 'advance', doc: P('04-进阶特性', '11 · 纹理贴图') },
  { id: 'shader',   name: '着色器 Shader',    domain: 'advance', doc: P('04-进阶特性', '14 · 着色器入门') },
  { id: 'postfx',   name: '后期处理',         domain: 'advance', doc: P('04-进阶特性', '13 · 后期处理') },
  { id: 'particle', name: '粒子系统',         domain: 'advance', doc: P('04-进阶特性', '15 · 粒子系统') },
  { id: 'color',    name: '色彩管理',         domain: 'advance', doc: P('13-原理解释', '03 · 色彩管理：为什么画面会偏暗偏色') },
  { id: 'control',  name: '控制器 Controls',  domain: 'advance', doc: A + 'API 14 · 控制器全参考' },
  { id: 'raycast',  name: '射线拾取 Raycaster',domain: 'advance', doc: A + 'API 12 · Raycaster 与交互' },
  { id: 'animation',name: '动画系统 Mixer',   domain: 'advance', doc: A + 'API 13 · 动画系统全参考' },
  { id: 'gltf',     name: 'glTF 模型',        domain: 'advance', doc: P('04-进阶特性', '12 · 加载外部模型') },
  { id: 'render3d', name: '渲染目标/离屏',    domain: 'advance', doc: A + 'API 18 · 渲染目标与调试' },

  // ── 工程实战 ──
  { id: 'perf',     name: '性能优化',         domain: 'engineering', doc: P('09-生产级专题', '03 · 性能剖析与调优') },
  { id: 'memory',   name: '内存与泄漏',       domain: 'engineering', doc: P('09-生产级专题', '01 · 内存管理与泄漏排查') },
  { id: 'gltfopt',  name: 'glTF 优化管线',    domain: 'engineering', doc: P('09-生产级专题', '02 · glTF 优化管线') },
  { id: 'digital',  name: '数字孪生',         domain: 'engineering', doc: P('10-数字孪生与数字工厂', '01 · 数字孪生是什么') },
  { id: 'webgpu',   name: 'WebGPU 迁移',      domain: 'engineering', doc: P('09-生产级专题', '04 · WebGPU 迁移实战') },

  // ── 底层原理 ──
  { id: 'scenegraph',name: '场景图原理',      domain: 'principle', doc: P('13-原理解释', '01 · 为什么用场景图：父子关系与矩阵更新') },
  { id: 'modelview',name: 'Model/View/Proj 矩阵', domain: 'principle', doc: A + 'API 11 · 数学工具类全参考' },
  { id: 'drawcall', name: 'draw call 瓶颈',   domain: 'principle', doc: P('13-原理解释', '04 · 性能瓶颈怎么判断：CPU、GPU 与 draw call') },
  { id: 'shaderpipe',name: '材质/着色器分工', domain: 'principle', doc: P('13-原理解释', '02 · 材质与着色器怎么分工') },
]

export const EDGES = [
  // 前置依赖（学习依赖网络）
  { from: 'vector',    to: 'matrix',       type: 'prereq' },
  { from: 'vector',    to: 'coord',        type: 'prereq' },
  { from: 'euler',     to: 'quaternion',   type: 'prereq' },
  { from: 'matrix',    to: 'modelview',    type: 'prereq' },
  { from: 'coord',     to: 'object3d',     type: 'prereq' },
  { from: 'scene',     to: 'object3d',     type: 'prereq' },
  { from: 'object3d',  to: 'geometry',     type: 'prereq' },
  { from: 'object3d',  to: 'material',     type: 'prereq' },
  { from: 'uv',        to: 'texture',      type: 'prereq' },
  { from: 'geometry',  to: 'texture',      type: 'prereq' },
  { from: 'material',  to: 'pbr',          type: 'prereq' },
  { from: 'texture',   to: 'pbr',          type: 'prereq' },
  { from: 'light',     to: 'pbr',          type: 'prereq' },
  { from: 'scene',     to: 'light',        type: 'prereq' },
  { from: 'light',     to: 'shadow',       type: 'prereq' },
  { from: 'light',     to: 'envmap',       type: 'prereq' },
  { from: 'camera',    to: 'projection',   type: 'prereq' },
  { from: 'camera',    to: 'frustum',      type: 'prereq' },
  { from: 'camera',    to: 'control',      type: 'prereq' },
  { from: 'renderer',  to: 'loop',         type: 'prereq' },
  { from: 'object3d',  to: 'raycast',      type: 'prereq' },
  { from: 'object3d',  to: 'animation',    type: 'prereq' },
  { from: 'texture',   to: 'gltf',         type: 'prereq' },
  { from: 'gltf',      to: 'gltfopt',      type: 'prereq' },
  { from: 'geometry',  to: 'particle',     type: 'prereq' },
  { from: 'renderer',  to: 'postfx',       type: 'prereq' },
  { from: 'interp',    to: 'animation',    type: 'prereq' },

  // 原理深入（原理关系网络）—— 含一条渲染执行流程链
  { from: 'scene',     to: 'scenegraph',   type: 'principle' },
  { from: 'object3d',  to: 'scenegraph',   type: 'principle' },
  { from: 'coord',     to: 'modelview',    type: 'principle' },
  { from: 'matrix',    to: 'modelview',    type: 'principle' },
  { from: 'camera',    to: 'projection',   type: 'principle' },
  { from: 'frustum',   to: 'pipeline',     type: 'principle' },
  { from: 'geometry',  to: 'drawcall',     type: 'principle' },
  { from: 'perf',      to: 'drawcall',     type: 'principle' },
  { from: 'material',  to: 'shaderpipe',   type: 'principle' },
  { from: 'shader',    to: 'shaderpipe',   type: 'principle' },
  { from: 'renderer',  to: 'color',        type: 'principle' },
  { from: 'depth',     to: 'pipeline',     type: 'principle' },
  // 渲染流程：场景矩阵 → 视锥剔除 → 排序 → draw call → 管线 → 深度测试
  { from: 'scenegraph',to: 'frustum',      type: 'principle' },
  { from: 'drawcall',  to: 'pipeline',     type: 'principle' },
  { from: 'pipeline',  to: 'depth',        type: 'principle' },

  // 相关 / 易混（概念关系网络）
  { from: 'euler',     to: 'quaternion',   type: 'related' },
  { from: 'material',  to: 'shader',       type: 'related' },
  { from: 'texture',   to: 'material',     type: 'related' },
  { from: 'envmap',    to: 'pbr',          type: 'related' },
  { from: 'postfx',    to: 'render3d',     type: 'related' },
  { from: 'particle',  to: 'shader',       type: 'related' },
  { from: 'control',   to: 'raycast',      type: 'related' },
  { from: 'gltfopt',   to: 'perf',         type: 'related' },
  { from: 'memory',    to: 'perf',         type: 'related' },
  { from: 'gltf',      to: 'digital',      type: 'related' },
  { from: 'raycast',   to: 'digital',      type: 'related' },
  { from: 'webgpu',    to: 'renderer',     type: 'related' },
  { from: 'color',     to: 'renderer',     type: 'related' },
  { from: 'shadow',    to: 'render3d',     type: 'related' },
  { from: 'animation', to: 'loop',         type: 'related' },
]

export const RELATION_LABEL = {
  prereq: '前置依赖',
  related: '相关 / 易混',
  principle: '原理深入',
}

// 智能知识导航：输入现象/问题 → 定位相关文档（文档路径与节点 doc 对齐）
// keywords 用于匹配输入；docs 是站内文档路由（不带 .md，可点击跳转）。
export const NAV_RULES = [
  { q: ['黑屏','白屏','没画面','看不见'],            docs: [P('01-基础入门','03 · 第一个 3D 场景'), A+'API 04 · 相机全参考'] },
  { q: ['材质全黑','受光','法线','双面','背面'],      docs: [P('02-核心概念','05 · 几何体与材质'), A+'API 07 · Material 基类与基础材质'] },
  { q: ['阴影','锯齿','castShadow','阴影模糊'],       docs: [P('02-核心概念','07 · 光照与阴影'), A+'API 09 · 光照与阴影全参考'] },
  { q: ['内存','泄漏','dispose','越用越卡','卡顿'],   docs: [P('09-生产级专题','01 · 内存管理与泄漏排查'), P('09-生产级专题','03 · 性能剖析与调优')] },
  { q: ['颜色偏暗','发灰','sRGB','toneMapping','偏色'],docs: [P('13-原理解释','03 · 色彩管理：为什么画面会偏暗偏色'), P('04-进阶特性','11 · 纹理贴图')] },
  { q: ['点击没反应','拾取','射线','点不到','NDC'],   docs: [A+'API 12 · Raycaster 与交互', P('03-动画与交互','10 · 鼠标交互与射线拾取')] },
  { q: ['旋转中心','焦点','跟随','居中','target'],    docs: [A+'API 14 · 控制器全参考', A+'API 02 · Object3D 全参考'] },
  { q: ['动画不动','mixer','暂停动画','动画速度'],    docs: [A+'API 13 · 动画系统全参考', P('03-动画与交互','08 · 动画循环（r187 新写法）')] },
  { q: ['模型加载','gltf','跨域','CORS','加载失败'],  docs: [P('04-进阶特性','12 · 加载外部模型'), A+'API 21 · 加载器与资源工具全参考'] },
  { q: ['纹理倒置','flipY','纹理模糊','mipmap','马赛克'],docs: [P('04-进阶特性','11 · 纹理贴图'), A+'API 10 · 纹理与加载器全参考'] },
  { q: ['后期处理','泛光','bloom','composer','全黑'], docs: [P('04-进阶特性','13 · 后期处理'), A+'API 16 · 后期处理全参考'] },
  { q: ['z-fighting','闪烁','深度','裁剪','背面'],    docs: [P('13-原理解释','01 · 为什么用场景图：父子关系与矩阵更新'), A+'API 05 · WebGLRenderer 全参数'] },
  { q: ['环境贴图','天空盒','HDRI','反射','地面投影'],docs: [P('04-进阶特性','11 · 纹理贴图'), P('06-API速查手册','API 18 · 渲染目标与调试')] },
  { q: ['数字孪生','设备','产线','物联网','工厂'],    docs: [P('10-数字孪生与数字工厂','01 · 数字孪生是什么'), P('10-数字孪生与数字工厂','03 · 设备状态与实时数据驱动')] },
]
