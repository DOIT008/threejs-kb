import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const docs = 'docs';
const scriptDir = path.dirname(fileURLToPath(import.meta.url));

// 侧边栏按「学习阶段」组织：5 个顶层阶段，从入门到查阅循序渐进。
// 每个阶段内是折叠的原目录子分组。
// 新增目录时：把它加入下面某个阶段的 groups，再跑本脚本即可。
const STAGES = [
  { title: '入门 · 打基础', collapsed: false, groups: ['01-基础入门', '02-核心概念', '03-动画与交互'] },
  { title: '进阶 · 练手感', collapsed: true, groups: ['04-进阶特性', '11-交互实验室'] },
  { title: '实战 · 做作品', collapsed: true, groups: ['07-实战案例集', '12-更多实战案例', '08-Vue3集成案例', '10-数字孪生与数字工厂'] },
  { title: '深入 · 懂原理', collapsed: true, groups: ['13-原理解释', '09-生产级专题', '05-实战与排错'] },
  { title: '专题 · 核心知识串讲', collapsed: true, groups: ['15-核心专题'] },
  { title: '专题 · GLSL 系统教程', collapsed: true, groups: ['14-GLSL教程'] },
  { title: '查阅 · 随手翻', collapsed: true, groups: ['00-学习路径', '06-API速查手册'] },
];

const linkLine = ([text, link], indent) =>
  `${' '.repeat(indent)}{ text: ${JSON.stringify(text)}, link: ${JSON.stringify(link)} },\n`;

const filesOf = (g) =>
  fs.readdirSync(path.join(docs, g))
    .filter((f) => f.endsWith('.md') && f !== 'index.md' && f !== 'README.md')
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
