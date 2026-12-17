// GLSL 教程插图 09–16：UV 与过滤、噪声与 FBM、SDF 与 smin、光照拆解、后期链、调试闭环、项目地图、插值函数。
import {
  INK, GRAD, esc, tw, wrap, fitSize, text, lines, chip, edge, panelSpec, codeSpec, noteSpec, shell,
  clamp, lerp, plot, vnoise, fbm, hash1,
} from './glsl-svg-kit.mjs';

const TOP = 118;
const X0 = 44;
const W = 1000;
let bottom = 0; // 各 build 顺序执行，共享模块级高度寄存器
const fig = (name, title, sub, build) => ({ name, title, sub, build });

// ---------------------------------------------------------------- 09 UV 与过滤
const uvTiling = fig('09-uv-tiling.svg', 'UV、采样与纹理过滤', 'UV 是表面上的“地址”；Repeat / Mirrored / Clamp 决定越界怎么取，Mipmap 决定缩小时取哪一层。', () => {
  let body = '';
  // 左：UV 网格 + 坐标轴
  const gw = 216;
  const gh = 216;
  const gx = X0 + 26;
  const gy = TOP + 26;
  body += `<rect x="${X0}" y="${TOP}" width="${gw + 52}" height="${gh + 92}" rx="14" fill="#ffffff" stroke="${INK.line}"/>`;
  const n = 4;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      body += `<rect x="${gx + (c * gw) / n}" y="${gy + (r * gh) / n}" width="${gw / n}" height="${gh / n}" fill="${(r + c) % 2 ? '#bfdbfe' : '#ffffff'}" stroke="${INK.blue}" stroke-width="1"/>`;
    }
  }
  body += `<rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" fill="none" stroke="${INK.blue}" stroke-width="2"/>`;
  body += edge(gx, gy + gh + 16, gx + gw, gy + gh + 16, { color: INK.blue, marker: 'arrowBlue', label: 'u', labelSide: 'right', labelSize: 13 });
  body += edge(gx - 16, gy + gh, gx - 16, gy, { color: INK.blue, marker: 'arrowBlue', label: 'v', labelSide: 'top', labelSize: 13 });
  body += text(gx - 2, gy + gh + 36, '(0,0)', { size: 12, weight: 700, fill: INK.blue });
  body += text(gx + gw, gy - 8, '(1,1)', { size: 12, weight: 700, fill: INK.blue, anchor: 'end' });
  body += text(X0 + 26, TOP + gh + 80, '左下是原点，u 向右、v 向上', { size: 12, fill: INK.sub });
  // 右：三种 wrap 模式
  const wx = X0 + gw + 52 + 24;
  const ww = W - X0 - wx;
  const modes = [
    ['Repeat', '超出 1 就重复贴图', INK.blue, (x, y, w, h) => {
      let s = '';
      for (let i = 0; i < 3; i++) s += `<rect x="${x + (i * w) / 3}" y="${y}" width="${w / 3 - 2}" height="${h}" rx="3" fill="${i % 2 ? '#bfdbfe' : '#dbeafe'}" stroke="${INK.blue}"/>`;
      s += text(x + w / 2, y + h + 16, '1.0 → 0.0 → 1.0', { size: 11, fill: INK.sub, anchor: 'middle' });
      return s;
    }],
    ['MirroredRepeat', '到边界后镜像折返', INK.cyan, (x, y, w, h) => {
      const cells = ['A', 'B', 'B', 'A'];
      let s = '';
      cells.forEach((t, i) => { s += `<rect x="${x + (i * w) / 4}" y="${y}" width="${w / 4 - 2}" height="${h}" rx="3" fill="${t === 'A' ? '#cffafe' : '#a5f3fc'}" stroke="${INK.cyan}"/>`; });
      s += text(x + w / 2, y + h + 16, 'A B | B A', { size: 11, fill: INK.sub, anchor: 'middle' });
      return s;
    }],
    ['ClampToEdge', '超出边界取边缘像素', INK.amber, (x, y, w, h) => {
      let s = `<rect x="${x}" y="${y}" width="${w / 3}" height="${h}" rx="3" fill="#fde68a" stroke="${INK.amber}"/>`;
      s += `<rect x="${x + w / 3}" y="${y}" width="${(2 * w) / 3 - 2}" height="${h}" rx="3" fill="${INK.amber}" opacity="0.22" stroke="${INK.amber}" stroke-dasharray="4 3"/>`;
      s += text(x + w / 2, y + h + 16, '边缘色一路拉到底', { size: 11, fill: INK.sub, anchor: 'middle' });
      return s;
    }],
  ];
  const cardW = Math.floor((ww - 20 * 2) / 3);
  let maxH = 0;
  modes.forEach(([name, desc, c, draw], i) => {
    const x = wx + i * (cardW + 20);
    body += `<rect x="${x}" y="${TOP}" width="${cardW}" height="136" rx="14" fill="#ffffff" stroke="${INK.line}"/>`;
    body += `<rect x="${x}" y="${TOP}" width="6" height="136" rx="3" fill="${c}"/>`;
    body += text(x + 20, TOP + 30, name, { size: 14.5, weight: 750, fill: INK.ink });
    body += text(x + 20, TOP + 50, desc, { size: 11.5, fill: INK.sub });
    body += draw(x + 20, TOP + 64, cardW - 40, 42);
    maxH = 136;
  });
  // Mipmap
  const my = TOP + maxH + 24;
  const mh = 172;
  body += `<rect x="${wx}" y="${my}" width="${ww}" height="${mh}" rx="14" fill="#ffffff" stroke="${INK.line}"/>`;
  body += text(wx + 22, my + 30, 'Mipmap：远处像素取更小的层级', { size: 15.5, weight: 750, fill: INK.ink });
  body += text(wx + 22, my + 52, '纹理缩小采样时，从更大的层级取平均，避免闪烁与摩尔纹', { size: 12, fill: INK.sub });
  const sizes = [92, 66, 46, 32];
  let mx = wx + 30;
  sizes.forEach((s, i) => {
    body += `<rect x="${mx}" y="${my + 76}" width="${s}" height="${s}" rx="5" fill="#93c5fd" stroke="${INK.blue}" stroke-width="1.4"/>`;
    body += text(mx + s / 2, my + 76 + 92 + 20, ['1024', '512', '256', '128'][i], { size: 12, weight: 700, fill: INK.blue, anchor: 'middle' });
    mx += s + 34;
  });
  const tipX = mx + 10;
  const tipW = wx + ww - 22 - tipX;
  if (tipW > 120) {
    body += `<rect x="${tipX}" y="${my + 76}" width="${tipW}" height="64" rx="10" fill="${GRAD.teal}" stroke="#5eead4"/>`;
    body += text(tipX + tipW / 2, my + 102, 'LinearMipmapLinearFilter', { size: 12.5, weight: 700, fill: INK.teal, anchor: 'middle' });
    body += text(tipX + tipW / 2, my + 124, '清晰与稳定的常用折中', { size: 11.5, fill: INK.sub, anchor: 'middle' });
  }
  bottom = my + mh;
  return { body, bottom };
});

