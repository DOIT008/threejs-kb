// Markdown 深度语法检查：围栏/容器闭合、表格列数、标题层级、链接与图片目标存在性、锚点有效性、HTML 标签闭合。
// 用法：node scripts/check-md-syntax.mjs [--json]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DOCS = path.join(ROOT, 'docs');

const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.md')) files.push(p);
  }
})(DOCS);
files.sort();

// ---------- 收集路由与锚点 ----------
const routeOf = (abs) => {
  const rel = path.relative(DOCS, abs).replace(/\\/g, '/');
  if (rel === 'index.md') return '/';
  if (rel.endsWith('/index.md')) return `/${rel.slice(0, -'index.md'.length)}`;
  return `/${rel.replace(/\.md$/, '')}`;
};

const routeSet = new Map(); // route -> { file, anchors:Set }
const slug = (s) => s
  .replace(/<[^>]+>/g, '')
  .replace(/[`*_~]/g, '')
  .trim()
  .toLowerCase()
  .replace(/[^\p{L}\p{N}\s-]/gu, '')
  .replace(/\s+/g, '-');

// --dist：用构建产物里的真实 id 与文件校验（最准确）
const DIST = path.join(ROOT, 'docs/.vitepress/dist');
const useDist = process.argv.includes('--dist') && fs.existsSync(DIST);
const distRoutes = new Map(); // route -> Set(anchor)
if (useDist) {
  const htmls = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.html')) htmls.push(p);
    }
  })(DIST);
  for (const h of htmls) {
    const rel = path.relative(DIST, h).replace(/\\/g, '/');
    const html = fs.readFileSync(h, 'utf8');
    const ids = new Set();
    for (const m of html.matchAll(/\sid="([^"]+)"/g)) ids.add(m[1]);
    const route = rel === 'index.html' ? '/' : `/${rel.replace(/(?:index)?\.html$/, '').replace(/\/$/, '')}`;
    distRoutes.set(route, ids);
    if (rel.endsWith('index.html')) distRoutes.set(`/${rel.replace(/index\.html$/, '')}`.replace(/\/$/, '') || '/', ids);
  }
}

for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const anchors = new Set();
  let inFence = false;
  for (const line of src.split(/\r?\n/)) {
    if (/^\s*(```|~~~)/.test(line)) { inFence = !inFence; continue; }
    if (inFence) continue;
    const h = line.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (h) anchors.add(slug(h[2]));
    for (const m of line.matchAll(/<a\s+id="([^"]+)"/g)) anchors.add(m[1]);
    for (const m of line.matchAll(/\{#([^}]+)\}/g)) anchors.add(m[1]);
  }
  routeSet.set(routeOf(f), { file: f, anchors });
}

const issues = [];
const add = (file, kind, msg, line = 0) => issues.push({ file: path.relative(ROOT, file).replace(/\\/g, '/'), kind, msg, line });

// ---------- 逐文件检查 ----------
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const lines = src.split(/\r?\n/);

  // 1. frontmatter
  if (lines[0] !== '---') add(f, 'frontmatter', '缺少 frontmatter 起始 ---', 1);
  else {
    const end = lines.indexOf('---', 1);
    if (end < 0) add(f, 'frontmatter', 'frontmatter 未闭合', 1);
    else {
      const fm = lines.slice(1, end).join('\n');
      // 首页（layout: home）不需要 type / description
      if (!/^layout:\s*home/m.test(fm)) {
        if (!/^type:/m.test(fm)) add(f, 'frontmatter', 'frontmatter 缺少 type', 2);
        if (!/^description:/m.test(fm)) add(f, 'frontmatter', 'frontmatter 缺少 description', 2);
      }
    }
  }

  // 2. 围栏与容器闭合 + 表格 + 标题层级
  let fence = null;
  let fenceLine = 0;
  const containers = [];
  let prevLevel = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fm = line.match(/^\s*(```+|~~~+)(.*)$/);
    if (fm) {
      if (!fence) { fence = fm[1][0]; fenceLine = i + 1; }
      else if (fm[1][0] === fence) fence = null;
      continue;
    }
    if (fence) continue;

    const c = line.match(/^\s*:::\s*(\S*)/);
    if (c) {
      if (c[1] === '') {
        if (containers.length) containers.pop();
        else add(f, 'container', '多余的 ::: 结束标记', i + 1);
      } else containers.push({ name: c[1], line: i + 1 });
    }

    const h = line.match(/^(#{1,6})\s+(.+?)\s*$/);
    if (h) {
      const lv = h[1].length;
      if (prevLevel && lv > prevLevel + 1) add(f, 'heading', `标题跳级：h${prevLevel} → h${lv}「${h[2].slice(0, 24)}」`, i + 1);
      prevLevel = lv;
    }
  }
  if (fence) add(f, 'fence', `代码围栏未闭合（起始于第 ${fenceLine} 行）`, fenceLine);
  for (const c of containers) add(f, 'container', `容器 ::: ${c.name} 未闭合`, c.line);

  // 3. 表格列数一致
  let fence2 = null;
  let tableHead = null;
  let tableLine = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(```|~~~)/.test(line)) { fence2 = fence2 ? null : line.trim()[0]; continue; }
    if (fence2) continue;
    const isRow = /^\s*\|.*\|\s*$/.test(line);
    if (isRow) {
      const cols = line.trim().slice(1, -1).split(/(?<!\\)\|/).length;
      if (!tableHead) { tableHead = cols; tableLine = i + 1; }
      else if (cols !== tableHead) add(f, 'table', `表格列数不一致：表头 ${tableHead} 列，此行 ${cols} 列`, i + 1);
    } else {
      tableHead = null;
    }
  }

  // 4. 链接与图片（跳过代码块）
  let fence3 = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(```|~~~)/.test(line)) { fence3 = fence3 ? null : line.trim()[0]; continue; }
    if (fence3) continue;

    for (const m of line.matchAll(/(!?)\[([^\]\n]*)\]\(([^)\n]+)\)/g)) {
      const isImg = m[1] === '!';
      let dest = m[3].trim();
      const lineNo = i + 1;
      // 含空格且未用 <> 包裹 → Markdown 不解析
      if (!dest.startsWith('<') && /\s/.test(dest)) {
        add(f, 'link-syntax', `链接目标含空格且未用 <> 包裹：${m[0].slice(0, 60)}`, lineNo);
        continue;
      }
      if (dest.startsWith('<')) dest = dest.slice(1, dest.indexOf('>'));
      if (/^(https?:|mailto:|tel:|data:)/.test(dest)) continue;

      const [pathPart, hash] = dest.split('#');
      const clean = decodeURIComponent(pathPart || '');

      if (isImg) {
        const target = clean.startsWith('/') ? path.join(DOCS, 'public', clean) : path.join(path.dirname(f), clean);
        if (!fs.existsSync(target)) add(f, 'image-missing', `图片文件不存在：${dest}`, lineNo);
        continue;
      }

      if (!clean) {
        // 纯锚点：只有 --dist 模式能准确校验（VitePress 的 slug 规则需以产物为准）
        if (useDist) {
          const self = distRoutes.get(routeOf(f).replace(/\/$/, '') || '/');
          if (hash && self && !self.has(hash)) add(f, 'anchor-missing', `本页锚点不存在（构建产物）：#${hash}`, lineNo);
        }
        continue;
      }

      if (clean.startsWith('/')) {
        // 站内绝对路由
        let route = clean.replace(/\/$/, '') || '/';
        if (route === '') route = '/';
        if (/\.(pdf|png|jpg|svg|zip|glb|gltf|json)$/i.test(route)) {
          const target = path.join(DOCS, 'public', route);
          if (!fs.existsSync(target)) add(f, 'file-missing', `静态文件不存在：${dest}`, lineNo);
          else if (useDist && !fs.existsSync(path.join(DIST, route))) add(f, 'file-missing', `构建产物缺少静态文件：${dest}`, lineNo);
          continue;
        }
        if (useDist) {
          const hit = distRoutes.get(route) || distRoutes.get(`${route}/`.replace(/\/$/, ''));
          if (!hit) add(f, 'route-missing', `构建产物中无此路由：${dest}`, lineNo);
          else if (hash && !hit.has(hash)) add(f, 'anchor-missing', `构建产物中无此锚点：${dest}`, lineNo);
        } else {
          const hit = routeSet.get(route) || routeSet.get(`${route}/`);
          if (!hit) add(f, 'route-missing', `站内路由不存在：${dest}`, lineNo);
        }
      } else {
        const target = path.resolve(path.dirname(f), `${clean}.md`);
        const target2 = path.resolve(path.dirname(f), clean);
        if (!fs.existsSync(target) && !fs.existsSync(target2)) add(f, 'link-missing', `相对链接目标不存在：${dest}`, lineNo);
      }
    }

    // 5. 裸 HTML 标签闭合（只查常见块级）
    for (const tag of ['div', 'table', 'details', 'figure', 'section']) {
      const opens = (line.match(new RegExp(`<${tag}[\\s>]`, 'g')) || []).length;
      const closes = (line.match(new RegExp(`</${tag}>`, 'g')) || []).length;
      if (opens !== closes && opens > 0) {
        // 允许跨行，这里只在同文件层面统计
      }
    }
  }

  // 6. 整文件 HTML 标签配平（先移除代码块与行内代码，避免把示例代码算进来）
  const stripped = src.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
  for (const tag of ['div', 'table', 'details', 'figure', 'section', 'strong', 'em']) {
    const opens = (stripped.match(new RegExp(`<${tag}(?=[\\s>])`, 'g')) || []).length;
    const closes = (stripped.match(new RegExp(`</${tag}>`, 'g')) || []).length;
    if (opens !== closes) add(f, 'html', `<${tag}> 开合数量不一致：${opens} 开 / ${closes} 合`);
  }

  // 7. 强调定界符 flanking 合法性（CommonMark）
  // left-flanking：后面不是空白，且（后面不是标点 或 前面是空白/标点）
  // right-flanking：前面不是空白，且（前面不是标点 或 后面是空白/标点）
  // 开定界符必须 left-flanking；闭定界符必须 right-flanking。
  const isPunct = (ch) => /[\p{P}\p{S}]/u.test(ch);
  const isSpace = (ch) => /\s/.test(ch);
  // 行内代码不参与强调解析，先替换成等长占位符，避免跨片段误匹配
  const maskInlineCode = (line) => line.replace(/`[^`\n]*`/g, (m) => ' '.repeat(m.length));
  let fence4 = null;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (/^\s*(```|~~~)/.test(raw)) { fence4 = fence4 ? null : raw.trim()[0]; continue; }
    if (fence4) continue;
    const line = maskInlineCode(raw);
    for (const m of line.matchAll(/\*\*([^*\n]+)\*\*/g)) {
      const inner = m[1];
      const beforeOpen = line[m.index - 1] || '';
      const afterOpen = inner[0] || '';
      const beforeClose = inner[inner.length - 1] || '';
      const afterClose = line[m.index + m[0].length] || '';
      // 开定界符：后面是标点 且 前面既非空白也非标点 → 非 left-flanking
      const openBad = afterOpen && isPunct(afterOpen) && beforeOpen && !isSpace(beforeOpen) && !isPunct(beforeOpen);
      // 闭定界符：前面是标点 且 后面既非空白也非标点 → 非 right-flanking
      const closeBad = beforeClose && isPunct(beforeClose) && afterClose && !isSpace(afterClose) && !isPunct(afterClose);
      if (openBad || closeBad) {
        add(f, 'emphasis', `加粗不会解析（${openBad ? '开定界符非法' : ''}${openBad && closeBad ? '、' : ''}${closeBad ? '闭定界符非法' : ''}）：${raw.slice(m.index, m.index + m[0].length).slice(0, 34)}`, i + 1);
      }
    }
  }
}

// ---------- 输出 ----------
const byKind = {};
for (const i of issues) byKind[i.kind] = (byKind[i.kind] || 0) + 1;

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ files: files.length, issues: issues.length, byKind, list: issues }, null, 2));
} else {
  console.log(`Markdown 文件 ${files.length} 个，问题 ${issues.length} 处`, JSON.stringify(byKind));
  const grouped = {};
  for (const i of issues) (grouped[i.file] ||= []).push(i);
  for (const [file, list] of Object.entries(grouped)) {
    console.log(`\n### ${file}`);
    for (const i of list.slice(0, 12)) console.log(`  [${i.kind}]${i.line ? ` L${i.line}` : ''} ${i.msg}`);
    if (list.length > 12) console.log(`  ... 另有 ${list.length - 12} 条`);
  }
}
process.exitCode = issues.length ? 1 : 0;
