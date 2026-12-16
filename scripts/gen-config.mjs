import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const docs = 'docs';
const scriptDir = path.dirname(fileURLToPath(import.meta.url));

// 侧边栏按「学习阶段」组织：6 个顶层阶段，从入门到查阅循序渐进。
// 每个阶段内是折叠的原目录子分组；「学习主线」是跨目录手工精选的 15 站，单独固定。
// 新增目录时：把它加入下面某个阶段的 groups，再跑本脚本即可。
const STAGES = [
  {
    title: '学习主线', collapsed: false, flat: true,
    links: [
      ['01 · 第一个 3D 场景', '/01-基础入门/03 · 第一个 3D 场景'],
      ['02 · 场景、相机、渲染器详解', '/01-基础入门/04 · 三件套详解'],
      ['03 · 几何体与材质：万物皆网格', '/02-核心概念/05 · 几何体与材质'],
      ['04 · 坐标、旋转、缩放', '/02-核心概念/06 · 坐标与变换'],
      ['05 · 光照与阴影', '/02-核心概念/07 · 光照与阴影'],
      ['06 · 动画循环', '/03-动画与交互/08 · 动画循环（r187 新写法）'],
      ['07 · 鼠标交互：射线拾取 Raycaster', '/03-动画与交互/10 · 鼠标交互与射线拾取'],
      ['08 · 纹理贴图：让物体有细节', '/04-进阶特性/11 · 纹理贴图'],
      ['09 · 加载外部模型', '/04-进阶特性/12 · 加载外部模型'],
      ['10 · 后期处理：给画面加滤镜', '/04-进阶特性/13 · 后期处理'],
      ['11 · 着色器 Shader：从「会用」到「会创造」', '/04-进阶特性/14 · 着色器入门'],
      ['12 · 内存管理与泄漏排查', '/09-生产级专题/01 · 内存管理与泄漏排查'],
      ['13 · glTF 优化管线', '/09-生产级专题/02 · glTF 优化管线'],
      ['14 · 性能剖析与调优', '/09-生产级专题/03 · 性能剖析与调优'],
      ['15 · Vue3-09：响应式避坑专章', '/08-Vue3集成案例/Vue3-09 · 响应式避坑专章'],
    ],
  },
  { title: '入门 · 打基础', collapsed: false, groups: ['01-基础入门', '02-核心概念', '03-动画与交互'] },
  { title: '进阶 · 练手感', collapsed: true, groups: ['04-进阶特性', '11-交互实验室'] },
  { title: '实战 · 做作品', collapsed: true, groups: ['07-实战案例集', '12-更多实战案例', '08-Vue3集成案例', '10-数字孪生与数字工厂'] },
  { title: '深入 · 懂原理', collapsed: true, groups: ['13-原理解释', '09-生产级专题', '05-实战与排错'] },
  { title: '查阅 · 随手翻', collapsed: true, groups: ['00-学习路径', '06-API速查手册'] },
];

const linkLine = ([text, link], indent) =>
  `${' '.repeat(indent)}{ text: ${JSON.stringify(text)}, link: ${JSON.stringify(link)} },\n`;

const filesOf = (g) =>
  fs.readdirSync(path.join(docs, g))
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((f) => {
      const name = f.replace(/\.md$/, '');
      return [name, `/${g}/${name}`];
    });

const assigned = new Set(STAGES.flatMap((s) => s.groups || []));
const allDirs = fs.readdirSync(docs)
  .filter((d) => fs.statSync(path.join(docs, d)).isDirectory() && d !== '.vitepress' && d !== 'public');
for (const d of allDirs) {
  if (!assigned.has(d)) throw new Error(`分组 ${d} 未被安排到任何学习阶段`);
}

let body = '';
for (const st of STAGES) {
  body += `\n  {\n    text: ${JSON.stringify(st.title)},\n    collapsed: ${st.collapsed},\n    items: [\n`;
  if (st.flat) {
    for (const l of st.links) body += linkLine(l, 6);
  } else {
    for (const g of st.groups) {
      const label = g.replace(/^\d+-/, '');
      body += `      {\n        text: ${JSON.stringify(label)},\n        collapsed: true,\n        items: [\n`;
      for (const l of filesOf(g)) body += linkLine(l, 10);
      body += `        ]\n      },\n`;
    }
  }
  body += `    ]\n  },`;
}

// 安全更新：只替换 config.mts 的 sidebar 段，保留其余手工定制
const configPath = path.join(docs, '.vitepress', 'config.mts');
const startMarker = '    sidebar: [';
const endMarker = '\n],\n\n    outline:';

if (fs.existsSync(configPath)) {
  const src = fs.readFileSync(configPath, 'utf8');
  const s = src.indexOf(startMarker);
  const e = src.indexOf(endMarker, s);
  if (s < 0 || e < 0) throw new Error('config.mts 中未找到 sidebar 段，无法安全替换');
  const out = src.slice(0, s + startMarker.length) + body + src.slice(e);
  fs.writeFileSync(configPath, out, 'utf8');
  const linkCount = (body.match(/link: "/g) || []).length;
  console.log(`侧边栏已更新：${STAGES.length} 个学习阶段，${linkCount} 条链接（其余配置保持不变）`);
} else {
  const skeleton = `import { defineConfig } from 'vitepress'
\nexport default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  title: 'Three.js 知识库',
  description: '通俗易懂的 Three.js 学习手册',
  lang: 'zh-CN',
  lastUpdated: true,
  cleanUrls: true,
  themeConfig: {
    sidebar: [${body}
],
  },
})
`;
  fs.mkdirSync(path.join(docs, '.vitepress'), { recursive: true });
  fs.writeFileSync(configPath, skeleton, 'utf8');
  console.log('config.mts 骨架已生成，请补齐搜索/主题等定制项');
}
