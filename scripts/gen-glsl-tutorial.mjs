// 把单文件 GLSL 教程迁移为 VitePress Markdown 专题，并抽取原文插图。
import fs from 'node:fs';
import path from 'node:path';
import { generateFigures } from './gen-glsl-figures.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'GLSL从零到进阶教程.html');
const OUT = path.join(ROOT, 'docs/14-GLSL教程');
const FIG = path.join(ROOT, 'docs/public/glsl/figures');

const raw = fs.readFileSync(SRC, 'utf8');
const sections = {};
for (const m of raw.matchAll(/<section class="chapter" id="([^"]+)">([\s\S]*?)\n<\/section>/g)) {
  sections[m[1]] = m[2];
}

const BASE = '/14-GLSL教程';
const MODULES = [
  {
    file: '01 · 认识 GLSL 与第一个 Shader.md', title: '认识 GLSL 与第一个 Shader', level: '入门',
    sections: ['ch1', 'ch2'], extra: '02-shader-program-structure.jpg', no: '图 1-0',
    caption: '最小 Shader 程序结构：两个入口、一个传值通道',
    desc: '从渲染工厂的比喻出发，理解 GLSL 的定位、程序结构与最简顶点/片元着色器。',
    oneliner: 'GLSL 是写给 GPU 的语言；Shader 是用它写的程序；Vertex Shader 决定画在哪，Fragment Shader 决定什么颜色。',
    prereq: [
      ['Three.js 基础场景', '/01-基础入门/03 · 第一个 3D 场景'],
      ['材质与几何体', '/02-核心概念/05 · 几何体与材质'],
    ],
    mis: ['把 GLSL 当成 JavaScript 写：忘记强类型与显式转换。', '以为 Shader 是一个文件：它实际是一对运行在 GPU 上的小程序。', '只看片元着色器，忽略顶点着色器决定位置的事实。'],
    check: ['能说清 CPU、GPU、Three.js、GLSL 四者分工。', '能逐行解释一个最小片元着色器。', '能说出 main()、gl_Position、gl_FragColor 各管什么。'],
    nextText: '基础语法', nextRoute: `${BASE}/02 · 基础语法：变量、运算、条件、循环与函数`,
    knowledgeIds: ['glsl', 'shaderpipe', 'glsl-vertex', 'glsl-fragment'],
  },
  {
    file: '02 · 基础语法：变量、运算、条件、循环与函数.md', title: '基础语法：变量、运算、条件、循环与函数', level: '入门',
    sections: ['ch3', 'ch4', 'ch5', 'ch6', 'ch7'], extras: ['fig-types.jpg', 'fig-control-flow.jpg'], nos: ['图 2-0', '图 2-1'],
    captions: ['GLSL 类型系统速览：标量、向量、矩阵、采样器与结构体', 'GLSL 控制流：分支、循环与函数在 GPU 上要更克制'],
    desc: '用尽量少的篇幅讲透 GLSL 基本类型、运算符、分支、循环和函数，并补齐 WebGL 兼容性坑点。',
    oneliner: 'GLSL 基础语法像 C，但强类型、无隐式转换、循环要固定上限，函数不能递归。',
    prereq: [['认识 GLSL 与第一个 Shader', `${BASE}/01 · 认识 GLSL 与第一个 Shader`]],
    mis: ['整数除法陷阱：1 / 2 得到 0，要写 1.0 / 2.0。', '在 WebGL1 环境用运行时变量当循环上限。', '自定义函数写在 main() 之后却直接调用。'],
    check: ['能声明 float、int、bool、vec3 并正确转换类型。', '能用 mix / step 替代简单分支。', '能写一个带参数、有返回值的 GLSL 函数。'],
    nextText: '向量与矩阵', nextRoute: `${BASE}/03 · 向量与矩阵：图形学的语言`,
    knowledgeIds: ['glsl', 'vector', 'matrix'],
  },
  {
    file: '03 · 向量与矩阵：图形学的语言.md', title: '向量与矩阵：图形学的语言', level: '入门',
    sections: ['ch8', 'ch9', 'ch10', 'ch11'], extras: ['fig-vector-geometry.jpg', 'fig-five-spaces-mvp.jpg'], nos: ['图 3-0', '图 3-1'],
    captions: ['向量运算的几何直觉：长度、归一化、点积、叉积', '五个坐标空间与 MVP 链：从物体空间走到屏幕空间'],
    desc: '把向量和矩阵翻译成几何直觉：方向、夹角、法线、坐标空间和常用插值函数。',
    oneliner: '向量描述方向与位置，矩阵描述空间变换；dot 看同向程度，cross 造垂直方向，MVP 把顶点送到裁剪空间。',
    prereq: [['基础语法', `${BASE}/02 · 基础语法：变量、运算、条件、循环与函数`], ['Three.js 坐标与变换', '/02-核心概念/06 · 坐标与变换']],
    mis: ['vec3 相乘当成点积：逐分量相乘和 dot() 不是一回事。', '忘记 normalize() 导致光照方向长度失真。', '把矩阵乘法顺序写反，画面整体错位。'],
    check: ['能用 dot 判断两个方向的接近程度。', '能用 cross 求表面法线。', '能复述 model → view → projection 的顺序。'],
    nextText: '渲染管线', nextRoute: `${BASE}/04 · 渲染管线：从顶点到像素`,
    knowledgeIds: ['glsl', 'vector', 'matrix', 'modelview'],
  },
  {
    file: '04 · 渲染管线：从顶点到像素.md', title: '渲染管线：从顶点到像素', level: '入门',
    sections: ['ch12', 'ch13', 'ch14'], extra: 'fig-fragment-vs-pixel.jpg', no: '图 4-0',
    caption: '片元不等于像素：光栅化生成候选片元，深度测试与混合决定最终屏幕像素',
    desc: '完整走一遍渲染管线，明确顶点着色器、图元装配、光栅化、片元着色器和输出合并的位置。',
    oneliner: '顶点着色器决定几何体画在哪，片元着色器决定每个片元什么颜色；深度测试与混合最后决定它能不能上屏。',
    prereq: [['向量与矩阵', `${BASE}/03 · 向量与矩阵：图形学的语言`], ['Three.js 渲染器', '/06-API速查手册/API 05 · WebGLRenderer 全参数']],
    mis: ['忘记给 gl_Position 赋值导致图元消失。', '把 position 当成可写变量。', '混淆片元与像素，导致 overdraw 和透明问题难以理解。'],
    check: ['能按正确顺序复述 GPU 渲染管线。', '能解释为什么顶点变形改 Vertex Shader。', '能解释 gl_FragColor 之后还要经过深度测试与混合。'],
    nextText: '数据通道', nextRoute: `${BASE}/05 · 数据通道：Attribute、Uniform 与 Varying`,
    knowledgeIds: ['glsl', 'pipeline', 'glsl-vertex', 'glsl-fragment', 'depth'],
  },
  {
    file: '05 · 数据通道：Attribute、Uniform 与 Varying.md', title: '数据通道：Attribute、Uniform 与 Varying', level: '入门',
    sections: ['ch15', 'ch16', 'ch17'], extra: '08-three-channels-advanced.svg', no: '图 5-0',
    caption: '三种数据通道的生命周期：每顶点、全局共享、插值传递',
    desc: '搞清楚数据怎么从 JavaScript 进入 Shader，又怎么从顶点传到片元，这是读懂任何 Shader 的钥匙。',
    oneliner: 'Attribute 每个顶点一份，Uniform 一次绘制共享，Varying 由顶点写出并在三角形内部插值后给片元读入。',
    prereq: [['渲染管线', `${BASE}/04 · 渲染管线：从顶点到像素`]],
    mis: ['Shader 与 JS 端 uniform 名字拼写不一致，动画不动。', 'Varying 两端类型不一致导致链接失败。', 'Vertex 里没给 varying 赋值却期望 Fragment 读到正常值。'],
    check: ['能说出三种通道的运行次数与可读位置。', '能用 uTime 驱动一个简单动画。', '能用 varying 把 UV 从顶点传给片元。'],
    nextText: 'UV、纹理与程序化图形', nextRoute: `${BASE}/06 · UV、纹理与程序化图形`,
    knowledgeIds: ['glsl', 'uniform', 'attribute', 'varying'],
  },
  {
    file: '06 · UV、纹理与程序化图形.md', title: 'UV、纹理与程序化图形', level: '入门',
    sections: ['ch18', 'ch19', 'ch20'], extra: '09-uv-tiling.svg', no: '图 6-0',
    caption: 'UV、纹理过滤与重复模式：表面坐标决定了采样地址',
    desc: '从 UV 坐标到纹理采样，再到不靠图片的距离场图形，建立“根据坐标算颜色”的核心思维。',
    oneliner: 'UV 是表面地址，纹理是查表，程序化图形是直接根据坐标算颜色；三者本质都在回答“这个片元该是什么颜色”。',
    prereq: [['数据通道', `${BASE}/05 · 数据通道：Attribute、Uniform 与 Varying`], ['纹理贴图', '/04-进阶特性/11 · 纹理贴图']],
    mis: ['纹理为空却只改颜色，忘记检查图片加载与 uniform 传值。', 'UV 越界时不知道 Repeat / Clamp 的区别。', '把 SDF 与真实几何体碰撞混为一谈。'],
    check: ['能用 UV 做横向渐变与滚动动画。', '能解释 sampler2D 与 texture2D 的关系。', '能用距离场画一个抗锯齿圆。'],
    nextText: 'Three.js 自定义 Shader', nextRoute: `${BASE}/07 · 在 Three.js 中写 ShaderMaterial`,
    knowledgeIds: ['glsl', 'uv', 'texture', 'sdf'],
  },
  {
    file: '07 · 在 Three.js 中写 ShaderMaterial.md', title: '在 Three.js 中写 ShaderMaterial', level: '进阶',
    sections: ['ch21', 'ch22', 'ch23'], extra: '13-postfx-chain.svg', no: '图 7-0',
    caption: '后期处理链：把场景渲染到纹理，再用全屏 Shader 加工',
    desc: '把 GLSL 装进 Three.js 材质，理解 ShaderMaterial 与 RawShaderMaterial 的边界，并用 uTime 驱动动画。',
    oneliner: 'ShaderMaterial 帮你注入内置 attribute 和矩阵，RawShaderMaterial 全部自己声明；日常项目优先用 ShaderMaterial。',
    prereq: [['UV、纹理与程序化图形', `${BASE}/06 · UV、纹理与程序化图形`], ['材质与着色器分工', '/13-原理解释/02 · 材质与着色器怎么分工']],
    mis: ['在 ShaderMaterial 中重复声明 position / uv / 内置矩阵。', '把 uniform.value 当成普通数字直接赋值对象类型。', '以为后期处理只是换颜色，忽略 RenderTarget 中间底片。'],
    check: ['能创建一个带 uTime / uColor 的 ShaderMaterial。', '能解释 ShaderMaterial 与 RawShaderMaterial 的区别。', '能说出 ShaderPass 为什么要读上一关的纹理。'],
    nextText: '噪声、SDF 与光照模型', nextRoute: `${BASE}/08 · 噪声、SDF 与光照模型`,
    knowledgeIds: ['glsl', 'shader', 'postfx'],
  },
  {
    file: '08 · 噪声、SDF 与光照模型.md', title: '噪声、SDF 与光照模型', level: '进阶',
    sections: ['ch24', 'ch25', 'ch26', 'ch27'], extras: ['10-noise-fbm.jpg', '11-sdf-smooth.jpg', '12-lighting-decomposition.jpg'], nos: ['图 8-0', '图 8-1', '图 8-2'],
    captions: ['从 Hash 到 FBM：多层噪声叠加出自然细节', 'SDF：用距离画形状与平滑融合', '光照模型拆解：环境、漫反射、高光与边缘光'],
    desc: '进入高级 Shader 的核心工具箱：噪声、距离场、光滑融合、Lambert / Blinn-Phong / Fresnel 与常见特效思路。',
    oneliner: '噪声提供自然变化，SDF 提供形状与边缘，光照模型提供立体感；高级特效大多只是这三者的组合。',
    prereq: [['Three.js 自定义 Shader', `${BASE}/07 · 在 Three.js 中写 ShaderMaterial`], ['光照与阴影', '/02-核心概念/07 · 光照与阴影']],
    mis: ['把 Hash 随机当连续噪声，画面出现硬噪点。', 'FBM 层数越多越好，忽略移动端性能。', 'Fresnel 指数调得越大却期待边缘更宽。'],
    check: ['能解释 Hash、Value Noise、FBM 的关系。', '能用 smin 融合两个 SDF 图形。', '能分别说出 Lambert、Blinn-Phong、Fresnel 解决的视觉问题。'],
    nextText: '调试、性能与 GLSL 3.00', nextRoute: `${BASE}/09 · 调试、性能与 GLSL 3.00`,
    knowledgeIds: ['glsl', 'noise', 'sdf', 'glsl-fresnel', 'light'],
  },
  {
    file: '09 · 调试、性能与 GLSL 3.00.md', title: '调试、性能与 GLSL 3.00', level: '进阶',
    sections: ['ch28', 'ch29', 'ch30'], extra: '14-debug-loop.jpg', no: '图 9-0',
    caption: 'Shader 调试闭环：读日志、最小复现、可视化变量、逐段恢复',
    desc: '从“能写”到“能修、能跑得快”：编译错误、变量可视化、性能开销与 GLSL ES 3.00 的选用边界。',
    oneliner: 'Shader 调试第一招是把可疑量输出成颜色；性能优化先减少分支、采样和 overdraw，再考虑语言版本升级。',
    prereq: [['噪声、SDF 与光照模型', `${BASE}/08 · 噪声、SDF 与光照模型`]],
    mis: ['只看“画面黑了”却不看浏览器控制台的编译日志。', '为了新语法盲目切 GLSL 3.00，牺牲 WebGL1 兼容性。', '把性能优化等同于减少代码行数。'],
    check: ['能把 UV、法线、距离值输出成颜色检查。', '能列出至少三类 Shader 性能开销。', '能说出 GLSL ES 1.00 与 3.00 的主要差异。'],
    nextText: '六个综合项目', nextRoute: `${BASE}/10 · 六个综合项目`,
    knowledgeIds: ['glsl', 'glsl-debug', 'perf'],
  },
  {
    file: '10 · 六个综合项目.md', title: '六个综合项目', level: '进阶',
    sections: ['pj1', 'pj2', 'pj3', 'pj4', 'pj5', 'pj6'], extra: '15-project-map.svg', no: '图 10-0',
    caption: '六个项目如何串联知识：从颜色、顶点到数据与全息效果',
    desc: '把分散知识串成完整作品：渐变球体、波浪平面、科技扫描、程序化星空、数据流光与全息设备。',
    oneliner: '项目不是新知识点，而是把 UV、时间、噪声、光照、uniform 数据与透明混合按场景重新组合。',
    prereq: [['调试、性能与 GLSL 3.00', `${BASE}/09 · 调试、性能与 GLSL 3.00`]],
    mis: ['只复制核心片段，不建立几何体、材质和渲染循环。', '所有项目都用同一个 uTime 频率，导致动画缺少层次。', '透明全息效果忽略 depthWrite 与排序。'],
    check: ['能独立跑通至少 3 个项目。', '能说明每个项目用到了哪些前序知识。', '能把一个项目的数据来源从常量替换为 uniform。'],
    nextText: '速查与排错', nextRoute: `${BASE}/11 · 速查与排错`,
    knowledgeIds: ['glsl', 'shader-material', 'glsl-noise', 'glsl-fresnel'],
  },
];

