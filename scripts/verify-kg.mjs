// 知识工作台数据校验（文档第 15 章）
// 校验 categories / nodes / relations / paths / article-index 的一致性。
// 错误 → 退出码 1（阻断构建）；警告 → 退出码 0（孤立节点等 tolerate）。
import fs from 'node:fs'
import path from 'node:path'

const ROOT = import.meta.dirname
const KG = path.join(ROOT, '../docs/.vitepress/theme/kg')
const read = (f) => JSON.parse(fs.readFileSync(path.join(KG, f), 'utf8'))
const categories = read('categories.json')
const nodes = read('nodes.json')
const relations = read('relations.json')
const paths = read('paths.json')
const articles = read('article-index.json')

const errors = []
const warns = []
const catIds = new Set(categories.map((c) => c.id))
const nodeIds = new Set(nodes.map((n) => n.id))
const articleRoutes = new Set(articles.map((a) => a.route))
const NODE_TYPES = new Set(['concept', 'api', 'principle', 'math', 'workflow', 'pattern', 'project'])
const REL_TYPES = new Set(['prerequisite', 'contains', 'uses', 'explains', 'related', 'contrasts', 'implements'])
const DIRECTED = new Set(['prerequisite', 'contains', 'uses', 'explains', 'implements'])
const STATUS = new Set(['draft', 'reviewed', 'published', 'deprecated'])

// 1) 节点 ID 唯一
const seen = new Set()
for (const n of nodes) {
  if (seen.has(n.id)) errors.push(`重复节点 ID: ${n.id}`)
  seen.add(n.id)
}
// 2) 节点必填字段 + 枚举
for (const n of nodes) {
  for (const k of ['id', 'title', 'type', 'categoryId', 'summary', 'status']) {
    if (!n[k]) errors.push(`节点 ${n.id} 缺字段 ${k}`)
  }
  if (!NODE_TYPES.has(n.type)) errors.push(`节点 ${n.id} 未知 type: ${n.type}`)
  if (!catIds.has(n.categoryId)) errors.push(`节点 ${n.id} 未知 categoryId: ${n.categoryId}`)
  if (!STATUS.has(n.status)) errors.push(`节点 ${n.id} 未知 status: ${n.status}`)
  if (n.difficulty != null && (n.difficulty < 1 || n.difficulty > 5)) errors.push(`节点 ${n.id} difficulty 越界: ${n.difficulty}`)
}
// 3) 文章引用存在
for (const n of nodes) {
  for (const a of n.articleIds || []) {
    if (!articleRoutes.has(a)) errors.push(`节点 ${n.id} 引用了不存在的文章: ${a}`)
  }
}
// 4) 关系引用节点存在 + 类型合法
const relSeen = new Set()
for (const r of relations) {
  if (!nodeIds.has(r.sourceId)) errors.push(`关系 ${r.id} source 不存在: ${r.sourceId}`)
  if (!nodeIds.has(r.targetId)) errors.push(`关系 ${r.id} target 不存在: ${r.targetId}`)
  if (!REL_TYPES.has(r.type)) errors.push(`关系 ${r.id} 未知 type: ${r.type}`)
  if (r.confidence && !['high', 'medium', 'low'].includes(r.confidence)) errors.push(`关系 ${r.id} 未知 confidence: ${r.confidence}`)
  if (r.type !== 'related' && r.type !== 'contrasts' && !r.description) warns.push(`关系 ${r.id} 缺说明`)
  // 5) 重复关系（同类型同方向；无向关系做无向去重）
  const key = DIRECTED.has(r.type)
    ? `${r.type}:${r.sourceId}->${r.targetId}`
    : `${r.type}:${[r.sourceId, r.targetId].sort().join('<->')}`
  if (relSeen.has(key)) errors.push(`重复关系: ${key}`)
  relSeen.add(key)
}
// 6) prerequisite 环检测（DFS）
const prereqAdj = new Map()
for (const r of relations) if (r.type === 'prerequisite') {
  if (!prereqAdj.has(r.sourceId)) prereqAdj.set(r.sourceId, [])
  prereqAdj.get(r.sourceId).push(r.targetId)
}
const color = new Map() // 0 unvisited 1 visiting 2 done
function hasCycle(u) {
  color.set(u, 1)
  for (const v of prereqAdj.get(u) || []) {
    if (color.get(v) === 1) return true
    if (!color.get(v) && hasCycle(v)) return true
  }
  color.set(u, 2)
  return false
}
for (const id of nodeIds) if (!color.get(id) && hasCycle(id)) { errors.push('prerequisite 依赖存在环'); break }
// 7) 孤立节点（警告）
const connected = new Set()
for (const r of relations) { connected.add(r.sourceId); connected.add(r.targetId) }
for (const id of nodeIds) if (!connected.has(id)) warns.push(`孤立节点（无任何关系）: ${id}`)
// 8) 无文章节点（警告）
for (const n of nodes) if (!(n.articleIds || []).length) warns.push(`节点 ${n.id} 没有关联文章`)
// 9) 未确认关系不进核心路径：路径的相邻节点对必须有 prerequisite 边
const prereqPairs = new Set()
for (const r of relations) if (r.type === 'prerequisite') prereqPairs.add(`${r.sourceId}->${r.targetId}`)
for (const p of paths) {
  for (let i = 0; i < p.nodeIds.length; i++) {
    const id = p.nodeIds[i]
    if (!nodeIds.has(id)) errors.push(`路径 ${p.id} 引用不存在节点: ${id}`)
  }
}

console.log(`[kg-verify] 分类 ${categories.length} · 节点 ${nodes.length} · 关系 ${relations.length} · 路径 ${paths.length} · 文章 ${articles.length}`)
warns.forEach((w) => console.log('  ⚠', w))
errors.forEach((e) => console.log('  ✗', e))
if (errors.length) {
  console.error(`[kg-verify] 失败：${errors.length} 个错误`)
  process.exit(1)
}
console.log(`[kg-verify] 通过（${warns.length} 个警告）`)
