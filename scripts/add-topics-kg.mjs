// 将「核心专题」六个专题节点、关系与一条专题路径幂等写入知识工作台数据。
// 用法：node scripts/add-topics-kg.mjs
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const KG = path.join(ROOT, 'docs/.vitepress/theme/kg');
const read = (f) => JSON.parse(fs.readFileSync(path.join(KG, f), 'utf8'));
const write = (f, data) => fs.writeFileSync(path.join(KG, f), JSON.stringify(data, null, 1) + '\n', 'utf8');

const T = (name) => `15-核心专题/${name}`;
const nodes = read('nodes.json');
const relations = read('relations.json');
const paths = read('paths.json');
const categories = read('categories.json');

if (!categories.some((c) => c.id === 'topics')) {
  categories.push({
    id: 'topics',
    name: '核心专题',
    color: '#e879f9',
    summary: '跨章节专题串讲：渲染后期、光照材质、交互拾取、模型资源、动画时间、性能工程。',
  });
  write('categories.json', categories);
}

const nodeDefs = [
  ['topic-render', '渲染与后期专题', 3, '把直接渲染、EffectComposer、Pass 顺序、OutputPass 与色彩管理串成一条渲染链。', ['渲染链', '后期处理专题', 'EffectComposer'], [T('01 · 渲染与后期专题'), T('index')]],
  ['topic-light', '光照与材质专题', 3, '把材质选择、灯光布置、阴影配置、环境贴图与色彩管理串成一条线。', ['光照材质', 'PBR 专题', '阴影专题'], [T('02 · 光照与材质专题'), T('index')]],
  ['topic-interact', '交互与拾取专题', 3, '从 pointer 事件、NDC 换算、Raycaster 到点击、拖拽与相机控制的完整交互链。', ['交互专题', '拾取专题', '拖拽专题'], [T('03 · 交互与拾取专题'), T('index')]],
  ['topic-assets', '模型与资源专题', 3, '从 glTF 导出、压缩解码、加载归一化、动画播放到资源释放的完整资产链。', ['模型资源专题', 'glTF 专题', '资源释放'], [T('04 · 模型与资源专题'), T('index')]],
  ['topic-anim', '动画与时间专题', 3, '以主循环的时间源为核心，串起 delta、缓动补间、AnimationMixer 与数据平滑。', ['动画专题', '时间专题', '缓动专题'], [T('05 · 动画与时间专题'), T('index')]],
  ['topic-perf', '性能与工程专题', 3, '测量、四类瓶颈分类、对症优化、资源释放与上线检查的完整优化循环。', ['性能专题', '工程专题', '瓶颈判断'], [T('06 · 性能与工程专题'), T('index')]],
];

const existingNodeIds = new Set(nodes.map((n) => n.id));
for (const [id, title, difficulty, summary, aliases, articleIds] of nodeDefs) {
  if (existingNodeIds.has(id)) continue;
  nodes.push({
    id,
    title,
    type: 'workflow',
    categoryId: 'topics',
    summary,
    difficulty,
    tags: ['核心专题'].concat(aliases.slice(0, 2)),
    aliases,
    articleIds,
    threeVersion: 'r187',
    status: 'published',
    updatedAt: '2026-12-17',
  });
}

