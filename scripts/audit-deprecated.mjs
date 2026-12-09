// 弃用 API 审计：扫描文档实际涉及的当前版本源码文件，找出 @deprecated / console.warn(deprecated) 标记。
// 用法：node scripts/audit-deprecated.mjs
// 输出：控制台报告 + deprecated-audit.json（已加入 .gitignore）
// 版本来自 scripts/version.mjs；可用 THREE_TAG 环境变量临时覆盖（如审计新版预览）。
// 网络慢时可多跑几次，脚本只报抓到的文件。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { REVISION } from './version.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DOCS = path.join(ROOT, 'docs')
const RAW = process.env.THREE_TAG || REVISION
const BASE = `https://raw.githubusercontent.com/mrdoob/three.js/${RAW}/`
const PROXY = process.env.HTTPS_PROXY || process.env.https_proxy || ''

// curl 参数：优先走环境代理，直连不通时可设 NO_PROXY=1
const curlArgs = url => [
  ...(PROXY && !process.env.NO_PROXY ? ['-x', PROXY] : []),
  '-sS', '--max-time', '20', BASE + url,
]

// 1) 文档用到的 addons 导入
const docs = []
const walk = d => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'public') continue
    const p = path.join(d, e.name)
    if (e.isDirectory()) walk(p)
    else if (e.name.endsWith('.md')) docs.push(p)
  }
}
walk(DOCS)

const addonPaths = new Set()
for (const fp of docs) {
  const t = fs.readFileSync(fp, 'utf8')
  for (const m of t.matchAll(/three\/addons\/([A-Za-z0-9_./-]+\.js)/g)) addonPaths.add(m[1])
}

// 2) 核心类源码路径：缓存 + Three.Core.js 导出（取并集，避免缓存缺类）
const cachePath = path.join(ROOT, 'api-methods-cache.json')
const corePaths = new Set()
if (fs.existsSync(cachePath)) {
  const cache = JSON.parse(fs.readFileSync(cachePath, 'utf8'))
  for (const v of Object.values(cache)) if (v.srcPath) corePaths.add(v.srcPath)
}
try {
  const coreText = execFileSync('curl', curlArgs('src/Three.Core.js'), { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 })
  for (const m of coreText.matchAll(/from '\.\/([^']+)'/g)) {
    let p = m[1]
    if (!p.endsWith('.js')) p += '.js'
    corePaths.add(p)
  }
} catch { console.warn('Three.Core.js 抓取失败，仅用缓存类清单') }

const targets = [
  ...[...corePaths].map(p => 'src/' + p),
  ...[...addonPaths].map(p => 'examples/jsm/' + p),
]
console.log(`审计 ${RAW}：核心源码 ${corePaths.size}，addons ${addonPaths.size}，合计 ${targets.length} 个文件`)

// 3) 抓源码、抽弃用标记
const results = []
const CONC = 5
for (let i = 0; i < targets.length; i += CONC) {
  const batch = targets.slice(i, i + CONC)
  const got = await Promise.all(batch.map(async p => {
    try {
      return { p, text: execFileSync('curl', curlArgs(p), { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }) }
    } catch { return { p, text: '' } }
  }))
  for (const { p, text } of got) {
    if (!text || text.length < 40) continue
    const lines = text.split('\n')
    const marks = []
    for (let j = 0; j < lines.length; j++) {
      if (!/@deprecated/i.test(lines[j]) && !/console\.warn\([^)]*deprecat/i.test(lines[j])) continue
      let decl = ''
      for (let k = j; k >= Math.max(0, j - 12); k--) {
        const m = lines[k].match(/^\s*(?:export\s+)?(?:class|function)\s+(\w+)|^\s{0,2}(\w+)\s*\([^)]*\)\s*\{|^\s*(?:static\s+)?get\s+(\w+)/)
        if (m) { decl = m[1] || m[2] || m[3]; break }
      }
      marks.push({ line: j + 1, decl, text: lines[j].trim() })
    }
    if (marks.length) results.push({ file: p, marks })
  }
}

results.sort((a, b) => a.file.localeCompare(b.file))
for (const r of results) {
  console.log(`\n### ${r.file}`)
  for (const m of r.marks) console.log(`  L${m.line} [${m.decl || '?'}] ${m.text.slice(0, 120)}`)
}
const total = results.reduce((s, r) => s + r.marks.length, 0)
console.log(`\n共 ${results.length} 个文件，${total} 处弃用标记`)
fs.writeFileSync(path.join(ROOT, 'deprecated-audit.json'), JSON.stringify(results, null, 2), 'utf8')
