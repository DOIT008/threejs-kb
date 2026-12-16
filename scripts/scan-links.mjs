// 公共模块：扫描 docs/ 下所有 Markdown，解析站内链接，构建正反向映射。
// 供 add-backlinks.mjs / gen-relation-map.mjs 复用，避免两处解析逻辑不一致。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const DOC_ROOT = path.join(ROOT, 'docs')

// 这些页面本身是「链接汇总」，不该算作普通引用来源（否则每篇都显示被索引页引用）
export const EXCLUDE_SOURCES = new Set([
  'README.md',          // docs/README.md 总索引
  'index.md',           // docs/index.md 首页
  '00-学习路径/05 · 知识关系图.md',
])

// 递归收集 docs 下所有 .md（排除 .vitepress / public / node_modules）
export function collectDocs() {
  const out = []
  const walk = dir => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.') || e.name === 'public' || e.name === 'node_modules') continue
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.name.endsWith('.md')) out.push(path.relative(DOC_ROOT, p).replace(/\\/g, '/'))
    }
  }
  walk(DOC_ROOT)
  return out.sort()
}

// 剥离一段由成对标记包裹的「非正文」块（如 backlinks）。
function stripPairedBlock(text, mark) {
  const start = `<!-- ${mark} -->`
  const end = `<!-- /${mark} -->`
  const i = text.indexOf(start)
  if (i === -1) return text
  const j = text.indexOf(end, i + start.length)
  return j === -1 ? text.slice(0, i) : text.slice(0, i) + text.slice(j + end.length)
}

// 剥离案例页脚的注入块：标记（可能连续多个）+ 紧随其后的一个 ::: 容器。
// 结构示例：<!-- case-api-links -->\n<!-- case-api-pairings -->\n\n::: tip 相关 API\n...\n:::
function stripInjectedTip(text) {
  // 从任一注入标记起，向后找到第一个 ::: tip 容器的起始与它对应的收尾 :::
  const markRe = /<!--\s*case-(?:api-links|api-pairings)\s*-->/
  const first = text.search(markRe)
  if (first === -1) return text
  // 跳过所有连续的注入标记和空白，定位到容器 :::
  const afterMarks = text.slice(first).replace(/(?:<!--\s*case-(?:api-links|api-pairings)\s*-->\s*)+/, '')
  const tipIdx = afterMarks.indexOf(':::')
  if (tipIdx === -1) return text.slice(0, first)
  const bodyStart = first + (text.slice(first).length - afterMarks.length) + tipIdx
  // 容器的收尾：从容器起始后找第一个独立成行的 :::
  const body = text.slice(bodyStart + 3)
  const closeRel = body.search(/\r?\n:::\s*(?:\r?\n|$)/)
  const stop = closeRel === -1
    ? text.length
    : bodyStart + 3 + closeRel + body[closeRel].length + 3
  return text.slice(0, first) + text.slice(stop)
}

// 从正文中解析站内链接目标，返回去掉 .md、去掉锚点的相对路由
export function parseLinks(text) {
  const targets = []
  // 支持 [x](</a b>) / [x](/a b) / [x](./a.md) / [x](a.md)
  // 尖括号包裹的路由含空格，必须先把 <...> 整体取出，再按 ) 拆分
  const re = /\[[^\]]*\]\(\s*(<[^>]+>|[^)]+)\s*\)/g
  for (const m of text.matchAll(re)) {
    let raw = (m[1] || '').trim()
    if (raw.startsWith('<') && raw.endsWith('>')) raw = raw.slice(1, -1).trim()
    if (!raw || /^(https?:|mailto:|#)/i.test(raw)) continue
    raw = raw.split('#')[0].split('?')[0]
    if (/^(https?:)?\/\//i.test(raw)) continue
    if (raw.endsWith('.md')) raw = raw.slice(0, -3)
    if (raw.startsWith('./')) raw = raw.slice(2)
    if (raw.startsWith('/')) raw = raw.slice(1)
    try { raw = decodeURIComponent(raw) } catch { /* 原样 */ }
    if (raw) targets.push(raw)
  }
  return targets
}

// 构建 target(路由) → Set(来源 rel)；同时给出 titleMap(rel → 显示名)
export function buildGraph() {
  const docs = collectDocs()
  const byRoute = new Map()
  for (const rel of docs) {
    const noExt = rel.replace(/\.md$/, '')
    byRoute.set(noExt, rel)
  }
  const incoming = new Map()   // target rel → Set(source rel)
  const outgoing = new Map()   // source rel → Set(target rel)
  const titleMap = new Map()   // rel → 显示名

  for (const rel of docs) {
    const name = path.basename(rel, '.md')
    titleMap.set(rel, name)
    if (EXCLUDE_SOURCES.has(rel)) continue

    let text = fs.readFileSync(path.join(DOC_ROOT, rel), 'utf8')
    // 剥离「非正文」的链接汇总块，避免它们污染引用权重：
    // 1) 反向引用块：本身是链接汇总，不排除会自我繁殖（A 列 B → B 又列 A）
    text = stripPairedBlock(text, 'backlinks')
    // 1b) 精读专题页首的「精读路线」导航块：指向上一站/下一站，是脚本生成的目录，
    //     若计入会把相邻精读篇互相投成一等引用。它表达的是学习顺序，不是知识引用。
    text = stripPairedBlock(text, 'study-path')
    // 2) 案例页脚的「常用 API / 常见搭配」块：由脚本批量注入，
    //    每篇都列同样的 API 05/06/03/08，会把这几个手册的「被引用」灌到 30+，
    //    使「高频节点 = 核心概念」的排名失真。它是模板产物，不算作者正文引用。
    text = stripInjectedTip(text)
    // 「知识链路」是自动生成的导航行，不代表作者的正文引用
    text = text.replace(/^> \*\*知识链路\*\*：.*$/gm, '')
    const links = parseLinks(text)
    for (const targetRoute of links) {
      const targetRel = byRoute.get(targetRoute)
      if (!targetRel || targetRel === rel) continue
      if (!incoming.has(targetRel)) incoming.set(targetRel, new Set())
      incoming.get(targetRel).add(rel)
      if (!outgoing.has(rel)) outgoing.set(rel, new Set())
      outgoing.get(rel).add(targetRel)
    }
  }
  return { docs, incoming, outgoing, titleMap }
}

// 生成指向某文档路由的 Markdown 链接（含空格路径用尖括号）
export function linkTo(rel, label) {
  const route = rel.replace(/\.md$/, '')
  return `[${label}](</${route}>)`
}
