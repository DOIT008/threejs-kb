/**
 * 浏览器实测：案例 Playground 是否真实渲染 + 交互（源码编辑/实时刷新/记忆/恢复）是否可用。
 * 前置：先 `PORT=5182 node scripts/serve-dist.mjs` 起本地服务。
 *
 * 验证方法要点：WebGL 默认 preserveDrawingBuffer=false，帧外 readPixels 恒黑，不可靠。
 * 改用「间隔截两帧比 hash」——动画在跑则两帧不同，真黑屏/静止则两帧一致。
 */
import { chromium } from 'playwright-core'
import crypto from 'node:crypto'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const BASE = process.env.BASE_URL || 'http://localhost:5182'
const CASES = [
  { id: 'c07-01', name: '呼吸星球', file: '/07-实战案例集/案例 01 · 会呼吸的变色星球' },
  { id: 'c07-13', name: '3D立体文字(字体)', file: '/07-实战案例集/案例 13 · 3D 立体文字' },
  { id: 'c12-13', name: 'GLTF模型', file: '/12-更多实战案例/案例 13 · 加载 GLTF 模型并播放动画' },
]

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] })
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
await ctx.addInitScript(() => { try { sessionStorage.setItem('kb_access_ok', '1') } catch (e) {} })
const page = await ctx.newPage()
const consoleErrors = []
page.on('console', (m) => { if (m.type() === 'error' && !/favicon|password/i.test(m.text())) consoleErrors.push(m.text()) })
page.on('response', (r) => { if (r.status() >= 400) consoleErrors.push(`HTTP ${r.status()} ${r.url()}`) })

const md5 = (buf) => crypto.createHash('md5').update(buf).digest('hex')
let allOk = true

for (const c of CASES) {
  console.log(`\n=== ${c.name} (${c.id}) ===`)
  await page.goto(BASE + c.file, { waitUntil: 'networkidle', timeout: 45000 })
  await page.waitForSelector('.case-pg', { timeout: 15000 })
  console.log('  ✓ 组件已挂载')

  const iframe = page.locator('.case-pg-stage iframe')
  await page.waitForTimeout(2500) // three 加载 + 资源加载
  const canvasCount = await page.frameLocator('.case-pg-stage iframe').locator('canvas').count()
  if (!canvasCount) { console.log('  ✗ iframe 内无 canvas'); allOk = false; continue }
  console.log('  ✓ iframe 内 canvas 已创建')

  // 两帧对比：动画在跑则画面在变
  const shot1 = await iframe.screenshot()
  await page.waitForTimeout(700)
  const shot2 = await iframe.screenshot()
  const animating = md5(shot1) !== md5(shot2)
  console.log(animating ? '  ✓ 画面在变化（动画运行中，非黑屏）' : '  ⚠ 两帧一致（可能静止或黑屏，需人工看截图）')
  if (!animating) allOk = false

  const errBanner = await page.locator('.case-pg-error').count()
  if (errBanner) { console.log('  ✗ 错误横幅:', (await page.locator('.case-pg-error').innerText()).slice(0, 120)); allOk = false }
  else console.log('  ✓ 无运行时错误横幅')
}

// ==== 交互功能验证（用案例 01）====
console.log('\n=== 交互功能 ===')
await page.goto(BASE + '/07-实战案例集/案例 01 · 会呼吸的变色星球', { waitUntil: 'networkidle' })
await page.waitForSelector('.case-pg')

// 1) 源码切换 + 编辑触发重跑
await page.locator('.case-pg-tabs button', { hasText: '源码' }).click()
const ta = page.locator('.case-pg-editor textarea')
const before = await ta.inputValue()
const runsBefore = await page.locator('.case-pg-status').innerText()
await ta.fill(before.replace('Math.sin(t * 2)', 'Math.sin(t * 8)'))
await page.waitForTimeout(1200) // 防抖 500ms + 重跑
const runsAfter = await page.locator('.case-pg-status').innerText()
console.log('  源码编辑后运行次数变化:', runsBefore.trim(), '->', runsAfter.trim())
if (runsBefore === runsAfter) { console.log('  ✗ 编辑未触发重跑'); allOk = false }
else console.log('  ✓ 编辑源码触发了实时重跑')
const dirtyMark = await page.locator('.case-pg-status em').count()
console.log(dirtyMark ? '  ✓ 显示「已修改」标记' : '  ✗ 缺少已修改标记')

// 2. localStorage 记忆：刷新后改动仍在
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('.case-pg')
await page.locator('.case-pg-tabs button', { hasText: '源码' }).click() // 刷新后默认回到效果视图，需切回源码
const afterReload = await page.locator('.case-pg-editor textarea').inputValue()
console.log(afterReload.includes('Math.sin(t * 8)') ? '  ✓ 刷新后改动被 localStorage 保留' : '  ✗ 刷新后改动丢失')
if (!afterIdContains(afterReload)) allOk = false

// 3) 恢复初始代码
await page.locator('.case-pg-btn', { hasText: '恢复初始' }).click()
const afterReset = await page.locator('.case-pg-editor textarea').inputValue()
console.log(afterReset.includes('Math.sin(t * 2)') && !afterReset.includes('t * 8') ? '  ✓ 恢复初始代码生效' : '  ✗ 恢复初始失败')
if (!(afterReset.includes('Math.sin(t * 2)') && !afterReset.includes('t * 8'))) allOk = false

function afterIdContains(v) { return v.includes('Math.sin(t * 8)') }

console.log('\n=== 控制台/网络错误 ===')
const uniq = [...new Set(consoleErrors)]
console.log(uniq.length ? uniq.slice(0, 10).join('\n') : '(无)')
if (uniq.length) allOk = false

await browser.close()
console.log('\n最终：', allOk ? 'PASS ✅' : 'FAIL ⚠')
process.exit(allOk ? 0 : 1)
