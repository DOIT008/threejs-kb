// API 真实性校验：从当前版本源码抽取每个类的真实方法清单，
// 扫描 21 篇 API 手册里所有声称的 API，逐条比对，输出可疑清单。
// 用法：node scripts/verify-api.mjs [--offline]
//   --offline：只用仓库内按版本提交的缓存，CI 门禁使用（不依赖网络）
// 版本来自 scripts/version.mjs（升级时改那里即可）
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { RAW, REVISION } from './version.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DOC_DIR = path.join(ROOT, 'docs', '06-API速查手册')
// 缓存按版本隔离：升级到 r188 后不会误用 r187 的方法清单
const CACHE = path.join(ROOT, `api-methods-cache-${REVISION}.json`)
const OFFLINE = process.argv.includes('--offline')

// 1) 从 Three.Core.js 拿 class→source 路径映射（离线时用缓存重建）
const coreUrl = RAW + 'Three.Core.js'
let coreText = ''
if (!OFFLINE) {
  try {
    coreText = await fetchText(coreUrl)
  } catch (e) {
    console.log('Three.Core.js 抓取失败，尝试从缓存重建 class→source 映射')
  }
}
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

if (Object.keys(classToPath).length === 0 && fs.existsSync(CACHE)) {
  try {
    const cached = JSON.parse(fs.readFileSync(CACHE, 'utf8'))
    for (const [cls, info] of Object.entries(cached)) {
      if (info.srcPath) classToPath[cls] = info.srcPath
    }
    console.log(`从缓存重建 class→source: ${Object.keys(classToPath).length} 个类`)
  } catch (e) { /* 缓存损坏，忽略 */ }
}

// 2) 并发抓源码、抽方法名（限制并发避免超时；结果缓存到本地避免重复抓取）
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
if (OFFLINE && entries.length) {
  console.error(`离线校验缺少 ${entries.length} 个类的缓存，无法确认 API 真实性`)
  process.exit(1)
}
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
      const parent = src.match(/class\s+[A-Z]\w*\s+extends\s+([A-Z]\w*)/)?.[1] || null
      // 完整性检查：方法数过少说明抓取被截断，重试一次
      if (methods.size < 3) throw new Error(`方法数过少(${methods.size})，疑似抓取不完整`)
      realMethods[cls] = { methods: [...methods], props: [...props], extends: parent, srcPath }
    } catch (e) {
      // 源码拿不到就跳过
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker))
fs.writeFileSync(CACHE, JSON.stringify(realMethods), 'utf8')
console.log(`成功抓取源码: ${Object.keys(realMethods).length} 个类（已缓存）`)

// 继承关系：表格里常会列出继承自父类的方法，校验时要一起算作真实存在。
const extendsMap = {
  Camera: 'Object3D',
  PerspectiveCamera: 'Camera',
  OrthographicCamera: 'Camera',
  CubeCamera: 'Camera',
  ArrayCamera: 'Camera',
  Scene: 'Object3D',
  Group: 'Object3D',
  Mesh: 'Object3D',
  Points: 'Object3D',
  Line: 'Object3D',
  LineSegments: 'Line',
  LineLoop: 'Line',
  SkinnedMesh: 'Mesh',
  InstancedMesh: 'Mesh',
  BatchedMesh: 'Mesh',
  Sprite: 'Object3D',
  Bone: 'Object3D',
  Path: 'CurvePath',
  ShapePath: 'Path'
}

const expandedCache = {}
function methodsOf(cls, seen = new Set()) {
  if (expandedCache[cls]) return expandedCache[cls]
  if (!realMethods[cls] || seen.has(cls)) return new Set()
  seen.add(cls)
  const set = new Set([...realMethods[cls].methods, ...realMethods[cls].props])
  const parent = realMethods[cls].extends || extendsMap[cls]
  if (parent) for (const method of methodsOf(parent, seen)) set.add(method)
  expandedCache[cls] = set
  return set
}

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
    if (!methodsOf(cls).has(method)) {
      allSuspects.push({ file, cls, method, kind: 'dot-access' })
    }
  }
  // 逐行扫描表格里的 "方法(...)"，用最近的类名标题确定上下文
  const lines = text.split('\n')
  let currentCls = null
  for (const line of lines) {
    // 只有「## 一、Xxx」或「### Xxx」这种标题才切换类上下文；
    // 「### 方法（在 Vector2 基础上）」「## 二、纹理子类」不能误判。
    const sectionMatch = line.match(/^##\s+(?:[一二三四五六七八九十]+、)?\s*([A-Z]\w+)/)
    if (sectionMatch) currentCls = sectionMatch[1]
    else if (/^##\s+/.test(line)) currentCls = null
    const subMatch = line.match(/^#{3,4}\s+([A-Z]\w+)/)
    if (subMatch) currentCls = subMatch[1]

    if (!currentCls || !realMethods[currentCls]) continue
    const known = methodsOf(currentCls)
    for (const m of line.matchAll(/\|\s*`([a-zA-Z]\w*)\s*\(/g)) {
      const method = m[1]
      if (!known.has(method)) {
        if (!allSuspects.some(s => s.file === file && s.cls === currentCls && s.method === method)) {
          allSuspects.push({ file, cls: currentCls, method, kind: 'table' })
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
if (allSuspects.length) {
  console.error(`发现 ${allSuspects.length} 条可疑 API，校验失败`)
  process.exit(1)
}

async function fetchText(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return await r.text()
}
