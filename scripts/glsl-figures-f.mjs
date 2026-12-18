// GLSL 教程插图 F：工程化（从文件到 GPU 的链路 / 插件选择 / Vite+Vue 六大坑）。
import {
  INK, GRAD, text, chip, edge, noteSpec, shell, wrap,
} from './glsl-svg-kit.mjs';

const TOP = 118;
const X0 = 44;
const W = 1000;
let bottom = 0;
const fig = (name, title, sub, build) => ({ name, title, sub, build });

// ---------------------------------------------------------------- 工程化链路 + 高频坑
const toolchain = fig('21-vite-glsl-toolchain.svg', '工程化链路：从 .glsl 文件到屏幕',
  '源文件经 Vite 插件内联、由 Vue 组件 import 成字符串，最后交给 WebGL 编译。每一步下方标出高频坑。', () => {
  const gap = 18;
  const cw = Math.floor((W - X0 * 2 - gap * 3) / 4);
  const ch = 96;
  const steps = [
    { t: '源文件', sub: '*.glsl 片段拆分', color: INK.blue,
      bad: '重名 chunk 冲突', why: '#include 两次 → 函数重复定义；开 removeDuplicatedImports' },
    { t: 'Vite 插件', sub: 'include 内联', color: INK.indigo,
      bad: '必须 ESM 模式', why: 'package.json 加 type:module，配置用 vite.config.mjs' },
    { t: 'Vue 组件', sub: 'import 成字符串', color: INK.teal,
      bad: 'onMounted 建渲染器', why: '顶层 new WebGLRenderer 在 SSR / 构建期会报错' },
    { t: 'WebGL', sub: '编译运行', color: INK.violet,
      bad: 'SSR 不渲染 WebGL', why: 'VitePress / Nuxt 构建期 Node 没有 GL 上下文' },
  ];
  let body = '';
  steps.forEach((s, i) => {
    const x = X0 + i * (cw + gap);
    body += `<rect x="${x}" y="${TOP}" width="${cw}" height="${ch}" rx="12" fill="#ffffff" stroke="${INK.line}"/>`;
    body += `<rect x="${x}" y="${TOP}" width="${cw}" height="6" rx="3" fill="${s.color}"/>`;
    body += text(x + 16, TOP + 36, s.t, { size: 15, weight: 750, fill: INK.ink });
    body += text(x + 16, TOP + 60, s.sub, { size: 12, fill: INK.sub });
    body += text(x + 16, TOP + 82, `STEP ${i + 1}`, { size: 11, fill: s.color, weight: 700 });
    if (i < 3) body += edge(x + cw + 2, TOP + ch / 2, x + cw + gap - 2, TOP + ch / 2, { color: INK.mute, weight: 1.6 });
    const by = TOP + ch + 18;
    body += `<rect x="${x}" y="${by}" width="${cw}" height="64" rx="10" fill="${GRAD.amber}" stroke="${INK.amber}" stroke-width="0.8"/>`;
    body += text(x + 14, by + 22, '坑 · ' + s.bad, { size: 12.5, weight: 750, fill: '#92400e' });
    wrap(s.why, 11, cw - 28, 400, 2).forEach((l, k) => {
      body += text(x + 14, by + 40 + k * 15, l, { size: 11, fill: '#92400e' });
    });
  });
  bottom = TOP + ch + 18 + 64;
  return { body, bottom };
});

