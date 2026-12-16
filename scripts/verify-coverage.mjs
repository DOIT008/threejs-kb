// 完整性门禁：每篇正文必须有权威落款、知识链路、学习闭环（误区/自检/前置/下一站）。
// 用法：node scripts/verify-coverage.mjs
import { buildCoverage } from './coverage.mjs'

const { rows, groups, gaps } = buildCoverage()
for (const g of groups) {
  console.log(`${g.id} ${g.name}: ${g.total} 篇 · 源 ${g.authority} · 链路 ${g.path} · 闭环 ${g.learning} · 入链 ${g.incoming} · 症状 ${g.symptom}`)
}
if (gaps.length) {
  console.error(`\n完整性缺口 ${gaps.length} 篇：`)
  for (const r of gaps.slice(0, 30)) {
    const miss = ['authority', 'path', 'learning'].filter((k) => !r[k]).join('/')
    console.error(`- ${r.rel} (${miss})`)
  }
  if (gaps.length > 30) console.error(`- 另有 ${gaps.length - 30} 篇`)
  process.exit(1)
}
console.log(`\n完整性 PASS：${rows.length} 篇，全部含权威落款、知识链路与学习闭环`)
