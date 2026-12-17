// GLSL 教程插图 D：重画剩余 8 张抽取插图，统一为度量感知内核的视觉风格。
import {
  INK, GRAD, esc, tw, wrap, fitSize, text, lines, chip, edge, panelSpec, codeSpec, noteSpec, shell,
  clamp, lerp, plot, vnoise, fbm, hash1,
} from './glsl-svg-kit.mjs';

const TOP = 118;
const X0 = 44;
const W = 1000;
let bottom = 0;
const fig = (name, title, sub, build) => ({ name, title, sub, build });

// ---------------------------------------------------------------- ch2 片元着色器骨架
const fragSkeleton = fig('fig-ch2-1.svg', '最简片元着色器骨架', '固定写法三件套：精度声明、main 入口、给 gl_FragColor 赋值。缺任何一样画面都会出问题。', () => {
  const half = Math.floor((W - X0 * 2 - 26) / 2);
  const code = codeSpec({ w: half, lines: ['precision mediump float;', '', 'void main() {', '  gl_FragColor = vec4(1.0, 0.5, 0.2, 1.0);', '}'], title: 'fragment.glsl', accent: INK.teal });
  let body = code.render(X0, TOP);
  const tx = X0 + half + 26;
  const items = [
    ['① 精度声明', 'mediump 够用，highp 更稳，移动端必写', INK.rose],
    ['② main() 入口', '名字固定，不能带参数、不能重载', INK.indigo],
    ['③ gl_FragColor', '必须赋值，否则这片元没有颜色', INK.teal],
    ['④ 四分量', 'rgb 决定颜色，a 决定不透明度', INK.amber],
  ];
  const ih = 66;
  items.forEach(([t, d, c], i) => {
    const y = TOP + i * (ih + 12);
    body += `<rect x="${tx}" y="${y}" width="${half}" height="${ih}" rx="12" fill="#ffffff" stroke="${INK.line}"/>`;
    body += `<rect x="${tx}" y="${y}" width="6" height="${ih}" rx="3" fill="${c}"/>`;
    body += text(tx + 22, y + 27, t, { size: 15, weight: 750, fill: INK.ink });
    body += text(tx + 22, y + 49, d, { size: 12, fill: INK.sub });
  });
  // 颜色预览
  const py = TOP + code.h + 24;
  body += `<rect x="${X0}" y="${py}" width="${half}" height="72" rx="12" fill="#ffffff" stroke="${INK.line}"/>`;
  body += `<rect x="${X0 + 20}" y="${py + 16}" width="56" height="40" rx="8" fill="#ff8033"/>`;
  body += text(X0 + 92, py + 32, 'vec4(1.0, 0.5, 0.2, 1.0)', { size: 13, weight: 700, fill: INK.ink, cls: 'mono' });
  body += text(X0 + 92, py + 54, '橙色、完全不透明', { size: 12, fill: INK.sub });
  const ny = Math.max(py + 72, TOP + items.length * (ih + 12) - 12) + 22;
  const n = noteSpec({ w: W - X0 * 2, title: '记住', body: '顶点着色器可以什么都不写（用内置矩阵），片元着色器不行 —— 它不写 gl_FragColor 就没有颜色。', tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny);
  bottom = ny + n.h;
  return { body, bottom };
});

// ---------------------------------------------------------------- ch8 向量的两种语义
const vectorTwoFaces = fig('fig-ch8-1.svg', '同一个向量，两种分量语义', 'vec3 既能表示空间里的位置 / 方向，也能表示颜色 RGB —— 语义由你赋给它的值决定，而不是类型。', () => {
  const gap = 26;
  const cw = Math.floor((W - X0 * 2 - gap) / 2);
  const ch = 232;
  let body = '';
  const heads = [['① 表示空间位置 / 方向', '分量叫 x / y / z', INK.blue, GRAD.blue], ['② 表示颜色 RGBA', '分量叫 r / g / b / a', INK.amber, GRAD.amber]];
  [X0, X0 + cw + gap].forEach((x, i) => {
    const [t, d, c, f] = heads[i];
    body += `<rect x="${x}" y="${TOP}" width="${cw}" height="${ch}" rx="16" fill="${f}" stroke="${INK.line2}"/>`;
    body += text(x + 24, TOP + 36, t, { size: 17, weight: 750, fill: INK.ink });
    body += text(x + 24, TOP + 58, d, { size: 12.5, fill: c, weight: 700 });
  });
  // 左：坐标轴 + 向量
  {
    const x = X0;
    const ox = x + 70;
    const oy = TOP + ch - 44;
    body += edge(ox, oy, ox + 200, oy, { color: INK.blue, marker: 'arrowBlue', label: 'x', labelSide: 'right', labelSize: 13 });
    body += edge(ox, oy, ox, oy - 140, { color: INK.blue, marker: 'arrowBlue', label: 'y', labelSide: 'top', labelSize: 13 });
    body += `<line x1="${ox}" y1="${oy}" x2="${ox + 132}" y2="${oy - 92}" stroke="${INK.rose}" stroke-width="3" marker-end="url(#arrowRose)"/>`;
    body += `<circle cx="${ox}" cy="${oy}" r="4.5" fill="${INK.ink}"/>`;
    body += text(ox + 140, oy - 96, 'v = (3, 2, 0)', { size: 13.5, weight: 750, fill: INK.rose });
    body += text(ox + 70, oy + 28, '分量值 = 坐标', { size: 12, fill: INK.sub, anchor: 'middle' });
  }
  // 右：颜色
  {
    const x = X0 + cw + gap;
    const bx = x + 40;
    const by = TOP + 86;
    const bs = 88;
    const cols = [['r', '#ef4444'], ['g', '#22c55e'], ['b', '#3b82f6'], ['a', '#f1f5f9']];
    cols.forEach(([n, c], i) => {
      const cx = bx + i * (bs + 16);
      body += `<rect x="${cx}" y="${by}" width="${bs}" height="${bs}" rx="12" fill="${c}" stroke="${INK.line2}"/>`;
      body += text(cx + bs / 2, by + bs / 2 + 6, n, { size: 22, weight: 800, fill: i === 3 ? INK.sub : '#ffffff', anchor: 'middle' });
      body += text(cx + bs / 2, by + bs + 22, ['红', '绿', '蓝', '透明'][i], { size: 12, fill: INK.sub, anchor: 'middle' });
    });
    body += text(x + cw / 2, TOP + ch - 20, 'vec4(0.94, 0.27, 0.27, 1.0)', { size: 13, weight: 700, fill: INK.ink, anchor: 'middle', cls: 'mono' });
  }
  const ny = TOP + ch + 24;
  const half = Math.floor((W - X0 * 2 - 24) / 2);
  const code = codeSpec({ w: half, lines: ['vec3 p = position;      // 位置', 'vec3 d = normalize(n);  // 方向', 'vec3 c = color.rgb;     // 颜色', '', '// swizzle：v.xyz 与 v.rgb 是同一组数'], title: 'semantic.glsl', accent: INK.blue });
  body += code.render(X0, ny);
  const tip = panelSpec({ w: half, title: '为什么会混淆', sub: '类型只决定“几个数、怎么运算”，不决定含义。GPU 不会替你判断这是坐标还是颜色 —— 写错语境，画面就会错得莫名其妙。', accent: INK.rose, fill: GRAD.rose, tag: '易错点', titleSize: 16 });
  body += tip.render(X0 + half + 24, ny);
  bottom = ny + Math.max(code.h, tip.h);
  return { body, bottom };
});

// ---------------------------------------------------------------- ch10 顶点变换链
const vertexChain = fig('fig-ch10-1.svg', '顶点变换链：从模型坐标到裁剪空间', 'gl_Position = projection × view × model × position：一路右乘，最后落在裁剪空间。', () => {
  const nodes = [
    ['顶点', 'vec3 位置', 'position', INK.indigo],
    ['模型矩阵', '物体 → 世界', 'modelMatrix', INK.blue],
    ['视图矩阵', '世界 → 相机', 'viewMatrix', INK.cyan],
    ['投影矩阵', '相机 → 裁剪', 'projectionMatrix', INK.teal],
  ];
  const gap = 52;
  const nw = Math.floor((W - X0 * 2 - gap * (nodes.length - 1)) / nodes.length);
  const nh = 96;
  let body = '';
  nodes.forEach(([name, desc, code, c], i) => {
    const x = X0 + i * (nw + gap);
    body += `<rect x="${x}" y="${TOP}" width="${nw}" height="${nh}" rx="14" fill="#ffffff" stroke="${c}" stroke-width="1.5"/>`;
    body += `<rect x="${x}" y="${TOP}" width="${nw}" height="6" rx="3" fill="${c}"/>`;
    body += text(x + nw / 2, TOP + 38, name, { size: 15.5, weight: 750, fill: INK.ink, anchor: 'middle' });
    body += text(x + nw / 2, TOP + 58, desc, { size: 12, fill: INK.sub, anchor: 'middle' });
    body += text(x + nw / 2, TOP + 80, code, { size: 11.5, weight: 700, fill: c, anchor: 'middle', cls: 'mono' });
    if (i < nodes.length - 1) {
      const ax = x + nw + 4;
      const bx = x + nw + gap - 4;
      body += edge(ax, TOP + nh / 2, bx, TOP + nh / 2, { color: INK.sub });
      body += text((ax + bx) / 2, TOP + nh / 2 - 10, '×', { size: 16, weight: 800, fill: INK.sub, anchor: 'middle' });
    }
  });
  const cy = TOP + nh + 26;
  const half = Math.floor((W - X0 * 2 - 24) / 2);
  const code = codeSpec({ w: half, lines: ['gl_Position = projectionMatrix', '  * viewMatrix', '  * modelMatrix', '  * vec4(position, 1.0);'], title: 'vertex.glsl', accent: INK.indigo });
  body += code.render(X0, cy);
  const tip = panelSpec({ w: half, title: '为什么是右乘', sub: '矩阵写在左边、向量写在最右边：每乘一次，就把向量往上一个坐标空间推一层。写成 vec4(position) * projection 就全错了。', accent: INK.amber, fill: GRAD.amber, tag: '顺序', titleSize: 16 });
  body += tip.render(X0 + half + 24, cy);
  const ny = cy + Math.max(code.h, tip.h) + 22;
  const n = noteSpec({ w: W - X0 * 2, title: 'w 分量不能省', body: 'vec4(position, 1.0) 里的 1.0 表示“这是点”；方向向量要写 0.0，否则平移也会作用在它身上。', tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny);
  bottom = ny + n.h;
  return { body, bottom };
});

// ---------------------------------------------------------------- ch13 四个坐标空间
const fourSpaces = fig('fig-ch13-1.svg', '顶点经过的四个坐标空间', '模型空间 → 世界空间 → 观察空间 → 裁剪空间，每一步都是一次矩阵乘法。', () => {
  const nodes = [
    ['模型空间', '物体自己的坐标系，原点通常在中心', INK.indigo, GRAD.blue],
    ['世界空间', '场景中的绝对位置', INK.blue, GRAD.blue],
    ['观察空间', '以相机为原点，看向 -Z', INK.cyan, GRAD.teal],
    ['裁剪空间', 'gl_Position 在这里', INK.teal, GRAD.teal],
  ];
  const gap = 24;
  const nw = Math.floor((W - X0 * 2 - gap * 3) / 4);
  const nh = 138;
  let body = '';
  nodes.forEach(([name, desc, c, f], i) => {
    const x = X0 + i * (nw + gap);
    body += `<rect x="${x}" y="${TOP}" width="${nw}" height="${nh}" rx="14" fill="${f}" stroke="${INK.line2}"/>`;
    body += `<rect x="${x}" y="${TOP}" width="6" height="${nh}" rx="3" fill="${c}"/>`;
    body += text(x + 22, TOP + 34, name, { size: 16, weight: 750, fill: INK.ink });
    const dl = wrap(desc, 12, nw - 40, 400, 2);
    body += lines(x + 22, TOP + 56, dl, { size: 12, fill: INK.sub });
    // 小示意
    const ix = x + nw / 2;
    const iy = TOP + 108;
    if (i === 0) body += `<rect x="${ix - 20}" y="${iy - 16}" width="40" height="28" fill="none" stroke="${c}" stroke-width="1.8"/><circle cx="${ix}" cy="${iy - 2}" r="3" fill="${c}"/>`;
    else if (i === 1) body += `<line x1="${x + 24}" y1="${iy + 12}" x2="${x + nw - 24}" y2="${iy + 12}" stroke="${INK.line2}" stroke-width="1.4"/><rect x="${ix - 34}" y="${iy - 12}" width="26" height="24" fill="none" stroke="${c}" stroke-width="1.6"/><rect x="${ix + 8}" y="${iy - 4}" width="20" height="16" fill="none" stroke="${c}" stroke-width="1.6"/>`;
    else if (i === 2) body += `<path d="M${ix - 26} ${iy} L${ix + 26} ${iy - 18} L${ix + 26} ${iy + 18} Z" fill="${c}" opacity="0.14" stroke="${c}" stroke-width="1.6"/><circle cx="${ix - 26}" cy="${iy}" r="4.5" fill="${c}"/>`;
    else body += `<rect x="${ix - 30}" y="${iy - 18}" width="60" height="36" fill="none" stroke="${c}" stroke-width="1.8" stroke-dasharray="4 3"/><circle cx="${ix}" cy="${iy}" r="4" fill="${c}"/>`;
    if (i < 3) {
      const ax = x + nw + 3;
      const bx = x + nw + gap - 3;
      body += edge(ax, TOP + nh / 2, bx, TOP + nh / 2, { color: INK.sub });
      body += text((ax + bx) / 2, TOP + nh / 2 - 10, ['model', 'view', 'projection'][i], { size: 11, weight: 700, fill: INK.sub, anchor: 'middle' });
    }
  });
  const ny = TOP + nh + 24;
  const half = Math.floor((W - X0 * 2 - 24) / 2);
  const code = codeSpec({ w: half, lines: ['// Three.js 已内置好这三个矩阵', 'uniform mat4 modelMatrix;', 'uniform mat4 viewMatrix;', 'uniform mat4 projectionMatrix;'], title: 'built-in.glsl', accent: INK.cyan });
  body += code.render(X0, ny);
  const tip = panelSpec({ w: half, title: '不用自己算', sub: 'ShaderMaterial 默认就把这三个矩阵作为 uniform 传进来，直接用即可；只有 RawShaderMaterial 需要自己声明。', accent: INK.teal, fill: GRAD.teal, tag: 'Three.js', titleSize: 16 });
  body += tip.render(X0 + half + 24, ny);
  bottom = ny + Math.max(code.h, tip.h);
  return { body, bottom };
});

// ---------------------------------------------------------------- ch17 varying 插值
const varyingInterp = fig('fig-ch17-1.svg', 'Varying 插值：两个端点扩散到所有片元', '顶点着色器在两个顶点各写一次 varying，GPU 沿着三角形自动算出中间每个片元的值。', () => {
  let body = '';
  const bw = W - X0 * 2;
  body += `<rect x="${X0}" y="${TOP}" width="${bw}" height="132" rx="14" fill="#ffffff" stroke="${INK.line}"/>`;
  body += text(X0 + 24, TOP + 32, '顶点 A · vUv.x = 0', { size: 14, weight: 750, fill: INK.blue });
  body += text(X0 + bw - 24, TOP + 32, '顶点 B · vUv.x = 1', { size: 14, weight: 750, fill: INK.rose, anchor: 'end' });
  const bx = X0 + 24;
  const bw2 = bw - 48;
  const by = TOP + 52;
  body += `<rect x="${bx}" y="${by}" width="${bw2}" height="30" rx="8" fill="url(#gVarying)"/>`;
  for (let i = 0; i <= 4; i++) {
    const cx = bx + (i / 4) * bw2;
    body += `<circle cx="${cx}" cy="${by + 15}" r="8" fill="#ffffff" stroke="${['#2563eb', '#4f46e5', '#7c3aed', '#db2777', '#e11d48'][i]}" stroke-width="2.5"/>`;
    body += text(cx, by + 52, ['0', '0.25', '0.5', '0.75', '1'][i], { size: 12, weight: 700, fill: INK.sub, anchor: 'middle' });
  }
  body += text(bx + bw2 / 2, by + 76, '中间这些值 GPU 自动算出来，不需要你写任何循环', { size: 12, fill: INK.sub, anchor: 'middle' });
  const cy = TOP + 132 + 24;
  const half = Math.floor((W - X0 * 2 - 24) / 2);
  const code = codeSpec({ w: half, lines: ['// vertex.glsl', 'varying vec2 vUv;', 'void main() {', '  vUv = uv;', '  gl_Position = projectionMatrix *', '    modelViewMatrix * vec4(position, 1.0);', '}'], title: 'vertex.glsl', accent: INK.indigo });
  body += code.render(X0, cy);
  const tip = panelSpec({ w: half, title: '写一次，读一片', sub: '顶点着色器对每个顶点执行一次（3 个顶点就 3 次）；片元着色器对每个片元执行一次（几万个）。varying 就是把前者算出的值平滑地交给后者。', accent: INK.violet, fill: GRAD.violet, tag: '关键直觉', titleSize: 16 });
  body += tip.render(X0 + half + 24, cy);
  const ny = cy + Math.max(code.h, tip.h) + 22;
  const n = noteSpec({ w: W - X0 * 2, title: '为什么 UV 能铺满三角形', body: '三个顶点各有一个 UV，GPU 按重心坐标插值，于是三角形内部每个片元都拿到了属于自己的 UV —— 纹理就是这样贴上去的。', tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny);
  bottom = ny + n.h;
  return { body, bottom };
});

// ---------------------------------------------------------------- ch18 UV 映射
const uvMapping = fig('fig-ch18-1.svg', 'UV：把 2D 纹理映射到 3D 表面', 'UV 是每个顶点自带的二维坐标；三角形内部每个片元的 UV 由顶点插值得到，GPU 再据此去纹理里取色。', () => {
  const gap = 30;
  const lw = 250;
  const rw = W - X0 * 2 - gap - lw;
  const ch = 216;
  let body = '';
  // 左：2D 纹理
  body += `<rect x="${X0}" y="${TOP}" width="${lw}" height="${ch}" rx="14" fill="#ffffff" stroke="${INK.line}"/>`;
  body += text(X0 + 22, TOP + 32, '2D 纹理', { size: 15.5, weight: 750, fill: INK.ink });
  const gs = 150;
  const gx = X0 + (lw - gs) / 2;
  const gy = TOP + 48;
  const n = 4;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) body += `<rect x="${gx + (c * gs) / n}" y="${gy + (r * gs) / n}" width="${gs / n}" height="${gs / n}" fill="${(r + c) % 2 ? '#93c5fd' : '#ffffff'}" stroke="${INK.blue}" stroke-width="1"/>`;
  body += `<rect x="${gx}" y="${gy}" width="${gs}" height="${gs}" fill="none" stroke="${INK.blue}" stroke-width="2"/>`;
  body += text(gx, gy + gs + 16, '(0,0)', { size: 11.5, weight: 700, fill: INK.blue });
  body += text(gx + gs, gy + gs + 16, '(1,1)', { size: 11.5, weight: 700, fill: INK.blue, anchor: 'end' });
  // 右：3D 表面
  const rx = X0 + lw + gap;
  body += `<rect x="${rx}" y="${TOP}" width="${rw}" height="${ch}" rx="14" fill="${GRAD.teal}" stroke="#5eead4"/>`;
  body += text(rx + 22, TOP + 32, '3D 表面', { size: 15.5, weight: 750, fill: INK.ink });
  const q = [[rx + 46, TOP + 150], [rx + 150, TOP + 78], [rx + rw - 50, TOP + 96], [rx + rw - 130, TOP + 172]];
  body += `<polygon points="${q.map((p) => p.join(',')).join(' ')}" fill="#ffffff" stroke="${INK.teal}" stroke-width="2"/>`;
  // 棋盘透视填充
  const bil = (u, v) => {
    const [a, b, c, d] = q;
    return [
      (1 - u) * (1 - v) * a[0] + u * (1 - v) * b[0] + u * v * c[0] + (1 - u) * v * d[0],
      (1 - u) * (1 - v) * a[1] + u * (1 - v) * b[1] + u * v * c[1] + (1 - u) * v * d[1],
    ];
  };
  const m = 4;
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < m; c++) {
      const p1 = bil(c / m, r / m);
      const p2 = bil((c + 1) / m, r / m);
      const p3 = bil((c + 1) / m, (r + 1) / m);
      const p4 = bil(c / m, (r + 1) / m);
      body += `<polygon points="${[p1, p2, p3, p4].map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${(r + c) % 2 ? '#93c5fd' : '#ffffff'}" opacity="0.85" stroke="${INK.blue}" stroke-width="0.8"/>`;
    }
  }
  [q[0], q[1], q[2], q[3]].forEach(([px, py]) => {
    body += `<circle cx="${px}" cy="${py}" r="5" fill="${INK.teal}" stroke="#ffffff" stroke-width="1.5"/>`;
  });
  body += text(rx + rw / 2, TOP + ch - 18, '四个角各带一个 UV，内部的 UV 由插值得到', { size: 12, fill: INK.sub, anchor: 'middle' });
  body += edge(X0 + lw + 4, TOP + ch / 2, rx - 4, TOP + ch / 2, { color: INK.sub, label: '采样', labelSide: 'top' });
  const cy = TOP + ch + 24;
  const half = Math.floor((W - X0 * 2 - 24) / 2);
  const code = codeSpec({ w: half, lines: ['uniform sampler2D map;', 'varying vec2 vUv;', '', 'void main() {', '  gl_FragColor = texture2D(map, vUv);', '}'], title: 'fragment.glsl', accent: INK.teal });
  body += code.render(X0, cy);
  const tip = panelSpec({ w: half, title: 'texture2D 做的事', sub: '按 vUv 给出的地址去纹理里取色；越界时按 wrapS / wrapT（Repeat / Clamp）处理，缩小时按 Mipmap 层级取平均。', accent: INK.blue, fill: GRAD.blue, tag: '采样', titleSize: 16 });
  body += tip.render(X0 + half + 24, cy);
  bottom = cy + Math.max(code.h, tip.h);
  return { body, bottom };
});