// ---------------------------------------------------------------- 两个插件怎么选
const pluginChoice = fig('22-glsl-plugin-choice.svg', '两个插件怎么选',
  'vite-plugin-glsl 是默认选择；只有重度复用 npm 上的 glsl-* 模块时才值得引入 glslify。', () => {
  const gap = 24;
  const cw = Math.floor((W - X0 * 2 - gap) / 2);
  const ch = 246;
  const cols = [
    { name: 'vite-plugin-glsl', tag: '首选', color: INK.blue, lines: [
      '版本 1.6.4 · 维护活跃',
      "import frag from './a.frag';",
      '#include 递归内联 · 自动去重',
      '支持 GLSL / WGSL / Slang',
      'minify · HMR · TS 类型齐全',
      '适合：Three.js、独立 shader 文件',
    ] },
    { name: 'vite-plugin-glslify', tag: '按需', color: INK.amber, lines: [
      '版本 2.3.0 · 更新低频',
      '模板字符串 glsl 内写 #pragma glslify',
      "require('glsl-noise') 复用模块",
      '只认 GLSL，模板字符串也编译',
      '依赖 glslify 生态与 transform',
      '适合：重度复用社区 glsl-* 包',
    ] },
  ];
  let body = '';
  cols.forEach((c, i) => {
    const x = X0 + i * (cw + gap);
    body += `<rect x="${x}" y="${TOP}" width="${cw}" height="${ch}" rx="14" fill="#ffffff" stroke="${i === 0 ? c.color : INK.line}" stroke-width="${i === 0 ? 1.4 : 1}"/>`;
    body += `<rect x="${x}" y="${TOP}" width="${cw}" height="6" rx="3" fill="${c.color}"/>`;
    body += text(x + 18, TOP + 38, c.name, { size: 16, weight: 750, fill: INK.ink });
    body += chip(x + cw - 78, TOP + 18, c.tag, { color: c.color, size: 11, h: 24 }).svg;
    c.lines.forEach((l, k) => {
      body += text(x + 18, TOP + 72 + k * 25, l, { size: 13, fill: k === 0 ? INK.sub : INK.ink });
    });
  });
  const ny = TOP + ch + 20;
  const n = noteSpec({ w: W - X0 * 2, title: '别同时装两个',
    body: '它们都会拦截 .glsl 文件，同时启用容易互相打架。二选一：默认 vite-plugin-glsl，需要 npm shader 模块生态才上 glslify。',
    tone: 'white', pad: 18, titleSize: 14.5, bodySize: 12.5 });
  body += n.render(X0, ny);
  bottom = ny + n.h;
  return { body, bottom };
});

// ---------------------------------------------------------------- Vite + Vue 六大坑
const vuePitfalls = fig('23-vue-shader-pitfalls.svg', 'Vite + Vue 的六个高频坑',
  '按出问题的时间点排列：配置期两个、编码期两个、运行与部署期两个。', () => {
  const gapX = 20;
  const gapY = 14;
  const cw = Math.floor((W - X0 * 2 - gapX) / 2);
  const ch = 88;
  const items = [
    { t: '1. TS 类型声明', c: INK.blue,
      d: 'tsconfig.json 的 types 加 "vite-plugin-glsl/ext"，否则 import .frag 报 TS2307' },
    { t: '2. 必须 ESM', c: INK.blue,
      d: 'vite-plugin-glsl 是纯 ESM：package.json 加 type:module，配置用 vite.config.mjs' },
    { t: '3. 响应式陷阱', c: INK.teal,
      d: 'Three.js 对象别放进 ref/reactive，用 shallowRef 或直接普通变量' },
    { t: '4. Uniform 更新', c: INK.teal,
      d: '只改 material.uniforms.uTime.value，别整体替换 uniforms 对象' },
    { t: '5. 资源释放', c: INK.violet,
      d: 'onBeforeUnmount 里 cancelAnimationFrame + geometry/material/renderer.dispose()' },
    { t: '6. 子路径部署', c: INK.violet,
      d: '资源按 base 回退相对层级，别写死绝对路径（GitHub Pages 子路径会 404）' },
  ];
  let body = '';
  items.forEach((it, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = X0 + col * (cw + gapX);
    const y = TOP + row * (ch + gapY);
    body += `<rect x="${x}" y="${y}" width="${cw}" height="${ch}" rx="12" fill="#ffffff" stroke="${INK.line}"/>`;
    body += `<rect x="${x}" y="${y}" width="6" height="${ch}" rx="3" fill="${it.c}"/>`;
    body += text(x + 20, y + 30, it.t, { size: 14, weight: 750, fill: INK.ink });
    wrap(it.d, 11.5, cw - 40, 400, 2).forEach((l, k) => {
      body += text(x + 20, y + 52 + k * 17, l, { size: 11.5, fill: INK.sub });
    });
  });
  bottom = TOP + 3 * ch + 2 * gapY;
  return { body, bottom };
});

export const figuresF = [toolchain, pluginChoice, vuePitfalls];