// ---------------------------------------------------------------- 10 噪声
const noiseFbm = fig('10-noise-fbm.svg', '从 Hash 到 FBM 噪声', '随机是离散噪点，噪声是连续起伏；FBM 把多个频率叠加出自然细节。', () => {
  const gap = 22;
  const n = 4;
  const cw = Math.floor((W - X0 * 2 - gap * (n - 1)) / n);
  const items = [
    ['Hash', '同一坐标永远给同一个随机数', INK.indigo, GRAD.blue],
    ['Value Noise', '格点随机 + 平滑插值', INK.blue, GRAD.blue],
    ['FBM', '多个频率与振幅叠加', INK.teal, GRAD.teal],
    ['应用', '云雾、水面、星空、岩石', INK.amber, GRAD.amber],
  ];
  const specs = items.map(([t, s, a, f]) => panelSpec({ w: cw, title: t, sub: s, accent: a, fill: f, titleSize: 16 }));
  const h = Math.max(...specs.map((s) => s.h));
  let body = '';
  specs.forEach((s, i) => {
    body += s.render(X0 + i * (cw + gap), TOP);
    if (i < n - 1) body += edge(X0 + i * (cw + gap) + cw + 3, TOP + h / 2, X0 + (i + 1) * (cw + gap) - 3, TOP + h / 2, { color: INK.sub });
  });
  // 曲线区
  const cy = TOP + h + 26;
  const ch = 236;
  body += `<rect x="${X0}" y="${cy}" width="${W - X0 * 2}" height="${ch}" rx="14" fill="#ffffff" stroke="${INK.line}"/>`;
  const px = X0 + 186;
  const pw = W - X0 * 2 - 186 - 30;
  const rows = [
    ['hash(x)', '完全随机，逐点跳变', '#94a3b8', (t) => hash1(Math.floor(t * 26)), 44],
    ['value noise', '相邻格点之间平滑过渡', INK.blue, (t) => vnoise(t * 9), 44],
    ['FBM（4 层叠加）', '大形 + 细节，越叠越自然', INK.teal, (t) => fbm(t * 5, 4) / 0.9375, 52],
  ];
  let ry = cy + 26;
  rows.forEach(([name, desc, color, fn, rh], i) => {
    body += text(X0 + 22, ry + rh / 2 - 2, name, { size: 13.5, weight: 750, fill: color === '#94a3b8' ? INK.sub : color });
    body += text(X0 + 22, ry + rh / 2 + 16, desc, { size: 11.5, fill: INK.sub });
    body += `<rect x="${px}" y="${ry}" width="${pw}" height="${rh}" rx="6" fill="${INK.bg}" stroke="${INK.line}"/>`;
    if (i === 0) {
      for (let k = 0; k < 26; k++) {
        const v = fn(k / 26);
        const bx = px + (k / 26) * pw;
        body += `<rect x="${bx + 2}" y="${ry + rh - 4 - v * (rh - 10)}" width="${pw / 26 - 4}" height="${v * (rh - 10)}" fill="${color}" opacity="0.55"/>`;
      }
    } else {
      body += plot(fn, px, ry + 5, pw, rh - 10, { color, width: 2.4 });
    }
    ry += rh + 18;
  });
  body += text(px + pw / 2, cy + ch - 14, '横轴：位置 x　　纵轴：取值', { size: 11.5, fill: INK.sub, anchor: 'middle' });
  bottom = cy + ch;
  return { body, bottom };
});

