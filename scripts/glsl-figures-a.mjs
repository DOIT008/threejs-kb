// GLSL 教程插图 00–08：学习路线、分层概念、程序结构、类型系统、控制流、向量几何、MVP 链、光栅化、数据通道。
import {
  INK, GRAD, esc, tw, wrap, fitSize, text, lines, chip, edge, panelSpec, codeSpec, noteSpec, shell,
  clamp, lerp, plot, vnoise, fbm,
} from './glsl-svg-kit.mjs';

const TOP = 118;
const X0 = 44;
const W = 1000;
let bottom = 0; // 各 build 顺序执行，共享模块级高度寄存器

const fig = (name, title, sub, build) => ({ name, title, sub, build });

// ---------------------------------------------------------------- 00 学习路线
const learningMap = fig('00-learning-map.svg', 'GLSL 学习路线图', '八个阶段循序渐进：先建立直觉，再写语法、懂数学、进管线，最后落到工程与作品。', () => {
  const COLS = 4;
  const gap = 26;
  const nw = Math.floor((W - X0 * 2 - gap * (COLS - 1)) / COLS);
  const items = [
    ['STAGE 1', '① 认识 GLSL', '语言、Shader、WebGL、Three.js 四者分工', INK.indigo, GRAD.blue],
    ['STAGE 2', '② 基础语法', '变量、运算、条件、循环与函数', INK.blue, GRAD.blue],
    ['STAGE 3', '③ 向量与矩阵', '点积、叉积、MVP 链与插值函数', INK.cyan, GRAD.teal],
    ['STAGE 4', '④ 渲染管线', '顶点 → 图元 → 片元 → 屏幕', INK.teal, GRAD.teal],
    ['STAGE 5', '⑤ 数据通道', 'Attribute / Uniform / Varying', INK.green, GRAD.teal],
    ['STAGE 6', '⑥ UV 与程序化', '采样、距离场、噪声与图形生成', INK.amber, GRAD.amber],
    ['STAGE 7', '⑦ Three.js 集成', 'ShaderMaterial、动画与后期处理', INK.violet, GRAD.violet],
    ['STAGE 8', '⑧ 工程与实战', '调试、性能与六个完整项目', INK.rose, GRAD.rose],
  ];
  const specs = items.map(([tag, title, sub, accent, fill]) => panelSpec({ w: nw, title, sub, tag, accent, fill, titleSize: 16.5, subSize: 12 }));
  const rowH = Math.max(...specs.map((s) => s.h));
  const rowGap = 62;
  let body = '';
  const rowY = [TOP, TOP + rowH + rowGap];
  // 第一行 →，第二行 ←（蛇形）
  for (let i = 0; i < COLS; i++) {
    const x = X0 + i * (nw + gap);
    body += specs[i].render(x, rowY[0]);
    body += specs[COLS + i].render(X0 + (COLS - 1 - i) * (nw + gap), rowY[1]);
    if (i < COLS - 1) body += edge(x + nw + 3, rowY[0] + rowH / 2, x + nw + gap - 3, rowY[0] + rowH / 2);
  }
  for (let i = 0; i < COLS - 1; i++) {
    const x = X0 + (COLS - 1 - i) * (nw + gap);
    body += edge(x - 3, rowY[1] + rowH / 2, x - gap + 3, rowY[1] + rowH / 2);
  }
  // 行末折返：第 4 格底部 → 第 5 格顶部
  const lastX = X0 + (COLS - 1) * (nw + gap) + nw / 2;
  const firstX = X0 + nw / 2;
  const midY = rowY[0] + rowH + rowGap / 2;
  body += `<path d="M${lastX} ${rowY[0] + rowH + 6} L${lastX} ${midY} L${firstX} ${midY} L${firstX} ${rowY[1] - 6}" fill="none" stroke="${INK.sub}" stroke-width="1.8" marker-end="url(#arrow)"/>`;
  body += text(lastX - 12, midY - 8, '进入下一阶段', { size: 11.5, fill: INK.sub, anchor: 'end' });
  // 三条主线
  const noteY = rowY[1] + rowH + 34;
  const nw2 = Math.floor((W - X0 * 2 - 24 * 2) / 3);
  const lines3 = [
    ['心智模型', '数据在管线里怎么流动', INK.indigo],
    ['代码能力', '最小例子怎么改出效果', INK.teal],
    ['工程能力', '出问题时怎么定位', INK.rose],
  ];
  lines3.forEach(([t, d, c], i) => {
    const x = X0 + i * (nw2 + 24);
    body += `<rect x="${x}" y="${noteY}" width="${nw2}" height="64" rx="12" fill="#ffffff" stroke="${INK.line}"/>`;
    body += `<rect x="${x}" y="${noteY}" width="6" height="64" rx="3" fill="${c}"/>`;
    body += text(x + 22, noteY + 26, t, { size: 15, weight: 750, fill: INK.ink });
    body += text(x + 22, noteY + 48, d, { size: 12, fill: INK.sub });
  });
  bottom = noteY + 64;
  return { body, bottom };
});