// ---------------------------------------------------------------- ch25 SDF 组合运算
const sdfOps = fig('fig-ch25-1.svg', 'SDF 组合运算：min / max / smin', '用 min 求并集、max 求交集、smin 做平滑融合 —— 全程不需要一个 if。', () => {
  const gap = 24;
  const cw = Math.floor((W - X0 * 2 - gap * 2) / 3);
  const ch = 232;
  const colX = [X0, X0 + cw + gap, X0 + (cw + gap) * 2];
  let body = '';
  const heads = [['并集 · min(a, b)', '两个形状取更小的距离', INK.blue, GRAD.blue], ['交集 · max(a, b)', '只保留都覆盖的区域', INK.teal, GRAD.teal], ['平滑融合 · smin', '在交界处柔和过渡', INK.violet, GRAD.violet]];
  heads.forEach(([t, d, c, f], i) => {
    body += `<rect x="${colX[i]}" y="${TOP}" width="${cw}" height="${ch}" rx="16" fill="${f}" stroke="${INK.line2}"/>`;
    body += text(colX[i] + 22, TOP + 34, t, { size: 16.5, weight: 750, fill: INK.ink });
    body += text(colX[i] + 22, TOP + 56, d, { size: 12, fill: INK.sub });
  });
  const drawField = (cx, cy, fn, w, h) => {
    const cell = 6;
    let s = `<rect x="${cx - w / 2 - 6}" y="${cy - h / 2 - 6}" width="${w + 12}" height="${h + 12}" rx="10" fill="#ffffff" stroke="${INK.line}"/>`;
    for (let py = 0; py < h; py += cell) {
      for (let px = 0; px < w; px += cell) {
        const d = fn(px - w / 2 + cell / 2, py - h / 2 + cell / 2);
        if (d < 0) s += `<rect x="${cx - w / 2 + px}" y="${cy - h / 2 + py}" width="${cell - 0.6}" height="${cell - 0.6}" fill="${INK.indigo}" opacity="${clamp(0.3 + -d / 50, 0.3, 0.85).toFixed(2)}"/>`;
      }
    }
    return s;
  };
  const R = 40;
  const off = 24;
  const sdA = (x, y) => Math.hypot(x + off, y) - R;
  const sdB = (x, y) => Math.hypot(x - off, y) - R;
  const smin = (a, b, k) => { const hh = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1); return lerp(b, a, hh) - k * hh * (1 - hh); };
  const cy = TOP + 138;
  body += drawField(colX[0] + cw / 2, cy, (x, y) => Math.min(sdA(x, y), sdB(x, y)), cw - 56, 112);
  body += drawField(colX[1] + cw / 2, cy, (x, y) => Math.max(sdA(x, y), sdB(x, y)), cw - 56, 112);
  body += drawField(colX[2] + cw / 2, cy, (x, y) => smin(sdA(x, y), sdB(x, y), 26), cw - 56, 112);
  const foot = ['两个圆都保留', '只留中间重叠的部分', 'k 越大，融合越柔和'];
  foot.forEach((t, i) => body += text(colX[i] + cw / 2, TOP + ch - 18, t, { size: 12, fill: INK.sub, anchor: 'middle' }));
  const ny = TOP + ch + 24;
  const half = Math.floor((W - X0 * 2 - 24) / 2);
  const code = codeSpec({ w: half, lines: ['float union = min(d1, d2);', 'float inter = max(d1, d2);', 'float soft  = smin(d1, d2, 0.2);', '', 'float mask = step(0.0, soft);'], title: 'sdf-ops.glsl', accent: INK.violet });
  body += code.render(X0, ny);
  const tip = panelSpec({ w: half, title: '为什么这么好用', sub: '距离场天然支持并、交、差、平滑融合，而且全是逐像素的简单运算 —— 不需要任何分支，也不会有边缘锯齿。', accent: INK.amber, fill: GRAD.amber, tag: '优势', titleSize: 16 });
  body += tip.render(X0 + half + 24, ny);
  bottom = ny + Math.max(code.h, tip.h);
  return { body, bottom };
});

