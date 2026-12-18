// GLSL 教程插图 E：进阶专题配图（PBR 三项 / IBL 三份数据 / 后处理链 / WebGL vs WebGPU）。
import {
  INK, GRAD, esc, tw, wrap, text, lines, chip, edge, panelSpec, codeSpec, noteSpec, shell,
  clamp, plot,
} from './glsl-svg-kit.mjs';

const TOP = 118;
const X0 = 44;
const W = 1000;
let bottom = 0;
const fig = (name, title, sub, build) => ({ name, title, sub, build });

// ---------------------------------------------------------------- PBR 三大项
const pbrTerms = fig('17-pbr-three-terms.svg', 'Cook-Torrance 高光的三大项',
  '镜面反射 = 法线分布 D × 几何遮蔽 G × 菲涅尔 F，分母是归一化因子。三项各管一件事，缺一不可。', () => {
  const gap = 20;
  const cw = Math.floor((W - X0 * 2 - gap * 2) / 3);
  const ch = 214;
  const items = [
    { t: 'D · 法线分布', sub: '微面元朝向统计', color: INK.blue, grad: GRAD.blue,
      lines: ['rough 小 → 窄而尖', 'rough 大 → 宽而平', 'GGX 最常用'],
      fn: (u) => { const a = 0.28; const a2 = a * a; const n = 1 - u; const d = n * n * (a2 - 1) + 1; const peak = 1 / (Math.PI * a2); return clamp((a2 / (Math.PI * d * d)) / peak, 0, 1); } },
    { t: 'G · 几何遮蔽', sub: '微面互相遮挡', color: INK.teal, grad: GRAD.teal,
      lines: ['凹凸表面自遮挡', '边缘能量损失', 'Smith 近似'],
      fn: (u) => clamp(u * 1.15, 0, 1) },
    { t: 'F · 菲涅尔', sub: '掠射角反射增强', color: INK.violet, grad: GRAD.violet,
      lines: ['正对 → F0（约 0.04）', '掠射 → 接近 1', 'Schlick 近似'],
      fn: (u) => { const c = u; return clamp(0.04 + 0.96 * Math.pow(c, 5), 0, 1); } },
  ];
  let body = '';
  items.forEach((it, i) => {
    const x = X0 + i * (cw + gap);
    body += `<rect x="${x}" y="${TOP}" width="${cw}" height="${ch}" rx="14" fill="#ffffff" stroke="${INK.line}"/>`;
    body += `<rect x="${x}" y="${TOP}" width="${cw}" height="6" rx="3" fill="${it.color}"/>`;
    body += text(x + 18, TOP + 34, it.t, { size: 15.5, weight: 750, fill: INK.ink });
    body += text(x + 18, TOP + 56, it.sub, { size: 12, fill: INK.sub });
    const gx = x + 18, gy = TOP + 74, gw = cw - 36, gh = 56;
    body += `<rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" rx="8" fill="${INK.bg}" stroke="${INK.line}"/>`;
    body += plot(it.fn, gx + 4, gy + 4, gw - 8, gh - 10, { color: it.color, width: 2.2, step: 3 });
    it.lines.forEach((l, k) => { body += text(x + 18, TOP + 152 + k * 20, l, { size: 12, fill: INK.sub }); });
  });
  const fy = TOP + ch + 24;
  const formula = codeSpec({ w: W - X0 * 2, lines: [
    'specular = D(NoH, rough) * G(NoV, NoL) * F(VoH, F0) / (4 * NoL * NoV)',
    'diffuse  = kd * albedo / PI     其中 kd = 1 - F',
  ], title: '反射方程（简化）', accent: INK.indigo, size: 13 });
  body += formula.render(X0, fy);
  const ny = fy + formula.h + 20;
  const n = noteSpec({ w: W - X0 * 2, title: '关键', body: 'roughness 只在 D 和 G 里起作用：越大，高光越散越暗。F0 非金属固定约 0.04，金属用自身颜色。', tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny);
  bottom = ny + n.h;
  return { body, bottom };
});

// ---------------------------------------------------------------- IBL 三份数据
const ibl = fig('18-ibl-three-inputs.svg', 'IBL：一张环境图，拆成三份用',
  '漫反射辐照度、镜面预过滤、BRDF 查找表各解决 PBR 方程的一部分，合起来让金属真正反射世界。', () => {
  const gap = 20;
  const cw = Math.floor((W - X0 * 2 - gap * 2) / 3);
  const ch = 208;
  const items = [
    { t: '漫反射辐照度', tag: 'Irradiance', color: INK.amber, grad: GRAD.amber,
      lines: ['环境图极力模糊', '→ 平均环境色', '供漫反射项采样'] },
    { t: '镜面预过滤', tag: 'Prefiltered', color: INK.blue, grad: GRAD.blue,
      lines: ['按粗糙度生成 mip', '越粗糙越糊', '供 D×G 项采样'] },
    { t: 'BRDF 查找表', tag: 'LUT', color: INK.violet, grad: GRAD.violet,
      lines: ['2D 纹理预积分', '存 F×G 权重', '供镜面项采样'] },
  ];
  let body = '';
  items.forEach((it, i) => {
    const x = X0 + i * (cw + gap);
    body += `<rect x="${x}" y="${TOP}" width="${cw}" height="${ch}" rx="14" fill="${it.grad}" stroke="${INK.line}"/>`;
    body += text(x + 18, TOP + 32, `${i + 1}`, { size: 26, weight: 800, fill: it.color });
    body += text(x + 46, TOP + 30, it.t, { size: 15.5, weight: 750, fill: INK.ink });
    const c = chip(x + 18, TOP + 50, it.tag, { color: it.color, size: 11, h: 22, padX: 10, fill: '#fff' });
    body += c.svg;
    it.lines.forEach((l, k) => { body += text(x + 18, TOP + 108 + k * 24, l, { size: 12.5, fill: INK.sub }); });
  });
  const py = TOP + ch + 26;
  body += text(X0, py, 'Three.js 里：scene.environment 一张图 → PMREMGenerator 自动备好这三份 → MeshStandardMaterial 按 roughness 采样', { size: 13, fill: INK.ink });
  const ny = py + 26;
  const n = noteSpec({ w: W - X0 * 2, title: '别混淆', body: 'scene.background 只画看得见的背景像素；scene.environment 才参与光照计算。设了背景不等于有了 IBL。', tone: 'amber', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny);
  bottom = ny + n.h;
  return { body, bottom };
});

// ---------------------------------------------------------------- 后处理链
const postfx = fig('19-postfx-pipeline.svg', '后处理链：一帧画面的二次加工',
  '先把场景渲染到 RenderTarget，再用全屏 Shader 一关关加工，OutputPass 收尾。顺序错了效果就没了。', () => {
  const steps = [
    { t: 'RenderPass', s: '场景 → 离屏纹理', c: INK.blue },
    { t: 'BloomPass', s: '提取亮部 + 模糊', c: INK.amber },
    { t: '自定义 Pass', s: '调色 / 暗角等', c: INK.violet },
    { t: 'OutputPass', s: '色调映射 + sRGB', c: INK.teal },
  ];
  const gap = 54;
  const cw = Math.floor((W - X0 * 2 - gap * 3) / 4);
  const ch = 104;
  let body = '';
  steps.forEach((st, i) => {
    const x = X0 + i * (cw + gap);
    body += `<rect x="${x}" y="${TOP}" width="${cw}" height="${ch}" rx="12" fill="#ffffff" stroke="${st.c}" stroke-width="1.4"/>`;
    body += text(x + cw / 2, TOP + 36, st.t, { size: 13.5, weight: 750, fill: st.c, anchor: 'middle' });
    body += text(x + cw / 2, TOP + 62, st.s, { size: 11.5, fill: INK.sub, anchor: 'middle' });
    if (i < steps.length - 1) {
      body += edge(x + cw + 4, TOP + ch / 2, x + cw + gap - 6, TOP + ch / 2, { color: INK.mute, weight: 2 });
    }
  });
  const sy = TOP + ch + 28;
  const code = codeSpec({ w: Math.floor((W - X0 * 2 - 20) / 2), lines: [
    'const rt = new WebGLRenderTarget(w, h, {',
    '  type: THREE.HalfFloatType  // 保留 > 1.0 的亮度',
    '});',
    'renderer.setRenderTarget(rt);',
    'renderer.render(scene, camera);',
    'renderer.setRenderTarget(null);',
  ], title: '底层：手写 RenderTarget', accent: INK.blue, size: 12 });
  const code2 = codeSpec({ w: Math.floor((W - X0 * 2 - 20) / 2), lines: [
    'const composer = new EffectComposer(renderer);',
    'composer.addPass(new RenderPass(scene, camera));',
    'composer.addPass(new UnrealBloomPass(...));',
    'composer.addPass(new OutputPass());  // 必须最后',
    'renderer.setAnimationLoop(() => composer.render());',
  ], title: '工程：用 EffectComposer', accent: INK.teal, size: 12 });
  body += code.render(X0, sy);
  body += code2.render(X0 + code.w + 20, sy);
  const ny = sy + Math.max(code.h, code2.h) + 20;
  const n = noteSpec({ w: W - X0 * 2, title: '最常见的坑', body: 'OutputPass 必须放最后。放前面会把超过 1.0 的亮度提前压回 0~1，Bloom 就提取不到亮部。', tone: 'rose', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny);
  bottom = ny + n.h;
  return { body, bottom };
});

// ---------------------------------------------------------------- WebGL vs WebGPU
const wgpu = fig('20-webgl-vs-webgpu.svg', 'WebGL / GLSL 与 WebGPU / WGSL 对照',
  '概念不变，语法外壳与绑定方式变了。学透 GLSL 再转 WGSL 通常一两天就能上手。', () => {
  const half = Math.floor((W - X0 * 2 - 24) / 2);
  const ch = 226;
  let body = '';
  const cols = [
    { x: X0, t: 'WebGL · GLSL', c: INK.blue, g: GRAD.blue, rows: [
      ['顶点输入', 'attribute vec3 position'],
      ['阶段传递', 'varying vec2 vUv'],
      ['内置坐标', 'gl_Position'],
      ['片元输出', 'gl_FragColor'],
      ['纹理采样', 'texture2D(tex, uv)'],
    ] },
    { x: X0 + half + 24, t: 'WebGPU · WGSL', c: INK.violet, g: GRAD.violet, rows: [
      ['顶点输入', '@location(0) position: vec3f'],
      ['阶段传递', '@location(0) vUv: vec2f'],
      ['内置坐标', '@builtin(position)'],
      ['片元输出', '@location(0) vec4f'],
      ['纹理采样', 'textureSample(tex, s, uv)'],
    ] },
  ];
  cols.forEach((col) => {
    body += `<rect x="${col.x}" y="${TOP}" width="${half}" height="${ch}" rx="14" fill="${col.g}" stroke="${INK.line}"/>`;
    body += text(col.x + 18, TOP + 32, col.t, { size: 16, weight: 750, fill: col.c });
    col.rows.forEach((r, i) => {
      const y = TOP + 54 + i * 34;
      body += text(col.x + 18, y, r[0], { size: 12, fill: INK.sub });
      body += text(col.x + 96, y, r[1], { size: 12, weight: 700, fill: col.c, cls: 'mono' });
    });
  });
  const ny = TOP + ch + 24;
  const gains = [
    ['Compute Shader', '真正的 GPU 并行计算阶段'],
    ['显式管线', '状态预创建，驱动开销更低'],
    ['Bind Group', '资源显式绑定，更易调试'],
  ];
  const gw = Math.floor((W - X0 * 2 - 20 * 2) / 3);
  gains.forEach((g, i) => {
    const x = X0 + i * (gw + 20);
    body += `<rect x="${x}" y="${ny}" width="${gw}" height="82" rx="12" fill="#ffffff" stroke="${INK.line}"/>`;
    body += `<rect x="${x}" y="${ny}" width="6" height="82" rx="3" fill="${INK.teal}"/>`;
    body += text(x + 18, ny + 30, g[0], { size: 14, weight: 750, fill: INK.ink });
    body += text(x + 18, ny + 56, g[1], { size: 11.5, fill: INK.sub });
  });
  const ny2 = ny + 82 + 20;
  const n = noteSpec({ w: W - X0 * 2, title: '选型', body: '入门与兼容性优先选 WebGL + GLSL；大量 GPU 计算或性能上限考虑 WebGPU。Three.js 的 TSL 可写一次编译到两种后端。', tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny2);
  bottom = ny2 + n.h;
  return { body, bottom };
});

export const figuresE = [pbrTerms, ibl, postfx, wgpu];