const ROUTE_BY_SECTION = {};
for (const m of MODULES) for (const id of m.sections) ROUTE_BY_SECTION[id] = `${BASE}/${m.file.replace(/\.md$/, '')}`;
ROUTE_BY_SECTION.preface = `${BASE}/`;
ROUTE_BY_SECTION.roadmap = `${BASE}/`;
for (const m of MODULES) for (const id of m.sections) ROUTE_BY_SECTION[id] = ROUTE_BY_SECTION[id] || `${BASE}/`;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', times: '×', middot: '·', mdash: '—', ndash: '–', hellip: '…', rarr: '→', larr: '←' };
function decode(s) {
  return String(s).replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, g) => {
    if (g[0] === '#') {
      const code = g[1] === 'x' || g[1] === 'X' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[g] !== undefined ? ENTITIES[g] : m;
  });
}
function escapeXml(s) {
  return decode(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function inline(s) {
  let t = String(s || '');
  t = t.replace(/<code>([\s\S]*?)<\/code>/g, (m, c) => `\`${decode(c).replace(/`/g, '\\`')}\``);
  t = t.replace(/<a href="([^"]+)">([\s\S]*?)<\/a>/g, (m, href, text) => {
    const label = inline(text);
    if (href.startsWith('#')) {
      const id = href.slice(1);
      const route = ROUTE_BY_SECTION[id] || `${BASE}/`;
      return `[${label}](${route}#${id})`;
    }
    return `[${label}](${href})`;
  });
  // 保留 strong/em 为 HTML 标签：中文标点紧邻 ** 时 CommonMark 不会解析强调。
  t = t.replace(/<br\s*\/?>/g, '\n');
  t = t.replace(/<(?!\/?(?:strong|em)\b)[^>]+>/g, '');
  return decode(t).replace(/\r/g, '').trim();
}

