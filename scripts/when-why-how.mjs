// 为全部内容文档补「什么时候用 / 为什么用 / 怎么用」三个维度。
// 数据在 notes.mjs，内容按每篇主题定制，不套模板。
// 幂等：已插入的文档跳过。用法：node scripts/when-why-how.mjs
import fs from 'node:fs'
import path from 'node:path'
import { notes } from './notes.mjs'

const ROOT = path.resolve(import.meta.dirname, '..')
const DOC_ROOT = path.join(ROOT, 'docs')
const MARK = '<!-- when-why-how -->'

let changed = 0
let skipped = 0
const missing = []

for (const [rel, note] of Object.entries(notes)) {
  const fp = path.join(DOC_ROOT, rel)
  if (!fs.existsSync(fp)) {
    missing.push(rel)
    console.error('缺少文件：', rel)
    process.exitCode = 1
    continue
  }
  const raw = fs.readFileSync(fp, 'utf8')
  if (raw.includes(MARK)) {
    skipped++
    continue
  }
  const nl = raw.includes('\r\n') ? '\r\n' : '\n'
  const isApi = rel.startsWith('06-API速查手册/')

  const body = [
    ...(note.when ? [`**什么时候用**：${note.when}`, ''] : []),
    `**为什么用**：${note.why}`,
    '',
    `**怎么用**：${note.how}`,
  ].join(nl)

  let next
  if (isApi) {
    // API 手册已有「什么时候用：快速决策」表格，在它之后补「为什么」和「怎么用」
    const anchor = /^## 什么时候用：快速决策\r?\n/m
    const m = raw.match(anchor)
    if (!m) {
      console.error('找不到锚点：', rel)
      process.exitCode = 1
      continue
    }
    // 找到下一节 ## 的起点
    const after = raw.slice(m.index + m[0].length)
    const nextH2 = after.search(/^## /m)
    const insertAt = m.index + m[0].length + (nextH2 === -1 ? after.length : nextH2)
    const block = [
      MARK,
      '',
      '### 为什么这么设计',
      '',
      note.why,
      '',
      '### 怎么用这篇',
      '',
      note.how,
      '',
    ].join(nl)
    next = raw.slice(0, insertAt) + block + raw.slice(insertAt)
  } else {
    // 其余文档：标题之后插入统一章节
    const heading = raw.match(/^# .+?(?:\r?\n)/)
    if (!heading) {
      console.error('找不到标题：', rel)
      process.exitCode = 1
      continue
    }
    const block = [
      MARK,
      '',
      '## 什么时候用 · 为什么用 · 怎么用',
      '',
      body,
      '',
    ].join(nl)
    const at = heading[0].length
    next = raw.slice(0, at) + nl + block + raw.slice(at)
  }
  fs.writeFileSync(fp, next, 'utf8')
  changed++
  console.log('已插入', rel)
}
console.log(`\n完成：新增 ${changed} 篇，跳过 ${skipped} 篇，缺失 ${missing.length} 篇。`)