// ---------------------------------------------------------------- 01 四层分工
const glossaryLayers = fig('01-glossary-layers.svg', 'GLSL、Shader、WebGL、Three.js 的分工', '四层关系一眼看清：语言 → 程序 → 接口 → 框架，最后才得到屏幕上的画面。', () => {
  const LX = X0;
  const LW = 150;
  const RX = LX + LW + 18;
  const RW = 468;
  const rowH = 72;
  const gap = 40;
  const rows = [
    ['GLSL', '语言', '一门语法像 C 的语言，运行在 GPU 上', INK.indigo, GRAD.blue],
    ['Shader', '程序', '用 GLSL 写成的小程序，分顶点与片元两种', INK.blue, GRAD.blue],
    ['WebGL', '接口', '浏览器暴露的 GPU 接口，负责编译、链接与提交绘制', INK.cyan, GRAD.teal],
    ['Three.js', '框架', '组织场景、相机与材质，替你省掉大量 WebGL 样板', INK.teal, GRAD.teal],
  ];
  let body = '';
  rows.forEach(([name, kind, desc, accent, fill], i) => {
    const y = TOP + i * (rowH + gap);
    body += `<rect x="${LX}" y="${y}" width="${LW}" height="${rowH}" rx="12" fill="${fill}" stroke="${INK.line}"/>`;
    body += `<rect x="${LX}" y="${y}" width="6" height="${rowH}" rx="3" fill="${accent}"/>`;
    body += text(LX + 22, y + 32, name, { size: 20, weight: 800, fill: INK.ink });
    const c = chip(LX + 22, y + 42, kind, { color: accent, size: 11, h: 21, padX: 9 });
    body += c.svg;
    body += `<rect x="${RX}" y="${y}" width="${RW}" height="${rowH}" rx="12" fill="#ffffff" stroke="${INK.line}"/>`;
    body += text(RX + 22, y + 42, desc, { size: 14.5, fill: INK.ink });
    if (i < rows.length - 1) {
      const ay = y + rowH;
      const verb = ['编写', '运行', '封装'][i];
      body += edge(LX + LW / 2, ay + 4, LX + LW / 2, ay + gap - 4, { color: accent, label: verb, labelSide: 'right', labelSize: 12.5, marker: i === 0 ? 'arrowBlue' : 'arrow' });
      body += edge(RX + RW / 2, ay + 4, RX + RW / 2, ay + gap - 4, { color: INK.line2, dash: '4 4' });
    }
  });
  const colH = rows.length * rowH + (rows.length - 1) * gap;
  // 右侧：JS → 画面
  const JX = RX + RW + 22;
  const JW = W - X0 - JX;
  const jsSpec = noteSpec({ w: JW, title: '你的 JavaScript', body: '传 uniform、切材质、驱动动画', tone: 'white', pad: 16, titleSize: 14.5, bodySize: 12 });
  body += jsSpec.render(JX, TOP);
  const scrY = TOP + colH - 96;
  body += edge(JX + JW / 2, TOP + jsSpec.h + 8, JX + JW / 2, scrY - 8, { color: INK.teal, label: '调用', labelSide: 'right', marker: 'arrowTeal' });
  body += `<rect x="${JX}" y="${scrY}" width="${JW}" height="96" rx="12" fill="${INK.code}" stroke="${INK.teal}"/>`;
  body += `<rect x="${JX + 14}" y="${scrY + 14}" width="${JW - 28}" height="52" rx="6" fill="url(#gSphere)"/>`;
  body += text(JX + JW / 2, scrY + 86, '屏幕画面', { size: 12.5, weight: 700, fill: '#e2e8f0', anchor: 'middle' });
  bottom = TOP + colH;
  return { body, bottom };
});

// ---------------------------------------------------------------- 02 程序结构
const shaderStructure = fig('02-shader-program-structure.svg', '最小 Shader 程序结构', '两个入口函数、三类数据通道：顶点决定位置，片元决定颜色，varying 负责在两者之间传值。', () => {
  const vCode = ['attribute vec3 position;', 'varying vec2 vUv;', 'void main() {', '  vUv = uv;', '  gl_Position = projectionMatrix *', '    modelViewMatrix * vec4(position, 1.0);', '}'];
  const fCode = ['precision mediump float;', 'varying vec2 vUv;', 'void main() {', '  vec3 col = vec3(vUv, 0.5);', '  gl_FragColor = vec4(col, 1.0);', '}'];
  const half = Math.floor((W - X0 * 2 - 28) / 2);
  const v = codeSpec({ w: half, lines: vCode, title: 'vertex.glsl · 顶点着色器', accent: INK.indigo });
  const f = codeSpec({ w: half, lines: fCode, title: 'fragment.glsl · 片元着色器', accent: INK.teal });
  const h = Math.max(v.h, f.h);
  let body = v.render(X0, TOP) + f.render(X0 + half + 28, TOP);
  body += text(X0, TOP - 10, '顶点着色器：决定每个顶点落在屏幕哪里', { size: 12.5, fill: INK.indigo, weight: 700 });
  body += text(X0 + half + 28, TOP - 10, '片元着色器：决定每个像素是什么颜色', { size: 12.5, fill: INK.teal, weight: 700 });
  // varying 通道
  const py = TOP + h + 30;
  const ph = 96;
  const pw = W - X0 * 2;
  body += `<rect x="${X0}" y="${py}" width="${pw}" height="${ph}" rx="14" fill="${GRAD.amber}" stroke="${INK.amber}"/>`;
  body += text(X0 + 24, py + 30, 'varying 通道', { size: 16, weight: 750, fill: INK.ink });
  body += text(X0 + 24, py + 54, '顶点写出 → GPU 逐像素插值 → 片元读入', { size: 12.5, fill: INK.sub });
  // 插值示意：三个顶点 + 渐变条
  const bx = X0 + 330;
  const bw = pw - 330 - 24;
  body += `<rect x="${bx}" y="${py + 22}" width="${bw}" height="22" rx="6" fill="#ffffff" stroke="${INK.line2}"/>`;
  body += `<rect x="${bx}" y="${py + 22}" width="${bw}" height="22" rx="6" fill="url(#gVarying)"/>`;
  [0, 0.5, 1].forEach((t, i) => {
    const cx = bx + t * bw;
    body += `<circle cx="${cx}" cy="${py + 33}" r="7" fill="${['#2563eb', '#7c3aed', '#e11d48'][i]}" stroke="#ffffff" stroke-width="2"/>`;
    body += text(cx, py + 60, ['顶点 A', '中间值', '顶点 B'][i], { size: 11.5, fill: INK.sub, anchor: 'middle' });
  });
  body += text(bx + bw / 2, py + 82, '整条三角形上每个片元拿到的都是插值后的值', { size: 11.5, fill: INK.sub, anchor: 'middle' });
  const ny = py + ph + 22;
  const n1 = noteSpec({ w: Math.floor((pw - 20) / 2), title: 'main() 是唯一入口', body: '两个着色器各自一个 main()，名字不能改、不能重载。', tone: 'white', pad: 16, titleSize: 14, bodySize: 12 });
  const n2 = noteSpec({ w: Math.floor((pw - 20) / 2), title: 'gl_FragColor 必须赋值', body: '片元着色器不写它，这一片元就没有颜色，画面会缺一块。', tone: 'white', pad: 16, titleSize: 14, bodySize: 12 });
  body += n1.render(X0, ny) + n2.render(X0 + Math.floor((pw - 20) / 2) + 20, ny);
  bottom = ny + Math.max(n1.h, n2.h);
  return { body, bottom };
});