// 统一修正 Markdown 输出：含空格的链接目标必须用 <...> 包裹，
// 行内 **强调** 一律转成 HTML strong，避免中文标点邻接导致 CommonMark 不解析。
function normalizeMarkdown(s) {
  const chunks = String(s).split(/(```[\s\S]*?```)/g);
  return chunks.map((chunk, i) => {
    if (i % 2 === 1) return chunk; // 代码围栏原样保留
    let out = chunk.replace(/\]\(([^)\n]+)\)/g, (m, dest) => {
      if (dest.startsWith('<') || !dest.includes(' ')) return m;
      return `](<${dest}>)`;
    });
    out = out.replace(/\*\*([^*\n]+)\*\*/g, (m, inner, offset, str) => {
      const lineStart = str.lastIndexOf('\n', offset - 1) + 1;
      const prefix = str.slice(lineStart, offset);
      // 保留行首与引用块首的结构性加粗，避免破坏站点模板门禁
      if (/^\s*(?:>\s*)?$/.test(prefix)) return m;
      return `<strong>${inner}</strong>`;
    });
    return out;
  }).join('');
}

function figureMarkdown(svg, caption, name) {
  if (!svg) return '';
  let out = svg.trim();
  if (!out.includes('xmlns')) out = out.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  if (!out.includes('<title')) out = out.replace(/^(<svg[^>]*>)/, `$1<title>${escapeXml(caption)}</title>`);
  fs.writeFileSync(path.join(FIG, name), out + '\n', 'utf8');
  return `![${caption.replace(/[\[\]]/g, '')}](/glsl/figures/${name})\n\n**${caption}**`;
}

// 已用度量感知内核重画的插图（见 glsl-figures-c.mjs / glsl-figures-d.mjs），抽取时直接引用
const EXTERNAL_FIGS = {
  ch1: 'fig-cpu-gpu.jpg',
  ch2: 'fig-ch2-1.svg',
  ch8: 'fig-component-semantics.jpg',
  ch10: 'fig-vertex-transform-chain.jpg',
  ch12: 'fig-gpu-pipeline.jpg',
  ch13: 'fig-four-spaces.jpg',
  ch15: 'fig-data-channels.jpg',
  ch17: 'fig-varying-interpolation.jpg',
  ch18: 'fig-uv-basics.jpg',
  ch25: 'fig-ch25-1.jpg',
  ch26: 'fig-ch26-1.jpg',
};

// 新插图对应的图注；重新生成时不会被旧 HTML 里的图注覆盖
const FIG_CAPTION_OVERRIDES = {
  ch1: '图 1-1　CPU 负责串行调度与复杂逻辑，GPU 负责海量并行计算；GLSL 的性能目标就是让 GPU 保持忙碌。',
  ch8: '图 8-1　同一个向量，两种分量语义：xyzw 表示位置或方向，rgba 表示颜色通道；它们只是同一组分量的不同别名。',
  ch10: '图 10-1　顶点变换链：矩阵按模型 → 视图 → 投影的顺序右乘，`gl_Position` 输出裁剪空间坐标。',
  ch12: '图 12-1　GPU 渲染管线：从顶点数据到帧缓冲的完整链路；可编程阶段集中在顶点着色器与片元着色器。',
  ch13: '图 13-1　顶点经过的四个坐标空间：模型 → 世界 → 观察 → 裁剪；Three.js 内置材质会自动注入矩阵，自定义 Shader 需明确使用。',
  ch15: '图 15-1　Attribute / Uniform / Varying 数据通道：CPU 准备数据，Attribute 逐顶点输入，Uniform 全局共享，Varying 经光栅化插值后传给片元着色器。',
  ch17: '图 17-1　Varying 插值：顶点输出的值在光栅化阶段自动做透视校正插值，三角形内部每个片元拿到独立值。',
  ch18: '图 18-1　UV 是纹理的归一化坐标，与像素位置解耦；三个顶点的 UV 经插值后，每个片元用 texture() 取出对应颜色。',
};

