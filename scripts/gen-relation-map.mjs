// 生成「知识关系图」页面：把全站引用关系汇总成一张可双向查找的总索引。
// 数据源：scan-links.mjs 全站扫描 + api-pairings.mjs 高频搭配。
// 用法：node scripts/gen-relation-map.mjs
import fs from 'node:fs'
import path from 'node:path'
import { buildGraph, linkTo, DOC_ROOT } from './scan-links.mjs'
import { PAIRS } from './api-pairings.mjs'
import { SYMPTOMS, shortTitle } from './symptom-map.mjs'
import { buildCoverage, GROUP_LABEL } from './coverage.mjs'

const OUT = path.join(DOC_ROOT, '00-学习路径/05 · 知识关系图.md')
const { docs, incoming, outgoing, titleMap } = buildGraph()
// 内容篇数：分组目录下的文档，不含首页 index.md 与总索引 README.md
const contentCount = docs.filter(r => r !== 'README.md' && r !== 'index.md').length

const groupOf = rel => {
  const g = rel.slice(0, 2)
  return GROUP_LABEL[g] || g
}
const byCount = (a, b) => {
  const ca = incoming.get(a)?.size || 0
  const cb = incoming.get(b)?.size || 0
  return cb - ca || titleMap.get(a).localeCompare(titleMap.get(b), 'zh-CN')
}

let md = `# 知识关系图

把全站 ${contentCount} 篇文档的引用关系汇总到一页，解决「知道一个 API，却不知道它在哪些文章里用」和「一篇教程还牵出哪些知识点」的问题。

::: tip 怎么用
- **从 API 找知识**：看「API 手册 → 被谁引用」，点过去能看到它在真实场景里怎么用。
- **从知识找 API**：看「常用搭配速查」，知道一个 API 该和谁配。
- **找枢纽**：看「高频引用节点」，被引最多的通常是核心概念，优先吃透。
:::

::: info 引用数怎么算的
只统计**正文里的真实引用**——自动注入的「常用 API / 常见搭配」块、文末反向引用块都不计入，否则每个案例都会给 API 05/06/03/08 各投一票，让排名变成脚本覆盖率而非知识权重。所以这里的「被引用」数字可能比你看到的链接总数小，但更能反映哪些概念是真正的主干。
:::

`

// 0) 语义级知识图谱已独立成页（见「07 · 知识图谱」），此处只留引导链接
md += `## 概念语义图谱（可交互）

本页下面的表看的是「文档引用关系」。概念之间的关系——读懂一个概念要先懂什么、它和谁容易混、底层原理在哪——加上**掌握状态标记**，已经单独做成一张占满整页宽度的交互图谱：

👉 **[打开「知识图谱」独立页](/00-学习路径/07%20%C2%B7%20%E7%9F%A5%E8%AF%86%E5%9B%BE%E8%B0%B1)**（支持一键全屏，节点看得更清楚）

::: tip 两种关系别搞混
- **概念语义图谱**（独立页）：手工维护的主干概念关系，回答「A 和 B 是什么关系」，可标记掌握状态。
- **文档引用关系**（本页下表）：脚本自动统计的链接关系，回答「这个 API 被哪些文章引用」。

想按自己的掌握程度聚焦、按集群放大查看，去独立页用「只看未掌握 / 集群筛选 / 全屏」；想查某个 API 的引用，用本页下表。
:::

`

// 1) 高频引用节点
const hubs = [...docs].filter(r => (incoming.get(r)?.size || 0) >= 3).sort(byCount).slice(0, 20)
md += `## 高频引用节点

被引越多的页面越接近主干。这些是整站的核心，优先吃透：

| 页面 | 分类 | 被引用 | 它引用了 |
|---|---|---:|---:|
`
for (const rel of hubs) {
  const inc = incoming.get(rel)?.size || 0
  const out = outgoing.get(rel)?.size || 0
  md += `| ${linkTo(rel, titleMap.get(rel))} | ${groupOf(rel)} | ${inc} | ${out} |\n`
}
md += `\n`

// 2) API 手册反查
const apis = docs.filter(r => r.startsWith('06-API速查手册/')).sort(byCount)
md += `## API 手册 → 被谁引用

每篇 API 手册后面列出引用它的文档。没被引用的手册按分类放在最后，不代表不重要，只是本站在其他篇里没直接链过去。

`
for (const api of apis) {
  const src = incoming.get(api)
  const name = titleMap.get(api)
  if (!src || src.size === 0) {
    md += `<details>\n<summary>${name} · 暂无直接引用</summary>\n\n可去 [API 速查总表](</00-学习路径/02 · API 速查总表>) 按功能定位。\n\n</details>\n\n`
    continue
  }
  const list = [...src].sort((a, b) => titleMap.get(a).localeCompare(titleMap.get(b), 'zh-CN'))
  md += `<details>\n<summary>${name} · 被 ${list.length} 篇引用</summary>\n\n`
  for (const s of list) md += `- ${linkTo(s, `${titleMap.get(s)}（${groupOf(s)}）`)}\n`
  md += `\n</details>\n\n`
}

