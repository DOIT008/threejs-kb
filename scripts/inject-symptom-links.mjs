// 给「常见错误速查」36 条症状逐条补「相关篇」列，让「现象 → 知识」一步可达。
// 幂等：重复运行会按 symptom-map.mjs 重写该列。
// 用法：node scripts/inject-symptom-links.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DOC_ROOT, linkTo } from './scan-links.mjs'
import { SYMPTOMS, shortTitle } from './symptom-map.mjs'

const FILE = path.join(DOC_ROOT, '00-学习路径/03 · 常见错误速查.md')
let text = fs.readFileSync(FILE, 'utf8')
const lines = text.split(/\r?\n/)
const byId = new Map(SYMPTOMS.map((s) => [s.id, s]))

// 幂等：先剥掉旧的「相关篇」列（标题/分隔线/每行第 5 格）
const hIdx = lines.findIndex((l) => /^\|\s*#\s*\|.*错误信息/.test(l))
if (hIdx < 0) throw new Error('找不到错误速查表头')
const sepIdx = lines.findIndex((l, i) => i > hIdx && /^\|---/.test(l))
if (sepIdx < 0) throw new Error('找不到表格分隔线')
let end = sepIdx + 1
while (end < lines.length && /^\|\s*\d+\s*\|/.test(lines[end])) end++

const mapped = new Map()
const missing = []
for (const s of SYMPTOMS) {
  const links = []
  for (const rel of s.routes) {
    if (!fs.existsSync(path.join(DOC_ROOT, rel))) { missing.push(rel); continue }
    links.push(linkTo(rel, shortTitle(rel)))
  }
  mapped.set(s.id, links.join('、') || '—')
}

const rebuilt = []
rebuilt[hIdx] = '| # | 错误信息 / 现象 | 原因 | 修复步骤 | 相关篇 |'
rebuilt[sepIdx] = '|---|---|---|---|---|'
for (let i = sepIdx + 1; i < end; i++) {
  const cells = lines[i].split('|').slice(1, -1).map((c) => c.trim().replace(/\|/g, '\\|'))
  const id = Number(cells[0])
  const extra = mapped.get(id)
  if (!extra) throw new Error(`症状 ${id} 没有映射`)
  cells[4] = extra
  rebuilt[i] = `| ${cells.join(' | ')} |`
}
for (let i = 0; i < rebuilt.length; i++) if (rebuilt[i] !== undefined) lines[i] = rebuilt[i]
fs.writeFileSync(FILE, lines.join('\n'), 'utf8')
console.log(`错误速查表已补相关篇：${rebuilt.length - sepIdx - 1} 条；相关篇去重 ${new Set(mapped.values()).size} 组`)
if (missing.length) console.log('跳过不存在的路由：', [...new Set(missing)].join(' ; '))
