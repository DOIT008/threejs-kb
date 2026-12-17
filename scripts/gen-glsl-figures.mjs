// 生成 GLSL 教程新增矢量插图。
// 插图独立于站点主题，作为静态 SVG 资源放入 docs/public/glsl/figures/。
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'docs/public/glsl/figures');

const esc = (s) => String(s)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

function shell(title, subtitle, body, height = 520) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 ${height}" role="img" aria-labelledby="title desc" font-family="PingFang SC,Microsoft YaHei,Segoe UI,sans-serif">
<title id="title">${esc(title)}</title>
<desc id="desc">${esc(subtitle)}</desc>
<defs>
  <linearGradient id="gBlue" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#eff6ff"/><stop offset="1" stop-color="#dbeafe"/></linearGradient>
  <linearGradient id="gTeal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f0fdfa"/><stop offset="1" stop-color="#ccfbf1"/></linearGradient>
  <linearGradient id="gAmber" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fffbeb"/><stop offset="1" stop-color="#fef3c7"/></linearGradient>
  <linearGradient id="gViolet" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f5f3ff"/><stop offset="1" stop-color="#ede9fe"/></linearGradient>
  <linearGradient id="gRose" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff1f2"/><stop offset="1" stop-color="#ffe4e6"/></linearGradient>
  <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M2 1L8 5L2 9" fill="none" stroke="#64748b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>
  <marker id="arrowBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M2 1L8 5L2 9" fill="none" stroke="#2563eb" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker>
  <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#0f172a" flood-opacity="0.08"/></filter>