// 讲解段落中的补充插图：按锚点文本插入，重新生成时保持与章节页一致
const INLINE_FIGURE_INSERTS = [
  {
    anchor: '理解矩阵的作用与列主序，掌握平移、缩放、旋转矩阵与齐次坐标，能复述 MVP 变换链；进一步掌握绕 X/Y/Z 轴旋转、任意轴旋转、绕任意点旋转与逆矩阵。',
    image: 'fig-vec-mat-types-table.jpg',
    alt: '图 3-9　GLSL vec 与 mat 类型对照表：vec2/vec3/vec4 的分量与常用场景，mat2/mat3/mat4 的维度与用途；w=1 表示空间点、w=0 表示方向向量，mat4 × vec4 是顶点着色器的核心运算。',
    caption: '图 3-9　vec 与 mat 类型速查：一张表看懂各类型的分量、常用场景与高频要点；进入矩阵前先用它把 vec 与 mat 的分工对照清楚。',
  },
  {
    anchor: '矩阵是一个按行列的数字方阵，你可以把它理解成一张<strong>"变换配方表"</strong>：旋转、缩放、平移、投影都能写成一张表。拿着顶点（向量）去查表乘一下，变换就一步完成了——不用在代码里手写"把 x 换成 x·cosθ − y·sinθ"这种一堆公式。',
    image: 'fig-matrix-as-transform.jpg',
    alt: '图 3-5　矩阵不是"点的集合"，而是"变换规则"：`mat[列][行]` 存的是变换系数；向量乘上去得到新向量，`w=1` 表示位置点、`w=0` 表示方向。',
    caption: '图 3-5　矩阵不是点，而是变换规则：矩阵乘向量 = 对向量施加一次变换；`w=1` 的位置点会受平移影响，`w=0` 的方向向量只旋转缩放、不受平移影响。',
  },
  {
    anchor: '- 不同维度之间可以合法构造：`vec4(b, 1.0)`、`vec3(b.xy, 0.5)`。',
    image: 'fig-swizzle.jpg',
    alt: '图 3-2　swizzle 分量重排：从同一向量中挑选分量、重排顺序或补齐新分量。',
    caption: '图 3-2　swizzle 分量重排：只重排分量，不改变原始向量；`.xyzw` 与 `.rgba` 只是同一组分量的不同别名。',
  },
  {
    anchor: '                  0.0, 0.0, 0.0, 1.0);\n```',
    image: 'fig-scale-matrix.jpg',
    alt: '图 3-6　缩放矩阵：对角元 sx、sy、sz 决定每个轴放大或压缩多少；非对角元为 0，所以只改尺寸、不改位置，也不会产生旋转或倾斜。',
    caption: '图 3-6　缩放矩阵只改尺寸、不改位置：对角元越大，对应轴越长；非对角元为 0，因此不会旋转或倾斜。',
  },
  {
    anchor: '平移无法用 3×3 矩阵表示，需要借助第 4 个分量 w：位置向量的 `w = 1`，方向向量的 `w = 0`。把顶点写成 `vec4(position, 1.0)` 后，矩阵乘法才能同时表达旋转、缩放和平移。',
    image: 'fig-homogeneous-coords.jpg',
    alt: '图 3-7　齐次坐标用 w 区分点与向量：`w=1` 的位置点经 `M` 变换后带上平移，`w=0` 的方向向量只旋转缩放、平移失效；一个 4×4 矩阵统一表达三种变换。',
    caption: '图 3-7　齐次坐标：`w=1` 携带平移、`w=0` 忽略平移；4×4 矩阵靠 `w` 一个分量统一表达平移、旋转与缩放。',
  },
  {
    anchor: '执行顺序是：模型空间 → 世界空间（`modelMatrix`）→ 相机空间（`viewMatrix`）→ 裁剪空间（`projectionMatrix`）。<strong>先缩放后旋转 ≠ 先旋转后缩放</strong>，矩阵乘法不满足交换律。',
    image: 'fig-transform-order.jpg',
    alt: '图 3-8　变换顺序从右往左执行：`model = T × R × S` 写在最右边的 `S` 先作用于顶点，实际是先缩放、再旋转、最后平移；不是照着字母顺序先平移。',
    caption: '图 3-8　变换顺序从右往左读：`model = T × R × S` 是先缩放 `S` → 再旋转 `R` → 最后平移 `T`；写在右边的变换先作用于顶点。',
  },
  {
    anchor: '- `gl_Position`：顶点着色器最终输出的位置——<strong>裁剪空间坐标，不是最终屏幕坐标</strong>。后面 GPU 还会做透视除法得到 NDC，再映射到屏幕（第 4 章详解）。',
    image: 'fig-matrix-order.jpg',
    alt: '图 3-3　矩阵顺序为什么不能写反：右乘先作用于顶点，`P * V * M * position` 才是模型 → 视图 → 投影的正确流程。',
    caption: '图 3-3　矩阵顺序为什么不能写反：矩阵乘法不满足交换律；记住 `projectionMatrix` 放最左、`position` 放最右，从右往左读。',
  },
  {
    anchor: '`step` 和 `smoothstep` 可以实现阈值判断与平滑过渡，常用于替代简单的数值条件表达式。但<strong>是否比条件分支更快，取决于 GPU、编译器和具体场景，不能一概而论</strong>（第 9 章细讲性能）。',
    image: 'fig-no-branch.jpg',
    alt: '图 3-4　GLSL 无分支替代函数：clamp 限幅、step 硬切、mix 混合、smoothstep 柔化边缘。',
    caption: '图 3-4　GLSL 无分支替代函数：优先让一批线程走同一条算术路径；是否更快仍取决于 GPU、编译器和具体场景。',
  },
  {
    anchor: '三个关键概念不能混淆：<strong>裁剪空间（Clip Space）→ NDC（透视除法后）→ 屏幕空间（视口变换后）</strong>。可以把它们想成同一批顶点的三件衣服：先在裁剪空间量体裁衣（`gl_Position` 就在这），透视除法把"带分母的坐标"约分成 -1~1 的标准码（NDC），最后视口变换把标准码翻译成实际屏幕像素坐标。Shader 里你只管第一件，后两件 GPU 包办。',
    image: 'fig-clip-to-screen.jpg',
    alt: '图 4-1　从裁剪空间到屏幕坐标：`gl_Position` 经透视除法得到 NDC，再由视口变换映射到窗口像素。',
    caption: '图 4-1　从裁剪空间到屏幕坐标：`gl_Position` 经透视除法得到 NDC，再由视口变换映射到窗口像素。',
  },
  {
    anchor: '| 视口变换 | 屏幕空间 | GPU 硬件 | 映射到实际像素和深度 | `0 ~ 宽/高` |',
    image: 'fig-full-transform-pipeline.jpg',
    alt: '图 4-2　顶点完整坐标变换管线：Local → World → View → Clip → 透视除法 → NDC → 屏幕坐标；前四步在 Shader 里由矩阵完成，后三步由 GPU 硬件自动完成。',
    caption: '图 4-2　顶点完整坐标变换管线：模型/世界/观察/裁剪四步在 Shader 里用矩阵计算，透视除法、NDC、视口映射由 GPU 自动完成；`gl_Position` 停在裁剪空间，后面不归你管。',
  },
  {
    anchor: 'Vertex Shader 在每个顶点上写 Varying 值，Fragment Shader 在每个片元上读它。<strong>关键在于：两个顶点之间的片元，读到的是这两个顶点值的插值（平滑过渡）</strong>。这正是渐变、纹理映射能工作的原因。',
    image: 'fig-varying-not-copy.jpg',
    alt: '图 5-1　为什么 Varying 不能直接复制顶点值：片元需要三角形内部的连续插值，而不是最近顶点的离散颜色。',
    caption: '图 5-1　为什么 Varying 不能直接复制顶点值：GPU 的透视校正插值为每个片元算出独立值，纹理与颜色才能连续。',
  },
];