// 3) 常用搭配速查
md += `## 常用搭配速查

从 ${PAIRS.length} 组高频搭配里挑重点，回答「这个 API 一般和谁一起用」。完整说明见各 API 手册的「常见搭配」区块。

| API A | API B | 为什么搭配 |
|---|---|---|
`
for (const p of PAIRS) {
  const text = p.text.replace(/`/g, '').replace(/\|/g, '\\|')
  md += `| \`${p.a}\` | \`${p.b}\` | ${text} |\n`
}
md += `\n`

// 4) 按主题的知识链
md += `## 按主题的知识链

精选 15 篇精读专题的串联关系，适合按顺序读：

| 阶段 | 起点 | 下一篇 | 再下一跳 |
|---|---|---|---|
| 渲染入门 | [第一个 3D 场景](</01-基础入门/03 · 第一个 3D 场景>) | [三件套详解](</01-基础入门/04 · 三件套详解>) | [坐标与变换](</02-核心概念/06 · 坐标与变换>) |
| 核心能力 | [几何体与材质](</02-核心概念/05 · 几何体与材质>) | [光照与阴影](</02-核心概念/07 · 光照与阴影>) | [纹理贴图](</04-进阶特性/11 · 纹理贴图>) |
| 动画交互 | [动画循环](</03-动画与交互/08 · 动画循环（r187 新写法）>) | [射线拾取](</03-动画与交互/10 · 鼠标交互与射线拾取>) | [动画系统 API](</06-API速查手册/API 13 · 动画系统全参考>) |
| 进阶表现 | [后期处理](</04-进阶特性/13 · 后期处理>) | [着色器入门](</04-进阶特性/14 · 着色器入门>) | [后期处理 API](</06-API速查手册/API 16 · 后期处理全参考>) |
| 生产治理 | [内存管理](</09-生产级专题/01 · 内存管理与泄漏排查>) | [glTF 优化](</09-生产级专题/02 · glTF 优化管线>) | [性能剖析](</09-生产级专题/03 · 性能剖析与调优>) |
| 框架落地 | [Vue3 响应式避坑](</08-Vue3集成案例/Vue3-09 · 响应式避坑专章>) | [Vue3 数字工厂](</10-数字孪生与数字工厂/07 · Vue3 数字工厂完整实战>) | — |

`

// 5) 现象 → 知识：遇到问题时从这里跳到相关篇
const symptomRows = SYMPTOMS.map((s) => {
  const words = s.keywords.slice(0, 3).join(' / ').replace(/\|/g, '\\|')
  const links = s.routes.map((r) => linkTo(r, shortTitle(r))).join('、')
  return `| ${words} | ${links} |`
}).join('\n')
md += `## 按症状 / 问题找知识

遇到报错现象或想做某件事却不知去哪篇时，用这张表反查。完整错误信息与修复步骤见 [常见错误速查](</00-学习路径/03 · 常见错误速查>)，搜索框也支持直接搜这些说法。

| 现象 / 问题说法 | 去看这些篇 |
|---|---|
${symptomRows}

`

// 6) 完整性覆盖矩阵
const cov = buildCoverage()
const covRows = cov.groups.map((g) =>
  `| ${g.id} ${g.name} | ${g.total} | ${g.authority} | ${g.path} | ${g.learning} | ${g.incoming} | ${g.symptom} |`
).join('\n')
md += `## 完整性覆盖矩阵

| 分组 | 页数 | 有权威落款 | 有知识链路 | 有学习闭环 | 有入链 | 可按症状检索 |
|---|---:|---:|---:|---:|---:|---:|
${covRows}

矩阵统计本页以外的 ${cov.rows.length} 篇正文（本页自身由脚本生成，不重复计入）。「学习闭环」指误区 + 自检 + 前置知识 + 下一站（参考页不要求）。「有入链」统计正文真实引用，不含自动注入块；叶子页没有入链是正常的，但要能通过知识链路和搜索到达。缺口由 \`scripts/verify-coverage.mjs\` 在 CI 中把关。

::: warning 关于自动生成
本页由 \`scripts/gen-relation-map.mjs\` 生成，反向引用块由 \`scripts/add-backlinks.mjs\` 注入。新增或改名文档后重跑这两个脚本即可，不要手工改本页和文末的引用块。
:::
`

fs.writeFileSync(OUT, md, 'utf8')
console.log(`知识关系图已生成：${OUT}`)
console.log(`  高频节点 ${hubs.length} 个，API 手册 ${apis.length} 篇，搭配 ${PAIRS.length} 组`)
