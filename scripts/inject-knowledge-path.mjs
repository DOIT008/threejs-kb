// 给每篇正文注入一行「知识链路」：上游 → 本篇 → 下游 ｜ 出问题看错误速查。
// 数据源：正文里的 ## 前置知识 / ## 下一站 链接；缺失时用全站引用图补齐。
// 幂等：重跑会覆盖旧行。用法：node scripts/inject-knowledge-path.mjs
import fs from 'node:fs'
import path from 'node:path'
import { DOC_ROOT, buildGraph, linkTo, parseLinks } from './scan-links.mjs'
import { shortTitle } from './symptom-map.mjs'

const START = '<!-- kb-path -->'
const SKIP = new Set(['README.md', 'index.md', '00-学习路径/05 · 知识关系图.md'])
const ERROR_PAGE = '00-学习路径/03 · 常见错误速查.md'
// 索引页几乎被所有页面引用，放进链路只会造成噪音
const HUB = new Set([
  'README.md', 'index.md', '00-学习路径/01 · 7 天学习路线图.md',
  '00-学习路径/02 · API 速查总表.md', ERROR_PAGE,
  '00-学习路径/04 · 术语表.md', '00-学习路径/05 · 知识关系图.md',
  '00-学习路径/06 · 官网 API 全索引.md',
])
const { docs, incoming, outgoing, titleMap } = buildGraph()
const byRoute = new Map(docs.map((r) => [r.replace(/\.md$/, ''), r]))

function sectionLinks(lines, heading) {
  const i = lines.findIndex((l) => l.trim() === `## ${heading}`)
  if (i < 0) return []
  const out = []
  let inStudyPath = false
  for (let j = i + 1; j < lines.length; j++) {
    if (lines[j].includes('<!-- study-path -->')) { inStudyPath = true; continue }
    if (inStudyPath) { if (lines[j].includes('<!-- /study-path -->')) inStudyPath = false; continue }
    if (/^##\s/.test(lines[j]) || /^:::\s*details/.test(lines[j])) break
    if (/\[←/.test(lines[j])) continue // 精读路线的「上一篇」不是下一站
    out.push(...parseLinks(lines[j]))
  }
  return [...new Set(out)].map((r) => byRoute.get(r)).filter((r) => r && r !== ERROR_PAGE)
}

function rank(rel, sources) {
  return [...sources]
    .filter((r) => !SKIP.has(r) && !HUB.has(r) && r !== rel && fs.existsSync(path.join(DOC_ROOT, r)))
    .sort((a, b) => a.localeCompare(b, 'zh-CN'))
    .slice(0, 1)
}

let added = 0, updated = 0, skipped = 0
for (const rel of docs) {
  if (SKIP.has(rel)) { skipped++; continue }
  const fp = path.join(DOC_ROOT, rel)
  let text = fs.readFileSync(fp, 'utf8')
  const lines = text.split(/\r?\n/)
  const h1 = lines.findIndex((l) => /^#\s/.test(l))
  if (h1 < 0) { skipped++; continue }

  const up = sectionLinks(lines, '前置知识')
  const down = sectionLinks(lines, '下一站')
  const upClean = up.filter((r) => !HUB.has(r))
  const upFinal = upClean.length ? upClean.slice(0, 1) : rank(rel, incoming.get(rel) || [])
  const downFinal = (down.length ? down : [...(outgoing.get(rel) || [])].map((r) => byRoute.get(r)).filter(Boolean))
    .filter((r) => !HUB.has(r) && !upFinal.includes(r)).slice(0, 1)
  if (!upFinal.length && !downFinal.length) { skipped++; continue }

  const label = (r) => linkTo(r, shortTitle(titleMap.get(r) || r))
  const parts = []
  if (upFinal.length) parts.push(upFinal.map(label).join(' · '))
  parts.push(`**本篇 ${shortTitle(rel)}**`)
  if (downFinal.length) parts.push(downFinal.map(label).join(' · '))
  const line = `> **知识链路**：${parts.join(' → ')} ｜ 出问题看 ${linkTo(ERROR_PAGE, '错误速查')} ${START}`

  const oldIdx = lines.findIndex((l) => l.includes(START))
  if (oldIdx >= 0) lines.splice(oldIdx, 1)

  // 找到 H1 后开篇引用块的最后一行
  let lastQuote = -1
  for (let i = h1 + 1; i < lines.length; i++) {
    if (/^>(?:\s|$)/.test(lines[i])) lastQuote = i
    else if (lines[i].trim() === '') {
      // 引用块中间的空行继续往后看
      let k = i + 1
      while (k < lines.length && lines[k].trim() === '') k++
      if (k < lines.length && /^>(?:\s|$)/.test(lines[k])) { i = k - 1; continue }
      break
    } else break
  }
  if (lastQuote < 0) { skipped++; continue }
  lines.splice(lastQuote + 1, 0, line)
  fs.writeFileSync(fp, lines.join('\n'), 'utf8')
  if (oldIdx >= 0) updated++; else added++
}
console.log(`知识链路：新增 ${added} 篇，更新 ${updated} 篇，跳过 ${skipped} 篇`)