function insertInlineFigures(md) {
  let out = md;
  for (const item of INLINE_FIGURE_INSERTS) {
    if (!out.includes(item.anchor) || out.includes(`/glsl/figures/${item.image}`)) continue;
    const block = `![${item.alt}](/glsl/figures/${item.image})\n\n**${item.caption}**`;
    out = out.replace(item.anchor, `${item.anchor}\n\n${block}`);
  }
  return out;
}

function tableMarkdown(inner) {
  const rows = [...inner.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) =>
    [...m[1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((c) => inline(c[1]).replace(/\|/g, '\\|')),
  ).filter((r) => r.length);
  if (!rows.length) return '';
  const head = `| ${rows[0].join(' | ')} |`;
  const sep = `| ${rows[0].map(() => '---').join(' | ')} |`;
  const body = rows.slice(1).map((r) => `| ${r.join(' | ')} |`);
  return [head, sep, ...body].join('\n');
}

function toMarkdown(sectionId) {
  const html = sections[sectionId] || '';
  const tokens = [];
  const stash = (md) => { tokens.push(md); return `@@TOKEN${tokens.length - 1}@@`; };
  // 章节内局部计数：模块页与专题页重复调用时生成同名文件，不会产生重复资产
  let localFig = 0;
  let s = html;

  s = s.replace(/[ \t]*<div class="ch-nav">[\s\S]*?<\/div>/g, '');

  s = s.replace(/[ \t]*<pre><code class="([^"]+)">([\s\S]*?)<\/code><\/pre>/g, (m, lang, code) => {
    let c = code.replace(/<span class="lang">[\s\S]*?<\/span>\s*/, '').replace(/<\/?span[^>]*>/g, '');
    c = decode(c).replace(/\r/g, '').replace(/\n$/, '');
    const language = lang === 'glsl' ? 'glsl' : lang === 'js' ? 'js' : 'txt';
    return stash(`\`\`\`${language}\n${c}\n\`\`\``);
  });

  s = s.replace(/[ \t]*<figure class="figure">([\s\S]*?)<\/figure>/g, (m, inner) => {
    const cap = (inner.match(/<figcaption>([\s\S]*?)<\/figcaption>/) || [])[1] || '';
    const caption = FIG_CAPTION_OVERRIDES[sectionId] || inline(cap) || `图 ${sectionId} 示意图`;
    // 这三张已用度量感知内核重画（见 glsl-figures-c.mjs），直接引用外部资源
    if (EXTERNAL_FIGS[sectionId]) {
      return stash(`![${caption.replace(/[\[\]]/g, '')}](/glsl/figures/${EXTERNAL_FIGS[sectionId]})\n\n**${caption}**`);
    }
    const svg = (inner.match(/<svg[\s\S]*?<\/svg>/) || [])[0] || '';
    localFig += 1;
    const name = `fig-${sectionId}-${localFig}.svg`;
    return stash(figureMarkdown(svg, caption, name));
  });

  s = s.replace(/[ \t]*<div class="box ([^"]+)"><div class="bt">([\s\S]*?)<\/div>([\s\S]*?)<\/div>/g, (m, kind, bt, body) => {
    const map = {
      goal: ['info', '学习目标'], principle: ['tip', '核心原则'], tip: ['tip', ''],
      warn: ['warning', '常见错误'], practice: ['tip', '动手练习'],
    };
    const [type, fallback] = map[kind] || ['tip', '提示'];
    let title = inline(bt).replace(/^[^\p{L}\p{N}]+/u, '');
    if (!title) title = fallback;
    const text = inline(body);
    return stash(`::: ${type}${title ? ` ${title}` : ''}\n${text}\n:::`);
  });

  s = s.replace(/[ \t]*<div class="quiz">([\s\S]*?)\n[ \t]*<\/div>/g, (m, inner) => {
    const qs = [...inner.matchAll(/<details><summary>([\s\S]*?)<\/summary><div class="ans">([\s\S]*?)<\/div><\/details>/g)]
      .map((q, i) => `${i + 1}. **${inline(q[1])}** ${inline(q[2])}`);
    return stash(`::: tip 学习检查\n${qs.join('\n')}\n:::`);
  });

  s = s.replace(/[ \t]*<table>([\s\S]*?)<\/table>/g, (m, inner) => stash(tableMarkdown(inner)));

  s = s.replace(/[ \t]*<h2 class="ch-title">([\s\S]*?)<\/h2>/g, (m, inner) => {
    const numM = inner.match(/<span class="cnum">([\s\S]*?)<\/span>/);
    const num = numM ? inline(numM[1]) : '';
    const title = inline(inner.replace(numM ? numM[0] : '', ''));
    return stash(`<a id="${sectionId}"></a>\n\n## ${num ? `${num} · ` : ''}${title}`);
  });
  s = s.replace(/[ \t]*<h3>([\s\S]*?)<\/h3>/g, (m, t) => stash(`### ${inline(t)}`));
  s = s.replace(/[ \t]*<h4>([\s\S]*?)<\/h4>/g, (m, t) => stash(`#### ${inline(t)}`));

  s = s.replace(/[ \t]*<(ul|ol)>([\s\S]*?)<\/\1>/g, (m, tag, inner) => {
    const items = [...inner.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => inline(x[1]));
    return stash(items.map((t, i) => (tag === 'ul' ? `- ${t}` : `${i + 1}. ${t}`)).join('\n'));
  });

  s = s.replace(/[ \t]*<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/g, (m, t) => stash(inline(t)));
  s = s.replace(/<[^>]+>/g, '');
  s = decode(s).replace(/\r/g, '');
  s = s.split(/\n\s*\n+/).map((b) => b.trim()).filter(Boolean).join('\n\n');

  tokens.forEach((v, i) => { s = s.replace(`@@TOKEN${i}@@`, v); });
  return insertInlineFigures(s).trim();
}

const extraFigures = generateFigures();
fs.mkdirSync(OUT, { recursive: true });

