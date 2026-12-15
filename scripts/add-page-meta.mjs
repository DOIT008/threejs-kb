// 把 scripts/page-meta.mjs 的元数据补进各篇 frontmatter（只增不改已有字段）。
// 用法：node scripts/add-page-meta.mjs [--check]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { pageMeta } from './page-meta.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DOC_ROOT = path.join(ROOT, 'docs')
const CHECK_ONLY = process.argv.includes('--check')

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else if (e.name.endsWith('.md')) out.push(p)
  }
  return out
}

function splitFm(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!m) return { fmLines: [], body: text, had: false }
  return { fmLines: m[1].split(/\r?\n/), body: text.slice(m[0].length), had: true }
}

const ORDER = ['type', 'description', 'level', 'template']
let added = 0
let unchanged = 0
const missingMeta = []

for (const fp of walk(DOC_ROOT)) {
  const rel = path.relative(DOC_ROOT, fp).replace(/\\/g, '/')
  if (rel === 'index.md' || rel === 'README.md') continue
  const meta = pageMeta[rel]
  if (!meta) {
    missingMeta.push(rel)
    continue
  }
  const raw = fs.readFileSync(fp, 'utf8')
  const eol = raw.includes('\r\n') ? '\r\n' : '\n'
  const { fmLines, body, had } = splitFm(raw)

  const existing = new Map()
  for (let i = 0; i < fmLines.length; i++) {
    const m = fmLines[i].match(/^(\w+):\s*(.*)$/)
    if (m) existing.set(m[1], i)
  }

  let changed = false
  for (const key of ORDER) {
    if (meta[key] == null) continue
    if (existing.has(key)) continue
    const line = `${key}: ${meta[key]}`
    // 按固定顺序插到已有字段之后；没有则追加
    let insertAt = fmLines.length
    for (let j = ORDER.indexOf(key) - 1; j >= 0; j--) {
      const prev = ORDER[j]
      if (existing.has(prev)) {
        insertAt = existing.get(prev) + 1
        break
      }
    }
    if (insertAt === fmLines.length) {
      for (let j = ORDER.indexOf(key) + 1; j < ORDER.length; j++) {
        const next = ORDER[j]
        if (existing.has(next)) {
          insertAt = existing.get(next)
          break
        }
      }
    }
    fmLines.splice(insertAt, 0, line)
    // 重新建立索引
    existing.clear()
    for (let i = 0; i < fmLines.length; i++) {
      const m = fmLines[i].match(/^(\w+):\s*/)
      if (m) existing.set(m[1], i)
    }
    changed = true
  }

  if (!changed) {
    unchanged++
    continue
  }
  added++
  const next = `---${eol}${fmLines.join(eol)}${eol}---${eol}${had ? '' : eol}${body}`
  if (!CHECK_ONLY) fs.writeFileSync(fp, next, 'utf8')
}

if (missingMeta.length) {
  console.error('缺少元数据：')
  for (const rel of missingMeta) console.error('  ' + rel)
  process.exitCode = 1
}
console.log(`${CHECK_ONLY ? '[check] ' : ''}写入 ${added} 篇，已完整 ${unchanged} 篇，缺元数据 ${missingMeta.length} 篇`)
