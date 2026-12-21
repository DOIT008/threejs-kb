/**
 * 可重复的 GLSL 验收：
 * 1. 编译 ShaderPlayground 的全部 frag / answer 片元着色器；
 * 2. 在 Three.js r187 场景中实际运行第 09 章六个综合项目；
 * 3. 检查着色器编译、控制台错误、非黑画面与时间驱动。
 *
 * 运行：npm run verify:shader
 * 可选：CHROME_PATH=/path/to/chrome npm run verify:shader
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const ROOT = process.cwd()
const PAGE = path.join(ROOT, 'tests/shader-runtime/index.html')
const THREE = path.join(ROOT, 'node_modules/three/build/three.module.js')
const THREE_CORE = path.join(ROOT, 'node_modules/three/build/three.core.js')
const PLAYGROUND = path.join(ROOT, 'docs/.vitepress/theme/components/ShaderPlayground.vue')
const PROJECTS = [
  'P1 渐变球体',
  'P2 波浪平面',
  'P3 扫描设备',
  'P4 星空',
  'P5 流光(onBeforeCompile)',
  'P6 全息'
]

function findChrome() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH
  const candidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ]
  const found = candidates.find((p) => fs.existsSync(p))
  if (found) return found
  try {
    const p = chromium.executablePath()
    if (p && fs.existsSync(p)) return p
  } catch {}
  throw new Error('未找到 Chrome/Chromium，请设置 CHROME_PATH 或安装浏览器后再运行 Shader 验收。')
}

function serveFile(res, file, type) {
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' })
  fs.createReadStream(file).pipe(res)
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1')
  if (url.pathname === '/three.module.js') return serveFile(res, THREE, 'text/javascript; charset=utf-8')
  if (url.pathname === '/three.core.js') return serveFile(res, THREE_CORE, 'text/javascript; charset=utf-8')
  if (url.pathname === '/' || url.pathname === '/index.html') return serveFile(res, PAGE, 'text/html; charset=utf-8')
  res.writeHead(404)
  res.end('not found')
})

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const port = server.address().port
let browser

try {
  for (const file of [PAGE, THREE, THREE_CORE, PLAYGROUND]) {
    if (!fs.existsSync(file)) throw new Error(`缺少验收资源：${file}`)
  }

  const src = fs.readFileSync(PLAYGROUND, 'utf8')
  const shaders = [...src.matchAll(/(?:frag|answer): `([\s\S]*?)`/g)].map((m) => m[1])
  if (!shaders.length) throw new Error('未从 ShaderPlayground.vue 提取到任何片元着色器')

  browser = await chromium.launch({
    executablePath: findChrome(),
    headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  })
  const page = await browser.newPage({ viewport: { width: 640, height: 480 } })
  const consoleErrors = []
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()) })
  page.on('pageerror', (e) => consoleErrors.push(String(e)))

  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle', timeout: 45000 })
  await page.waitForFunction(() => !!window.__glslTest, null, { timeout: 30000 })

  const compile = await page.evaluate((sources) => {
    const gl = document.createElement('canvas').getContext('webgl')
    if (!gl) return sources.map(() => ({ ok: false, log: 'WebGL 1 上下文不可用' }))
    return sources.map((frag, i) => {
      const s = gl.createShader(gl.FRAGMENT_SHADER)
      gl.shaderSource(s, frag)
      gl.compileShader(s)
      const ok = gl.getShaderParameter(s, gl.COMPILE_STATUS)
      const log = gl.getShaderInfoLog(s)
      gl.deleteShader(s)
      return { i, ok, log }
    })
  }, shaders)

  let failed = compile.filter((r) => !r.ok).length
  console.log(`Playground 片元着色器：${compile.length} 个，编译失败 ${failed} 个`)
  for (const r of compile.filter((x) => !x.ok)) console.log(`  FAIL #${r.i}: ${r.log}`)

  const runtime = []
  for (const name of PROJECTS) {
    consoleErrors.length = 0
    await page.getByRole('button', { name, exact: true }).click()
    await page.waitForFunction(
      (n) => document.getElementById('status').textContent.startsWith('[' + n + ']'),
      name
    )
    const status = (await page.locator('#status').textContent()).trim()
    const frames = await page.evaluate(() => {
      const t = window.__glslTest
      const gl = t.renderer.getContext()
      const cap = (time) => {
        t.render(time)
        const w = gl.drawingBufferWidth
        const h = gl.drawingBufferHeight
        const px = new Uint8Array(w * h * 4)
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px)
        let sum = 0
        let nonblack = 0
        for (let i = 0; i < px.length; i += 4) {
          const v = px[i] + px[i + 1] + px[i + 2]
          sum = (sum + v * ((i / 4) % 997)) >>> 0
          if (v > 8) nonblack++
        }
        return { sum, nonblack, total: w * h }
      }
      return { a: cap(0), b: cap(5) }
    })
    const item = {
      name,
      status,
      compiled: status.includes('OK'),
      nonblack: frames.a.nonblack,
      total: frames.a.total,
      animated: frames.a.sum !== frames.b.sum,
      errors: [...consoleErrors]
    }
    runtime.push(item)
    if (!item.compiled || item.nonblack === 0 || !item.animated || item.errors.length) failed++
  }

  console.log('\n第 09 章六个综合项目：')
  for (const r of runtime) {
    console.log(
      `  ${r.compiled && r.nonblack > 0 && r.animated && !r.errors.length ? 'PASS' : 'FAIL'} ` +
      `${r.name} | 非黑像素 ${r.nonblack}/${r.total} | 时间驱动 ${r.animated ? '是' : '否'} | 错误 ${r.errors.length}`
    )
    for (const e of r.errors) console.log(`      ${e}`)
  }

  console.log(`\n最终：${failed ? `FAIL（${failed} 项）` : 'PASS'}`)
  process.exitCode = failed ? 1 : 0
} catch (e) {
  console.error('Shader 验收执行失败：', e)
  process.exitCode = 1
} finally {
  if (browser) await browser.close()
  await new Promise((resolve) => server.close(resolve))
}