const AUTHORITY = `**依据与校验**：Three.js r187 ｜ GLSL ES 1.00 / 3.00 规范要点 ｜ [Three.js ShaderMaterial 文档](https://threejs.org/docs/pages/ShaderMaterial.html) ｜ 校验 2026-12-17 ｜ 复现：按正文最小着色器在 r187 场景运行 <!-- authority -->`;
const ERROR_HELP = '出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>)';

function figureBlock(file, caption, no) {
  if (!file) return '';
  return `![${caption}](/glsl/figures/${file})\n\n**${no} ·** ${caption}`;
}

function frontmatter(m) {
  return `---\ntype: tutorial\ntitle: ${m.title}\ndescription: ${m.desc}\nlevel: ${m.level}\ntemplate: manual\npageClass: glsl-page\nknowledgeIds:\n${(m.knowledgeIds || ['glsl']).map((k) => `  - ${k}`).join('\n')}\n---`;
}

function qs(list) { return list.map((x) => `- ${x}`).join('\n'); }
function prereqBlock(list) { return qs(list.map(([t, r]) => `[${t}](${r})`)); }

function modulePage(m, index) {
  const body = m.sections.map(toMarkdown).join('\n\n');
  const extras = (m.extras || (m.extra ? [m.extra] : [])).map((f, i) =>
    figureBlock(f, m.captions?.[i] || m.caption, m.nos?.[i] || m.no),
  ).join('\n\n');
  const warnings = [...body.matchAll(/::: warning 常见错误\n([\s\S]*?)\n:::/g)]
    .map((x) => x[1].replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 4);
  const mis = [...(m.mis || []), ...warnings].slice(0, 7);
  const prev = index === 0 ? ['教程总览', `${BASE}/`] : [MODULES[index - 1].title, `${BASE}/${MODULES[index - 1].file.replace(/\.md$/, '')}`];
  return [
    frontmatter(m),
    '',
    `# ${m.title}`,
    '',
    `> **这篇做出什么**：${m.desc}`,
    '>',
    `> **什么时候看**：${m.level === '入门' ? '刚开始系统学 GLSL，或想补齐底层直觉时' : '已能写基础 Shader，想做复杂效果与工程落地时'} ｜ **什么时候跳过**：只想查某个 API 参数，请看 [API 速查手册](/06-API速查手册/API 01 · 全局约定与常量)`,
    `> **一句话心智模型**：${m.oneliner} <!-- kb-oneliner -->`,
    '>',
    `> **知识链路**：[${prev[0]}](${prev[1]}) → **本篇 ${m.title}** → [${m.nextText}](${m.nextRoute}) ｜ ${ERROR_HELP} <!-- kb-path -->`,
    '',
    '## 前置知识',
    '',
    prereqBlock(m.prereq || []),
    '',
    '## 本模块地图',
    '',
    extras,
    '',
    body,
    '',
    '## 常见误区',
    '',
    qs(mis),
    '',
    '## 读后自检',
    '',
    qs(m.check || []),
    '',
    '## 下一站',
    '',
    `- 继续学习：[${m.nextText}](${m.nextRoute})`,
    `- 回看地图：[GLSL 教程总览](${BASE}/)`,
    '',
    AUTHORITY,
    '',
  ].join('\n');
}

function indexPage() {
  const cards = MODULES.map((m, i) => `| ${String(i + 1).padStart(2, '0')} | [${m.title}](${BASE}/${m.file.replace(/\.md$/, '')}) | ${m.level} | ${m.desc} |`).join('\n');
  const topicRow = `| 专题 | [着色器专题：从第一个 Shader 到工程化](<${BASE}/12 · 着色器专题>) | 进阶 | 把散落在 5 个模块的着色器内容串成一张知识地图，附 6 个可直接复制的模板与错误对照表。 |`;
  const body = ['preface', 'roadmap'].map(toMarkdown).join('\n\n');
  return `---
type: guide
title: GLSL 从零到进阶教程总览
description: 面向 Three.js 用户的 GLSL 系统教程：30 章理论、6 个项目、矢量图解与 PDF 下载。
level: 入门
template: manual
pageClass: glsl-page
knowledgeIds:
  - glsl
  - shader
---

# GLSL 从零到进阶

> **这篇做出什么**：把 GLSL 从“看懂别人的 Shader”带到“能自己写、能排查、能做完整效果”。
>
> **什么时候看**：系统学习 Three.js 自定义着色器、程序化材质、后期处理与数字孪生视觉效果时 ｜ **什么时候跳过**：只想查一个 API 参数，请看 [API 速查手册](/06-API速查手册/API 01 · 全局约定与常量)
> **一句话心智模型**：GLSL 是写给 GPU 的语言；Shader 决定顶点在哪里、像素是什么颜色；Three.js 负责把这份程序装进场景。 <!-- kb-oneliner -->
>
> **知识链路**：[着色器入门](</04-进阶特性/14 · 着色器入门>) → **本篇 GLSL 教程总览** → [渲染与 Shader 图谱](/00-学习路径/07 · 知识图谱) ｜ ${ERROR_HELP} <!-- kb-path -->

## 前置知识

- [第一个 3D 场景](/01-基础入门/03 · 第一个 3D 场景) —— 能创建场景、相机与渲染器
- [几何体与材质](/02-核心概念/05 · 几何体与材质) —— 知道 Mesh 由几何体和材质组成
- [着色器 Shader 入门](</04-进阶特性/14 · 着色器入门>) —— 读过简明版，本篇负责系统展开

## 本教程怎么用

${figureBlock('00-learning-map.svg', 'GLSL 学习路线图：八个阶段循序渐进', '图 0-1')}

${figureBlock('01-glossary-layers.svg', 'GLSL、Shader、WebGL、Three.js 的分工', '图 0-2')}

${body}

## 课程模块

| 序号 | 模块 | 难度 | 主要内容 |
|---|---|---|---|
${cards}
${topicRow}

[打开知识图谱](/00-学习路径/07 · 知识图谱)

## 常见误区

- 把教程当代码集：跳过心智模型，后面每个特效都只能靠猜。
- 只看片元着色器：顶点着色器决定几何形状，片元着色器只决定颜色。
- 不做练习：Shader 的理解主要来自“改一行看画面怎么变”。

## 读后自检

- 能说清 GLSL、Shader、WebGL、Three.js 的关系。
- 能按学习路线找到自己接下来该读哪一章。
- 能独立运行一个最小 ShaderMaterial 示例。

## 下一站

- 开始学习：[认识 GLSL 与第一个 Shader](${BASE}/01 · 认识 GLSL 与第一个 Shader)

${AUTHORITY}
`;
}

