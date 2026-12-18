// 从 VitePress 打印版页面生成 GLSL 教程 PDF。
// 用法：先启动 docs:preview，再运行 node scripts/build-glsl-pdf.mjs
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'docs/public/downloads/GLSL从零到进阶教程.pdf');
const URL = process.env.GLSL_PRINT_URL || 'http://127.0.0.1:4173/14-GLSL教程/99 · 打印版';
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
  await page.addInitScript(() => {
    try { localStorage.setItem('kb_access_ok', '1'); } catch (e) {}
  });
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 120000 });
  await page.evaluate(() => {
    try { localStorage.setItem('kb_access_ok', '1'); } catch (e) {}
  });
  await page.reload({ waitUntil: 'networkidle', timeout: 120000 });
  await page.evaluate(() => {
    document.documentElement.classList.remove('kb-locked');
    const gate = document.getElementById('kb-gate');
    if (gate && gate.parentNode) gate.parentNode.removeChild(gate);
  });
  await page.emulateMedia({ media: 'print' });
  // 等所有 @font-face 就绪：中文子集字体若未加载完，pdf() 会塌缩页数、漏嵌字体
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1200);
  await page.pdf({
    path: OUT,
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: false,
    margin: { top: '14mm', right: '12mm', bottom: '14mm', left: '12mm' },
  });
  console.log(`[glsl-pdf] 已生成 ${path.relative(ROOT, OUT)}`);
} finally {
  await browser.close();
}
