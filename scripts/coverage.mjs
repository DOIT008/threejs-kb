// 完整性覆盖矩阵的数据源：分组 × 类型 × 权威落款/知识链路/误区自检/入链/症状检索。
// 被 gen-relation-map.mjs（生成可见矩阵）与 verify-coverage.mjs（CI 门禁）共用。
import fs from 'node:fs'
import path from 'node:path'
import { DOC_ROOT, collectDocs, buildGraph } from './scan-links.mjs'
import { SYMPTOMS } from './symptom-map.mjs'

export const GROUP_LABEL = {
  '00': '学习路径', '01': '基础入门', '02': '核心概念', '03': '动画与交互',
  '04': '进阶特性', '05': '实战与排错', '06': 'API 速查手册', '07': '实战案例集',
  '08': 'Vue3 集成案例', '09': '生产级专题', '10': '数字孪生与数字工厂',
  '11': '交互实验室', '12': '更多实战案例', '13': '原理解释', '14': 'GLSL 系统教程', '15': '核心专题',
}
const SKIP = new Set(['README.md', 'index.md', '00-学习路径/05 · 知识关系图.md'])

export function buildCoverage() {
  const { docs, incoming, titleMap } = buildGraph()
  const symptomRoutes = new Set(SYMPTOMS.flatMap((s) => s.routes))
  const rows = []
  for (const rel of docs) {
    if (SKIP.has(rel)) continue
    const raw = fs.readFileSync(path.join(DOC_ROOT, rel), 'utf8')
    const type = raw.match(/^type:\s*(\S+)/m)?.[1] || 'tutorial'
    const group = rel.slice(0, 2)
    rows.push({
      rel, group, groupName: GROUP_LABEL[group] || group, type,
      title: titleMap.get(rel) || rel,
      authority: raw.includes('<!-- authority -->'),
      path: raw.includes('<!-- kb-path -->'),
      learning: type === 'reference' || (
        /^## .*(常见误区|容易踩的坑|常见错误|避坑)/m.test(raw) &&
        /^## (读后自检|自检|自检与常见误区|读完验收)/m.test(raw) &&
        /^## 前置知识\s*$/m.test(raw) && /^## 下一站\s*$/m.test(raw)
      ),
      incoming: (incoming.get(rel)?.size || 0) > 0,
      symptom: symptomRoutes.has(rel),
    })
  }
  const byGroup = new Map()
  for (const r of rows) {
    let g = byGroup.get(r.group)
    if (!g) {
      g = { id: r.group, name: r.groupName, total: 0, authority: 0, path: 0, learning: 0, incoming: 0, symptom: 0 }
      byGroup.set(r.group, g)
    }
    g.total++
    for (const k of ['authority', 'path', 'learning', 'incoming', 'symptom']) if (r[k]) g[k]++
  }
  const groups = [...byGroup.values()].sort((a, b) => a.id.localeCompare(b.id))
  const gaps = rows.filter((r) => !r.authority || !r.path || !r.learning)
  return { rows, groups, gaps }
}
