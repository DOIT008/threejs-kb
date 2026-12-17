// GLSL 教程插图 C：重画 3 张从源 HTML 抽取、但存在布局缺陷的插图。
// 原因：原图存在卡片重叠、文字压方块、网格越出容器等问题，改用度量感知内核重排。
import {
  INK, GRAD, esc, tw, wrap, fitSize, text, lines, chip, edge, panelSpec, codeSpec, noteSpec, shell,
  clamp, lerp, plot, vnoise, fbm, hash1,
} from './glsl-svg-kit.mjs';

const TOP = 118;
const X0 = 44;
const W = 1000;
let bottom = 0;
const fig = (name, title, sub, build) => ({ name, title, sub, build });

// ---------------------------------------------------------------- CPU vs GPU
const cpuGpu = fig('fig-ch1-1.svg', 'CPU 串行调度 vs GPU 海量并行', 'CPU 一次专心做一件事；GPU 把同一个运算同时铺到成千上万个数据上 —— 这正是着色器的工作方式。', () => {
  const gap = 26;
  const lw = Math.floor((W - X0 * 2 - gap) * 0.42);
  const rw = W - X0 * 2 - gap - lw;
  const lx = X0;
  const rx = X0 + lw + gap;
  const ch = 268;
  let body = '';
  // 左：CPU 顺序
  body += `<rect x="${lx}" y="${TOP}" width="${lw}" height="${ch}" rx="16" fill="${GRAD.amber}" stroke="${INK.amber}"/>`;
  body += text(lx + 24, TOP + 36, 'CPU · 广角', { size: 18, weight: 800, fill: INK.ink });
  body += text(lx + 24, TOP + 58, '少量核心，逻辑复杂、分支多', { size: 12.5, fill: INK.sub });
  const tasks = ['读配置', '算矩阵', '处理碰撞', '写日志', '提交绘制'];
  const tw2 = Math.floor((lw - 48 - 4 * 12) / 5);
  let ty = TOP + 82;
  tasks.forEach((t, i) => {
    const x = lx + 24 + i * (tw2 + 12);
    body += `<rect x="${x}" y="${ty}" width="${tw2}" height="44" rx="10" fill="#ffffff" stroke="${INK.amber}" stroke-width="1.5"/>`;
    body += text(x + tw2 / 2, ty + 27, t, { size: 12, weight: 700, fill: INK.amber, anchor: 'middle' });
    if (i < tasks.length - 1) body += edge(x + tw2 + 2, ty + 22, x + tw2 + 10, ty + 22, { color: INK.amber, marker: 'arrowAmber' });
  });
  body += text(lx + 24, ty + 74, '同一时刻只有一个任务在算', { size: 12.5, fill: INK.sub });
  body += `<rect x="${lx + 24}" y="${ty + 88}" width="${lw - 48}" height="46" rx="10" fill="#ffffff" stroke="${INK.line2}"/>`;
  body += text(lx + 40, ty + 116, '优势：分支、循环、随机访问都拿手', { size: 12.5, fill: INK.ink });
  // 右：GPU 并行
  body += `<rect x="${rx}" y="${TOP}" width="${rw}" height="${ch}" rx="16" fill="${GRAD.blue}" stroke="#93c5fd"/>`;
  body += text(rx + 24, TOP + 36, 'GPU · 窄而深', { size: 18, weight: 800, fill: INK.ink });
  body += text(rx + 24, TOP + 58, '海量核心，同一个运算同时铺开', { size: 12.5, fill: INK.sub });
  const cols = 16;
  const rows = 5;
  const cell = Math.floor((rw - 48) / cols);
  const gx = rx + 24 + Math.floor((rw - 48 - cols * cell) / 2);
  const gy = TOP + 78;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const on = (r * 7 + c * 3) % 5 !== 0;
      body += `<rect x="${gx + c * cell}" y="${gy + r * cell}" width="${cell - 3}" height="${cell - 3}" rx="4" fill="${on ? INK.blue : '#dbeafe'}" opacity="${on ? 0.85 : 1}"/>`;
    }
  }
  body += text(gx + (cols * cell) / 2, gy + rows * cell + 22, '每个小格 = 一个顶点或一个片元，同一时刻一起算', { size: 12.5, fill: INK.sub, anchor: 'middle' });
  body += `<rect x="${rx + 24}" y="${gy + rows * cell + 36}" width="${rw - 48}" height="46" rx="10" fill="#ffffff" stroke="${INK.line2}"/>`;
  body += text(rx + 40, gy + rows * cell + 64, '短板：不擅长复杂分支与随机访问', { size: 12.5, fill: INK.ink });
  // 底部
  const ny = TOP + ch + 24;
  const n = noteSpec({ w: W - X0 * 2, title: '结论', body: 'shader 里尽量让每个像素做同样的运算（SIMD）；数据是海量的，逻辑是重复的 —— 这就是 GPU 的甜区。', tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny);
  bottom = ny + n.h;
  return { body, bottom };
});

