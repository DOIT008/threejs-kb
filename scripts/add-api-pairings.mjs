// 给重点 API 手册加「常见搭配」，并把案例文档的「常用 API」升级为「相关 API · 常见搭配」。
// 幂等：已有标记会整块重写，不会重复插入。
// 用法：node scripts/add-api-pairings.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PAIRS, API_TARGETS } from './api-pairings.mjs'
import { isTypedPage } from './typed-page.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DOC_ROOT = path.join(ROOT, 'docs')
const API_DIR = path.join(DOC_ROOT, '06-API速查手册')
const CASE_DIRS = ['07-实战案例集', '08-Vue3集成案例', '11-交互实验室', '12-更多实战案例']
const MARK = '<!-- api-pairings -->'
const CASE_MARK = '<!-- case-api-links -->'
const CASE_PAIR_MARK = '<!-- case-api-pairings -->'

const byId = new Map(PAIRS.map(p => [p.id, p]))

function contains(text, name) {
  return new RegExp(`\\b${name}\\b`).test(text)
}

let apiAdded = 0
let apiUpdated = 0
let caseUpdated = 0
let caseSkipped = 0

// 1) API 手册：文末追加/重写「常见搭配」区块
for (const [file, ids] of Object.entries(API_TARGETS)) {
  const fp = path.join(API_DIR, `${file}.md`)
  if (!fs.existsSync(fp)) {
    console.log('手册不存在，跳过：', file)
    continue
  }
  const pairs = ids.map(id => byId.get(id)).filter(Boolean).slice(0, 3)
  if (!pairs.length) continue

  const lines = pairs.map(p => `- ${p.text}`).join('\n')
  const block = `\n${MARK}\n\n## 常见搭配\n\n::: tip 用法串联\n${lines}\n:::\n`

  const text = fs.readFileSync(fp, 'utf8')
  if (isTypedPage(text)) { console.log('跳过（手写模板页）', file); continue }
  const existed = text.includes(MARK)
  const base = existed ? text.slice(0, text.indexOf(MARK)) : text
  if (existed) apiUpdated++
  else apiAdded++
  fs.writeFileSync(fp, base.trimEnd() + '\n' + block, 'utf8')
  console.log(existed ? '已更新' : '已加入', file)
}

// 2) 案例文档：把「常用 API」升级为「相关 API · 常见搭配」
for (const dir of CASE_DIRS) {
  const dirPath = path.join(DOC_ROOT, dir)
  if (!fs.existsSync(dirPath)) continue

  for (const file of fs.readdirSync(dirPath).filter(f => f.endsWith('.md')).sort()) {
    const fp = path.join(dirPath, file)
    const text = fs.readFileSync(fp, 'utf8')
    if (isTypedPage(text)) { caseSkipped++; continue }
    if (!text.includes(CASE_MARK)) {
      caseSkipped++
      continue
    }

    const blockMatch = text.match(/<!-- case-api-links -->[\s\S]*?\n:::\n/)
    if (!blockMatch) {
      caseSkipped++
      continue
    }
    const oldBlock = blockMatch[0]
    const links = oldBlock.match(/- \[API[^\n]+/g) || []

    const matched = PAIRS.filter(p => contains(text, p.a) && contains(text, p.b)).slice(0, 2)
    const pairLines = matched.map(p => `- ${p.text}`).join('\n')
    const extra = pairLines ? `\n\n常见搭配：\n${pairLines}` : ''

    const newBlock = `${CASE_MARK}\n${CASE_PAIR_MARK}\n\n::: tip 相关 API · 常见搭配\n本篇用到的重点 API，详见对应的手册：\n${links.join('\n')}${extra}\n:::\n`

    if (oldBlock === newBlock) {
      caseSkipped++
      continue
    }
    fs.writeFileSync(fp, text.replace(oldBlock, newBlock), 'utf8')
    caseUpdated++
  }
}

console.log(`\n完成：API 手册新增 ${apiAdded} 篇、更新 ${apiUpdated} 篇；案例文档升级 ${caseUpdated} 篇，跳过 ${caseSkipped} 篇。`)
