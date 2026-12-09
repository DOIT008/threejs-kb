// 版本一致性守卫：确保版本串只在 scripts/version.mjs 定义，没有散落硬编码。
// 用法：node scripts/verify-version.mjs
// 可加入 CI：发现漂移时以非零码退出。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { REVISION, NPM_VERSION } from './version.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
let problems = 0
function fail(msg) { console.log(`  FAIL ${msg}`); problems++ }
function ok(msg) { console.log(`  OK   ${msg}`) }

console.log(`\n=== 版本一致性检查（当前 ${REVISION} / three@${NPM_VERSION}）===\n`)

// 1) 脚本层不允许「版本指针」硬编码。
//    注意区分：注释里的 rNNN、文档章节名字符串（如「动画循环（r187 新写法）」）是历史叙述，允许保留。
//    只查两类高危模式：① github tag URL 里写死 rNNN；② 代码里写死 three@0.NNN.0 字面量。
console.log('[1] 脚本层版本指针硬编码检查')
for (const f of fs.readdirSync(path.join(ROOT, 'scripts')).filter(f => f.endsWith('.mjs'))) {
  if (f === 'version.mjs') continue
  const text = fs.readFileSync(path.join(ROOT, 'scripts', f), 'utf8')
  // 去掉 // 行注释和 /* */ 块注释后再检查，避免注释里的示例/说明误报
  const code = text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n')
  const urlHits = code.match(/(?:three\.js\/|three@)(?:blob\/)?r\d{2,3}\b/g) || []
  const npmHits = code.match(/three@0\.\d+\.\d+/g) || []
  if (urlHits.length || npmHits.length) {
    fail(`${f}: 硬编码版本指针 URL=[${[...new Set(urlHits)].join(',')}] npm=[${[...new Set(npmHits)].join(',')}]`)
  }
}
if (!problems) ok('所有脚本的版本指针都从 version.mjs 引用')

// 2) package.json 依赖与版本源一致
console.log('\n[2] package.json 依赖一致性')
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
const dep = pkg.dependencies?.three || ''
if (dep.replace(/^\^/, '') !== NPM_VERSION) fail(`three 依赖 ${dep} ≠ ${NPM_VERSION}`)
else ok(`three: ${dep}`)

// 3) API 缓存文件名带正确版本标记
console.log('\n[3] API 缓存版本隔离')
const cacheOld = path.join(ROOT, 'api-methods-cache.json')
const cacheCurrent = path.join(ROOT, `api-methods-cache-${REVISION}.json`)
if (fs.existsSync(cacheOld)) fail('存在无版本标记的旧缓存 api-methods-cache.json（升级后应删除）')
if (fs.existsSync(cacheCurrent)) ok(`缓存按版本隔离：${path.basename(cacheCurrent)}`)
else console.log('  --   当前版本缓存尚未生成（首次运行 verify-api.mjs 会生成）')

// 4) 案例 HTML 的 CDN 版本串与版本源一致（统计不一致的文件）
console.log('\n[4] 案例 CDN 版本一致性')
const exDir = path.join(ROOT, 'examples')
const mismatched = []
if (fs.existsSync(exDir)) {
  for (const f of fs.readdirSync(exDir).filter(f => f.endsWith('.html'))) {
    const text = fs.readFileSync(path.join(exDir, f), 'utf8')
    const vers = [...new Set((text.match(/three@0\.\d+\.\d+/g) || []))]
    if (vers.some(v => v !== `three@${NPM_VERSION}`)) mismatched.push(`${f}: ${vers.join(',')}`)
  }
}
if (mismatched.length) {
  fail(`${mismatched.length} 个案例 CDN 版本不一致：${mismatched.slice(0, 5).join(' | ')}`)
} else ok('所有案例 HTML 的 CDN 版本一致')

console.log(`\n=== 结果：${problems === 0 ? 'PASS（0 处漂移）' : `FAIL（${problems} 处问题）`} ===\n`)
process.exit(problems === 0 ? 0 : 1)