const relDefs = [
  // 渲染与后期
  ['tp001', 'topic-render', 'postfx', 'contains', '专题总览后期处理链：RenderPass、常用 Pass 与 OutputPass。', 'high'],
  ['tp002', 'topic-render', 'render3d', 'contains', '渲染目标与离屏缓冲是后期处理的载体。', 'high'],
  ['tp003', 'topic-render', 'depth', 'contains', '深度测试与渲染管线决定后期前画面的正确性。', 'medium'],
  ['tp004', 'topic-render', 'color', 'contains', '色彩管理决定线性空间加工与最终 sRGB 输出。', 'high'],
  // 光照与材质
  ['tp005', 'topic-light', 'light', 'contains', '灯光类型、强度与布置方式是专题的第一条线。', 'high'],
  ['tp006', 'topic-light', 'shadow', 'contains', '阴影四件事与 shadow camera 范围。', 'high'],
  ['tp007', 'topic-light', 'material', 'contains', '材质基类与材质选择决策。', 'high'],
  ['tp008', 'topic-light', 'pbr', 'contains', 'PBR 的 roughness / metalness 与物理材质。', 'high'],
  ['tp009', 'topic-light', 'envmap', 'contains', '环境贴图为 PBR 提供反射与间接光。', 'high'],
  ['tp010', 'topic-light', 'texture', 'contains', '颜色贴图与数据贴图的色彩空间差异。', 'medium'],
  ['tp011', 'topic-light', 'color', 'contains', '色调映射与色彩管理是材质光照的最后一关。', 'high'],
  // 交互与拾取
  ['tp012', 'topic-interact', 'raycast', 'contains', 'Raycaster 是点击、悬停与拖拽的核心。', 'high'],
  ['tp013', 'topic-interact', 'control', 'contains', 'OrbitControls 等相机控制与拾取共存。', 'high'],
  ['tp014', 'topic-interact', 'camera', 'contains', '相机投影与 NDC 换算决定射线起点与方向。', 'medium'],
  // 模型与资源
  ['tp015', 'topic-assets', 'gltf', 'contains', 'glTF / GLB 加载与自带动画。', 'high'],
  ['tp016', 'topic-assets', 'gltfopt', 'contains', 'Draco / Meshopt / KTX2 压缩优化管线。', 'high'],
  ['tp017', 'topic-assets', 'memory', 'contains', '几何体、材质、贴图与渲染目标的释放。', 'high'],
  ['tp018', 'topic-assets', 'texture', 'contains', '颜色贴图与 KTX2 压缩贴图的加载。', 'medium'],
  // 动画与时间
  ['tp019', 'topic-anim', 'animation', 'contains', 'AnimationMixer 驱动模型关键帧动画。', 'high'],
  ['tp020', 'topic-anim', 'loop', 'contains', 'setAnimationLoop 与 Timer 提供统一时间源。', 'high'],
  ['tp021', 'topic-anim', 'interp', 'contains', '插值、缓动与数据平滑都依赖时间推进。', 'high'],
  // 性能与工程
  ['tp022', 'topic-perf', 'perf', 'contains', '性能优化手段与测量流程。', 'high'],
  ['tp023', 'topic-perf', 'drawcall', 'contains', 'draw call 是 CPU 侧最关键的瓶颈指标。', 'high'],
  ['tp024', 'topic-perf', 'memory', 'contains', '内存与 GC 抖动属于性能排查的第四类瓶颈。', 'high'],
  ['tp025', 'topic-perf', 'webgpu', 'contains', 'WebGPU 迁移与版本演进属于工程上线方向。', 'medium'],
];

const existingRelIds = new Set(relations.map((r) => r.id));
for (const [id, sourceId, targetId, type, description, confidence] of relDefs) {
  if (existingRelIds.has(id)) continue;
  relations.push({ id, sourceId, targetId, type, description, confidence });
}

const topicPath = {
  id: 'topics',
  name: '核心专题六张地图',
  goal: '跨章节补齐渲染、光照、交互、模型、动画与性能六条线',
  nodeIds: ['topic-render', 'topic-light', 'topic-interact', 'topic-assets', 'topic-anim', 'topic-perf'],
  note: '每张地图按「知识地图 → 决策表 → 最小模板 → 排错」组织，指回主线原文，不替代循序学习。',
};
if (!paths.some((p) => p.id === topicPath.id)) paths.push(topicPath);

write('nodes.json', nodes);
write('relations.json', relations);
write('paths.json', paths);
console.log(`[topics-kg] 分类 ${categories.length} · 节点 ${nodes.length} · 关系 ${relations.length} · 路径 ${paths.length}`);