// ---------------------------------------------------------------- 渲染管线
const pipeline = fig('fig-ch12-1.svg', 'GPU 渲染管线：从顶点到屏幕像素', '顶点数据先变成三角形，再被光栅化成片元，最后通过深度测试写入帧缓冲 —— 着色器只管其中两步。', () => {
  let body = '';
  const stages = [
    ['顶点数据', 'position / uv / normal', INK.sub],
    ['顶点着色器', '算出 gl_Position', INK.indigo],
    ['图元装配', '连成三角形', INK.blue],
    ['光栅化', '切出片元', INK.cyan],
    ['片元着色器', '算出 gl_FragColor', INK.teal],
    ['深度测试 / 混合', '决定留不留下', INK.violet],
    ['屏幕', '帧缓冲', INK.amber],
  ];
  const gap = 12;
  const n = stages.length;
  const sw = Math.floor((W - X0 * 2 - gap * (n - 1)) / n);
  const sh = 76;
  stages.forEach(([name, desc, c], i) => {
    const x = X0 + i * (sw + gap);
    const isShader = i === 1 || i === 4;
    body += `<rect x="${x}" y="${TOP}" width="${sw}" height="${sh}" rx="12" fill="${isShader ? INK.code : '#ffffff'}" stroke="${c}" stroke-width="${isShader ? 2 : 1.3}"/>`;
    body += text(x + sw / 2, TOP + 32, name, { size: 13, weight: 750, fill: isShader ? '#f8fafc' : INK.ink, anchor: 'middle' });
    body += text(x + sw / 2, TOP + 54, desc, { size: 10.5, fill: isShader ? '#94a3b8' : INK.sub, anchor: 'middle' });
    if (i < n - 1) body += edge(x + sw + 2, TOP + sh / 2, x + sw + gap - 2, TOP + sh / 2, { color: INK.sub, weight: 1.5 });
  });
  body += text(X0, TOP - 10, '着色器只参与两步（深色），其余由 GPU 固定流程完成', { size: 12.5, fill: INK.sub });
  // 下方：三段示意
  const cy = TOP + sh + 28;
  const ch = 196;
  const cw = Math.floor((W - X0 * 2 - 24 * 2) / 3);
  const cxs = [X0, X0 + cw + 24, X0 + (cw + 24) * 2];
  const heads = [['① 一个三角形', '3 个顶点', INK.blue], ['② 光栅化后的片元', '覆盖到的格子', INK.cyan], ['③ 最终像素', '通过深度测试的留下', INK.teal]];
  heads.forEach(([t, d, c], i) => {
    body += `<rect x="${cxs[i]}" y="${cy}" width="${cw}" height="${ch}" rx="14" fill="#ffffff" stroke="${INK.line}"/>`;
    body += text(cxs[i] + 20, cy + 30, t, { size: 14.5, weight: 750, fill: INK.ink });
    body += text(cxs[i] + 20, cy + 50, d, { size: 11.5, fill: c, weight: 700 });
  });
  // ① 三角形
  {
    const x = cxs[0];
    const ox = x + 30;
    const oy = cy + ch - 26;
    const P = [[ox, oy], [ox + cw / 2 - 30, cy + 72], [ox + cw - 60, oy]];
    body += `<polygon points="${P.map((p) => p.join(',')).join(' ')}" fill="${GRAD.blue}" stroke="${INK.blue}" stroke-width="2"/>`;
    P.forEach(([px, py], i) => {
      body += `<circle cx="${px}" cy="${py}" r="5.5" fill="#ffffff" stroke="${INK.blue}" stroke-width="2"/>`;
    });
  }
  // ② 片元网格（三角形覆盖）
  {
    const x = cxs[1];
    const cell = 15;
    const cols = Math.floor((cw - 48) / cell);
    const rows = Math.floor((ch - 96) / cell);
    const gx = x + 24 + Math.floor((cw - 48 - cols * cell) / 2);
    const gy = cy + 64;
    const tri = [[0, 1], [0.5, 0], [1, 1]];
    const inside = (u, v) => {
      const [a, b, c] = tri;
      const d = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
      const p = [u, v];
      const d1 = d(p, a, b);
      const d2 = d(p, b, c);
      const d3 = d(p, c, a);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    };
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const hit = inside((c + 0.5) / cols, (r + 0.5) / rows);
        body += `<rect x="${gx + c * cell}" y="${gy + r * cell}" width="${cell - 2}" height="${cell - 2}" rx="3" fill="${hit ? '#bfdbfe' : '#f1f5f9'}" stroke="${hit ? INK.blue : INK.line}"/>`;
      }
    }
  }
  // ③ 像素
  {
    const x = cxs[2];
    const cell = 15;
    const cols = Math.floor((cw - 48) / cell);
    const rows = Math.floor((ch - 96) / cell);
    const gx = x + 24 + Math.floor((cw - 48 - cols * cell) / 2);
    const gy = cy + 64;
    const tri = [[0, 1], [0.5, 0], [1, 1]];
    const inside = (u, v) => {
      const [a, b, c] = tri;
      const d = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
      const p = [u, v];
      const d1 = d(p, a, b);
      const d2 = d(p, b, c);
      const d3 = d(p, c, a);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    };
    const dropped = new Set(['2,3', '3,7', '4,2', '5,8', '6,4']);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const hit = inside((c + 0.5) / cols, (r + 0.5) / rows);
        const gone = dropped.has(`${r},${c}`);
        body += `<rect x="${gx + c * cell}" y="${gy + r * cell}" width="${cell - 2}" height="${cell - 2}" rx="3" fill="${gone ? '#f1f5f9' : hit ? '#99f6e4' : '#f8fafc'}" stroke="${gone ? INK.line : hit ? INK.teal : INK.line}"/>`;
      }
    }
  }
  body += edge(cxs[0] + cw + 3, cy + ch / 2 + 10, cxs[1] - 3, cy + ch / 2 + 10, { color: INK.sub, weight: 1.5 });
  body += edge(cxs[1] + cw + 3, cy + ch / 2 + 10, cxs[2] - 3, cy + ch / 2 + 10, { color: INK.sub, weight: 1.5 });
  const ny = cy + ch + 22;
  const n2 = noteSpec({ w: W - X0 * 2, title: '记住这条链', body: '你写的 GLSL 只占“顶点着色器”和“片元着色器”两步；其余环节 GPU 已经写死，但它们决定了你写的代码能看到什么数据。', tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n2.render(X0, ny);
  bottom = ny + n2.h;
  return { body, bottom };
});

