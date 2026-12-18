// 将 GLSL 专题节点、关系和预设路径幂等写入知识工作台数据。
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const KG = path.join(ROOT, 'docs/.vitepress/theme/kg');
const read = (f) => JSON.parse(fs.readFileSync(path.join(KG, f), 'utf8'));
const write = (f, data) => fs.writeFileSync(path.join(KG, f), JSON.stringify(data, null, 1) + '\n', 'utf8');

const A = (name) => `14-GLSL教程/${name}`;
const nodes = read('nodes.json');
const relations = read('relations.json');
const paths = read('paths.json');

const nodeDefs = [
  ['glsl', 'GLSL', 'concept', 2, '面向 GPU 的着色语言，负责描述顶点如何变换、像素如何着色。', ['着色语言', 'OpenGL Shading Language'], [A('index'), A('01 · 认识 GLSL 与第一个 Shader'), A('02 · 基础语法：变量、运算、条件、循环与函数'), A('11 · 速查与排错')]],
  ['glsl-vertex', 'Vertex Shader', 'concept', 2, '顶点着色器：对每个顶点执行一次，负责计算 gl_Position 与顶点输出。', ['顶点着色器'], [A('01 · 认识 GLSL 与第一个 Shader'), A('04 · 渲染管线：从顶点到像素'), A('05 · 数据通道：Attribute、Uniform 与 Varying')]],
  ['glsl-fragment', 'Fragment Shader', 'concept', 2, '片元着色器：对光栅化后的每个片元执行一次，负责计算 gl_FragColor。', ['片元着色器', '像素着色器'], [A('01 · 认识 GLSL 与第一个 Shader'), A('04 · 渲染管线：从顶点到像素'), A('06 · UV、纹理与程序化图形')]],
  ['shader-material', 'ShaderMaterial', 'api', 3, 'Three.js 的自定义材质入口，自动注入内置 attribute、矩阵与常用 uniform。', ['自定义材质'], [A('07 · 在 Three.js 中写 ShaderMaterial'), A('10 · 六个综合项目')]],
  ['uniform', 'Uniform', 'concept', 2, '一次绘制内全局共享的 Shader 输入，常用于时间、颜色和纹理。', ['全局变量', 'uTime'], [A('05 · 数据通道：Attribute、Uniform 与 Varying'), A('07 · 在 Three.js 中写 ShaderMaterial'), A('10 · 六个综合项目')]],
  ['attribute', 'Attribute', 'concept', 2, '顶点级输入数据，每个顶点一份，只能在 Vertex Shader 中读取。', ['顶点属性', 'position', 'uv'], [A('05 · 数据通道：Attribute、Uniform 与 Varying')]],
  ['varying', 'Varying', 'concept', 2, '从 Vertex Shader 写出、在三角形内部插值后由 Fragment Shader 读入的通道。', ['插值变量'], [A('05 · 数据通道：Attribute、Uniform 与 Varying'), A('06 · UV、纹理与程序化图形')]],
  ['noise', 'Noise 噪声函数', 'math', 4, '用 Hash、Value Noise 与 FBM 生成连续自然的随机变化。', ['FBM', 'Perlin', '程序化纹理'], [A('08 · 噪声、SDF 与光照模型'), A('10 · 六个综合项目')]],
  ['sdf', 'SDF 有符号距离场', 'math', 4, '用像素到形状边界的距离描述图形，便于抗锯齿边缘与平滑融合。', ['Signed Distance Field', '距离场'], [A('06 · UV、纹理与程序化图形'), A('08 · 噪声、SDF 与光照模型')]],
  ['glsl-fresnel', 'Fresnel 边缘光', 'pattern', 4, '视线越接近掠射角边缘越亮的视觉效果，常用于全息、能量护盾与边缘高光。', ['边缘光', 'rim light'], [A('08 · 噪声、SDF 与光照模型'), A('10 · 六个综合项目')]],
  ['glsl-debug', 'Shader 调试', 'workflow', 3, '通过编译日志、最小复现与变量可视化定位 Shader 问题的流程。', ['shader 排错', '颜色可视化'], [A('09 · 调试、性能与 GLSL 3.00'), A('11 · 速查与排错')]],
];

const existingNodeIds = new Set(nodes.map((n) => n.id));
for (const [id, title, type, difficulty, summary, aliases, articleIds] of nodeDefs) {
  if (existingNodeIds.has(id)) continue;
  nodes.push({
    id, title, type,
    categoryId: 'rendering-shader',
    summary,
    difficulty,
    tags: ['GLSL', 'Shader'].concat(aliases.slice(0, 2)),
    aliases,
    articleIds,
    threeVersion: 'r187',
    status: 'published',
    updatedAt: '2026-12-17',
  });
}

