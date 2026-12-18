// 插图质量检测（GLSL 教程 + 核心专题）：越界、文字互相重叠、文字压图形、容器内溢出、画布留白失衡。
// 用法：node scripts/check-glsl-figures.mjs [--json]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIRS = [
  ['glsl', path.join(ROOT, 'docs/public/glsl/figures')],
  ['topics', path.join(ROOT, 'docs/public/topics/figures')],
];
const CHROME = process.env.CHROME_PATH
  || ['C:/Program Files/Google/Chrome/Application/chrome.exe',
      '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium', '/usr/bin/chromium-browser']
  .find((p) => fs.existsSync(p));

const files = DIRS.flatMap(([prefix, dir]) =>
  fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.svg')).sort().map((f) => ({ f: `${prefix}/${f}`, p: path.join(dir, f) })) : []);

const browser = await chromium.launch(
  CHROME
    ? { executablePath: CHROME, headless: true, args: ['--no-sandbox'] }
    : { headless: true, args: ['--no-sandbox'], channel: 'chrome' },
);
const page = await browser.newPage();

const report = [];
for (const { f, p } of files) {
  await page.goto(pathToFileURL(p).href, { waitUntil: 'load' });
  const r = await page.evaluate(() => {
    const svg = document.querySelector('svg');
    const vb = svg.viewBox.baseVal;
    const W = vb.width;
    const H = vb.height;
    const bb = (e) => {
      const b = e.getBBox();
      return { x: b.x, y: b.y, w: b.width, h: b.height, r: b.x + b.width, b: b.y + b.height };
    };
    const inter = (a, b) => {
      const w = Math.min(a.r, b.r) - Math.max(a.x, b.x);
      const h = Math.min(a.b, b.b) - Math.max(a.y, b.y);
      return w > 0 && h > 0 ? w * h : 0;
    };
    const visible = (e) => {
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      if (e.getAttribute('opacity') === '0') return false;
      return true;
    };

    const texts = [...svg.querySelectorAll('text')].filter(visible).map((t) => ({
      t: t.textContent.trim().slice(0, 26), ...bb(t), anchor: t.getAttribute('text-anchor') || 'start',
    }));
    const shapes = [...svg.querySelectorAll('rect,circle,ellipse,polygon,path,polyline')].filter(visible)
      .map((e) => ({ tag: e.tagName, el: e, ...bb(e), fill: e.getAttribute('fill'), stroke: e.getAttribute('stroke') }));

    const issues = [];
    // 1. 越出画布
    for (const t of texts) {
      if (t.r > W + 1 || t.b > H + 1 || t.x < -1 || t.y < -1) issues.push({ k: 'oob', d: `文字越出画布「${t.t}」` });
    }
    for (const s of shapes) {
      if (s.r > W + 1 || s.b > H + 1 || s.x < -1 || s.y < -1) issues.push({ k: 'oob', d: `${s.tag} 越出画布` });
    }
    // 2. 文字互相重叠
    for (let i = 0; i < texts.length; i++) {
      for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i];
        const b = texts[j];
        const ov = inter(a, b);
        if (ov > Math.min(a.w * a.h, b.w * b.h) * 0.18) {
          issues.push({ k: 'text-text', d: `「${a.t}」压「${b.t}」` });
        }
      }
    }
    // 3. 文字压在装饰性小图形上（排除容器底板、标签底板、代码卡片底板）
    const containerOf = new Map();
    for (const g of svg.querySelectorAll('g')) {
      const rects = [...g.querySelectorAll(':scope > rect')].map(bb).sort((a, b) => b.w * b.h - a.w * a.h);
      if (rects.length) containerOf.set(g, rects[0]);
    }
    const isBackdrop = (e) => {
      const g = e.closest('g');
      if (!g) return false;
      const box = containerOf.get(g);
      if (!box) return false;
      const b = bb(e);
      return Math.abs(b.x - box.x) < 1 && Math.abs(b.y - box.y) < 1 && Math.abs(b.w - box.w) < 1 && Math.abs(b.h - box.h) < 1;
    };
    for (const t of texts) {
      for (const s of shapes) {
        const area = s.w * s.h;
        if (area < 260 || area > 90000) continue;
        if (s.w > 400 || s.h > 400) continue;
        const filled = s.fill && s.fill !== 'none' && !s.fill.startsWith('url(');
        if (!filled) continue;
        if (s.h < 12 || s.w < 12) continue;
        const el = s.el;
        if (el && (isBackdrop(el) || Number(el.getAttribute('opacity') || 1) < 0.35)) continue;
        // 白色大卡片（带描边的容器底板）不算装饰图形
        if (s.fill === '#ffffff' && s.stroke && s.w > 150 && s.h > 100) continue;
        const ov = inter(t, s);
        if (ov <= 0) continue;
        // 文字完整落在底板内（标签、按钮、代码卡片）属于正常设计
        if (ov / (t.w * t.h) > 0.92 && s.w >= t.w - 4 && s.h >= t.h - 2) continue;
        if (ov > t.w * t.h * 0.25) issues.push({ k: 'text-shape', d: `「${t.t}」压在 ${s.tag}(${Math.round(s.w)}x${Math.round(s.h)}) 上` });
      }
    }
    // 4. 容器内溢出：文字与其所在 <g> 内最大 rect 的关系
    for (const g of svg.querySelectorAll('g')) {
      const rects = [...g.querySelectorAll(':scope > rect')].map(bb).sort((a, b) => b.w * b.h - a.w * a.h);
      if (!rects.length) continue;
      const box = rects[0];
      if (box.w < 80 || box.h < 40) continue;
      for (const t of [...g.querySelectorAll('text')].filter(visible)) {
        const b = bb(t);
        if (b.r > box.r + 2 || b.x < box.x - 2 || b.b > box.b + 2) {
          issues.push({ k: 'overflow', d: `「${t.textContent.trim().slice(0, 22)}」溢出容器(${Math.round(box.w)}x${Math.round(box.h)})` });
        }
      }
    }
    // 5. 留白：内容底部到页脚之间的空档（排除页脚本身）
    const bodies = [...texts, ...shapes].filter((x) => x.b < H - 40);
    const contentBottom = bodies.length ? Math.max(...bodies.map((x) => x.b)) : 0;
    const footY = H - 30;
    return { W, H, nText: texts.length, nShape: shapes.length, contentBottom, footY, issues };
  });
  report.push({ f, ...r });
}
await browser.close();

const total = report.reduce((n, r) => n + r.issues.length, 0);
const byKind = {};
for (const r of report) for (const i of r.issues) byKind[i.k] = (byKind[i.k] || 0) + 1;

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ files: report.length, total, byKind, report }, null, 2));
} else {
  console.log(`插图 ${report.length} 张，问题 ${total} 处`, JSON.stringify(byKind));
  for (const r of report) {
    if (!r.issues.length) continue;
    console.log(`\n### ${r.f}  ${r.W}x${r.H}  底部空档 ${Math.round(r.footY - r.contentBottom)}px`);
    for (const i of r.issues) console.log(`  [${i.k}] ${i.d}`);
  }
}
