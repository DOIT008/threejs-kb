// Three.js 版本升级：一条命令把知识库从当前版本迁移到新 revision。
// 用法：node scripts/bump-version.mjs r188 [--dry-run]
//
// 设计原则（重要）：版本串分两类，处理方式不同——
//   ① 版本指针：指向「当前锁定的版本」，必须跟着改（URL、依赖、脚本文案、官方链接标记）
//   ② 历史事实：描述某版本发生了什么，绝不改（如 r183 用 Timer 取代 Clock、
//      r169+ 要 getHelper()、文件名「动画循环（r187 新写法）」）
// 本脚本只自动处理 ①；对正文里的 r187 叙述只报告不修改，逐条交给人工判断。
//
// 自动完成：
//   - 更新 scripts/version.mjs 的三个常量
//   - 更新 package.json 的 three 依赖
//   - 替换 docs/ 与 examples/ 里的 CDN 版本串 three@0.xxx.0（纯 URL，安全）
//   - 替换「官方文档（旧版本）」标记为新标记（避免 add-official-links 重复插入）
//   - 处理按版本隔离的 API 缓存（删旧缓存，强制下次重新抓源码核对）
//   - 重跑 gen-config / gen-index / add-official-links
//   - 生成 UPGRADE-TODO.md：正文里所有旧版本号的命中，按上下文分类供人工确认
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { REVISION, NPM_VERSION } from './version.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const arg = process.argv[2]
const dryRun = process.argv.includes('--dry-run')

// 参数校验：接受 r188 / 188 / 0.188.0 三种写法，统一成 r188 + 0.188.0
function parseTarget(input) {
  if (!input) return null
  let rev = input
  let npm = null
  if (/^0\.\d+\.\d+$/.test(input)) {
    const n = input.split('.')[1]
    rev = `r${Number(n)}`
    npm = input
  } else if (/^\d+$/.test(input)) {
    rev = `r${Number(input)}`
  } else if (!/^r\d+$/.test(input)) {
    return null
  }
  const num = Number(rev.slice(1))
  npm = npm || `0.${num}.0`
  return { rev, npm, num }
}

const target = parseTarget(arg)
if (!target) {
  console.error('用法: node scripts/bump-version.mjs r188 [--dry-run]')
  console.error('  也接受 188 或 0.188.0 作为目标版本号')
  process.exit(1)
}
if (target.rev === REVISION) {
  console.error(`目标版本 ${target.rev} 与当前版本相同，无需升级`)
  process.exit(1)
}

const OLD_REV = REVISION
const OLD_NPM = NPM_VERSION
const { rev: NEW_REV, npm: NEW_NPM } = target

console.log(`\n=== 版本升级 ${OLD_REV} → ${NEW_REV} (${OLD_NPM} → ${NEW_NPM}) ===`)
if (dryRun) console.log('【DRY RUN】以下操作只预览，不写入文件\n')

// 安全检查：真实升级要求工作区干净，避免把未提交的改动一起卷进版本升级
if (!dryRun) {
  const st = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' }).trim()
  if (st) {
    console.error('工作区有未提交的改动，请先 commit 或 stash 再升级：')
    console.error(st.split('\n').slice(0, 10).join('\n'))
    process.exit(1)
  }
}

const changes = []      // 自动改动计数
function log(msg) { console.log(msg) }

// 收集正文中旧版本号的命中，供人工判断（不自动改）
const manualHits = []

// 递归收集要扫描的源文件（排除构建产物、依赖、校验报告）
const SCAN_DIRS = ['docs', 'examples']
const SCAN_EXT = new Set(['.md', '.html', '.vue', '.mjs', '.js', '.ts'])
const SKIP_PARTS = ['.vitepress/dist', '.vitepress/cache', 'node_modules', 'dist-bak-']

function collectFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    // 统一成正斜杠再判断，兼容 Windows 的反斜杠路径
    const norm = p.split(path.sep).join('/')
    if (SKIP_PARTS.some(s => norm.includes(s))) continue
    if (e.isDirectory()) collectFiles(p, out)
    else if (SCAN_EXT.has(path.extname(e.name))) out.push(p)
  }
  return out
}