// ---------------------------------------------------------------- 03 类型系统
const typeSystem = fig('03-type-system.svg', 'GLSL 类型系统速览', '强类型、显式转换、精度限定：写 shader 之前，先把每个值的“形状”想清楚。', () => {
  const ROOTX = X0;
  const ROOTW = 150;
  const BX = ROOTX + ROOTW + 62;
  const BW = W - X0 - BX;
  const rows = [
    ['标量', ['float', 'int', 'bool'], '一个值', INK.indigo],
    ['向量', ['vec2', 'vec3', 'vec4'], '一排值，可按分量读写', INK.blue],
    ['矩阵', ['mat2', 'mat3', 'mat4'], '一组列向量，列主序', INK.cyan],
    ['采样器', ['sampler2D', 'samplerCube'], '只能传给 texture() 读取', INK.amber],
    ['结构体', ['struct'], '把多个值打包成一个整体', INK.rose],
  ];
  const rowH = 62;
  const gap = 16;
  let body = '';
  const totalH = rows.length * rowH + (rows.length - 1) * gap;
  const rootY = TOP + totalH / 2 - 46;
  body += `<rect x="${ROOTX}" y="${rootY}" width="${ROOTW}" height="92" rx="14" fill="${INK.code}" stroke="${INK.indigo}" stroke-width="1.4"/>`;
  body += text(ROOTX + ROOTW / 2, rootY + 40, 'GLSL 值', { size: 18, weight: 800, fill: '#f8fafc', anchor: 'middle' });
  body += text(ROOTX + ROOTW / 2, rootY + 64, '先想形状，再写代码', { size: 11.5, fill: '#94a3b8', anchor: 'middle' });
  rows.forEach(([name, types, desc, accent], i) => {
    const y = TOP + i * (rowH + gap);
    const cy = y + rowH / 2;
    body += `<path d="M${ROOTX + ROOTW} ${rootY + 46} C${ROOTX + ROOTW + 34} ${rootY + 46} ${BX - 34} ${cy} ${BX} ${cy}" fill="none" stroke="${INK.line2}" stroke-width="1.6"/>`;
    body += `<rect x="${BX}" y="${y}" width="${BW}" height="${rowH}" rx="12" fill="#ffffff" stroke="${INK.line}"/>`;
    body += `<rect x="${BX}" y="${y}" width="6" height="${rowH}" rx="3" fill="${accent}"/>`;
    body += text(BX + 22, y + 27, name, { size: 16, weight: 750, fill: INK.ink });
    body += text(BX + 22, y + 48, desc, { size: 12, fill: INK.sub });
    let tx = BX + 190;
    types.forEach((t) => {
      const c = chip(tx, y + 19, t, { color: accent, size: 11.5, h: 24, padX: 10 });
      body += c.svg;
      tx += c.w + 8;
    });
  });
  // 底部三个补充面板
  const py = TOP + totalH + 26;
  const gap2 = 20;
  const pw = Math.floor((W - X0 * 2 - gap2 * 2) / 3);
  const panels = [
    ['精度限定', 'highp / mediump / lowp', '移动端必查', INK.violet, GRAD.violet],
    ['显式转换', 'float(1) · vec3(c.rgb) · int(floor(x))', '不做隐式妥协', INK.teal, GRAD.teal],
    ['swizzle 取分量', 'v.xy · v.rgb · v.a · v.xyz', '最常用', INK.amber, GRAD.amber],
  ];
  const specs = panels.map(([t, s, tag, a, f]) => panelSpec({ w: pw, title: t, sub: s, accent: a, fill: f, tag, titleSize: 16 }));
  const ph = Math.max(...specs.map((s) => s.h));
  specs.forEach((s, i) => body += s.render(X0 + i * (pw + gap2), py));
  bottom = py + ph;
  return { body, bottom };
});

