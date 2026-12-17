// 从 docs/*.md 生成知识工作台用的文章索引 article-index.json
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const DOCS = path.join(ROOT, 'docs')
const out = path.join(DOCS, '.vitepress/theme/kg/article-index.json')

function walk(dir, acc = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, acc)
    else if (e.name.endsWith('.md')) acc.push(p)
  }
  return acc
}

const clean = (s) => (s ? s.replace(/^['"]|['"]$/g, '').trim() : '')
const articles = []
for (const file of walk(DOCS)) {
  const route = path.relative(DOCS, file).replace(/\\/g, '/').replace(/\.md$/, '')
  if (route === 'README' || route === 'index') continue
  const src = fs.readFileSync(file, 'utf8')
  const fm = (src.match(/^---\r?\n([\s\S]*?)\r?\n---/) || [])[1] || ''
  const title = clean((fm.match(/^title:\s*(.+)$/m) || [])[1])
  const type = (fm.match(/^type:\s*(\S+)/m) || [])[1] || 'tutorial'
  const h1 = clean((src.match(/^#\s+(.+)$/m) || [])[1])
  const label = (src.match(/^(\d{2}-[^\n]+)/) || [])[0] || ''
  articles.push({ route, title: title || h1 || path.basename(route), type })
}
articles.sort((a, b) => a.route.localeCompare(b.route, 'zh'))
fs.writeFileSync(out, JSON.stringify(articles, null, 1))
console.log(`[kg-articles] ${articles.length} 篇 → ${path.relative(ROOT, out)}`)