// ---------------------------------------------------------------- 11 SDF
const sdfSmooth = fig('11-sdf-smooth.svg', 'SDF：用距离画形状', '每个像素只问一句“我离形状边界多远”；d < 0 在内部，d = 0 是边界，d > 0 在外部。', () => {
  const gap = 24;
  const cw = Math.floor((W - X0 * 2 - gap * 2) / 3);
  const colH = 282;
  const colX = [X0, X0 + cw + gap, X0 + (cw + gap) * 2];
  let body = '';
  const heads = [['圆形 SDF', 'd = length(p) - r', INK.blue, GRAD.blue], ['矩形 SDF', '拐角处距离要单独处理', INK.teal, GRAD.teal], ['smin 平滑融合', '两个距离场混合出柔和过渡', INK.violet, GRAD.violet]];
  heads.forEach(([t, d, c, f], i) => {
    body += `<rect x="${colX[i]}" y="${TOP}" width="${cw}" height="${colH}" rx="16" fill="${f}" stroke="${INK.line2}"/>`;
    body += text(colX[i] + 22, TOP + 34, t, { size: 17, weight: 750, fill: INK.ink });
    body += text(colX[i] + 22, TOP + 56, d, { size: 12, fill: INK.sub });
  });
  // 圆
  {
    const cx = colX[0] + cw / 2;
    const cy = TOP + 156;
    const r = 52;
    body += `<circle cx="${cx}" cy="${cy}" r="${r + 30}" fill="none" stroke="${INK.blue}" stroke-width="1.2" stroke-dasharray="5 5" opacity="0.55"/>`;
    body += `<circle cx="${cx}" cy="${cy}" r="${r + 15}" fill="none" stroke="${INK.blue}" stroke-width="1.2" stroke-dasharray="5 5" opacity="0.8"/>`;
    body += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${INK.blue}" opacity="0.16" stroke="${INK.blue}" stroke-width="3"/>`;
    body += `<circle cx="${cx}" cy="${cy}" r="${r - 18}" fill="none" stroke="${INK.blue}" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.7"/>`;
    body += `<line x1="${cx}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="${INK.blue}" stroke-width="2" marker-end="url(#arrowBlue)"/>`;
    body += `<circle cx="${cx}" cy="${cy}" r="4" fill="${INK.ink}"/>`;
    body += text(cx + r / 2, cy - 8, 'r', { size: 13, weight: 750, fill: INK.blue, anchor: 'middle' });
    body += text(cx, cy + 24, 'd < 0', { size: 12.5, weight: 750, fill: INK.blue, anchor: 'middle' });
    body += text(cx + r + 8, cy - 8, 'd = 0', { size: 11.5, weight: 700, fill: INK.blue });
    body += text(cx + r + 36, cy + 5, 'd > 0', { size: 12.5, weight: 750, fill: INK.sub, anchor: 'middle' });
    body += text(colX[0] + cw / 2, TOP + colH - 16, '到圆心的距离减去半径', { size: 12, fill: INK.sub, anchor: 'middle' });
  }
  // 矩形
  {
    const cx = colX[1] + cw / 2;
    const cy = TOP + 156;
    const hw = 64;
    const hh = 40;
    body += `<rect x="${cx - hw - 24}" y="${cy - hh - 24}" width="${(hw + 24) * 2}" height="${(hh + 24) * 2}" rx="10" fill="none" stroke="${INK.teal}" stroke-width="1.2" stroke-dasharray="5 5" opacity="0.55"/>`;
    body += `<rect x="${cx - hw - 12}" y="${cy - hh - 12}" width="${(hw + 12) * 2}" height="${(hh + 12) * 2}" rx="6" fill="none" stroke="${INK.teal}" stroke-width="1.2" stroke-dasharray="5 5" opacity="0.8"/>`;
    body += `<rect x="${cx - hw}" y="${cy - hh}" width="${hw * 2}" height="${hh * 2}" rx="3" fill="${INK.teal}" opacity="0.16" stroke="${INK.teal}" stroke-width="3"/>`;
    body += text(cx, cy + 5, 'd < 0', { size: 12.5, weight: 750, fill: INK.teal, anchor: 'middle' });
    body += text(cx, cy + hh + 46, 'd > 0', { size: 12.5, weight: 750, fill: INK.sub, anchor: 'middle' });
    body += text(colX[1] + cw / 2, TOP + colH - 16, 'q = abs(p) - halfSize', { size: 12, fill: INK.sub, anchor: 'middle', cls: 'mono' });
  }
  // smin：真实计算等值线
  {
    const x0 = colX[2] + 28;
    const y0 = TOP + 78;
    const gw = cw - 56;
    const gh = 150;
    const cell = 6;
    const c1 = { x: gw * 0.4, y: gh * 0.5, r: 38 };
    const c2 = { x: gw * 0.6, y: gh * 0.5, r: 38 };
    const k = 34;
    const sd = (px, py) => {
      const a = Math.hypot(px - c1.x, py - c1.y) - c1.r;
      const b = Math.hypot(px - c2.x, py - c2.y) - c2.r;
      const hh = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
      return lerp(b, a, hh) - k * hh * (1 - hh);
    };
    body += `<rect x="${x0 - 6}" y="${y0 - 6}" width="${gw + 12}" height="${gh + 12}" rx="10" fill="#ffffff" stroke="${INK.line}"/>`;
    for (let py = 0; py < gh; py += cell) {
      for (let px = 0; px < gw; px += cell) {
        const d = sd(px + cell / 2, py + cell / 2);
        if (d < 0) body += `<rect x="${x0 + px}" y="${y0 + py}" width="${cell - 0.6}" height="${cell - 0.6}" fill="${INK.violet}" opacity="${clamp(0.25 + -d / 60, 0.25, 0.8).toFixed(2)}"/>`;
        else if (d < 6) body += `<rect x="${x0 + px}" y="${y0 + py}" width="${cell - 0.6}" height="${cell - 0.6}" fill="${INK.violet}" opacity="0.14"/>`;
      }
    }
    body += `<circle cx="${x0 + c1.x}" cy="${y0 + c1.y}" r="${c1.r}" fill="none" stroke="${INK.violet}" stroke-width="1.2" stroke-dasharray="4 4"/>`;
    body += `<circle cx="${x0 + c2.x}" cy="${y0 + c2.y}" r="${c2.r}" fill="none" stroke="${INK.violet}" stroke-width="1.2" stroke-dasharray="4 4"/>`;
    body += text(x0 + gw / 2, y0 + gh + 22, '虚线 = 两个圆　实心 = smin 融合后', { size: 11.5, fill: INK.sub, anchor: 'middle' });
    body += text(colX[2] + cw / 2, TOP + colH - 18, 'k 越大，融合越柔和', { size: 12, fill: INK.sub, anchor: 'middle' });
  }
  const ny = TOP + colH + 22;
  const n = noteSpec({ w: W - X0 * 2, title: '用法要点', body: 'd 直接决定颜色与透明度；smoothstep(0.0, edge, d) 能得到干净的抗锯齿边缘，不需要任何 if 判断。', tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny);
  bottom = ny + n.h;
  return { body, bottom };
});

// ---------------------------------------------------------------- 12 光照拆解
const lighting = fig('12-lighting-decomposition.svg', '光照模型拆解', '环境光管暗部，Lambert 管漫反射，Blinn-Phong 管高光，Fresnel 管边缘，四项叠加才有层次。', () => {
  let body = '';
  // 上：几何关系示意
  const gy = TOP;
  const gh = 168;
  body += `<rect x="${X0}" y="${gy}" width="${W - X0 * 2}" height="${gh}" rx="14" fill="#ffffff" stroke="${INK.line}"/>`;
  const sx = X0 + 250;
  const sy = gy + 88;
  const R = 58;
  body += `<circle cx="${sx}" cy="${sy}" r="${R}" fill="url(#gSphere)"/>`;
  body += `<circle cx="${sx}" cy="${sy}" r="${R}" fill="none" stroke="${INK.line2}" stroke-width="1.4"/>`;
  // 光源
  const lx = X0 + 70;
  const ly = gy + 34;
  body += `<circle cx="${lx}" cy="${ly}" r="16" fill="#fde68a" stroke="${INK.amber}" stroke-width="2"/>`;
  body += text(lx, ly + 36, '光源 L', { size: 12.5, weight: 700, fill: INK.amber, anchor: 'middle' });
  body += edge(lx + 20, ly + 8, sx - R * 0.72, sy - R * 0.72, { color: INK.amber, marker: 'arrowAmber' });
  // 法线
  body += edge(sx, sy, sx + R * 1.15, sy - R * 1.15, { color: INK.teal, marker: 'arrowTeal' });
  body += text(sx + R * 1.15 + 10, sy - R * 1.15 + 4, '法线 N', { size: 12.5, weight: 700, fill: INK.teal });
  // 视线
  const vx = sx + 190;
  const vy = sy + 30;
  body += edge(vx, vy, sx + R * 0.8, sy + R * 0.3, { color: INK.blue, marker: 'arrowBlue' });
  body += `<circle cx="${vx + 14}" cy="${vy + 4}" r="14" fill="none" stroke="${INK.blue}" stroke-width="2"/>`;
  body += `<circle cx="${vx + 14}" cy="${vy + 4}" r="5" fill="${INK.blue}"/>`;
  body += text(vx + 14, vy + 34, '视线 V', { size: 12.5, weight: 700, fill: INK.blue, anchor: 'middle' });
  // 半角
  const hx = sx + 30;
  const hy = sy - 96;
  body += text(sx + 130, gy + 34, 'H = normalize(L + V)', { size: 13, weight: 700, fill: INK.ink });
  body += text(sx + 130, gy + 58, '半角向量 H 越接近法线 N，高光越亮', { size: 12, fill: INK.sub });
  body += text(sx + 130, gy + 82, '视线越贴着表面掠过，Fresnel 越强', { size: 12, fill: INK.sub });
  body += text(sx + 130, gy + 106, 'N·L 决定漫反射强弱，N·V 决定边缘光', { size: 12, fill: INK.sub });
  // 下：四项 + 结果
  const cy = gy + gh + 26;
  const items = [
    ['环境光', 'ambient', '给暗部一个最低亮度', 'url(#gSphereFlat)', INK.amber, GRAD.amber],
    ['漫反射', 'diffuse', '朝向光源越正越亮', 'url(#gSphereDiff)', INK.blue, GRAD.blue],
    ['高光', 'specular', '半角向量制造高光', 'url(#gSphereSpec)', INK.teal, GRAD.teal],
    ['边缘光', 'rim', '视线越掠过越亮', 'url(#gSphereFres)', INK.violet, GRAD.violet],
  ];
  const formulas = ['常数项', 'max(dot(N, L), 0)', 'pow(dot(N, H), shininess)', 'pow(1 - dot(N, V), k)'];
  const gap = 20;
  const cw = Math.floor((W - X0 * 2 - gap * 3) / 4);
  const ch = 170;
  items.forEach(([name, en, desc, fill, c, g], i) => {
    const x = X0 + i * (cw + gap);
    body += `<rect x="${x}" y="${cy}" width="${cw}" height="${ch}" rx="14" fill="${g}" stroke="${INK.line2}"/>`;
    body += `<circle cx="${x + 44}" cy="${cy + 50}" r="30" fill="${fill}"/>`;
    body += `<circle cx="${x + 44}" cy="${cy + 50}" r="30" fill="none" stroke="${INK.line2}" stroke-width="1.2"/>`;
    body += text(x + 86, cy + 42, name, { size: 16, weight: 750, fill: INK.ink });
    body += text(x + 86, cy + 62, en, { size: 12, fill: c, weight: 700, cls: 'mono' });
    body += text(x + 20, cy + 110, formulas[i], { size: 11.5, fill: INK.sub, cls: 'mono' });
    body += text(x + 20, cy + 136, desc, { size: 12.5, fill: INK.ink });
  });
  const ry = cy + ch + 26;
  body += `<rect x="${X0}" y="${ry}" width="${W - X0 * 2}" height="70" rx="14" fill="#ffffff" stroke="${INK.teal}" stroke-width="1.6"/>`;
  body += `<circle cx="${X0 + 52}" cy="${ry + 35}" r="24" fill="url(#gSphere)"/>`;
  body += text(X0 + 92, ry + 30, '最终颜色 = ambient + diffuse + specular + rim', { size: 15, weight: 750, fill: INK.ink, cls: 'mono' });
  body += text(X0 + 92, ry + 52, 'PBR 不是另一套魔法：它把这几项换成更严格的能量守恒与材质参数。', { size: 12.5, fill: INK.sub });
  bottom = ry + 70;
  return { body, bottom };
});

// ---------------------------------------------------------------- 13 后期链
const postfxChain = fig('13-postfx-chain.svg', '后期处理中的 ShaderPass 链', '先把场景渲染到一张纹理，再用全屏 Shader 一关关加工，最后才输出到屏幕。', () => {
  let body = '';
  const nodes = [
    ['Scene', '场景正常渲染', INK.indigo],
    ['RenderTarget A', '中间底片', INK.blue],
    ['ShaderPass', '全屏 Shader 加工', INK.cyan],
    ['RenderTarget B', '再存一张', INK.teal],
    ['屏幕', '最终输出', INK.amber],
  ];
  const gap = 46;
  const nw = Math.floor((W - X0 * 2 - gap * (nodes.length - 1)) / nodes.length);
  const nh = 108;
  const labels = ['渲染', '读纹理', '写回', '输出'];
  nodes.forEach(([name, desc, c], i) => {
    const x = X0 + i * (nw + gap);
    body += `<rect x="${x}" y="${TOP}" width="${nw}" height="${nh}" rx="14" fill="#ffffff" stroke="${INK.line}"/>`;
    body += `<rect x="${x}" y="${TOP}" width="${nw}" height="6" rx="3" fill="${c}"/>`;
    body += text(x + nw / 2, TOP + 32, name, { size: 14, weight: 750, fill: INK.ink, anchor: 'middle' });
    body += text(x + nw / 2, TOP + 52, desc, { size: 11.5, fill: INK.sub, anchor: 'middle' });
    // 小画面示意
    const fx = x + 18;
    const fy = TOP + 64;
    const fw = nw - 36;
    const fh = 34;
    body += `<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="5" fill="${i === 0 ? GRAD.blue : i === 4 ? GRAD.amber : INK.bg}" stroke="${INK.line2}"/>`;
    if (i === 2) {
      body += `<circle cx="${fx + fw / 2}" cy="${fy + fh / 2}" r="10" fill="#fde68a" stroke="${INK.amber}"/>`;
    } else if (i === 1 || i === 3) {
      for (let r = 0; r < 2; r++) for (let c2 = 0; c2 < 6; c2++) body += `<rect x="${fx + 4 + c2 * ((fw - 8) / 6)}" y="${fy + 4 + r * ((fh - 8) / 2)}" width="${(fw - 8) / 6 - 2}" height="${(fh - 8) / 2 - 2}" fill="${(r + c2) % 2 ? '#bfdbfe' : '#ffffff'}" stroke="${INK.line2}" stroke-width="0.6"/>`;
    } else if (i === 0) {
      body += `<circle cx="${fx + fw * 0.35}" cy="${fy + fh / 2}" r="9" fill="#93c5fd"/><circle cx="${fx + fw * 0.65}" cy="${fy + fh / 2 + 2}" r="7" fill="#c4b5fd"/>`;
    } else {
      body += `<circle cx="${fx + fw * 0.35}" cy="${fy + fh / 2}" r="9" fill="#fcd34d"/><circle cx="${fx + fw * 0.65}" cy="${fy + fh / 2 + 2}" r="7" fill="#f9a8d4"/>`;
    }
    if (i < nodes.length - 1) {
      const ax = x + nw + 4;
      const bx = x + nw + gap - 4;
      body += edge(ax, TOP + nh / 2, bx, TOP + nh / 2, { color: INK.sub });
      body += text((ax + bx) / 2, TOP + nh / 2 - 10, labels[i], { size: 11, fill: INK.sub, anchor: 'middle', weight: 700 });
    }
  });
  const cy = TOP + nh + 26;
  const passes = [
    ['Bloom', '提亮并扩散高光区域', INK.amber, GRAD.amber],
    ['FXAA / SMAA', '平滑几何边缘锯齿', INK.blue, GRAD.blue],
    ['Color Grade', '调色、对比度与色调', INK.violet, GRAD.violet],
    ['Vignette', '暗角、扫描线等风格化', INK.rose, GRAD.rose],
  ];
  const gap2 = 20;
  const cw = Math.floor((W - X0 * 2 - gap2 * 3) / 4);
  const specs = passes.map(([t, s, a, f]) => panelSpec({ w: cw, title: t, sub: s, accent: a, fill: f, titleSize: 15.5 }));
  const ch = Math.max(...specs.map((s) => s.h));
  specs.forEach((s, i) => body += s.render(X0 + i * (cw + gap2), cy));
  const ny = cy + ch + 22;
  const n = noteSpec({ w: W - X0 * 2, title: '一句话记住', body: 'RenderTarget 是“中间底片”，ShaderPass 只是逐像素改写这张底片 —— 后期处理的本质就是全屏 Shader。', tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny);
  bottom = ny + n.h;
  return { body, bottom };
});

// ---------------------------------------------------------------- 14 调试闭环
const debugLoop = fig('14-debug-loop.svg', 'Shader 调试闭环', '别猜：先看编译日志，再把可疑变量输出成颜色，最后逐段恢复直到画面正常。', () => {
  let body = '';
  const steps = [
    ['① 读编译错误', '行号、类型、redefinition', INK.rose, GRAD.rose],
    ['② 最小复现', '删到只剩一个颜色输出', INK.amber, GRAD.amber],
    ['③ 可视化变量', '把 UV / normal / d 输出成颜色', INK.blue, GRAD.blue],
    ['④ 逐段恢复', '每加回一段就验一次', INK.teal, GRAD.teal],
  ];
  const gap = 22;
  const cw = Math.floor((W - X0 * 2 - gap * 3) / 4);
  const specs = steps.map(([t, s, a, f]) => panelSpec({ w: cw, title: t, sub: s, accent: a, fill: f, titleSize: 15.5 }));
  const h = Math.max(...specs.map((s) => s.h));
  specs.forEach((s, i) => {
    const x = X0 + i * (cw + gap);
    body += s.render(x, TOP);
    if (i < 3) body += edge(x + cw + 3, TOP + h / 2, x + cw + gap - 3, TOP + h / 2, { color: INK.sub });
  });
  // 回环
  const loopY = TOP + h + 20;
  const x1 = X0 + cw / 2;
  const x2 = X0 + (cw + gap) * 3 + cw / 2;
  body += `<path d="M${x2} ${TOP + h + 4} L${x2} ${loopY + 14} L${x1} ${loopY + 14} L${x1} ${TOP + h + 6}" fill="none" stroke="${INK.sub}" stroke-width="1.8" marker-end="url(#arrow)"/>`;
  body += text((x1 + x2) / 2, loopY + 8, '还没好？回到第一步继续', { size: 12, fill: INK.sub, anchor: 'middle' });
  // 代码 + 排查表
  const cy = loopY + 34;
  const half = Math.floor((W - X0 * 2 - 24) / 2);
  const code = codeSpec({ w: half, lines: ['// 看 UV', 'gl_FragColor = vec4(vUv, 0.0, 1.0);', '', '// 看法线：[-1,1] 映射到 [0,1]', 'gl_FragColor = vec4(normal * 0.5 + 0.5, 1.0);'], title: 'debug.glsl', accent: INK.blue });
  body += code.render(X0, cy);
  const tblX = X0 + half + 24;
  const rows = [['颜色异常', '回看 uniform 名字与类型'], ['全黑', '回看 gl_FragColor 是否赋值'], ['位置错', '回看 MVP 顺序与 gl_Position'], ['闪烁 / 撕裂', '回看精度与深度设置']];
  const rowH = 34;
  const th = 44 + rows.length * rowH + 12;
  body += `<rect x="${tblX}" y="${cy}" width="${half}" height="${th}" rx="14" fill="#ffffff" stroke="${INK.line}"/>`;
  body += text(tblX + 22, cy + 28, '症状 → 先查这里', { size: 15.5, weight: 750, fill: INK.ink });
  rows.forEach(([a, b], i) => {
    const y = cy + 44 + i * rowH;
    body += `<rect x="${tblX + 14}" y="${y}" width="${half - 28}" height="${rowH - 6}" rx="8" fill="${i % 2 ? INK.bg : '#ffffff'}" stroke="${INK.line}"/>`;
    body += text(tblX + 28, y + 20, a, { size: 12.5, weight: 700, fill: INK.rose });
    body += text(tblX + 130, y + 20, b, { size: 12.5, fill: INK.sub });
  });
  bottom = cy + Math.max(code.h, th);
  return { body, bottom };
});

// ---------------------------------------------------------------- 15 项目地图
const projectMap = fig('15-project-map.svg', '六个项目如何串联知识', '每个项目都复用同一套基础能力，只是组合方式不同：通道、时间、噪声、光照与数据。', () => {
  const items = [
    ['01 动态渐变球体', 'UV + mix + uTime', '颜色基础', INK.indigo, GRAD.blue, (x, y) => `<circle cx="${x + 34}" cy="${y + 34}" r="26" fill="url(#gSphere)"/>`],
    ['02 动态波浪平面', '顶点位移 + sin 叠加', '顶点动画', INK.blue, GRAD.blue, (x, y) => `<path d="M${x + 6} ${y + 44} q10 -22 20 0 t20 0 t20 0 t20 0" fill="none" stroke="${INK.blue}" stroke-width="3" stroke-linecap="round"/><path d="M${x + 6} ${y + 24} q10 -16 20 0 t20 0 t20 0 t20 0" fill="none" stroke="${INK.blue}" stroke-width="2" opacity="0.5" stroke-linecap="round"/>`],
    ['03 科技感扫描设备', 'UV 扫描 + Fresnel 边缘光', '特效组合', INK.cyan, GRAD.teal, (x, y) => `<rect x="${x + 12}" y="${y + 8}" width="44" height="52" rx="6" fill="none" stroke="${INK.cyan}" stroke-width="2"/><line x1="${x + 8}" y1="${y + 30}" x2="${x + 60}" y2="${y + 30}" stroke="${INK.cyan}" stroke-width="2.4"/><rect x="${x + 12}" y="${y + 8}" width="44" height="14" fill="${INK.cyan}" opacity="0.25"/>`],
    ['04 程序化星空', 'hash + 距离 + 闪烁', '随机与噪声', INK.teal, GRAD.teal, (x, y) => `<rect x="${x + 6}" y="${y + 8}" width="56" height="52" rx="6" fill="${INK.code}"/>${[[14, 18, 2], [30, 32, 1.5], [44, 20, 2.2], [22, 44, 1.6], [48, 42, 1.8], [36, 50, 1.2]].map(([dx, dy, r]) => `<circle cx="${x + dx}" cy="${y + dy}" r="${r}" fill="#ffffff"/>`).join('')}`],
    ['05 数字孪生流光', 'uniform 数据驱动流光', '工程联动', INK.amber, GRAD.amber, (x, y) => `<rect x="${x + 6}" y="${y + 10}" width="56" height="48" rx="6" fill="#ffffff" stroke="${INK.amber}"/><path d="M${x + 10} ${y + 44} L${x + 26} ${y + 28} L${x + 40} ${y + 36} L${x + 58} ${y + 18}" fill="none" stroke="${INK.amber}" stroke-width="2.6" stroke-linecap="round"/><circle cx="${x + 58}" cy="${y + 18}" r="4" fill="${INK.amber}"/>`],
    ['06 设备全息显示', '透明 + 扫描 + 噪点 + 告警', '综合项目', INK.rose, GRAD.rose, (x, y) => `<rect x="${x + 8}" y="${y + 8}" width="52" height="52" rx="6" fill="${INK.rose}" opacity="0.12" stroke="${INK.rose}"/><circle cx="${x + 34}" cy="${y + 34}" r="16" fill="none" stroke="${INK.rose}" stroke-width="2"/><line x1="${x + 8}" y1="${y + 24}" x2="${x + 60}" y2="${y + 24}" stroke="${INK.rose}" stroke-width="2"/><circle cx="${x + 52}" cy="${y + 14}" r="4" fill="${INK.rose}"/>`],
  ];
  const gap = 22;
  const cw = Math.floor((W - X0 * 2 - gap * 2) / 3);
  const ch = 132;
  let body = '';
  items.forEach(([title, sub, tag, accent, fill, draw], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = X0 + col * (cw + gap);
    const y = TOP + row * (ch + gap);
    body += `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="14" fill="${fill}" stroke="${INK.line2}"/>`;
    body += `<rect x="${x}" y="${y}" width="6" height="${ch}" rx="3" fill="${accent}"/>`;
    body += `<rect x="${x + 20}" y="${y + 22}" width="68" height="68" rx="10" fill="#ffffff" stroke="${INK.line}"/>`;
    body += draw(x + 20, y + 22);
    body += text(x + 104, y + 40, title, { size: 15.5, weight: 750, fill: INK.ink });
    body += text(x + 104, y + 62, sub, { size: 12, fill: INK.sub });
    const c = chip(x + 104, y + 76, tag, { color: accent, size: 11.5, h: 24, padX: 11 });
    body += c.svg;
  });
  const ny = TOP + 2 * ch + gap + 24;
  const n = noteSpec({ w: W - X0 * 2, title: '验收建议', body: '不看教程独立做出任意 3 个，就能把 GLSL 从“看懂”变成“能用”。', tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny);
  bottom = ny + n.h;
  return { body, bottom };
});

// ---------------------------------------------------------------- 16 插值函数
const interpFunctions = fig('16-interp-functions.svg', 'mix / step / smoothstep：无分支的插值工具', '这三个函数能替代绝大多数 if：既写起来短，又不会让 GPU 把两个分支都算一遍。', () => {
  const gap = 24;
  const cw = Math.floor((W - X0 * 2 - gap * 2) / 3);
  const ch = 250;
  const colX = [X0, X0 + cw + gap, X0 + (cw + gap) * 2];
  let body = '';
  const defs = [
    ['mix(a, b, t)', '线性插值', INK.blue, GRAD.blue, (t) => t, 't=0 → a　t=1 → b'],
    ['step(edge, x)', '硬阈值切换', INK.rose, GRAD.rose, (t) => (t >= 0.5 ? 1 : 0), 'x < edge → 0　x ≥ edge → 1'],
    ['smoothstep(e0, e1, x)', '平滑过渡', INK.teal, GRAD.teal, (t) => { const u = clamp((t - 0.2) / 0.6, 0, 1); return u * u * (3 - 2 * u); }, '两端平缓，中间陡峭'],
  ];
  defs.forEach(([name, desc, c, g, fn, note], i) => {
    const x = colX[i];
    body += `<rect x="${x}" y="${TOP}" width="${cw}" height="${ch}" rx="16" fill="${g}" stroke="${INK.line2}"/>`;
    body += text(x + 22, TOP + 34, name, { size: 15.5, weight: 750, fill: INK.ink, cls: 'mono' });
    body += text(x + 22, TOP + 56, desc, { size: 12, fill: c, weight: 700 });
    const px = x + 46;
    const py = TOP + 76;
    const pw = cw - 76;
    const ph = 128;
    body += `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="8" fill="#ffffff" stroke="${INK.line}"/>`;
    body += `<line x1="${px}" y1="${py + ph}" x2="${px + pw}" y2="${py + ph}" stroke="${INK.line2}" stroke-width="1.4"/>`;
    body += `<line x1="${px}" y1="${py}" x2="${px}" y2="${py + ph}" stroke="${INK.line2}" stroke-width="1.4"/>`;
    body += plot(fn, px, py + 8, pw, ph - 16, { color: c, width: 3 });
    body += text(px - 8, py + 12, '1', { size: 11, fill: INK.sub, anchor: 'end' });
    body += text(px - 8, py + ph, '0', { size: 11, fill: INK.sub, anchor: 'end' });
    body += text(px + pw, py + ph + 16, 'x', { size: 11, fill: INK.sub, anchor: 'end' });
    body += text(x + cw / 2, TOP + ch - 18, note, { size: 12, fill: INK.sub, anchor: 'middle' });
  });
  const cy = TOP + ch + 26;
  const half = Math.floor((W - X0 * 2 - 24) / 2);
  const code = codeSpec({ w: half, lines: ['// 硬边', 'float mask = step(0.5, vUv.x);', '', '// 软边（抗锯齿）', 'float soft = smoothstep(0.45, 0.55, vUv.x);'], title: 'interp.glsl', accent: INK.teal });
  body += code.render(X0, cy);
  const tip = panelSpec({ w: half, title: '为什么优先用它们', sub: 'GPU 对分支通常两个分支都会执行一遍；用插值函数表达条件，只算一次且结果连续，还能顺手得到抗锯齿边缘。', accent: INK.amber, fill: GRAD.amber, tag: '性能与质量', titleSize: 16 });
  body += tip.render(X0 + half + 24, cy);
  bottom = cy + Math.max(code.h, tip.h);
  return { body, bottom };
});

export const figuresB = [uvTiling, noiseFbm, sdfSmooth, lighting, postfxChain, debugLoop, projectMap, interpFunctions];
