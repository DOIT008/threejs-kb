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
    // 剥离反向引用块：它本身是链接汇总，若不排除会自我繁殖（A 列 B → B 又列 A）
    text = text.replace(/<!-- backlinks -->[\s\S]*?<!-- \/backlinks -->/g, '')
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