const files = SCAN_DIRS.flatMap(d => collectFiles(path.join(ROOT, d)))

for (const file of files) {
  const rel = path.relative(ROOT, file)
  let text = fs.readFileSync(file, 'utf8')
  const before = text

  // ① CDN / npm 版本串：形如 three@0.187.0，纯 URL 或部分路径，替换安全
  const cdnMatches = text.match(new RegExp(`three@${OLD_NPM.replace(/\./g, '\\.')}`, 'g')) || []
  if (cdnMatches.length) {
    text = text.split(`three@${OLD_NPM}`).join(`three@${NEW_NPM}`)
    changes.push({ rel, type: 'CDN/npm 版本串', count: cdnMatches.length })
  }

  // ② 官方 API 链接块标记：官方文档（r187）→ 官方文档（r188），
  //    以及 github blob/r187/ 链接，都是随版本走的指针
  const markMatches = text.match(new RegExp(`官方文档（${OLD_REV}）`, 'g')) || []
  if (markMatches.length) {
    text = text.split(`官方文档（${OLD_REV}）`).join(`官方文档（${NEW_REV}）`)
    changes.push({ rel, type: '官方链接标记', count: markMatches.length })
  }
  const blobMatches = text.match(new RegExp(`three\\.js/blob/${OLD_REV}/`, 'g')) || []
  if (blobMatches.length) {
    text = text.split(`three.js/blob/${OLD_REV}/`).join(`three.js/blob/${NEW_REV}/`)
    changes.push({ rel, type: 'GitHub 源码链接', count: blobMatches.length })
  }

  // ③ 正文里的 r187 叙述：只报告，不自动改。
  //    过滤掉已由 ② 处理过的行（官方文档标记、blob 链接），避免重复报告。
  const lines = text.split('\n')
  lines.forEach((line, i) => {
    if (!line.includes(OLD_REV)) return
    if (line.includes('官方文档') || line.includes('three.js/blob/')) return
    // 排除历史版本里程碑：同一行里还有别的 rNNN，通常是「r183 起…r187…」这类历史叙述
    const revTokens = line.match(/r\d{2,3}/g) || []
    const kind = revTokens.length > 1 ? '历史版本叙述（多版本号）' : '单版本号叙述（需人工判断）'
    manualHits.push({ rel, line: i + 1, kind, text: line.trim().slice(0, 180) })
  })

  if (!dryRun && text !== before) fs.writeFileSync(file, text, 'utf8')
}

// ④ version.mjs：改三个常量
const versionFile = path.join(ROOT, 'scripts', 'version.mjs')
let vText = fs.readFileSync(versionFile, 'utf8')
vText = vText
  .replace(/export const REVISION = '[^']+'/, `export const REVISION = '${NEW_REV}'`)
  .replace(/export const NPM_VERSION = '[^']+'/, `export const NPM_VERSION = '${NEW_NPM}'`)
if (!dryRun) fs.writeFileSync(versionFile, vText, 'utf8')
changes.push({ rel: 'scripts/version.mjs', type: '版本常量', count: 2 })