// ---------------------------------------------------------------- 04 控制流
const controlFlow = fig('04-control-flow.svg', '控制流：分支、循环与函数', 'CPU 上自由的控制在 GPU 上要更克制：简单分支优先用 step / mix 替代，循环必须有固定上限。', () => {
  const gap = 24;
  const cw = Math.floor((W - X0 * 2 - gap * 2) / 3);
  const colH = 262;
  let body = '';
  const colX = [X0, X0 + cw + gap, X0 + (cw + gap) * 2];
  const heads = [['if / else', '条件成立走一条路径', INK.blue, GRAD.blue], ['for 循环', '固定上限 + break 更兼容', INK.teal, GRAD.teal], ['自定义函数', '先定义再调用，不能递归', INK.violet, GRAD.violet]];
  heads.forEach(([t, d, c, f], i) => {
    body += `<rect x="${colX[i]}" y="${TOP}" width="${cw}" height="${colH}" rx="16" fill="${f}" stroke="${INK.line2}"/>`;
    body += text(colX[i] + 22, TOP + 34, t, { size: 17, weight: 750, fill: INK.ink });
    body += text(colX[i] + 22, TOP + 56, d, { size: 12, fill: INK.sub });
  });
  // --- if/else 流程图
  {
    const cx = colX[0] + cw / 2;
    const y = TOP + 78;
    body += `<path d="M${cx} ${y} L${cx + 56} ${y + 30} L${cx} ${y + 60} L${cx - 56} ${y + 30} Z" fill="#ffffff" stroke="${INK.blue}" stroke-width="1.6"/>`;
    body += text(cx, y + 35, '条件', { size: 12.5, weight: 700, fill: INK.blue, anchor: 'middle' });
    const by = y + 92;
    body += edge(cx - 30, y + 54, cx - 52, by - 2, { color: INK.blue, label: 'true', labelSide: 'left', marker: 'arrowBlue', labelSize: 11.5 });
    body += edge(cx + 30, y + 54, cx + 52, by - 2, { color: INK.sub, label: 'false', labelSide: 'right', labelSize: 11.5 });
    const bw = 84;
    body += `<rect x="${cx - 52 - bw / 2}" y="${by}" width="${bw}" height="34" rx="9" fill="#ffffff" stroke="${INK.blue}"/>`;
    body += text(cx - 52, by + 22, '分支 A', { size: 12, weight: 700, fill: INK.blue, anchor: 'middle' });
    body += `<rect x="${cx + 52 - bw / 2}" y="${by}" width="${bw}" height="34" rx="9" fill="#ffffff" stroke="${INK.line2}"/>`;
    body += text(cx + 52, by + 22, '分支 B', { size: 12, weight: 700, fill: INK.sub, anchor: 'middle' });
    body += edge(cx - 52, by + 34, cx - 6, by + 62, { color: INK.line2 });
    body += edge(cx + 52, by + 34, cx + 6, by + 62, { color: INK.line2 });
    body += `<rect x="${cx - 48}" y="${by + 62}" width="96" height="32" rx="9" fill="#ffffff" stroke="${INK.line2}"/>`;
    body += text(cx, by + 83, '继续往下', { size: 12, weight: 700, fill: INK.ink, anchor: 'middle' });
  }
  // --- for 循环流程图
  {
    const x = colX[1];
    const cx = x + cw / 2;
    let y = TOP + 78;
    const bw = cw - 56;
    const steps = [['初始化 i = 0', INK.teal], ['i < 8 ?', INK.teal], ['循环体 sum += i', INK.ink], ['i++', INK.sub]];
    const ys = [];
    steps.forEach(([t, c], i) => {
      const h = 30;
      body += `<rect x="${cx - bw / 2}" y="${y}" width="${bw}" height="${h}" rx="9" fill="#ffffff" stroke="${c === INK.ink ? INK.line2 : c}" stroke-width="1.4"/>`;
      body += text(cx, y + 20, t, { size: 12.5, weight: 700, fill: c === INK.ink ? INK.ink : c, anchor: 'middle' });
      ys.push([y, h]);
      y += h + 14;
    });
    for (let i = 0; i < steps.length - 1; i++) body += edge(cx, ys[i][0] + ys[i][1] + 2, cx, ys[i + 1][0] - 2, { color: INK.line2, label: i === 0 ? 'true' : '', labelSide: 'right', labelSize: 11 });
    // 回边
    const ry = ys[3][0] + ys[3][1];
    body += `<path d="M${cx + bw / 2} ${ys[3][0] + 15} L${cx + bw / 2 + 22} ${ys[3][0] + 15} L${cx + bw / 2 + 22} ${ys[1][0] + 15} L${cx + bw / 2 + 4} ${ys[1][0] + 15}" fill="none" stroke="${INK.teal}" stroke-width="1.6" marker-end="url(#arrowTeal)"/>`;
    body += text(cx + bw / 2 + 28, (ys[3][0] + ys[1][0]) / 2 + 19, '继续', { size: 11, fill: INK.teal });
    // 退出
    body += edge(cx - bw / 2 - 2, ys[1][0] + 15, cx - bw / 2 - 22, ys[1][0] + 15, { color: INK.sub, label: 'false', labelSide: 'bottom', labelSize: 11 });
    body += text(cx - bw / 2 - 26, ys[1][0] + 19, '退出', { size: 11.5, fill: INK.sub, anchor: 'end' });
  }
  // --- 函数
  {
    const x = colX[2];
    const cx = x + cw / 2;
    const y = TOP + 78;
    const bw = cw - 56;
    body += `<rect x="${cx - bw / 2}" y="${y}" width="${bw}" height="30" rx="9" fill="#ffffff" stroke="${INK.line2}"/>`;
    body += text(cx, y + 20, '输入参数', { size: 12.5, weight: 700, fill: INK.sub, anchor: 'middle' });
    body += edge(cx, y + 32, cx, y + 48, { color: INK.violet, marker: 'arrowViolet' });
    const c = codeSpec({ w: bw, lines: ['float remap(float x) {', '  return x * 2.0 - 1.0;', '}'], title: 'function.glsl', accent: INK.violet, size: 12, lh: 19, pad: 14, headH: 28 });
    body += c.render(cx - c.w / 2, y + 50);
    body += edge(cx, y + 50 + c.h + 2, cx, y + 50 + c.h + 18, { color: INK.violet, marker: 'arrowViolet' });
    body += `<rect x="${cx - bw / 2}" y="${y + 50 + c.h + 20}" width="${bw}" height="30" rx="9" fill="#ffffff" stroke="${INK.violet}"/>`;
    body += text(cx, y + 50 + c.h + 40, '返回值', { size: 12.5, weight: 700, fill: INK.violet, anchor: 'middle' });
  }
  const ny = TOP + colH + 22;
  const n = noteSpec({ w: W - X0 * 2, title: '经验法则', body: '能用 clamp / mix / step / smoothstep 表达的，优先写成函数而不是分支 —— 分支会让 GPU 两个分支都算一遍。', tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny);
  bottom = ny + n.h;
  return { body, bottom };
});

// ---------------------------------------------------------------- 05 向量几何
const vectorGeometry = fig('05-vector-geometry.svg', '向量运算的几何直觉', '长度、归一化、点积、叉积：把公式翻译成方向、夹角和垂直面。', () => {
  const gap = 24;
  const cw = Math.floor((W - X0 * 2 - gap * 2) / 3);
  const colH = 258;
  const colX = [X0, X0 + cw + gap, X0 + (cw + gap) * 2];
  let body = '';
  const heads = [['长度与归一化', '方向不变，长度变 1', INK.blue, GRAD.blue], ['点积 dot', '方向越一致，结果越大', INK.teal, GRAD.teal], ['叉积 cross', '得到垂直于两者的向量', INK.violet, GRAD.violet]];
  heads.forEach(([t, d, c, f], i) => {
    body += `<rect x="${colX[i]}" y="${TOP}" width="${cw}" height="${colH}" rx="16" fill="${f}" stroke="${INK.line2}"/>`;
    body += text(colX[i] + 22, TOP + 34, t, { size: 17, weight: 750, fill: INK.ink });
    body += text(colX[i] + 22, TOP + 56, d, { size: 12, fill: INK.sub });
  });
  // 栏 1：v 与 normalize(v)
  {
    const x = colX[0];
    const ox = x + 46;
    const oy = TOP + colH - 74;
    body += `<line x1="${ox}" y1="${oy}" x2="${ox + 168}" y2="${oy - 112}" stroke="${INK.blue}" stroke-width="3" marker-end="url(#arrowBlue)"/>`;
    body += `<line x1="${ox}" y1="${oy}" x2="${ox + 62}" y2="${oy - 41}" stroke="${INK.rose}" stroke-width="3" marker-end="url(#arrowRose)"/>`;
    body += `<circle cx="${ox}" cy="${oy}" r="4.5" fill="${INK.ink}"/>`;
    body += text(ox + 174, oy - 118, 'v', { size: 15, weight: 750, fill: INK.blue });
    body += text(ox + 84, oy - 26, 'v̂', { size: 15, weight: 750, fill: INK.rose });
    // 长度标注
    body += `<path d="M${ox + 62} ${oy - 41} A74 74 0 0 1 ${ox + 168} ${oy - 112}" fill="none" stroke="${INK.line2}" stroke-width="1.2" stroke-dasharray="4 4"/>`;
    body += text(x + 24, oy + 34, 'length(v) = 3.6', { size: 12.5, fill: INK.sub });
    body += text(x + 24, oy + 54, 'length(v̂) = 1.0', { size: 12.5, fill: INK.rose, weight: 700 });
  }
  // 栏 2：点积
  {
    const x = colX[1];
    const ox = x + 48;
    const oy = TOP + colH - 74;
    const ang = 52;
    const L = 168;
    const a1 = (ang * Math.PI) / 180;
    body += `<line x1="${ox}" y1="${oy}" x2="${ox + L}" y2="${oy}" stroke="${INK.teal}" stroke-width="3" marker-end="url(#arrowTeal)"/>`;
    body += `<line x1="${ox}" y1="${oy}" x2="${ox + L * Math.cos(a1)}" y2="${oy - L * Math.sin(a1)}" stroke="${INK.cyan}" stroke-width="3" marker-end="url(#arrow)"/>`;
    body += `<path d="M${ox + 40} ${oy} A40 40 0 0 0 ${ox + 40 * Math.cos(a1)} ${oy - 40 * Math.sin(a1)}" fill="none" stroke="${INK.amber}" stroke-width="2.2"/>`;
    body += `<circle cx="${ox}" cy="${oy}" r="4.5" fill="${INK.ink}"/>`;
    body += text(ox + 50, oy - 16, 'θ', { size: 14, weight: 750, fill: INK.amber });
    body += text(ox + L + 8, oy + 5, 'a', { size: 14, weight: 750, fill: INK.teal });
    body += text(ox + L * Math.cos(a1) + 8, oy - L * Math.sin(a1) + 2, 'b', { size: 14, weight: 750, fill: INK.cyan });
    body += text(x + 24, oy + 34, 'dot(a,b) = |a||b|cosθ', { size: 12.5, fill: INK.sub });
    body += text(x + 24, oy + 54, 'θ=0 → 1　θ=90° → 0　θ=180° → -1', { size: 12, fill: INK.teal, weight: 700 });
  }
  // 栏 3：叉积
  {
    const x = colX[2];
    const ox = x + 44;
    const oy = TOP + colH - 78;
    const a = { x: 118, y: -18 };
    const b = { x: 82, y: 38 };
    body += `<path d="M${ox} ${oy} L${ox + a.x} ${oy + a.y} L${ox + a.x + b.x} ${oy + a.y + b.y} L${ox + b.x} ${oy + b.y} Z" fill="${INK.violet}" opacity="0.10" stroke="${INK.violet}" stroke-width="1.2" stroke-dasharray="4 4"/>`;
    body += `<line x1="${ox}" y1="${oy}" x2="${ox + a.x}" y2="${oy + a.y}" stroke="${INK.violet}" stroke-width="3" marker-end="url(#arrowViolet)"/>`;
    body += `<line x1="${ox}" y1="${oy}" x2="${ox + b.x}" y2="${oy + b.y}" stroke="${INK.violet}" stroke-width="3" marker-end="url(#arrowViolet)"/>`;
    body += `<line x1="${ox}" y1="${oy}" x2="${ox}" y2="${oy - 118}" stroke="${INK.rose}" stroke-width="3" marker-end="url(#arrowRose)"/>`;
    body += `<circle cx="${ox}" cy="${oy}" r="4.5" fill="${INK.ink}"/>`;
    body += `<rect x="${ox - 12}" y="${oy - 12}" width="12" height="12" fill="none" stroke="${INK.rose}" stroke-width="1.4"/>`;
    body += text(ox + a.x + 8, oy + a.y + 4, 'a', { size: 14, weight: 750, fill: INK.violet });
    body += text(ox + b.x + 10, oy + b.y + 4, 'b', { size: 14, weight: 750, fill: INK.violet });
    body += text(ox + 16, oy - 62, 'n = a × b', { size: 13.5, weight: 750, fill: INK.rose });
    body += text(x + 24, oy + 60, 'n 垂直于 a、b 所在平面', { size: 12.5, fill: INK.sub });
    body += text(x + 24, oy + 80, '法线、切线空间、光照都靠它', { size: 12, fill: INK.rose, weight: 700 });
  }
  const ny = TOP + colH + 22;
  const n = noteSpec({ w: W - X0 * 2, title: '记忆口诀', body: 'dot 看“同向程度”，cross 造“垂直方向”，normalize 只保留方向不保留长度。', tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny);
  bottom = ny + n.h;
  return { body, bottom };
});

// ---------------------------------------------------------------- 06 MVP 链
const matrixChain = fig('06-matrix-chain.svg', '五个坐标空间与 MVP 链', 'gl_Position 不是凭空来的：顶点从物体空间一路乘矩阵，最后落到屏幕像素。', () => {
  const nodes = [
    ['物体空间', '模型自己的坐标系', INK.indigo],
    ['世界空间', '所有物体共享的坐标系', INK.blue],
    ['观察空间', '以相机为原点', INK.cyan],
    ['裁剪空间', '投影后、透视除法前', INK.teal],
    ['NDC / 屏幕', '[-1,1] 立方体 → 像素', INK.amber],
  ];
  const gap = 58;
  const nw = Math.floor((W - X0 * 2 - gap * (nodes.length - 1)) / nodes.length);
  const labels = ['modelMatrix', 'viewMatrix', 'projectionMatrix', '透视除法'];
  const chipH = 30;
  let body = '';
  const topY = TOP + 26;
  nodes.forEach(([name, desc, c], i) => {
    const x = X0 + i * (nw + gap);
    const ch = chip(x, topY, name, { color: c, size: 14, h: chipH, padX: 16 });
    body += ch.svg;
    body += text(x + nw / 2, topY + chipH + 20, desc, { size: 11.5, fill: INK.sub, anchor: 'middle' });
    if (i < nodes.length - 1) {
      const ax = x + nw + 4;
      const bx = x + nw + gap - 4;
      body += edge(ax, topY + chipH / 2, bx, topY + chipH / 2, { color: INK.sub });
      body += text((ax + bx) / 2, topY - 9, labels[i], { size: 11.5, fill: INK.sub, anchor: 'middle', weight: 700 });
    }
  });
  // 每个空间的小示意图
  const iconY = topY + chipH + 38;
  const iconH = 84;
  const icons = [
    // 物体空间：线框立方体
    (x) => `<rect x="${x + nw / 2 - 26}" y="${iconY + 20}" width="52" height="44" fill="none" stroke="${INK.indigo}" stroke-width="1.8"/><path d="M${x + nw / 2 - 26} ${iconY + 20} L${x + nw / 2 - 12} ${iconY + 8} L${x + nw / 2 + 40} ${iconY + 8} L${x + nw / 2 + 26} ${iconY + 20}" fill="none" stroke="${INK.indigo}" stroke-width="1.5"/><path d="M${x + nw / 2 + 40} ${iconY + 8} L${x + nw / 2 + 40} ${iconY + 52} L${x + nw / 2 + 26} ${iconY + 64}" fill="none" stroke="${INK.indigo}" stroke-width="1.5"/>`,
    // 世界空间：两个立方体 + 地面
    (x) => `<line x1="${x + 8}" y1="${iconY + 62}" x2="${x + nw - 8}" y2="${iconY + 62}" stroke="${INK.line2}" stroke-width="1.4"/><rect x="${x + 20}" y="${iconY + 26}" width="38" height="36" fill="${INK.blue}" opacity="0.16" stroke="${INK.blue}" stroke-width="1.6"/><rect x="${x + nw - 62}" y="${iconY + 38}" width="28" height="24" fill="${INK.blue}" opacity="0.16" stroke="${INK.blue}" stroke-width="1.6"/>`,
    // 观察空间：相机视锥
    (x) => `<path d="M${x + 22} ${iconY + 46} L${x + nw - 24} ${iconY + 14} L${x + nw - 24} ${iconY + 78} Z" fill="${INK.cyan}" opacity="0.12" stroke="${INK.cyan}" stroke-width="1.6"/><circle cx="${x + 22}" cy="${iconY + 46}" r="5" fill="${INK.cyan}"/>`,
    // 裁剪空间：视锥 + 近远平面
    (x) => `<path d="M${x + 18} ${iconY + 46} L${x + nw - 22} ${iconY + 14} L${x + nw - 22} ${iconY + 78} Z" fill="${INK.teal}" opacity="0.10" stroke="${INK.teal}" stroke-width="1.4" stroke-dasharray="4 3"/><rect x="${x + 38}" y="${iconY + 32}" width="18" height="28" fill="${INK.teal}" opacity="0.22" stroke="${INK.teal}" stroke-width="1.6"/><rect x="${x + nw - 48}" y="${iconY + 20}" width="22" height="52" fill="${INK.teal}" opacity="0.22" stroke="${INK.teal}" stroke-width="1.6"/>`,
    // NDC/屏幕：像素网格
    (x) => `<g>${Array.from({ length: 4 }, (_, r) => Array.from({ length: 6 }, (_, c) => `<rect x="${x + nw / 2 - 48 + c * 16}" y="${iconY + 20 + r * 16}" width="14" height="14" fill="${(r + c) % 2 ? INK.amber : '#ffffff'}" opacity="${(r + c) % 2 ? 0.35 : 1}" stroke="${INK.amber}" stroke-width="1"/>`).join('')).join('')}</g>`,
  ];
  nodes.forEach(([, , c], i) => {
    const x = X0 + i * (nw + gap);
    body += `<rect x="${x}" y="${iconY}" width="${nw}" height="${iconH}" rx="12" fill="#ffffff" stroke="${INK.line}"/>`;
    body += icons[i](x);
  });
  // 代码 + 口诀
  const cy = iconY + iconH + 26;
  const half = Math.floor((W - X0 * 2 - 24) / 2);
  const code = codeSpec({ w: half, lines: ['gl_Position = projectionMatrix *', '  modelViewMatrix *', '  vec4(position, 1.0);', '', '// modelViewMatrix = view * model'], title: 'vertex.glsl', accent: INK.indigo });
  body += code.render(X0, cy);
  const tip = panelSpec({ w: half, title: '读代码的顺序：从右往左', sub: '先看 position 本身，再乘 model / view 把它放进世界与相机，最后乘 projection 压成裁剪空间。矩阵顺序写反是最常见的错误。', accent: INK.teal, fill: GRAD.teal, tag: '口诀', titleSize: 16 });
  body += tip.render(X0 + half + 24, cy);
  const bottomY = cy + Math.max(code.h, tip.h);
  const n = noteSpec({ w: W - X0 * 2, title: '常见错误', body: '矩阵顺序写反、忘记 vec4 的 w 分量（必须写 1.0）、把 position 当成可以直接赋值的变量。', tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, bottomY + 22);
  bottom = bottomY + 22 + n.h;
  return { body, bottom };
});

// ---------------------------------------------------------------- 07 片元与像素
const fragmentGrid = fig('07-fragment-grid.svg', '片元不等于像素', '三角形先被光栅化成一堆片元候选，再经过深度测试与混合，才真正变成屏幕上的像素。', () => {
  const triW = 300;
  const tx = X0 + 16;
  const ty = TOP + 20;
  const th = 210;
  const P = [[tx, ty + th], [tx + triW / 2, ty], [tx + triW, ty + th]];
  let body = '';
  body += `<g><rect x="${X0}" y="${TOP}" width="${triW + 32}" height="${th + 62}" rx="14" fill="#ffffff" stroke="${INK.line}"/></g>`;
  body += `<polygon points="${P.map((p) => p.join(',')).join(' ')}" fill="${GRAD.blue}" stroke="${INK.blue}" stroke-width="2"/>`;
  P.forEach(([x, y], i) => {
    body += `<circle cx="${x}" cy="${y}" r="6" fill="#ffffff" stroke="${INK.blue}" stroke-width="2"/>`;
    body += text(x + (i === 0 ? 16 : i === 2 ? -16 : 0), y + (i === 1 ? -14 : 5), ['A', 'B', 'C'][i], { size: 13, weight: 750, fill: INK.blue, anchor: i === 0 ? 'start' : i === 2 ? 'end' : 'middle' });
  });
  body += text(X0 + 16, TOP + th + 50, '一个三角形：3 个顶点', { size: 12.5, fill: INK.sub });
  // 光栅化：只填充三角形覆盖的格子
  const gx = X0 + triW + 32 + 66;
  const cell = 24;
  const cols = 13;
  const rows = 9;
  const gw = cols * cell;
  const gh = rows * cell;
  const gy = TOP + 12;
  body += edge(tx + triW + 20, TOP + th / 2 + 14, gx - 14, TOP + th / 2 + 14, { color: INK.sub, label: '光栅化', labelSide: 'top' });
  body += `<rect x="${gx - 10}" y="${gy - 10}" width="${gw + 20}" height="${gh + 20}" rx="12" fill="#ffffff" stroke="${INK.line}"/>`;
  const inside = (px, py) => {
    const [a, b, c] = P.map(([x, y]) => [x - tx, y - ty]);
    const d = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
    const p = [px, py];
    const d1 = d(p, a, b);
    const d2 = d(p, b, c);
    const d3 = d(p, c, a);
    const neg = d1 < 0 || d2 < 0 || d3 < 0;
    const pos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(neg && pos);
  };
  const covered = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = (c + 0.5) * cell * (triW / gw);
      const py = (r + 0.5) * cell * (th / gh);
      const hit = inside(px, py);
      covered.push([r, c, hit]);
      body += `<rect x="${gx + c * cell}" y="${gy + r * cell}" width="${cell - 2}" height="${cell - 2}" rx="4" fill="${hit ? '#bfdbfe' : '#f1f5f9'}" stroke="${hit ? INK.blue : INK.line}" stroke-width="${hit ? 1.2 : 1}"/>`;
    }
  }
  body += text(gx + gw / 2, gy + gh + 34, '每个小格 = 一个片元候选（蓝色 = 被三角形覆盖）', { size: 12, fill: INK.sub, anchor: 'middle' });
  // 深度测试过滤
  const fx = gx + gw + 88;
  const fy = gy;
  const fw = W - X0 - fx;
  body += edge(gx + gw + 16, gy + gh / 2, fx - 14, gy + gh / 2, { color: INK.teal, label: '深度测试', labelSide: 'top', marker: 'arrowTeal' });
  body += `<rect x="${fx - 10}" y="${fy - 10}" width="${fw + 20}" height="${gh + 20}" rx="12" fill="#ffffff" stroke="${INK.line}"/>`;
  const fcols = 7;
  const fcell = Math.floor(fw / fcols);
  const dropped = new Set(['1,2', '2,5', '3,1', '4,3', '5,4', '6,2']);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < fcols; c++) {
      const key = `${r},${c}`;
      const hit = covered[r * cols + Math.min(cols - 1, Math.round((c / fcols) * cols))][2];
      const gone = dropped.has(key);
      body += `<rect x="${fx + c * fcell}" y="${fy + r * fcell}" width="${fcell - 2}" height="${fcell - 2}" rx="4" fill="${gone ? '#f1f5f9' : hit ? '#99f6e4' : '#f8fafc'}" stroke="${gone ? INK.line : hit ? INK.teal : INK.line}"/>`;
      if (gone) body += `<path d="M${fx + c * fcell + 5} ${fy + r * fcell + 5} l${fcell - 12} ${fcell - 12} M${fx + c * fcell + fcell - 7} ${fy + r * fcell + 5} l${-(fcell - 12)} ${fcell - 12}" stroke="${INK.mute}" stroke-width="1.3"/>`;
    }
  }
  body += text(fx + fw / 2, gy + gh + 34, '打叉 = 被遮挡，丢弃', { size: 12, fill: INK.sub, anchor: 'middle' });
  // 底部说明
  const ny = gy + gh + 58;
  const nw2 = Math.floor((W - X0 * 2 - 20) / 2);
  const n1 = noteSpec({ w: nw2, title: '为什么片元会“白算”', body: '被遮挡的片元可能已经算完颜色，才在深度测试被丢弃 —— 这就是 overdraw，透明物体叠多了尤其明显。', tone: 'amber', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  const n2 = noteSpec({ w: nw2, title: '最后才写进帧缓冲', body: '通过深度测试的片元参与混合，才真正成为屏幕上的一个像素。所以“片元数量 ≥ 像素数量”。', tone: 'teal', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n1.render(X0, ny) + n2.render(X0 + nw2 + 20, ny);
  bottom = ny + Math.max(n1.h, n2.h);
  return { body, bottom };
});

// ---------------------------------------------------------------- 08 三种数据通道
const threeChannels = fig('08-three-channels-advanced.svg', '三种数据通道的生命周期', 'Attribute 每个顶点一份，Uniform 整个绘制共享一份，Varying 在顶点与片元之间插值传递。', () => {
  const gap = 24;
  const cw = Math.floor((W - X0 * 2 - gap * 2) / 3);
  const colH = 262;
  const colX = [X0, X0 + cw + gap, X0 + (cw + gap) * 2];
  let body = '';
  const heads = [['Attribute', '每个顶点一份，只在顶点着色器读', INK.indigo, GRAD.blue], ['Uniform', '一次绘制全局共享，两端都能读', INK.amber, GRAD.amber], ['Varying', '顶点写出、片元读入，中间插值', INK.teal, GRAD.teal]];
  heads.forEach(([t, d, c, f], i) => {
    body += `<rect x="${colX[i]}" y="${TOP}" width="${cw}" height="${colH}" rx="16" fill="${f}" stroke="${INK.line2}"/>`;
    body += text(colX[i] + 22, TOP + 36, t, { size: 18, weight: 800, fill: INK.ink });
    body += text(colX[i] + 22, TOP + 58, d, { size: 12, fill: INK.sub });
  });
  // 栏 1：三角形 + 每顶点 attribute
  {
    const x = colX[0];
    const ox = x + 30;
    const oy = TOP + 200;
    const P = [[ox, oy], [ox + 120, oy - 100], [ox + 210, oy]];
    body += `<polygon points="${P.map((p) => p.join(',')).join(' ')}" fill="#ffffff" stroke="${INK.indigo}" stroke-width="2"/>`;
    const vals = ['pos(0,0,0)', 'pos(1,1,0)', 'pos(2,0,0)'];
    P.forEach(([px, py], i) => {
      body += `<circle cx="${px}" cy="${py}" r="6" fill="${INK.indigo}"/>`;
      const ly = i === 1 ? py - 16 : py + 24;
      body += text(px, ly, vals[i], { size: 11.5, weight: 700, fill: INK.indigo, anchor: 'middle' });
    });
    body += text(x + cw / 2, TOP + colH - 18, '3 个顶点 → 3 份 attribute', { size: 12, fill: INK.sub, anchor: 'middle' });
  }
  // 栏 2：uniform 全局一份
  {
    const x = colX[1];
    const cx = x + cw / 2;
    body += `<rect x="${x + 24}" y="${TOP + 76}" width="${cw - 48}" height="44" rx="10" fill="${INK.code}" stroke="${INK.amber}"/>`;
    body += text(cx, TOP + 104, 'uTime = 3.14', { size: 14, weight: 700, fill: '#fde68a', anchor: 'middle', cls: 'mono' });
    const ty = TOP + 150;
    const P = [[x + 46, ty + 62], [x + cw / 2, ty], [x + cw - 46, ty + 62]];
    body += `<polygon points="${P.map((p) => p.join(',')).join(' ')}" fill="#ffffff" stroke="${INK.amber}" stroke-width="2"/>`;
    body += text(cx, ty + 46, '整个三角形', { size: 12.5, fill: INK.sub, anchor: 'middle' });
    body += edge(cx, TOP + 122, cx, ty - 2, { color: INK.amber, label: '一份，共享', labelSide: 'right', marker: 'arrowAmber', labelSize: 11.5 });
    body += text(cx, TOP + colH - 18, 'JS 改一次，整次绘制都生效', { size: 12, fill: INK.sub, anchor: 'middle' });
  }
  // 栏 3：varying 插值
  {
    const x = colX[2];
    const ox = x + 34;
    const oy = TOP + 200;
    const P = [[ox, oy], [ox + 96, oy - 100], [ox + 196, oy]];
    body += `<polygon points="${P.map((p) => p.join(',')).join(' ')}" fill="url(#gVarying)" stroke="${INK.teal}" stroke-width="2"/>`;
    body += `<circle cx="${P[0][0]}" cy="${P[0][1]}" r="6" fill="#2563eb"/><circle cx="${P[1][0]}" cy="${P[1][1]}" r="6" fill="#7c3aed"/><circle cx="${P[2][0]}" cy="${P[2][1]}" r="6" fill="#e11d48"/>`;
    body += text(P[0][0], P[0][1] + 22, 'vUv=(0,0)', { size: 11.5, weight: 700, fill: INK.blue, anchor: 'middle' });
    body += text(P[1][0], P[1][1] - 14, 'vUv=(0.5,1)', { size: 11.5, weight: 700, fill: INK.violet, anchor: 'middle' });
    body += text(P[2][0] - 6, P[2][1] + 22, 'vUv=(1,0)', { size: 11.5, weight: 700, fill: INK.rose, anchor: 'middle' });
    body += text(ox + 98, oy - 34, '中间全是插值', { size: 12, fill: INK.sub, anchor: 'middle' });
    body += text(x + cw / 2, TOP + colH - 14, '三角形内部每个片元都有值', { size: 12, fill: INK.sub, anchor: 'middle' });
  }
  // JS 侧 + 规则
  const cy = TOP + colH + 26;
  const half = Math.floor((W - X0 * 2 - 24) / 2);
  const code = codeSpec({ w: half, lines: ['geometry.setAttribute("position", ...)', 'material.uniforms.uTime.value = t'], title: 'cpu-to-gpu.js', accent: INK.blue });
  body += code.render(X0, cy);
  const rules = panelSpec({ w: half, title: '两条硬规则', sub: 'Uniform 名字两端必须完全一致；Varying 类型必须一致，且顶点着色器必须给它赋值。', accent: INK.rose, fill: GRAD.rose, tag: '编译期报错', titleSize: 16 });
  body += rules.render(X0 + half + 24, cy);
  bottom = cy + Math.max(code.h, rules.h);
  return { body, bottom };
});

export const figuresA = [learningMap, glossaryLayers, shaderStructure, typeSystem, controlFlow, vectorGeometry, matrixChain, fragmentGrid, threeChannels];
export { fig, TOP, X0, W };