// ---------------------------------------------------------------- 数据通道
const dataChannels = fig('fig-ch15-1.svg', 'Attribute / Uniform / Varying 的数据通道', 'Attribute 逐顶点进入顶点着色器；Uniform 全局共享、两端可读；Varying 由顶点写出、插值后传给片元。', () => {
  let body = '';
  const jsW = 210;
  const shW = 250;
  const tipW = W - X0 * 2 - jsW - shW - 28 * 2;
  const jx = X0;
  const sx = jx + jsW + 28;
  const tx = sx + shW + 28;
  // 左：JS 侧
  const js = codeSpec({ w: jsW, lines: ['geometry.setAttribute(', '  "position", ...)', 'material.uniforms', '  .uTime.value = t'], title: 'your.js', accent: INK.blue, size: 11.5, lh: 19, pad: 14, headH: 28 });
  body += js.render(jx, TOP + 8);
  body += text(jx, TOP - 6, 'CPU 侧（JavaScript）', { size: 12.5, weight: 700, fill: INK.sub });
  // 中：两个着色器
  const shH = 104;
  const vY = TOP + 8;
  const fY = vY + shH + 62;
  body += text(sx, TOP - 6, 'GPU 侧（着色器）', { size: 12.5, weight: 700, fill: INK.sub });
  body += `<rect x="${sx}" y="${vY}" width="${shW}" height="${shH}" rx="14" fill="${GRAD.blue}" stroke="${INK.indigo}" stroke-width="1.8"/>`;
  body += text(sx + shW / 2, vY + 40, 'Vertex Shader', { size: 16, weight: 800, fill: INK.ink, anchor: 'middle' });
  body += text(sx + shW / 2, vY + 62, 'attribute 只在这里读', { size: 11.5, fill: INK.indigo, anchor: 'middle', weight: 700 });
  body += text(sx + shW / 2, vY + 82, '输出 gl_Position 与 varying', { size: 11.5, fill: INK.sub, anchor: 'middle' });
  body += `<rect x="${sx}" y="${fY}" width="${shW}" height="${shH}" rx="14" fill="${GRAD.rose}" stroke="${INK.rose}" stroke-width="1.8"/>`;
  body += text(sx + shW / 2, fY + 40, 'Fragment Shader', { size: 16, weight: 800, fill: INK.ink, anchor: 'middle' });
  body += text(sx + shW / 2, fY + 62, 'attribute 读不到', { size: 11.5, fill: INK.rose, anchor: 'middle', weight: 700 });
  body += text(sx + shW / 2, fY + 82, '输出 gl_FragColor', { size: 11.5, fill: INK.sub, anchor: 'middle' });
  // 三条通道
  const aY = vY + 26;
  body += edge(jx + js.w + 4, aY, sx - 4, aY, { color: INK.indigo, marker: 'arrowBlue', weight: 2 });
  body += text((jx + js.w + sx) / 2, aY - 10, 'attribute', { size: 12.5, weight: 750, fill: INK.indigo, anchor: 'middle' });
  const uY = vY + shH + 30;
  body += `<path d="M${jx + js.w + 4} ${uY} L${sx - 24} ${uY} L${sx - 24} ${fY + shH / 2} L${sx - 4} ${fY + shH / 2}" fill="none" stroke="${INK.amber}" stroke-width="2" marker-end="url(#arrowAmber)"/>`;
  body += text(jx + js.w + 12, uY - 10, 'uniform', { size: 12.5, weight: 750, fill: INK.amber });
  const vY2 = vY + shH + 6;
  body += edge(sx + shW / 2, vY2, sx + shW / 2, fY - 4, { color: INK.violet, marker: 'arrowViolet', weight: 2.4 });
  body += text(sx + shW / 2 + 12, vY2 + 26, 'varying', { size: 12.5, weight: 750, fill: INK.violet });
  body += text(sx + shW / 2 + 12, vY2 + 44, '插值', { size: 11.5, fill: INK.sub });
  // 右：记忆要点
  body += `<rect x="${tx}" y="${vY}" width="${tipW}" height="${fY + shH - vY}" rx="14" fill="#ffffff" stroke="${INK.line}"/>`;
  body += text(tx + 22, vY + 32, '记忆要点', { size: 15.5, weight: 750, fill: INK.ink });
  const tips = [
    ['Attribute', '每个顶点一份，仅 Vertex 读', INK.indigo],
    ['Uniform', '全局一份，JS 同名赋值', INK.amber],
    ['Varying', '两端同类型，顶点必须赋值', INK.violet],
    ['插值结果', '片元拿到的是平滑过渡值', INK.teal],
  ];
  tips.forEach(([a, b, c], i) => {
    const y = vY + 58 + i * 44;
    body += `<circle cx="${tx + 30}" cy="${y}" r="4" fill="${c}"/>`;
    body += text(tx + 44, y + 4, a, { size: 13, weight: 750, fill: c });
    body += text(tx + 44, y + 22, b, { size: 11.5, fill: INK.sub });
  });
  const ny = fY + shH + 24;
  const n = noteSpec({ w: W - X0 * 2, title: '数据流向一句话', body: 'CPU 把 attribute / uniform 交给 GPU，varying 在两个着色器之间插值 —— 就这三条路，没有第四条。', tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny);
  bottom = ny + n.h;
  return { body, bottom };
});

export const figuresC = [cpuGpu, pipeline, dataChannels];