const relDefs = [
  ['g001', 'shaderpipe', 'glsl', 'prerequisite', '先理解材质与着色器在渲染管线中的位置，再系统学 GLSL。', 'high'],
  ['g002', 'glsl', 'glsl-vertex', 'prerequisite', '先掌握 GLSL 基本语法，才能写顶点着色器。', 'high'],
  ['g003', 'glsl', 'glsl-fragment', 'prerequisite', '先掌握 GLSL 基本语法，才能写片元着色器。', 'high'],
  ['g004', 'glsl-vertex', 'glsl-fragment', 'prerequisite', '先理解顶点决定位置，再看片元如何决定颜色。', 'medium'],
  ['g005', 'glsl', 'uniform', 'prerequisite', 'Uniform 是 GLSL 与 JavaScript 通信的全局输入。', 'high'],
  ['g006', 'glsl', 'attribute', 'prerequisite', 'Attribute 是顶点阶段读取的每顶点数据。', 'high'],
  ['g007', 'glsl-vertex', 'varying', 'prerequisite', 'Varying 从顶点阶段写出，先懂 Vertex Shader 才好理解插值。', 'high'],
  ['g008', 'uniform', 'shader-material', 'prerequisite', 'ShaderMaterial 通过 uniforms 接收外部数据。', 'high'],
  ['g009', 'varying', 'shader-material', 'prerequisite', '自定义材质通常需要在两个阶段之间传值。', 'medium'],
  ['g010', 'shader-material', 'noise', 'prerequisite', '会写自定义材质后，才能把噪声函数装进实际效果。', 'medium'],
  ['g011', 'noise', 'sdf', 'prerequisite', '噪声负责自然起伏，SDF 在其基础上做形状与边缘控制。', 'medium'],
  ['g012', 'sdf', 'glsl-fresnel', 'prerequisite', '距离场与法线直觉有助于理解边缘光。', 'medium'],
  ['g013', 'shader-material', 'glsl-debug', 'prerequisite', '先能写出 Shader，才有可调试对象。', 'high'],

  ['g101', 'glsl-vertex', 'attribute', 'uses', 'Vertex Shader 通过 attribute 读取 position、normal、uv 等顶点数据。', 'high'],
  ['g102', 'glsl-fragment', 'varying', 'uses', 'Fragment Shader 读取经过插值的 varying。', 'high'],
  ['g103', 'shader-material', 'uniform', 'uses', 'ShaderMaterial 的 uniforms 是 JS 端传值入口。', 'high'],
  ['g104', 'postfx', 'shader-material', 'uses', '自定义 ShaderPass 本质是把 Shader 材质应用到全屏平面。', 'medium'],
  ['g105', 'glsl-vertex', 'modelview', 'explains', '顶点着色器中的 MVP 链解释坐标空间如何变换。', 'high'],
  ['g106', 'glsl-fragment', 'uv', 'uses', '片元着色器用 UV 决定纹理采样与程序化图形坐标。', 'high'],
  ['g107', 'glsl-fresnel', 'light', 'related', 'Fresnel 是光照模型中的边缘项。', 'high'],
  ['g108', 'noise', 'texture', 'related', '程序化噪声可作为不依赖图片的纹理来源。', 'medium'],
  ['g109', 'sdf', 'geometry', 'contrasts', 'SDF 用数学距离描述形状，几何体用顶点与索引描述形状。', 'medium'],
  ['g110', 'glsl-debug', 'perf', 'related', '调试流程常与性能排查同时出现。', 'medium'],
];

const existingRelIds = new Set(relations.map((r) => r.id));
for (const [id, sourceId, targetId, type, description, confidence] of relDefs) {
  if (existingRelIds.has(id)) continue;
  relations.push({ id, sourceId, targetId, type, description, confidence });
}

const glslPath = {
  id: 'glsl',
  name: 'GLSL 系统进阶',
  goal: '从 GLSL 语法到程序化特效、工程调试与完整项目',
  nodeIds: ['shaderpipe', 'glsl', 'glsl-vertex', 'glsl-fragment', 'uniform', 'varying', 'shader-material', 'noise', 'sdf', 'glsl-fresnel', 'glsl-debug'],
  note: '先建立管线与语言直觉，再进入数据通道、Three.js 材质、高级效果与调试闭环。',
};
if (!paths.some((p) => p.id === glslPath.id)) paths.push(glslPath);

write('nodes.json', nodes);
write('relations.json', relations);
write('paths.json', paths);
console.log(`[glsl-kg] 节点 ${nodes.length} · 关系 ${relations.length} · 路径 ${paths.length}`);