function quickReferencePage() {
  return `---
type: reference
title: GLSL 速查与排错
description: GLSL 类型、内置函数、数据通道、常见编译错误与性能陷阱的集中速查。
level: 入门
template: manual
pageClass: glsl-page
knowledgeIds:
  - glsl
  - glsl-debug
---

# GLSL 速查与排错

> **这篇做出什么**：把散落在教程各章的高频语法、函数、坑点集中到一页，写 Shader 时可随手翻。
>
> **什么时候看**：编译报错、画面不对、忘记函数或选型不确定时 ｜ **什么时候跳过**：系统学习请从 [GLSL 教程总览](${BASE}/) 开始
> **一句话心智模型**：先查类型与名字，再查通道与矩阵，最后查深度、透明与 overdraw。 <!-- kb-oneliner -->
>
> **知识链路**：[调试、性能与 GLSL 3.00](${BASE}/09 · 调试、性能与 GLSL 3.00) → **本篇 GLSL 速查与排错** → [常见错误速查](</00-学习路径/03 · 常见错误速查>) ｜ ${ERROR_HELP} <!-- kb-path -->

## 前置知识

- [调试、性能与 GLSL 3.00](${BASE}/09 · 调试、性能与 GLSL 3.00)
- [常见错误速查](</00-学习路径/03 · 常见错误速查>)

## 常用内置函数

| 类别 | 函数 | 典型用途 |
|---|---|---|
| 限幅 | \`clamp(x, a, b)\` | 把值限制到区间 |
| 插值 | \`mix(a, b, t)\` | 渐变、颜色混合 |
| 阶梯 | \`step(edge, x)\` / \`smoothstep(a,b,x)\` | 硬边/软边判断 |
| 周期 | \`fract(x)\` / \`mod(x,y)\` | 重复条纹、UV 平铺 |
| 向量 | \`dot\` / \`cross\` / \`normalize\` / \`length\` | 光照、法线、距离 |
| 纹理 | \`texture2D(sampler, uv)\` | 采样纹理（GLSL 3.00 用 \`texture\`） |

## 三类数据通道

| 通道 | 每份数据属于 | 可读位置 | 常见用途 |
|---|---|---|---|
| Attribute | 每个顶点 | Vertex | position / normal / uv |
| Uniform | 每次绘制 | Vertex + Fragment | uTime / uColor / uTexture |
| Varying | 三角形内部插值 | Vertex 写、Fragment 读 | 传递 UV、法线、颜色 |

## 高频错误

| 现象 | 优先检查 |
|---|---|
| Shader 编译失败 | 控制台行号、类型是否显式、是否重复声明内置变量 |
| 画面全黑 | \`gl_FragColor\` 是否赋值、uniform 是否传值、颜色是否被 clamp |
| 物体消失 | \`gl_Position\` 是否赋值、矩阵顺序、near/far 与相机位置 |
| 动画不动 | JS 是否每帧更新 \`uTime.value\`，两端 uniform 名是否一致 |
| 纹理为空 | 图片是否加载完成、路径、\`uTexture.value\` 是否有效 |
| 移动端很慢 | 分支、纹理采样、FBM 层数、overdraw、精度限定 |

## 常见误区

- 把 \`vec3 * vec3\` 当成点积。
- 用运行时变量当 WebGL1 循环上限。
- 只看 Shader 代码，不看 JavaScript 端 uniform 传值。

## 读后自检

- 能不看文档写出 clamp / mix / step / fract 的典型用法。
- 能区分 Attribute、Uniform、Varying 的生命周期。
- 能按现象找到第一排查动作。

## 下一站

- 回到专题：[GLSL 教程总览](${BASE}/)
- 系统排查：[常见错误速查](</00-学习路径/03 · 常见错误速查>)

${AUTHORITY}
`;
}

// 抽取指定章节的第一段代码块（用于着色器专题的模板库）
function firstCode(sectionId, lang = 'glsl') {
  const html = sections[sectionId] || '';
  const m = html.match(new RegExp(`<pre><code class="${lang}">([\\s\\S]*?)</code></pre>`));
  if (!m) return '';
  const c = m[1].replace(/<span class="lang">[\s\S]*?<\/span>\s*/, '').replace(/<\/?span[^>]*>/g, '');
  return decode(c).replace(/\r/g, '').replace(/\n$/, '');
}