// ---------------------------------------------------------------- ch26 Fresnel
const fresnel = fig('fig-ch26-1.svg', 'Fresnel 边缘光：越斜越亮', '视线与法线越接近垂直（越贴着表面掠过），反射越强 —— 物体的轮廓因此会亮一圈。', () => {
  const gap = 26;
  const lw = 330;
  const rw = W - X0 * 2 - gap - lw;
  const ch = 236;
  let body = '';
  body += `<rect x="${X0}" y="${TOP}" width="${lw}" height="${ch}" rx="14" fill="#ffffff" stroke="${INK.line}"/>`;
  body += text(X0 + 22, TOP + 32, '几何关系', { size: 15.5, weight: 750, fill: INK.ink });
  const cx = X0 + lw / 2 - 20;
  const cy = TOP + 132;
  const R = 62;
  body += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#gSphereFres)"/>`;
  body += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${INK.line2}" stroke-width="1.4"/>`;
  body += `<circle cx="${cx}" cy="${cy}" r="4" fill="#ffffff"/>`;
  body += edge(cx, cy, cx + R * 0.72, cy - R * 0.7, { color: INK.teal, marker: 'arrowTeal' });
  body += text(cx + R * 0.72 + 8, cy - R * 0.7 - 4, '法线 N', { size: 12.5, weight: 700, fill: INK.teal });
  const ex = cx + R * 0.9;
  const ey = cy + R * 0.44;
  body += edge(cx + 150, cy + 78, ex, ey, { color: INK.blue, marker: 'arrowBlue' });
  body += `<circle cx="${cx + 156}" cy="${cy + 82}" r="12" fill="none" stroke="${INK.blue}" stroke-width="2"/><circle cx="${cx + 156}" cy="${cy + 82}" r="4.5" fill="${INK.blue}"/>`;
  body += text(cx + 156, cy + 106, '视线 V', { size: 12.5, weight: 700, fill: INK.blue, anchor: 'middle' });
  body += `<path d="M${cx + 30} ${cy - 30} A42 42 0 0 1 ${cx + 38} ${cy + 18}" fill="none" stroke="${INK.amber}" stroke-width="2.2"/>`;
  body += text(cx + 46, cy - 4, '夹角', { size: 12, fill: INK.amber, weight: 700 });
  body += text(X0 + 22, TOP + ch - 18, '正对表面时暗，贴着掠过后亮', { size: 12, fill: INK.sub });
  // 右：公式 + 两行表
  const rx = X0 + lw + gap;
  body += `<rect x="${rx}" y="${TOP}" width="${rw}" height="88" rx="14" fill="${INK.code}" stroke="${INK.teal}"/>`;
  body += text(rx + 22, TOP + 34, '核心公式', { size: 13, fill: '#94a3b8', weight: 700 });
  body += text(rx + 22, TOP + 64, 'fresnel = pow(1.0 - dot(N, V), power)', { size: 14, weight: 700, fill: '#a5f3fc', cls: 'mono' });
  const ty = TOP + 104;
  const th = ch - 104;
  const hw = Math.floor((rw - 16) / 2);
  body += `<rect x="${rx}" y="${ty}" width="${hw}" height="${th}" rx="12" fill="${GRAD.teal}" stroke="#5eead4"/>`;
  body += text(rx + 20, ty + 30, '正对视线', { size: 14.5, weight: 750, fill: INK.ink });
  body += text(rx + 20, ty + 56, 'dot(N,V) = 1', { size: 12, fill: INK.teal, cls: 'mono' });
  body += text(rx + 20, ty + 80, 'fresnel → 0', { size: 12, fill: INK.sub, cls: 'mono' });
  body += text(rx + 20, ty + 106, '表面几乎不变亮', { size: 12.5, fill: INK.ink });
  body += `<rect x="${rx + hw + 16}" y="${ty}" width="${hw}" height="${th}" rx="12" fill="${GRAD.rose}" stroke="#fda4af"/>`;
  body += text(rx + hw + 36, ty + 30, '掠过边缘', { size: 14.5, weight: 750, fill: INK.ink });
  body += text(rx + hw + 36, ty + 56, 'dot(N,V) → 0', { size: 12, fill: INK.rose, cls: 'mono' });
  body += text(rx + hw + 36, ty + 80, 'fresnel → 1', { size: 12, fill: INK.sub, cls: 'mono' });
  body += text(rx + hw + 36, ty + 106, '轮廓亮起一圈', { size: 12.5, fill: INK.ink });
  const ny = TOP + ch + 24;
  const n = noteSpec({ w: W - X0 * 2, title: '常见用法', body: '常用于边缘光、玻璃质感、能量护盾、水面反射；power 越大，亮边越窄越锐利。', tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny);
  bottom = ny + n.h;
  return { body, bottom };
});

export const figuresD = [fragSkeleton, vectorTwoFaces, vertexChain, fourSpaces, varyingInterp, uvMapping, sdfOps, fresnel];
