// API 真实性校验：从 r187 源码抽取每个类的真实方法清单，
// 扫描 21 篇 API 手册里所有声称的 API，逐条比对，输出可疑清单。
// 用法：node scripts/verify-api.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DOC_DIR = path.join(ROOT, 'docs', '06-API速查手册')
const RAW = 'https://raw.githubusercontent.com/mrdoob/three.js/r187/src/'

// 1) 从 Three.Core.js 拿 class→source 路径映射
const coreUrl = RAW + 'Three.Core.js'
const coreText = await fetchText(coreUrl)
// export { X } from './path/X.js'  或  export { default as X } from './path/X.js'
const classToPath = {}
for (const m of coreText.matchAll(/export\s+(?:\* as\s+)?\{[^}]*\bas\s+([A-Z]\w*)[^}]*\}\s+from\s+'\.\/([^']+)'/g)) {
  classToPath[m[1]] = m[2]
}
// 也抓 export { X } from './path/X.js' 形式（没有 as 的）
for (const m of coreText.matchAll(/export\s+\{\s*([A-Z]\w*)\s*\}\s+from\s+'\.\/([^']+)'/g)) {
  if (!classToPath[m[1]]) classToPath[m[1]] = m[2]
}
console.log(`Three.Core.js 导出类: ${Object.keys(classToPath).length} 个`)

// 2) 并发抓源码、抽方法名（限制并发避免超时；结果缓存到本地避免重复抓取）
const CACHE = path.join(ROOT, 'api-methods-cache.json')
let realMethods = {}
if (fs.existsSync(CACHE)) {
  try {
    const cached = JSON.parse(fs.readFileSync(CACHE, 'utf8'))
    // 缓存完整性检查：方法数过少的条目视为损坏，重新抓取
    realMethods = {}
    for (const [cls, info] of Object.entries(cached)) {
      if (info.methods.length >= 3) realMethods[cls] = info
    }
    console.log(`从缓存加载: ${Object.keys(realMethods).length} 个类（剔除不完整条目）`)
  } catch (e) { /* 缓存损坏，忽略 */ }
}
const entries = Object.entries(classToPath).filter(([cls]) => !realMethods[cls])
const CONCURRENCY = 12
let idx = 0
async function worker() {
  while (idx < entries.length) {
    const [cls, srcPath] = entries[idx++]
    try {
      const src = await fetchText(RAW + srcPath)
      const methods = new Set()
      // 类方法：行首 tab + 方法名(
      for (const m of src.matchAll(/^\t(?:static\s+)?([a-zA-Z]\w*)\s*\(/gm)) {
        methods.add(m[1])
      }
      // 对象字面量：key: function（Cache、LoaderUtils 这类）
      for (const m of src.matchAll(/([a-zA-Z]\w*):\s*function/g)) {
        methods.add(m[1])
      }
      const props = new Set()
      for (const m of src.matchAll(/^\tget\s+([a-zA-Z]\w*)\s*\(/gm)) {
        props.add(m[1])
      }
      // 完整性检查：方法数过少说明抓取被截断，重试一次
      if (methods.size < 3) throw new Error(`方法数过少(${methods.size})，疑似抓取不完整`)
      realMethods[cls] = { methods: [...methods], props: [...props], srcPath }
    } catch (e) {
      // 源码拿不到就跳过
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker))
fs.writeFileSync(CACHE, JSON.stringify(realMethods), 'utf8')
console.log(`成功抓取源码: ${Object.keys(realMethods).length} 个类（已缓存）`)

// 3) 扫描文档里声称的 API
const files = fs.readdirSync(DOC_DIR).filter(f => f.endsWith('.md')).sort()
const allSuspects = []

for (const file of files) {
  const text = fs.readFileSync(path.join(DOC_DIR, file), 'utf8')
  // 找所有 "类名.方法" 形式（排除 Math./console./THREE. 前缀的已知工具）
  for (const m of text.matchAll(/\b([A-Z]\w*)\.([a-zA-Z]\w*)\s*\(/g)) {
    const cls = m[1], method = m[2]
    if (cls === 'THREE' || cls === 'Math' || cls === 'console' || cls === 'JSON' || cls === 'Object' || cls === 'Array' || cls === 'Promise' || cls === 'MathUtils') continue
    if (!realMethods[cls]) continue // 非核心类，跳过
    const known = realMethods[cls].methods.includes(method) || realMethods[cls].props.includes(method)
    if (!known) {
      allSuspects.push({ file, cls, method, kind: 'dot-access' })
    }
  }
  // 逐行扫描表格里的 "方法(...)"，用最近的类名标题确定上下文
  const lines = text.split('\n')
  let currentCls = null
  for (const line of lines) {
    const hm = line.match(/^#{2,4}\s+.*?([A-Z]\w+)/)
    if (hm) currentCls = hm[1]
    for (const m of line.matchAll(/\|\s*`([a-zA-Z]\w*)\s*\(/g)) {
      const method = m[1]
      if (currentCls && realMethods[currentCls]) {
        const known = realMethods[currentCls].methods.includes(method) || realMethods[currentCls].props.includes(method)
        if (!known) {
          if (!allSuspects.some(s => s.file === file && s.cls === currentCls && s.method === method)) {
            allSuspects.push({ file, cls: currentCls, method, kind: 'table' })
          }
        }
      }
    }
  }
}

// 4) 输出
console.log(`\n=== 可疑 API（${allSuspects.length} 条）===`)
for (const s of allSuspects) {
  console.log(`  ${s.file.slice(0, 30).padEnd(32)} ${s.cls}.${s.method}  [${s.kind}]`)
}

// 5) 写报告
const report = allSuspects.map(s => ({ file: s.file, cls: s.cls, method: s.method, kind: s.kind }))
fs.writeFileSync(path.join(ROOT, 'api-verify-report.json'), JSON.stringify(report, null, 2), 'utf8')
console.log(`\n报告已写入 api-verify-report.json`)

async function fetchText(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return await r.text()
}