// ⑤ package.json：改 three 依赖
const pkgFile = path.join(ROOT, 'package.json')
let pkgText = fs.readFileSync(pkgFile, 'utf8')
pkgText = pkgText.replace(/("three"\s*:\s*")\^?[^"]+(")/, `$1^${NEW_NPM}$2`)
if (!dryRun) fs.writeFileSync(pkgFile, pkgText, 'utf8')
changes.push({ rel: 'package.json', type: 'three 依赖', count: 1 })

// ⑥ 按版本隔离的 API 缓存：删旧缓存，让下次校验重新抓新版本源码
const oldCache = path.join(ROOT, `api-methods-cache-${OLD_REV}.json`)
if (fs.existsSync(oldCache)) {
  if (!dryRun) fs.unlinkSync(oldCache)
  changes.push({ rel: path.basename(oldCache), type: '旧版本 API 缓存（删除，强制重抓）', count: 1 })
}

log('\n--- 自动改动汇总 ---')
for (const c of changes) log(`  ${c.type.padEnd(24)} ${String(c.count).padStart(3)} 处  ${c.rel}`)
log(`  合计 ${changes.reduce((s, c) => s + c.count, 0)} 处`)

// ⑦ 生成人工待办清单
const todoLines = [
  `# Three.js ${OLD_REV} → ${NEW_REV} 升级待办`,
  '',
  `本文件由 \`bump-version.mjs\` 自动生成。自动改动已完成，下列 **${manualHits.length} 处正文里的 \`${OLD_REV}\`** 需要人工判断。`,
  '',
  '## 判断原则',
  '',
  '- **要改**：描述「当前版本状态」的叙述，如「本知识库基于 r187」「r187 推荐写法」「r187 里 X 的参数是…」。',
  '- **不改**：描述「某版本历史事实」的叙述，如「r183 用 Timer 取代 Clock」「r186 移除了 PCFSoftShadowMap」「动画循环（r187 新写法）」这个章节名及其所有链接。',
  '- **谨慎**：`r187 起/新增/已移除` 这类说的是「r187 这个时间点发生的事」，升级到 r188 后依然成立，通常不改；但如果新版本又变了，要相应更新。',
  '',
  '## 待确认清单',
  '',
  '| 文件 | 行 | 类型 | 原文 |',
  '|---|---|---|---|',
]
for (const h of manualHits) {
  const safe = h.text.replace(/\|/g, '\\|')
  todoLines.push(`| ${h.rel} | ${h.line} | ${h.kind} | ${safe} |`)
}
todoLines.push('', '## 升级后校验清单', '', [
  '1. `npm install`（更新 package-lock.json 到新版本）',
  '2. `node scripts/verify-api.mjs`（重新抓取新版本源码，重建 API 缓存）',
  '3. `node scripts/audit-deprecated.mjs`（检查新版本新增的弃用 API）',
  '4. `node scripts/check-links.mjs`（确认章节名相关的链接没断）',
  '5. `node scripts/verify-cases.mjs`（案例用新版本 CDN 跑一遍）',
  '6. `npm run docs:build` + 全量校验',
  '7. 逐条处理上表，改完后再跑一次 `node scripts/verify-version.mjs`',
].join('\n'))
const todoFile = path.join(ROOT, 'UPGRADE-TODO.md')
if (!dryRun) fs.writeFileSync(todoFile, todoLines.join('\n') + '\n', 'utf8')
else {
  // dry-run 也预览待办清单：按类型统计 + 前 8 条样例，便于升级前判断
  const byKind = manualHits.reduce((m, h) => { m[h.kind] = (m[h.kind] || 0) + 1; return m }, {})
  log('\n--- 人工待办预览（dry-run，按类型）---')
  for (const [k, n] of Object.entries(byKind)) log(`  ${k}: ${n} 处`)
  log('  样例：')
  for (const h of manualHits.slice(0, 8)) log(`    ${h.rel}:${h.line} [${h.kind}] ${h.text.slice(0, 90)}`)
}

if (!dryRun) {
  log('\n--- 升级后自动执行的脚本 ---')
  for (const s of ['gen-config.mjs', 'gen-index.mjs', 'add-official-links.mjs']) {
    try {
      execFileSync(process.execPath, [path.join(ROOT, 'scripts', s)], { cwd: ROOT, stdio: 'pipe' })
      log(`  OK  ${s}`)
    } catch (e) {
      log(`  FAIL ${s}: ${String(e.stderr || e.message).slice(0, 200)}`)
    }
  }
}

log(`\n待人工确认：${manualHits.length} 处 → ${path.relative(ROOT, todoFile)}`)
log(dryRun ? '\n【DRY RUN 结束，未写入任何文件】' : `\n完成。接下来按 ${path.relative(ROOT, todoFile)} 的校验清单逐项执行。`)
