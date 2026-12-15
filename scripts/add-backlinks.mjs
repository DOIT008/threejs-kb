// 给每篇文档文末注入「被这些文档引用」反向引用块，让单向链接变成双向可达。
// 幂等：先按标记移除旧块再写入；数据来源 scan-links.mjs 全站扫描。
// 用法：node scripts/add-backlinks.mjs
import fs from 'node:fs'
import path from 'node:path'
import { buildGraph, linkTo, DOC_ROOT } from './scan-links.mjs'
import { isTypedPage } from './typed-page.mjs'

const START = '<!-- backlinks -->'
const END = '<!-- /backlinks -->'
const MAX_SHOW = 12
const REL_MAP = '00-学习路径/05 · 知识关系图.md'

const { docs, incoming, titleMap } = buildGraph()

// 按来源所属分组排序：教程在前、API 在后；同组按文件名
const ORDER = ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']
function sortSources(list) {
  return [...list].sort((a, b) => {
    const ga = a.slice(0, 2), gb = b.slice(0, 2)
    const oa = ORDER.indexOf(ga), ob = ORDER.indexOf(gb)
    if (oa !== ob) return oa - ob
    return titleMap.get(a).localeCompare(titleMap.get(b), 'zh-CN')
  })
}

let added = 0, updated = 0, removed = 0, typedSkipped = 0
for (const rel of docs) {
  const fp = path.join(DOC_ROOT, rel)
  let text = fs.readFileSync(fp, 'utf8')
  // 手写模板页的反链收在页尾折叠附录里，位置与格式由正文维护，不搬回文末
  if (isTypedPage(text)) { typedSkipped++; continue }
  const old = text.includes(START)

  // 先无条件移除旧块（幂等 + 来源变化时重生成）
  text = text.replace(new RegExp(`${START}[\\s\\S]*?${END}\\r?\\n?`), '')

  const sources = incoming.get(rel)
  if (!sources || sources.size === 0) {
    if (old) {
      fs.writeFileSync(fp, text.trimEnd() + '\n', 'utf8')
      removed++
    }
    continue
  }

  const sorted = sortSources(sources)
  const shown = sorted.slice(0, MAX_SHOW)
  const rest = sorted.length - shown.length
  const lines = shown.map(s => `- ${linkTo(s, titleMap.get(s))}`)
  if (rest > 0) {
    lines.push(`- 另有 ${rest} 篇，见 [知识关系图](</${REL_MAP.replace(/\.md$/, '')}>)`)
  }

  const block = [
    '',
    START,
    '',
    '::: info 被这些文档引用',
    '这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：',
    '',
    ...lines,
    '',
    ':::',
    END,
    '',
  ].join('\n')

  fs.writeFileSync(fp, text.trimEnd() + '\n' + block, 'utf8')
  if (old) updated++
  else added++
  console.log(`${old ? '更新' : '加入'} ${String(sources.size).padStart(2)} 条: ${rel}`)
}

console.log(`\n完成：新增 ${added} 篇，更新 ${updated} 篇，移除 ${removed} 篇，跳过手写模板页 ${typedSkipped} 篇；共 ${docs.length} 篇文档`)
