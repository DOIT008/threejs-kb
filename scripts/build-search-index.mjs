// 构建后生成「按分组拆分的本地搜索索引」与页面元数据
// 用法：node scripts/build-search-index.mjs（由 npm run docs:build 在 vitepress build 之后自动执行）
// 产物：
//   docs/.vitepress/dist/search-index/manifest.json   分组清单 + 页面 type/level/group 映射
//   docs/.vitepress/dist/search-index/g-<分组号>.json  各组 MiniSearch 索引（前端按需懒加载）
//   docs/.vitepress/theme/search-meta.json            元数据副本（dev 回退用，入库）
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import MiniSearch from 'minisearch'
import { searchTokenize } from '../docs/.vitepress/search-tokenize.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DOCS = path.join(ROOT, 'docs')
const DIST = path.join(DOCS, '.vitepress/dist')
const OUT = path.join(DIST, 'search-index')

const TYPE_LABELS = { tutorial: '教程', guide: '指南', explanation: '解释', reference: '参考', case: '案例' }
const CASE_DIRS = /^(07|08|12)-/

function walk(dir, filter, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, filter, out)
    else if (filter(p)) out.push(p)
  }
  return out
}

const htmlFiles = walk(DIST, (p) => p.endsWith('.html'))
  .map((p) => path.relative(DIST, p).replace(/\\/g, '/'))
  .filter((rel) => rel !== '404.html' && rel !== 'index.html' && rel !== 'README.html' && !rel.startsWith('assets/') && !rel.startsWith('search-index/'))

const headingRegex = /<h(\d*).*?>(.*?<a.*? href="#.*?".*?(?:.*?)<\/a>)<\/h\1>/gi
const headingContentRegex = /(.*?)<a.*? href="#(.*?)".*?>.*?<\/a>/i
const stripTags = (s) => s.replace(/<[^>]*>/g, '')
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', times: '×', middot: '·', mdash: '—', ndash: '–', hellip: '…', rarr: '→', larr: '←', laquo: '«', raquo: '»' }
function decodeEntities(s) {
  return s.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, g) => {
    if (g[0] === '#') {
      const code = g[1] === 'x' || g[1] === 'X' ? parseInt(g.slice(2), 16) : parseInt(g.slice(1), 10)
      return Number.isFinite(code) ? String.fromCodePoint(code) : m
    }
    return NAMED[g] !== undefined ? NAMED[g] : m
  })
}
const cleanText = (s) => decodeEntities(s).replace(/\u200B/g, '').replace(/\s+/g, ' ').trim()

function splitSections(html) {
  const out = []
  // 去掉页尾折叠附录（与构建期 _render 的 stripAutoBlocks 口径一致：附录不进索引）
  let clean = html.replace(/<details[\s\S]*?<\/details>/g, '')
  if (/<details/i.test(clean)) {
    // 理论上不会发生；稳妥起见再清一次
    clean = clean.replace(/<details[\s\S]*$/i, '')
  }
  const parts = clean.split(headingRegex)
  parts.shift()
  let parentTitles = []
  for (let i = 0; i < parts.length; i += 3) {
    const level = parseInt(parts[i], 10) - 1
    const heading = parts[i + 1]
    const content = parts[i + 2]
    const hm = headingContentRegex.exec(heading)
    const title = cleanText(stripTags(hm?.[1] ?? ''))
    const anchor = hm?.[2] ?? ''
    const text = cleanText(stripTags(content ?? ''))
    if (!title || !text) continue
    let titles = parentTitles.slice(0, Math.max(0, level))
    titles[level] = title
    titles = titles.filter(Boolean)
    out.push({ anchor, titles, text })
    if (level === 0) parentTitles = [title]
    else parentTitles[level] = title
  }
  return out
}

function pageInfo(relHtml) {
  // relHtml: "02-核心概念/05 · 几何体与材质.html"
  const route = relHtml.replace(/\.html$/, '')
  const md = path.join(DOCS, route + '.md')
  let fm = ''
  if (fs.existsSync(md)) {
    const raw = fs.readFileSync(md, 'utf8')
    fm = (raw.match(/^---\r?\n([\s\S]*?)\r?\n---/) || [])[1] || ''
  }
  let type = (fm.match(/^type:\s*(\S+)/m) || [])[1] || 'tutorial'
  const level = (fm.match(/^level:\s*(\S+)/m) || [])[1] || ''
  const dir = route.includes('/') ? route.split('/')[0] : ''
  const groupMatch = dir.match(/^(\d+)-(.+)$/)
  const groupId = groupMatch ? groupMatch[1] : '00'
  const groupName = groupMatch ? `${groupMatch[1]} ${groupMatch[2]}` : '其他'
  const isCase = CASE_DIRS.test(dir) || /\/案例\s*\d+/.test(route)
  if (isCase) type = 'case'
  return { route, type, level, groupId, groupName, isCase }
}

const groupsMap = new Map() // groupId -> { id, name, index, count, titles:Set }
const pagesMeta = {}
let totalSections = 0

for (const h of htmlFiles) {
  const info = pageInfo(h)
  const rawHtml = fs.readFileSync(path.join(DIST, h), 'utf8')
  const start = rawHtml.indexOf('class="vp-doc')
  if (start < 0) continue
  const end = rawHtml.lastIndexOf('</main>')
  let content = rawHtml.slice(start, end > start ? end : undefined)
  const sections = splitSections(content)
  if (!sections.length) continue
  let g = groupsMap.get(info.groupId)
  if (!g) {
    g = {
      id: info.groupId,
      name: info.groupName,
      index: new MiniSearch({
        fields: ['title', 'titles', 'text'],
        storeFields: ['title', 'titles'],
        tokenize: searchTokenize,
      }),
      count: 0,
      titles: new Set(),
    }
    groupsMap.set(info.groupId, g)
  }
  pagesMeta[info.route] = { type: info.type, level: info.level, g: info.groupId }
  g.titles.add(info.route)
  for (const s of sections) {
    const id = s.anchor ? `${info.route}#${s.anchor}` : info.route
    g.index.add({
      id,
      text: s.text,
      title: s.titles[s.titles.length - 1],
      titles: s.titles.slice(0, -1),
    })
    g.count++
    totalSections++
  }
}

fs.rmSync(OUT, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })
const groups = [...groupsMap.values()].sort((a, b) => a.id.localeCompare(b.id))
const manifest = { version: 1, totalSections, groups: [], pages: pagesMeta }
for (const g of groups) {
  const file = `g-${g.id}.json`
  const json = JSON.stringify(g.index.toJSON())
  fs.writeFileSync(path.join(OUT, file), json)
  manifest.groups.push({ id: g.id, name: g.name, file, pages: g.titles.size, sections: g.count })
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest))
fs.writeFileSync(path.join(DOCS, '.vitepress/theme/search-meta.json'), JSON.stringify({ groups: manifest.groups, pages: pagesMeta }))
console.log(
  `[search-index] 分组 ${groups.length} · 页面 ${htmlFiles.length} · 检索段 ${totalSections} · 产物 ` +
    groups.map((g) => `${g.id}:${(g.count / 1).toFixed(0)}`).join(' ') +
    ` · 共 ${(fs.readdirSync(OUT).reduce((s, f) => s + fs.statSync(path.join(OUT, f)).size, 0) / 1024 / 1024).toFixed(2)} MB`
)
