// 给 15 篇「精读专题」正文顶部注入「精读路线 · 第 N / 15 站」导航块，
// 把散落在 7 天路线图里的推荐顺序下沉到每一篇的页首——读者不必先记住路线图再读正文。
// 数据源：各篇 deep-dive-guide 块里的「精读专题 N / 15」。
// 幂等：先按标记移除旧块再写入；只对带 deep-dive-guide 标记的篇生效，
//   API / 案例 / 实验室等篇没有线性顺序，不注入，避免乱指。
// 用法：node scripts/add-study-path.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { isTypedPage } from './typed-page.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DOC_ROOT = path.join(ROOT, 'docs')

const START = '<!-- study-path -->'
const END = '<!-- /study-path -->'
const ROUTE_PAGE = '00-学习路径/01 · 7 天学习路线图'
const TOTAL = 15

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'public' || e.name === 'node_modules') continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else if (e.name.endsWith('.md')) out.push(p)
  }
  return out
}

const routeLabel = (rel) => path.basename(rel, '.md').replace(/^[\w-]+\s*·\s*/, '')
const linkTo = (rel, label) => `[${label}](</${rel.replace(/\.md$/, '')}>)`

// 收集精读专题，按编号排序
const stations = []
for (const fp of walk(DOC_ROOT)) {
  const text = fs.readFileSync(fp, 'utf8')
  const hasGuide = text.includes('deep-dive-guide:start')
  // 手写模板页没有 deep-dive-guide 块，但「已迁移的 15 站」仍要参与编号与前后站推导
  const isTypedStation = isTypedPage(text) && /精读路线\s*·\s*第\s*\d+\s*\/\s*15\s*站/.test(text)
  if (!hasGuide && !isTypedStation) continue
  const m = text.match(/精读(?:专题|路线)[^\d]{0,12}(\d+)\s*\/\s*15/)
  if (!m) {
    console.warn(`跳过（有 guide 标记但无编号）: ${path.relative(DOC_ROOT, fp)}`)
    continue
  }
  const n = Number(m[1])
  if (n < 1 || n > TOTAL) {
    console.warn(`跳过（编号越界 ${n}）: ${path.relative(DOC_ROOT, fp)}`)
    continue
  }
  stations.push({ n, fp, rel: path.relative(DOC_ROOT, fp).replace(/\\/g, '/') })
}

const seen = new Set()
for (const s of stations) {
  if (seen.has(s.n)) console.warn(`警告：精读专题 ${s.n} 重复，后者生效`)
  seen.add(s.n)
}
stations.sort((a, b) => a.n - b.n)

const missing = Array.from({ length: TOTAL }, (_, i) => i + 1).filter(n => !seen.has(n))
if (missing.length) console.warn(`警告：精读专题缺号 ${missing.join(', ')}`)

let added = 0, updated = 0, typedSkipped = 0
for (let i = 0; i < stations.length; i++) {
  const cur = stations[i]
  const prev = stations[i - 1]
  const next = stations[i + 1]

  const crumbs = []
  if (prev) crumbs.push(`[← ${String(prev.n).padStart(2, '0')} · ${routeLabel(prev.rel)}](</${prev.rel.replace(/\.md$/, '')}>)`)
  crumbs.push(`**${String(cur.n).padStart(2, '0')} · ${routeLabel(cur.rel)}${prev && next ? '' : ' · ' + (prev ? '终点' : '起点')}**`)
  if (next) crumbs.push(`[${String(next.n).padStart(2, '0')} · ${routeLabel(next.rel)} →](</${next.rel.replace(/\.md$/, '')}>)`)

  const lines = [
    START,
    '',
    `::: tip 精读路线 · 第 ${cur.n} / ${TOTAL} 站`,
    crumbs.join('　｜　'),
  ]
  // 只在起点给出完整路线入口，避免每篇重复
  if (cur.n === 1) lines.push('', `想快速上手？走 ${linkTo(ROUTE_PAGE, '7 天学习路线图')}。`)
  lines.push(':::', END, '')

  let text = fs.readFileSync(cur.fp, 'utf8')
  // 手写模板页的「下一站」块由正文维护，不搬回页首
  if (isTypedPage(text)) { typedSkipped++; continue }
  const hadOld = text.includes(START)
  // 幂等：移除旧块（成对标记）
  text = text.replace(new RegExp(`${START}[\\s\\S]*?${END}\\r?\\n?`), '')

  const nl = text.includes('\r\n') ? '\r\n' : '\n'
  const linesArr = text.split(/\r?\n/)
  const titleIdx = linesArr.findIndex(l => /^#\s/.test(l))
  if (titleIdx === -1) {
    console.warn(`跳过（无标题行）: ${cur.rel}`)
    continue
  }
  const block = lines.join('\n').split('\n')
  linesArr.splice(titleIdx + 1, 0, ...(nl === '\r\n' ? block : block))
  fs.writeFileSync(cur.fp, linesArr.join(nl), 'utf8')
  console.log(`${hadOld ? '更新' : '注入'} ${String(cur.n).padStart(2, '0')}/15: ${cur.rel}`)
  hadOld ? updated++ : added++
}

console.log(`\n完成：注入 ${added} 篇，更新 ${updated} 篇，跳过手写模板页 ${typedSkipped} 篇；共 ${stations.length} 篇精读专题`)
if (missing.length) console.log(`注意：精读专题缺号 ${missing.join(', ')}（这些编号无对应文档）`)
