// 用 Playwright + 系统 Chrome 批量打开 examples/ 里的自包含案例，收集控制台错误。
// 前置：npm install（playwright-core 已在 devDependencies）；需本机有 Chrome 或 Edge。
// 用法：node scripts/verify-cases.mjs [端口]
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { chromium } from 'playwright-core'
import { NPM_VERSION } from './version.mjs'

const ROOT = path.resolve(import.meta.dirname, '..')
const EX_DIR = path.join(ROOT, 'examples')
const PORT = Number(process.argv[2] || 5399)

const manifest = JSON.parse(fs.readFileSync(path.join(EX_DIR, 'manifest.json'), 'utf8'))
const cases = manifest.filter((m) => m.selfContained)

// 用本地 three 包拦截 CDN 请求，避免网络抖动让校验结果随机失败。
const THREE_BUILD_DIR = path.join(ROOT, 'node_modules', 'three', 'build')
const THREE_EXAMPLES_DIR = path.join(ROOT, 'node_modules', 'three', 'examples', 'jsm')
const hasLocalThree = fs.existsSync(THREE_BUILD_DIR)
// typeface 字体不在 npm 包里，单独存了一份在 public/fonts；校验时把 CDN 请求映射到它
const LOCAL_FONT = path.join(ROOT, 'docs', 'public', 'fonts', 'helvetiker_regular.typeface.json')
const hasLocalFont = fs.existsSync(LOCAL_FONT)

const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
]
const exe = CHROME_CANDIDATES.find((p) => fs.existsSync(p))
if (!exe) {
  console.error('找不到 Chrome/Edge 浏览器，无法校验。')
  process.exit(2)
}

const server = http.createServer((req, res) => {
  const name = decodeURIComponent(req.url.split('?')[0]).replace(/^\//, '')
  if (name === 'favicon.ico') { res.writeHead(204); res.end(); return } // 避免浏览器自动请求造成噪声
  const fp = path.join(EX_DIR, name)
  if (!fp.startsWith(EX_DIR) || !fs.existsSync(fp)) {
    res.writeHead(404); res.end('not found'); return
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(fs.readFileSync(fp))
})
await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve))

const browser = await chromium.launch({
  executablePath: exe,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
})
const results = []
try {
  for (const item of cases) {
    const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 } })
    const page = await ctx.newPage()
    if (hasLocalThree) {
      await page.route(`https://unpkg.com/three@${NPM_VERSION}/**`, async (route) => {
        const url = route.request().url()
        let local = null
        if (url.includes('/build/')) {
          local = path.join(THREE_BUILD_DIR, url.split('/build/')[1])
        } else if (url.includes('/examples/jsm/')) {
          local = path.join(THREE_EXAMPLES_DIR, url.split('/examples/jsm/')[1])
        }
        if (local && local.startsWith(ROOT) && fs.existsSync(local)) {
          await route.fulfill({
            status: 200,
            contentType: 'text/javascript; charset=utf-8',
            body: fs.readFileSync(local)
          })
        } else {
          await route.continue()
        }
      })
      if (hasLocalFont) {
        await page.route(/\/typeface\.json(\?.*)?$/, async (route) => {
          await route.fulfill({
            status: 200,
            contentType: 'application/json; charset=utf-8',
            body: fs.readFileSync(LOCAL_FONT)
          })
        })
      }
    }
    const errors = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console: ${msg.text()}`)
    })
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
    page.on('requestfailed', (req) => {
      const url = req.url()
      if (url.includes(`three@${NPM_VERSION}`)) errors.push(`requestfailed: ${url} ${req.failure()?.errorText || ''}`)
    })
    let canvas = false
    let webgl = false
    try {
      await page.goto(`http://127.0.0.1:${PORT}/${item.file}`, { waitUntil: 'load', timeout: 45000 })
      await page.waitForTimeout(2200)
      canvas = await page.locator('canvas').count() > 0
      webgl = await page.evaluate(() => {
        const c = document.querySelector('canvas')
        if (!c) return false
        try { return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false }
      })
    } catch (e) {
      errors.push(`加载失败: ${String(e.message).slice(0, 160)}`)
    }
    results.push({ ...item, canvas, webgl, errors })
    // 判定只看是否有真实错误；canvas/webgl 作为信息记录（case-01 是纯加载验证，本就没有 canvas）
    const status = errors.length === 0 ? 'PASS' : 'FAIL'
    console.log(`${status}  ${item.id}  ${item.title}${errors.length ? '  → ' + errors[0].slice(0, 120) : ''}`)
    await ctx.close()
  }
} finally {
  await browser.close()
  server.close()
}

const summary = {
  total: results.length,
  pass: results.filter((r) => r.errors.length === 0).length,
  warn: 0,
  fail: results.filter((r) => r.errors.length > 0).length,
  skipped: manifest.filter((m) => !m.selfContained).map((m) => ({ id: m.id, source: m.source })),
  results,
}
fs.writeFileSync(path.join(EX_DIR, 'verify-report.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8')
console.log(`\n汇总：PASS ${summary.pass} / WARN ${summary.warn} / FAIL ${summary.fail} / 跳过 ${summary.skipped.length}`)
console.log('报告：examples/verify-report.json')
if (summary.fail > 0) process.exitCode = 1