</defs>
<style>
  .title{font-size:25px;font-weight:800;fill:#0f172a}
  .sub{font-size:14px;fill:#64748b}
  .ct{font-size:17px;font-weight:750;fill:#0f172a}
  .cs{font-size:12.5px;fill:#64748b}
  .tag{font-size:11.5px;font-weight:700;fill:#1e293b}
  .lbl{font-size:13px;fill:#334155}
  .small{font-size:11.5px;fill:#64748b}
  .num{font-size:12px;font-weight:800;fill:#ffffff}
  .foot{font-size:11px;fill:#94a3b8;letter-spacing:.08em}
  .mono{font-family:JetBrains Mono,Consolas,monospace;font-size:12px;fill:#e2e8f0}
</style>
<rect x="0" y="0" width="1000" height="${height}" rx="22" fill="#f8fafc" stroke="#e2e8f0"/>
<text class="title" x="42" y="54">${esc(title)}</text>
<text class="sub" x="42" y="82">${esc(subtitle)}</text>
${body}
<text class="foot" x="42" y="${height - 22}">GLSL 从零到进阶 · 图解</text>
</svg>`;
}

function card(x, y, w, h, title, sub, accent = '#4f46e5', fill = '#ffffff', tag = '') {
  return `<g filter="url(#soft)">
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${fill}" stroke="#e2e8f0"/>
  <rect x="${x}" y="${y}" width="6" height="${h}" rx="3" fill="${accent}"/>
  ${tag ? `<rect x="${x + 18}" y="${y + 14}" width="${Math.max(54, tag.length * 12 + 18)}" height="22" rx="11" fill="${accent}" opacity="0.12"/><text class="tag" x="${x + 27}" y="${y + 29}">${esc(tag)}</text>` : ''}
  <text class="ct" x="${x + 20}" y="${y + (tag ? 66 : 42)}">${esc(title)}</text>
  ${sub ? `<text class="cs" x="${x + 20}" y="${y + (tag ? 88 : 68)}">${esc(sub)}</text>` : ''}
</g>`;
}

function arrow(x1, y1, x2, y2, label = '', color = '#64748b', marker = 'arrow') {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 - 10;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.8" fill="none" marker-end="url(#${marker})"/>${label ? `<text class="small" x="${mx}" y="${my}" text-anchor="middle">${esc(label)}</text>` : ''}`;
}

function pill(x, y, text, color = '#2563eb', width = null) {
  const w = width || Math.max(78, text.length * 13 + 26);
  return `<rect x="${x}" y="${y}" width="${w}" height="30" rx="15" fill="#ffffff" stroke="${color}" stroke-width="1.4"/><text class="tag" x="${x + w / 2}" y="${y + 20}" text-anchor="middle" fill="${color}">${esc(text)}</text>`;
}

function codeCard(x, y, w, h, lines, title, accent = '#0f172a') {
  const code = lines.map((l, i) => `<text class="mono" x="${x + 18}" y="${y + 58 + i * 22}">${esc(l)}</text>`).join('');
  return `<g filter="url(#soft)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#111827" stroke="${accent}"/><circle cx="${x + 20}" cy="${y + 22}" r="5" fill="#fb7185"/><circle cx="${x + 38}" cy="${y + 22}" r="5" fill="#fbbf24"/><circle cx="${x + 56}" cy="${y + 22}" r="5" fill="#34d399"/><text class="mono" x="${x + 78}" y="${y + 27}" fill="#94a3b8">${esc(title)}</text>${code}</g>`;
}

function wave(x, y, w, h, color, amp = 16, phase = 0) {
  const pts = [];
  for (let i = 0; i <= 20; i++) {
    const px = x + (w / 20) * i;
    const py = y + Math.sin(i / 2.2 + phase) * amp;
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }
  return `<polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
}

const figures = [
  {
    name: '00-learning-map.svg',
    title: 'GLSL 学习路线图',
    sub: '八个阶段循序渐进：先建立直觉，再写语法、懂数学、进管线，最后落到工程与作品。',
    body: `
      ${card(48, 118, 205, 82, '① 认识 GLSL', '语言 / Shader / WebGL / Three.js', '#4f46e5', 'url(#gBlue)', 'STAGE 1')}
      ${card(285, 118, 205, 82, '② 基础语法', '变量 / 运算 / 条件 / 循环 / 函数', '#2563eb', 'url(#gBlue)', 'STAGE 2')}
      ${card(522, 118, 205, 82, '③ 向量与矩阵', '点积 / 叉积 / MVP / 插值函数', '#0891b2', 'url(#gTeal)', 'STAGE 3')}
      ${card(759, 118, 193, 82, '④ 渲染管线', '顶点 → 图元 → 片元 → 屏幕', '#0d9488', 'url(#gTeal)', 'STAGE 4')}
      ${arrow(253, 159, 285, 159)}
      ${arrow(490, 159, 522, 159)}
      ${arrow(727, 159, 759, 159)}
      ${card(759, 246, 193, 82, '⑤ 数据通道', 'Attribute / Uniform / Varying', '#059669', 'url(#gTeal)', 'STAGE 5')}
      ${card(522, 246, 205, 82, '⑥ UV 与程序化', '采样 / 距离场 / 噪声 / 图形生成', '#f59e0b', 'url(#gAmber)', 'STAGE 6')}
      ${card(285, 246, 205, 82, '⑦ Three.js 集成', 'ShaderMaterial / 动画 / 后期处理', '#7c3aed', 'url(#gViolet)', 'STAGE 7')}
      ${card(48, 246, 205, 82, '⑧ 工程与实战', '调试 / 性能 / 六个完整项目', '#e11d48', 'url(#gRose)', 'STAGE 8')}
      ${arrow(855, 200, 855, 246)}
      ${arrow(759, 287, 727, 287)}
      ${arrow(522, 287, 490, 287)}
      ${arrow(285, 287, 253, 287)}
      <rect x="48" y="370" width="904" height="86" rx="14" fill="#ffffff" stroke="#e2e8f0"/>
      <text class="ct" x="72" y="404">贯穿全书的三条线</text>
      <text class="lbl" x="72" y="432">心智模型：数据怎么流动　·　代码能力：最小例子怎么改　·　工程能力：问题怎么排查</text>
    `,
  },
  {
    name: '01-glossary-layers.svg',
    title: 'GLSL、Shader、WebGL、Three.js 的分工',
    sub: '四层关系一眼看清：语言 → 程序 → 接口 → 框架，最后才得到屏幕上的画面。',
    body: `
      ${card(48, 140, 195, 120, 'GLSL', '一门语言，语法像 C，运行在 GPU', '#4f46e5', 'url(#gBlue)', '语言')}
      ${card(270, 140, 195, 120, 'Shader', '用 GLSL 写成的小程序，分顶点与片元', '#2563eb', 'url(#gBlue)', '程序')}
      ${card(492, 140, 195, 120, 'WebGL', '浏览器暴露的 GPU 编程接口，负责编译与提交', '#0891b2', 'url(#gTeal)', '接口')}
      ${card(714, 140, 238, 120, 'Three.js', '组织场景、相机、材质，帮你更轻松地用 WebGL', '#0d9488', 'url(#gTeal)', '框架')}
      ${arrow(243, 200, 270, 200, '编写')}
      ${arrow(465, 200, 492, 200, '运行')}
      ${arrow(687, 200, 714, 200, '封装')}
      <rect x="180" y="315" width="640" height="92" rx="16" fill="#ffffff" stroke="#cbd5e1"/>
      <text class="ct" x="210" y="354" text-anchor="middle">你的 JavaScript 代码</text>
      <text class="cs" x="500" y="354" text-anchor="middle">传 uniform、切换材质、驱动动画</text>
      ${arrow(500, 260, 500, 315, '调用')}
      <text class="small" x="820" y="364" text-anchor="middle">画面输出</text>
      ${arrow(820, 260, 820, 340, '')}
    `,
  },
  {
    name: '02-shader-program-structure.svg',
    title: '最小 Shader 程序结构',
    sub: '两个入口函数、三类数据通道：顶点决定位置，片元决定颜色，varying 负责传值。',
    body: `
      ${codeCard(48, 122, 420, 210, ['attribute vec3 position;', 'varying vec2 vUv;', 'void main() {', '  vUv = uv;', '  gl_Position = projectionMatrix *', '    modelViewMatrix * vec4(position,1.0);', '}'], 'vertex.glsl', '#4f46e5')}
      ${codeCard(532, 122, 420, 210, ['precision mediump float;', 'varying vec2 vUv;', 'void main() {', '  vec3 col = vec3(vUv, 0.5);', '  gl_FragColor = vec4(col, 1.0);', '}'], 'fragment.glsl', '#0d9488')}
      <rect x="225" y="360" width="550" height="74" rx="14" fill="url(#gAmber)" stroke="#f59e0b"/>
      <text class="ct" x="500" y="392" text-anchor="middle">varying：顶点写出 → GPU 插值 → 片元读入</text>
      <text class="cs" x="500" y="415" text-anchor="middle">这就是为什么 UV 能从 3 个顶点扩散到整张三角形</text>
      ${arrow(500, 332, 500, 360, '', '#f59e0b', 'arrow')}
      ${pill(70, 392, 'main() 是入口', '#4f46e5')}
      ${pill(820, 392, '必须赋 gl_FragColor', '#0d9488')}
    `,
  },
  {
    name: '03-type-system.svg',
    title: 'GLSL 类型系统速览',
    sub: '强类型、显式转换、精度限定：写 shader 前先把“值的形状”想清楚。',
    body: `
      ${card(48, 130, 250, 96, '标量', 'float / int / bool', '#4f46e5', 'url(#gBlue)', '一个值')}
      ${card(330, 130, 250, 96, '向量', 'vec2 / vec3 / vec4', '#2563eb', 'url(#gBlue)', '一排值')}
      ${card(612, 130, 250, 96, '矩阵', 'mat2 / mat3 / mat4', '#0891b2', 'url(#gTeal)', '一组列向量')}
      ${card(48, 268, 250, 96, '采样器', 'sampler2D / samplerCube', '#f59e0b', 'url(#gAmber)', '读取纹理')}
      ${card(330, 268, 250, 96, '精度', 'highp / mediump / lowp', '#7c3aed', 'url(#gViolet)', '移动端必查')}
      ${card(612, 268, 250, 96, '结构体', 'struct + 自定义函数', '#e11d48', 'url(#gRose)', '组织复杂数据')}
      <rect x="48" y="400" width="814" height="62" rx="14" fill="#ffffff" stroke="#cbd5e1"/>
      <text class="ct" x="74" y="435">显式转换：float(1)　·　vec3(color.rgb)　·　int(floor(x))</text>
      <text class="cs" x="690" y="435">GLSL 不做隐式类型妥协</text>
    `,
  },
  {
    name: '04-control-flow.svg',
    title: '控制流：分支、循环与函数',
    sub: 'CPU 的自由控制在 GPU 上要更克制：简单分支能用 step/mix 替代，循环要有固定上限。',
    body: `
      <rect x="48" y="130" width="270" height="230" rx="16" fill="url(#gBlue)" stroke="#93c5fd"/>
      <text class="ct" x="70" y="165">if / else</text>
      <text class="lbl" x="70" y="198">条件成立走一条路径</text>
      ${pill(70, 224, '条件 A', '#2563eb')}
      ${arrow(125, 254, 125, 292, 'true', '#2563eb')}
      ${arrow(205, 254, 205, 292, 'false', '#64748b')}
      <rect x="82" y="296" width="86" height="38" rx="10" fill="#ffffff" stroke="#2563eb"/><text class="tag" x="125" y="320" text-anchor="middle">结果 1</text>
      <rect x="168" y="296" width="86" height="38" rx="10" fill="#ffffff" stroke="#94a3b8"/><text class="tag" x="211" y="320" text-anchor="middle">结果 2</text>
      <rect x="350" y="130" width="270" height="230" rx="16" fill="url(#gTeal)" stroke="#5eead4"/>
      <text class="ct" x="372" y="165">for 循环</text>
      <text class="lbl" x="372" y="198">固定上限 + break 更兼容</text>
      ${codeCard(368, 214, 234, 116, ['for (int i=0; i<8; i++) {', '  if (i >= n) break;', '  sum += i;', '}'], 'safe-loop', '#0d9488')}
      <rect x="652" y="130" width="300" height="230" rx="16" fill="url(#gViolet)" stroke="#c4b5fd"/>
      <text class="ct" x="674" y="165">自定义函数</text>
      <text class="lbl" x="674" y="198">先定义，再调用；不能递归</text>
      ${codeCard(670, 214, 264, 116, ['float remap(float x) {', '  return x * 2.0 - 1.0;', '}', 'float v = remap(uv.x);'], 'function.glsl', '#7c3aed')}
      <rect x="48" y="398" width="904" height="62" rx="14" fill="#ffffff" stroke="#e2e8f0"/>
      <text class="ct" x="74" y="434">经验：能用 clamp / mix / step / smoothstep 表达的，优先用函数而不是分支。</text>
    `,
  },
  {
    name: '05-vector-geometry.svg',
    title: '向量运算的几何直觉',
    sub: '长度、归一化、点积、叉积：把公式翻译成方向、夹角和垂直面。',
    body: `
      <rect x="48" y="130" width="285" height="250" rx="16" fill="url(#gBlue)" stroke="#93c5fd"/>
      <text class="ct" x="72" y="166">长度与归一化</text>
      <line x1="90" y1="310" x2="260" y2="205" stroke="#2563eb" stroke-width="3" marker-end="url(#arrowBlue)"/>
      <circle cx="90" cy="310" r="5" fill="#1e293b"/>
      <text class="lbl" x="245" y="200">v</text>
      <text class="lbl" x="150" y="342">length(v)</text>
      ${pill(72, 350, 'normalize(v) 长度变 1', '#2563eb', 180)}
      <rect x="361" y="130" width="285" height="250" rx="16" fill="url(#gTeal)" stroke="#5eead4"/>
      <text class="ct" x="385" y="166">点积：方向越一致越大</text>
      <line x1="392" y1="310" x2="545" y2="215" stroke="#0d9488" stroke-width="3" marker-end="url(#arrow)"/>
      <line x1="392" y1="310" x2="555" y2="310" stroke="#0d9488" stroke-width="3" marker-end="url(#arrow)"/>
      <path d="M440 310 A48 48 0 0 1 430 275" fill="none" stroke="#f59e0b" stroke-width="2"/>
      <text class="lbl" x="440" y="292">θ</text>
      <text class="lbl" x="385" y="350">dot(a,b) = |a||b|cosθ</text>
      <rect x="674" y="130" width="278" height="250" rx="16" fill="url(#gViolet)" stroke="#c4b5fd"/>
      <text class="ct" x="698" y="166">叉积：得到垂直向量</text>
      <line x1="700" y1="305" x2="830" y2="245" stroke="#7c3aed" stroke-width="3" marker-end="url(#arrow)"/>
      <line x1="700" y1="305" x2="820" y2="330" stroke="#7c3aed" stroke-width="3" marker-end="url(#arrow)"/>
      <line x1="760" y1="330" x2="760" y2="190" stroke="#e11d48" stroke-width="3" marker-end="url(#arrow)"/>
      <text class="lbl" x="770" y="202" fill="#e11d48">n = cross(a,b)</text>
      <text class="small" x="698" y="350">法线、切线空间、光照都靠它</text>
      <rect x="48" y="410" width="904" height="54" rx="14" fill="#ffffff" stroke="#e2e8f0"/>
      <text class="lbl" x="72" y="443">记忆：dot 看“同向程度”，cross 造“垂直方向”，normalize 只保留方向。</text>
    `,
  },
  {
    name: '06-matrix-chain.svg',
    title: '四个坐标空间与 MVP 链',
    sub: 'gl_Position 不是凭空来的：顶点从物体空间一路乘矩阵，最终落到裁剪空间。',
    body: `
      ${pill(48, 150, '物体空间', '#4f46e5', 120)}
      ${pill(218, 150, '世界空间', '#2563eb', 120)}
      ${pill(388, 150, '观察空间', '#0891b2', 120)}
      ${pill(558, 150, '裁剪空间', '#0d9488', 120)}
      ${pill(728, 150, 'NDC / 屏幕', '#f59e0b', 150)}
      ${arrow(168, 165, 218, 165, 'modelMatrix')}
      ${arrow(338, 165, 388, 165, 'viewMatrix')}
      ${arrow(508, 165, 558, 165, 'projectionMatrix')}
      ${arrow(678, 165, 728, 165, '透视除法')}
      ${codeCard(48, 232, 430, 168, ['gl_Position = projectionMatrix *', '  modelViewMatrix *', '  vec4(position, 1.0);', '', '// modelView = view * model'], 'vertex.glsl', '#4f46e5')}
      ${card(520, 232, 432, 168, '读代码的顺序', '从右往左看：先 position，再 model/view，最后 projection', '#0d9488', 'url(#gTeal)', '口诀')}
      <rect x="48" y="424" width="904" height="48" rx="14" fill="#ffffff" stroke="#e2e8f0"/>
      <text class="lbl" x="72" y="454">常见错误：矩阵顺序写反、忘记 vec4 的 w、把 position 当成可以直接写入的变量。</text>
    `,
  },
  {
    name: '07-fragment-grid.svg',
    title: '片元不等于像素',
    sub: '三角形先被光栅化成一堆片元，再经过深度测试与混合，才成为屏幕上的像素。',
    body: `
      <polygon points="130,300 320,140 460,320" fill="url(#gBlue)" stroke="#2563eb" stroke-width="2"/>
      <text class="ct" x="205" y="280" transform="rotate(-30 205 280)">三角形</text>
      ${arrow(470, 240, 540, 240, '光栅化')}
      <g transform="translate(560,130)">
        ${Array.from({ length: 7 }, (_, r) => Array.from({ length: 9 }, (_, c) => `<rect x="${c * 34}" y="${r * 34}" width="30" height="30" rx="5" fill="${(r + c) % 3 === 0 ? '#bfdbfe' : '#e2e8f0'}" stroke="#94a3b8"/>`).join('')).join('')}
      </g>
      <text class="cs" x="706" y="398" text-anchor="middle">每个小格 = 一个片元候选</text>
      ${arrow(706, 400, 706, 430, '深度测试 / 混合', '#0d9488')}
      <rect x="552" y="438" width="308" height="44" rx="12" fill="url(#gTeal)" stroke="#5eead4"/>
      <text class="lbl" x="706" y="466" text-anchor="middle">通过测试后写入帧缓冲 → 屏幕像素</text>
      ${card(48, 360, 430, 122, '为什么片元会“多算”', '被遮挡的片元可能先算了颜色再被深度测试丢弃，这就是 overdraw。', '#f59e0b', 'url(#gAmber)', '性能')}
    `,
  },
  {
    name: '08-three-channels-advanced.svg',
    title: '三种数据通道的生命周期',
    sub: 'Attribute 每顶点一份，Uniform 全局共享，Varying 在顶点与片元之间插值。',
    body: `
      ${card(48, 132, 230, 118, 'Attribute', '每个顶点一份；Vertex 专属读入', '#4f46e5', 'url(#gBlue)', 'position / uv / normal')}
      ${card(305, 132, 230, 118, 'Uniform', '一次绘制共享；两端都能读', '#f59e0b', 'url(#gAmber)', 'uTime / uColor')}
      ${card(562, 132, 230, 118, 'Varying', 'Vertex 写出、Fragment 读入', '#0d9488', 'url(#gTeal)', '插值传值')}
      ${card(819, 132, 133, 118, 'GLSL', '最终进入 GPU 程序', '#7c3aed', 'url(#gViolet)', '')}
      ${arrow(278, 190, 305, 190)}
      ${arrow(535, 190, 562, 190)}
      ${arrow(792, 190, 819, 190)}
      <rect x="48" y="292" width="904" height="150" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
      <text class="ct" x="76" y="330">JS 端怎么传？</text>
      ${codeCard(76, 346, 410, 78, ['geometry.setAttribute(...)', 'material.uniforms.uTime.value = t'], 'cpu-to-gpu', '#2563eb')}
      <text class="lbl" x="528" y="374">Uniform 名字两端必须完全一致</text>
      <text class="lbl" x="528" y="406">Varying 类型必须一致且 Vertex 必须赋值</text>
      ${pill(760, 372, '编译期固定通道', '#0d9488', 160)}
    `,
  },
  {
    name: '09-uv-tiling.svg',
    title: 'UV、采样与纹理过滤',
    sub: 'UV 是表面上的“地址”；Repeat / Clamp / Mipmap 决定越界与缩小时怎么取色。',
    body: `
      <rect x="64" y="140" width="220" height="220" rx="10" fill="url(#gBlue)" stroke="#2563eb"/>
      ${Array.from({ length: 4 }, (_, r) => Array.from({ length: 4 }, (_, c) => `<rect x="${64 + c * 55}" y="${140 + r * 55}" width="55" height="55" fill="${(r + c) % 2 ? '#bfdbfe' : '#ffffff'}" opacity="0.7"/>`).join('')).join('')}
      <text class="lbl" x="174" y="390" text-anchor="middle">UV 0→1 网格</text>
      <text class="small" x="174" y="414" text-anchor="middle">左下 (0,0) · 右上 (1,1)</text>
      ${card(340, 140, 185, 88, 'Repeat', '超出 1 就重复贴图', '#2563eb', 'url(#gBlue)', 'wrapS/T')}
      ${card(555, 140, 185, 88, 'Mirrored', '到边界后镜像折返', '#0891b2', 'url(#gTeal)', '更自然')}
      ${card(770, 140, 182, 88, 'Clamp', '超出边界取边缘像素', '#f59e0b', 'url(#gAmber)', '防拉伸')}
      <rect x="340" y="268" width="612" height="174" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
      <text class="ct" x="366" y="304">Mipmap：远处像素取更小的纹理层级</text>
      ${[0, 1, 2, 3].map((i) => `<rect x="${366 + i * 132}" y="326" width="${108 / Math.pow(2, i / 2)}" height="${108 / Math.pow(2, i / 2)}" rx="6" fill="#93c5fd" stroke="#2563eb" transform="translate(${(108 - 108 / Math.pow(2, i / 2)) / 2},${(108 - 108 / Math.pow(2, i / 2)) / 2})"/>`).join('')}
      <text class="cs" x="366" y="424">LinearMipmapLinearFilter：清晰度与稳定性的常用折中</text>
    `,
  },
  {
    name: '10-noise-fbm.svg',
    title: '从 Hash 到 FBM 噪声',
    sub: '随机是离散噪点，噪声是连续起伏；FBM 把多层噪声叠加出自然细节。',
    body: `
      ${card(48, 132, 230, 110, 'Hash', '同一坐标给同一随机数', '#4f46e5', 'url(#gBlue)', '第 1 层')}
      ${card(310, 132, 230, 110, 'Value Noise', '格点随机 + 平滑插值', '#2563eb', 'url(#gBlue)', '第 2 层')}
      ${card(572, 132, 230, 110, 'FBM', '多个频率与振幅叠加', '#0d9488', 'url(#gTeal)', '第 3 层')}
      ${card(834, 132, 118, 110, '应用', '云雾 / 水面 / 星空', '#f59e0b', 'url(#gAmber)', '')}
      ${arrow(278, 186, 310, 186)}
      ${arrow(540, 186, 572, 186)}
      ${arrow(802, 186, 834, 186)}
      <rect x="48" y="286" width="904" height="168" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
      ${wave(72, 340, 856, 20, '#93c5fd', 10, 0)}
      ${wave(72, 392, 856, 20, '#60a5fa', 16, 1.1)}
      ${wave(72, 430, 856, 20, '#0d9488', 24, 2.4)}
      <text class="small" x="72" y="322">octave 1 · 高频低振幅</text>
      <text class="small" x="72" y="414">octave 3 · 低频高振幅（决定大形）</text>
    `,
  },
  {
    name: '11-sdf-smooth.svg',
    title: 'SDF：用距离画形状',
    sub: '每个像素只问一句“我离形状边界多远”；距离小于 0 在内部，等于 0 是边界。',
    body: `
      <rect x="48" y="130" width="270" height="250" rx="16" fill="url(#gBlue)" stroke="#93c5fd"/>
      <text class="ct" x="72" y="166">圆形 SDF</text>
      <circle cx="183" cy="285" r="64" fill="none" stroke="#2563eb" stroke-width="3"/>
      <circle cx="183" cy="285" r="82" fill="none" stroke="#93c5fd" stroke-dasharray="6 6"/>
      <circle cx="183" cy="285" r="44" fill="none" stroke="#bfdbfe" stroke-dasharray="4 5"/>
      <text class="cs" x="183" y="355" text-anchor="middle">d = length(p) - r</text>
      <rect x="350" y="130" width="270" height="250" rx="16" fill="url(#gTeal)" stroke="#5eead4"/>
      <text class="ct" x="374" y="166">矩形 SDF</text>
      <rect x="400" y="220" width="170" height="120" rx="4" fill="none" stroke="#0d9488" stroke-width="3"/>
      <rect x="382" y="202" width="206" height="156" rx="4" fill="none" stroke="#5eead4" stroke-dasharray="6 6"/>
      <text class="cs" x="485" y="355" text-anchor="middle">d = length(max(q,0)) + min(max(q.x,q.y),0)</text>
      <rect x="652" y="130" width="300" height="250" rx="16" fill="url(#gViolet)" stroke="#c4b5fd"/>
      <text class="ct" x="676" y="166">smin 平滑融合</text>
      <circle cx="745" cy="270" r="48" fill="#c4b5fd" opacity="0.65"/>
      <circle cx="835" cy="270" r="48" fill="#c4b5fd" opacity="0.65"/>
      <path d="M745 222 C790 205 790 335 835 318" fill="none" stroke="#7c3aed" stroke-width="4"/>
      <text class="cs" x="802" y="355" text-anchor="middle">距离场融合，比 if 判断更柔和</text>
      <rect x="48" y="412" width="904" height="48" rx="14" fill="#ffffff" stroke="#e2e8f0"/>
      <text class="lbl" x="72" y="443">技巧：d 直接决定颜色/透明度；smoothstep(0.0, edge, d) 得到干净的抗锯齿边缘。</text>
    `,
  },
  {
    name: '12-lighting-decomposition.svg',
    title: '光照模型拆解',
    sub: 'Lambert 管漫反射，Blinn-Phong 管高光，Fresnel 管边缘亮，三者叠加才有层次。',
    body: `
      <rect x="48" y="132" width="210" height="150" rx="16" fill="url(#gAmber)" stroke="#f59e0b"/>
      <text class="ct" x="70" y="168">环境光</text>
      <text class="lbl" x="70" y="202">ambient</text>
      <text class="cs" x="70" y="232">给暗部一个最低亮度</text>
      <rect x="286" y="132" width="210" height="150" rx="16" fill="url(#gBlue)" stroke="#93c5fd"/>
      <text class="ct" x="308" y="168">Lambert</text>
      <text class="lbl" x="308" y="202">max(dot(N,L), 0)</text>
      <text class="cs" x="308" y="232">表面朝向光源越正越亮</text>
      <rect x="524" y="132" width="210" height="150" rx="16" fill="url(#gTeal)" stroke="#5eead4"/>
      <text class="ct" x="546" y="168">Blinn-Phong</text>
      <text class="lbl" x="546" y="202">dot(N,H)^shininess</text>
      <text class="cs" x="546" y="232">半角向量制造高光</text>
      <rect x="762" y="132" width="190" height="150" rx="16" fill="url(#gViolet)" stroke="#c4b5fd"/>
      <text class="ct" x="784" y="168">Fresnel</text>
      <text class="lbl" x="784" y="202">pow(1-dot(N,V), k)</text>
      <text class="cs" x="784" y="232">视线越掠过边缘越亮</text>
      ${arrow(153, 282, 500, 350, '')}
      ${arrow(391, 282, 500, 350, '')}
      ${arrow(629, 282, 500, 350, '')}
      ${arrow(857, 282, 500, 350, '')}
      <rect x="350" y="354" width="300" height="82" rx="18" fill="#ffffff" stroke="#0d9488" stroke-width="2"/>
      <text class="ct" x="500" y="390" text-anchor="middle">最终颜色</text>
      <text class="cs" x="500" y="414" text-anchor="middle">ambient + diffuse + specular + rim</text>
      <text class="small" x="72" y="470">PBR 不是另一套魔法：它把这些直观项换成更严格的能量守恒与材质参数。</text>
    `,
  },
  {
    name: '13-postfx-chain.svg',
    title: '后期处理中的 ShaderPass 链',
    sub: '先把场景渲染到纹理，再用全屏 Shader 一关关加工，最后才输出到屏幕。',
    body: `
      ${pill(48, 150, 'Scene', '#4f46e5', 110)}
      ${pill(200, 150, 'RenderTarget A', '#2563eb', 170)}
      ${pill(410, 150, 'ShaderPass 1', '#0891b2', 150)}
      ${pill(600, 150, 'RenderTarget B', '#0d9488', 170)}
      ${pill(810, 150, '最终输出', '#f59e0b', 140)}
      ${arrow(158, 165, 200, 165)}
      ${arrow(370, 165, 410, 165, '读纹理')}
      ${arrow(560, 165, 600, 165, '写回')}
      ${arrow(770, 165, 810, 165)}
      <rect x="48" y="244" width="902" height="168" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
      <text class="ct" x="74" y="282">全屏 Shader 的常见加工</text>
      ${card(74, 300, 190, 88, 'Bloom', '提亮并扩散高光区域', '#f59e0b', 'url(#gAmber)', '')}
      ${card(286, 300, 190, 88, 'FXAA / SMAA', '平滑几何边缘锯齿', '#2563eb', 'url(#gBlue)', '')}
      ${card(498, 300, 190, 88, 'Color Grade', '调色、对比度、色调', '#7c3aed', 'url(#gViolet)', '')}
      ${card(710, 300, 216, 88, 'Vignette / Scanline', '风格化叠加层', '#e11d48', 'url(#gRose)', '')}
      <text class="small" x="74" y="474">要点：RenderTarget 是“中间底片”，ShaderPass 只是逐像素改写这张底片。</text>
    `,
  },
  {
    name: '14-debug-loop.svg',
    title: 'Shader 调试闭环',
    sub: '别猜：先看编译日志，再把可疑变量输出成颜色，最后逐段排除直到画面正常。',
    body: `
      ${card(48, 142, 200, 104, '① 读编译错误', '行号 + 类型 + redefinition', '#e11d48', 'url(#gRose)', 'Console')}
      ${card(288, 142, 200, 104, '② 最小复现', '删到只剩一个颜色输出', '#f59e0b', 'url(#gAmber)', 'Isolate')}
      ${card(528, 142, 200, 104, '③ 可视化变量', '输出成颜色：UV / normal / d', '#2563eb', 'url(#gBlue)', 'Visualize')}
      ${card(768, 142, 184, 104, '④ 逐段恢复', '每加一段验一次', '#0d9488', 'url(#gTeal)', 'Verify')}
      ${arrow(248, 194, 288, 194)}
      ${arrow(488, 194, 528, 194)}
      ${arrow(728, 194, 768, 194)}
      <rect x="48" y="292" width="904" height="150" rx="16" fill="#111827" stroke="#334155"/>
      <text class="mono" x="74" y="330">// 看 UV</text>
      <text class="mono" x="74" y="356">gl_FragColor = vec4(vUv, 0.0, 1.0);</text>
      <text class="mono" x="74" y="386">// 看法线：[-1,1] 映射到 [0,1]</text>
      <text class="mono" x="74" y="412">gl_FragColor = vec4(normal * 0.5 + 0.5, 1.0);</text>
      <text class="small" x="560" y="330" fill="#94a3b8">颜色异常 → 回看 uniform 名字与类型</text>
      <text class="small" x="560" y="362" fill="#94a3b8">全黑 → 回看 gl_FragColor 是否赋值</text>
      <text class="small" x="560" y="394" fill="#94a3b8">位置错 → 回看 MVP 与 gl_Position</text>
    `,
  },
  {
    name: '15-project-map.svg',
    title: '六个项目如何串联知识',
    sub: '每个项目都复用同一套基础能力，只是组合方式不同：通道、时间、噪声、光照、数据。',
    body: `
      ${card(48, 132, 285, 108, '01 动态渐变球体', 'UV + mix + uTime', '#4f46e5', 'url(#gBlue)', '颜色基础')}
      ${card(357, 132, 285, 108, '02 动态波浪平面', '顶点位移 + sin 叠加', '#2563eb', 'url(#gBlue)', '顶点动画')}
      ${card(666, 132, 286, 108, '03 科技感扫描设备', 'UV 扫描 + Fresnel 边缘光', '#0891b2', 'url(#gTeal)', '特效组合')}
      ${card(48, 274, 285, 108, '04 程序化星空', 'hash + 距离 + 闪烁', '#0d9488', 'url(#gTeal)', '随机与噪声')}
      ${card(357, 274, 285, 108, '05 数字孪生流光', 'uniform 数据驱动流光', '#f59e0b', 'url(#gAmber)', '工程联动')}
      ${card(666, 274, 286, 108, '06 设备全息显示', '透明 + 扫描 + 噪点 + 告警', '#e11d48', 'url(#gRose)', '综合项目')}
      <rect x="48" y="418" width="904" height="52" rx="14" fill="#ffffff" stroke="#e2e8f0"/>
      <text class="lbl" x="72" y="451">验收建议：独立做出任意 3 个，就能把 GLSL 从“看懂”变成“能用”。</text>
    `,
  },
];

export function generateFigures() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of figures) {
    const height = f.height || 520;
    fs.writeFileSync(path.join(OUT, f.name), shell(f.title, f.sub, f.body, height), 'utf8');
  }
  return figures.map((f) => f.name);
}

if (process.argv[1] && process.argv[1].endsWith('gen-glsl-figures.mjs')) {
  const names = generateFigures();
  console.log(`[glsl-figures] 已生成 ${names.length} 张新插图 → docs/public/glsl/figures`);
}