// 着色器专题：把散落在 5 个模块的着色器内容串成一条线，并提供可直接复制的模板库
function shaderTopicPage() {
  const topic = [
    ['程序结构', 'main() / gl_Position / gl_FragColor', 'ch2', '01 · 认识 GLSL 与第一个 Shader'],
    ['Vertex Shader 详解', '顶点变换、attribute 读取、varying 写出', 'ch13', '04 · 渲染管线：从顶点到像素'],
    ['Fragment Shader 详解', '精度声明、颜色输出、片元阶段能做什么', 'ch14', '04 · 渲染管线：从顶点到像素'],
    ['Attribute', '每个顶点一份，只在顶点着色器读', 'ch15', '05 · 数据通道：Attribute、Uniform 与 Varying'],
    ['Uniform', '全局共享，JS 同名赋值', 'ch16', '05 · 数据通道：Attribute、Uniform 与 Varying'],
    ['Varying', '顶点写出、插值、片元读入', 'ch17', '05 · 数据通道：Attribute、Uniform 与 Varying'],
    ['ShaderMaterial', 'Three.js 里最常用的自定义材质', 'ch21', '07 · 在 Three.js 中写 ShaderMaterial'],
    ['RawShaderMaterial', '不注入内置代码，完全自己写', 'ch22', '07 · 在 Three.js 中写 ShaderMaterial'],
    ['Shader 动画', '用 uTime 驱动画面', 'ch23', '07 · 在 Three.js 中写 ShaderMaterial'],
    ['Shader 调试', '编译日志、变量可视化、逐段排除', 'ch28', '09 · 调试、性能与 GLSL 3.00'],
    ['Shader 性能', '分支、循环、精度与 overdraw', 'ch29', '09 · 调试、性能与 GLSL 3.00'],
    ['GLSL ES 3.00', 'WebGL2 的新语法与写法差异', 'ch30', '09 · 调试、性能与 GLSL 3.00'],
  ];
  const mapRows = topic.map(([name, what, id, mod]) => {
    const route = ROUTE_BY_SECTION[id] || `${BASE}/`;
    return `| **${name}** | ${what} | [${mod}](<${route}#${id}>) |`;
  }).join('\n');

  const templates = [
    ['pj1', '动态渐变球体', 'UV + mix + uTime：最基础的着色器套路，改一个数就能看到渐变变化', 'glsl'],
    ['pj2', '动态波浪平面', '顶点位移：在 Vertex Shader 里改位置，片元几乎不用动', 'glsl'],
    ['pj3', '科技感扫描设备', 'UV 扫描线 + Fresnel 边缘光，两个常见特效的组合', 'glsl'],
    ['pj4', '程序化星空', 'hash 随机 + 距离场 + 闪烁，完全不依赖纹理', 'glsl'],
    ['pj5', '数字孪生设备流光', 'uniform 数据驱动：JS 把业务数据喂给 Shader', 'js'],
    ['pj6', '设备全息显示', '透明 + 扫描 + 噪点 + 告警，把前面学的串起来', 'glsl'],
  ];
  const tplBlocks = templates.map(([id, name, why, lang], i) => {
    const code = firstCode(id, lang);
    const route = ROUTE_BY_SECTION[id] || `${BASE}/`;
    return `### 模板 ${i + 1} · ${name}

**为什么值得抄**：${why}

\`\`\`${lang}
${code}
\`\`\`

完整讲解与运行方式：[项目 · ${name}](<${route}#${id}>)`;
  }).join('\n\n');

  return `---
type: tutorial
title: 着色器专题：从第一个 Shader 到工程化
description: 把散落在 5 个模块的着色器内容串成一条学习线，并提供 6 个可直接复制的着色器模板与错误对照表。
level: 进阶
template: manual
pageClass: glsl-page
knowledgeIds:
  - glsl
  - shader
  - shader-material
  - glsl-vertex
  - glsl-fragment
  - uniform
  - varying
  - attribute
---

# 着色器专题：从第一个 Shader 到工程化

> **这篇做出什么**：一页看全「着色器」这件事 —— 知识地图、6 个可直接复制的模板、常见错误对照表。
>
> **什么时候看**：想集中补齐着色器、抄模板、或排查 Shader 报错时 ｜ **什么时候跳过**：零基础请先按 [教程总览](${BASE}/) 的顺序学
> **一句话心智模型**：着色器 = 一对跑在 GPU 上的小程序（顶点决定位置、片元决定颜色）+ 三条数据通道（Attribute / Uniform / Varying），其余都是在这套骨架上叠效果。 <!-- kb-oneliner -->
>
> **知识链路**：[教程总览](${BASE}/) → **本篇着色器专题** → [六个综合项目](<${BASE}/10 · 六个综合项目>) ｜ ${ERROR_HELP} <!-- kb-path -->

## 前置知识

- [认识 GLSL 与第一个 Shader](<${BASE}/01 · 认识 GLSL 与第一个 Shader>) —— 知道 Shader 是跑在 GPU 上的小程序
- [渲染管线](<${BASE}/04 · 渲染管线：从顶点到像素>) —— 知道顶点着色器与片元着色器在管线里的位置

## 为什么单独做这一页

着色器的内容在主线里是**按依赖顺序拆开**的：程序结构在 01，Vertex / Fragment 详解在 04，三条数据通道在 05，Three.js 接入在 07，调试与性能在 09。这样拆是为了循序渐进，但想集中查一件事时就得跨 5 个模块来回跳。

这一页不改主线顺序，只做三件事：**把散落的内容串成一张地图**、**给出可直接复制的模板**、**把常见报错集中成对照表**。

## 着色器知识地图

按依赖顺序排列，上一行是下一行的基础：

| 主题 | 讲了什么 | 在哪一章 |
|---|---|---|
${mapRows}

## 着色器骨架速查

最小顶点着色器（Three.js 的 ShaderMaterial 已内置这三个矩阵）：

\`\`\`glsl
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
\`\`\`

最小片元着色器（三件套缺一不可）：

\`\`\`glsl
precision mediump float;
varying vec2 vUv;

void main() {
  gl_FragColor = vec4(vUv, 0.5, 1.0);
}
\`\`\`

在 Three.js 里装进场景：

\`\`\`js
const material = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 } },
  vertexShader,
  fragmentShader,
});

const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
scene.add(mesh);

renderer.setAnimationLoop((t) => {
  material.uniforms.uTime.value = t / 1000;
  renderer.render(scene, camera);
});
\`\`\`

## 六个可直接复制的着色器模板

这六个模板来自 [六个综合项目](<${BASE}/10 · 六个综合项目>)，覆盖了着色器最常见的六种用法。

${tplBlocks}

## 着色器错误对照表

| 症状 | 最可能的原因 | 怎么修 |
|---|---|---|
| 编译失败，报 redefinition | 同一个变量声明了两次，或与内置名冲突 | 看控制台行号，删掉重复声明 |
| 编译失败，报类型不匹配 | int 与 float 混用，或 varying 两端类型不一致 | 显式转换：float(1)、vec3(c.rgb) |
| 画面全黑 | 片元着色器没给 gl_FragColor 赋值 | 补上 gl_FragColor = vec4(...) |
| 画面全白 / 一片纯色 | 颜色值超出 [0,1] 或被除以 0 | clamp(color, 0.0, 1.0)，检查除数 |
| 动画不动 | JS 端 uniform 名字与 shader 不一致 | 两边名字逐字对齐，并写 material.uniforms.uTime.value = ... |
| 物体不显示、位置错 | gl_Position 没赋值，或矩阵顺序写反 | 确认 projection × modelView × vec4(position, 1.0) |
| 纹理不显示 | 纹理未加载完成就渲染，或 UV 越界 | 等纹理加载完再渲染，检查 wrap 模式 |
| 移动端闪烁 / 色带 | 精度不够 | 精度声明改 highp，或避免大数值运算 |
| 透明效果不对 | 透明材质没开 transparent，或深度写入未关 | material.transparent = true，必要时 depthWrite = false |

## 常见误区

- 把着色器当普通 JavaScript 写：GLSL 强类型、无隐式转换、循环要有固定上限。
- 只看片元着色器：顶点着色器决定几何形状，很多"做不出来"其实卡在顶点阶段。
- 抄模板不改参数：模板给的是套路，uTime、颜色、阈值都要按自己的场景调。
- 报错了就重写：先看编译日志的行号，再把可疑变量输出成颜色。

## 读后自检

- 能说出着色器内容分散在哪几个模块、各自讲什么。
- 能默写最小顶点着色器与片元着色器骨架。
- 能根据报错信息对照上表定位问题，而不是盲目改代码。

## 下一站

- 动手练：[六个综合项目](<${BASE}/10 · 六个综合项目>)
- 系统学：[GLSL 教程总览](${BASE}/)
- 查 API：[API 速查手册](</06-API速查手册/API 01 · 全局约定与常量>)

${AUTHORITY}
`;
}

// 章节正文现以 docs/14-GLSL教程/ 下的手工深度编辑版为准（14→11 章合并后）。
// 本脚本的模板产出的是旧版结构，默认不再覆写章节，仅保留 gen-glsl-figures 生成插图的能力。
// 如需强制重写模板（会丢失手工内容），显式设置 GLSL_FORCE_WRITE_CHAPTERS=1。
if (process.env.GLSL_FORCE_WRITE_CHAPTERS === '1') {
  for (const m of MODULES) fs.writeFileSync(path.join(OUT, m.file), normalizeMarkdown(modulePage(m, MODULES.indexOf(m))), 'utf8');
  fs.writeFileSync(path.join(OUT, 'index.md'), normalizeMarkdown(indexPage()), 'utf8');
  fs.writeFileSync(path.join(OUT, '11 · 速查与排错.md'), normalizeMarkdown(quickReferencePage()), 'utf8');
  fs.writeFileSync(path.join(OUT, '12 · 着色器专题.md'), normalizeMarkdown(shaderTopicPage()), 'utf8');
  console.warn('[glsl-tutorial] 已强制覆写章节模板（手工内容可能丢失）');
} else {
  console.log('[glsl-tutorial] 跳过章节写出（默认）；正文以 docs/14-GLSL教程/ 手工版为准');
}

console.log(`[glsl-tutorial] 章节 ${Object.keys(sections).length} · 模块 ${MODULES.length} · 新增插图 ${extraFigures.length} · 输出 ${OUT}`);
