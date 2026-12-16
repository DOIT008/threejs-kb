// 单篇模板结构校验（CI 质量门禁）
// 用法：node scripts/validate-structure.mjs
// 检查每个手写模板页（template: manual）：
//   1) ::: 容器成对闭合、附录（顶层 details）唯一、附录内不出现标题
//   2) 正文恰好一个 H1，标题下紧跟开篇引用块且含「什么时候看 / 跳过」
//   3) 非参考页具备「常见误区」「读后自检」（允许合并为「自检与常见误区」）
//   4) 非参考页具备「前置知识」「下一站」，均在附录之前且顺序正确
// 退出码：0 通过，1 有问题
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'docs')
function walk(d) {
  let r = []
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f)
    if (fs.statSync(p).isDirectory()) {
      if (f === '.vitepress' || f === 'public') continue
      r = r.concat(walk(p))
    } else if (f.endsWith('.md')) r.push(p)
  }
  return r
}

const files = walk(ROOT)
const issues = []
const stat = { tutorial: 0, guide: 0, explanation: 0, reference: 0 }
for (const f of files) {
  const rel = path.relative(ROOT, f).replace(/\\/g, '/')
  if (rel === 'index.md' || rel === 'README.md') continue
  const t = fs.readFileSync(f, 'utf8')
  const fm = (t.split('---')[1] || '')
  const type = (fm.match(/^type:\s*(\S+)/m) || [])[1] || '?'
  const manual = /^template:\s*manual\s*$/m.test(fm)
  if (!manual) continue
  stat[type] = (stat[type] || 0) + 1
  if (type === 'reference') continue

  const lines = t.split(/\r?\n/)
  let depth = 0, inFence = false, topDetails = 0
  const fenceLines = new Set()
  lines.forEach((ln, i) => {
    if (/^```/.test(ln)) { inFence = !inFence; fenceLines.add(i); return }
    if (inFence) { fenceLines.add(i); return }
    if (/^:::+\s*\w+/.test(ln)) { depth++; if (/^:::\s*details/.test(ln) && depth === 1) topDetails++ }
    else if (/^:::+\s*$/.test(ln)) { depth--; if (depth < 0) issues.push(`${rel}:${i + 1} 多余 :::`) }
  })
  if (depth !== 0) issues.push(`${rel} 容器未闭合 depth=${depth}`)
  if (topDetails > 1) issues.push(`${rel} 多个顶层 details=${topDetails}`)

  let d0 = -1
  for (let i = 0; i < lines.length; i++) {
    if (fenceLines.has(i)) continue
    if (/^:::\s*details/.test(lines[i])) { d0 = i; break }
  }
  if (d0 >= 0) {
    for (let i = d0 + 1; i < lines.length; i++) {
      if (fenceLines.has(i)) continue
      if (/^:::\s*$/.test(lines[i])) break
      if (/^#{1,6}\s/.test(lines[i])) { issues.push(`${rel}:${i + 1} 附录内出现标题: ${lines[i]}`); break }
    }
  }

  const bodyIdx = []
  lines.forEach((l, i) => { if (!fenceLines.has(i)) bodyIdx.push(i) })
  const h1s = bodyIdx.filter((i) => /^#\s/.test(lines[i]))
  if (h1s.length !== 1) issues.push(`${rel} 正文 H1 数量=${h1s.length}`)
  if (h1s.length >= 1) {
    const h1i = h1s[0]
    let ok = false, hasWhen = false
    for (const i of bodyIdx) {
      if (i <= h1i) continue
      if (i > h1i + 10) break
      if (/^>\s*\*\*/.test(lines[i])) ok = true
      if (/^>\s*\*\*/.test(lines[i]) && /什么时候看/.test(lines[i]) && /跳过/.test(lines[i])) hasWhen = true
    }
    if (!ok) issues.push(`${rel} 缺少开篇引用块`)
    else if (!hasWhen) issues.push(`${rel} 开篇引用块缺 什么时候看/跳过`)
  }

  const findH2 = (re) => lines.findIndex((l, i) => !fenceLines.has(i) && /^##\s/.test(l) && re.test(l))
  const ip = findH2(/^## 前置知识\s*$/)
  const inx = findH2(/^## 下一站\s*$/)
  const iMis = findH2(/^## .*(常见误区|容易踩的坑|常见错误|避坑)/)
  const iSelf = findH2(/^## (读后自检|自检|自检与常见误区|读完验收)/)

  // 正文首个 H2（排除前置知识/下一站/误区/自检/附录这些结构性小节）
  const iBody = lines.findIndex((l, i) =>
    !fenceLines.has(i) && /^##\s/.test(l) &&
    !/^(前置知识|下一站|常见误区|读后自检|自检|自检与常见误区|读完验收)/.test(l.replace(/^##\s*/, '')))

  if (ip < 0) issues.push(`${rel} 缺少 ## 前置知识`)
  else {
    if (d0 >= 0 && ip > d0) issues.push(`${rel} 前置知识在附录内/后`)
    // 前置知识应在正文之前：读者开局先判断是否需要先修
    if (iBody >= 0 && ip > iBody) issues.push(`${rel} 前置知识在正文之后（应在开篇引用块后、正文前）`)
  }
  if (inx < 0) issues.push(`${rel} 缺少 ## 下一站`)
  else if (d0 >= 0 && inx > d0) issues.push(`${rel} 下一站在附录内/后`)
  if (ip >= 0 && inx >= 0 && ip > inx) issues.push(`${rel} 前置知识在下一站之后`)

  if (iMis < 0) issues.push(`${rel} 缺少 常见误区 小节`)
  else {
    if (iSelf < 0) issues.push(`${rel} 缺少 读后自检 小节`)
    else if (iMis > iSelf) issues.push(`${rel} 常见误区在自检之后`)
    if (d0 >= 0 && iMis > d0) issues.push(`${rel} 常见误区在附录之后`)
    if (d0 >= 0 && iSelf > d0) issues.push(`${rel} 读后自检在附录之后`)
    if (inx >= 0 && iMis > inx) issues.push(`${rel} 常见误区在下一站之后`)
    if (inx >= 0 && iSelf > inx) issues.push(`${rel} 读后自检在下一站之后`)
  }
}
console.log(JSON.stringify({ stat, issuesCount: issues.length, issues }, null, 1))
if (issues.length) process.exit(1)
