// 给「完全没有反向引用链接」的手写模板页补标准反链块。
// add-backlinks.mjs 会跳过 isTypedPage（模板页），这些页的反链靠人工维护，
// 部分页只有「出现在：7 天路线图」或干脆没有，读者看不到「谁引用了本篇」。
// 本脚本只处理「连一条来源页标题都没出现」的页，注入与非模板页一致的标准反链块。
// 幂等：先移除自己注入的块再写；用 <!-- kb-backlinks --> 标记，避免与 add-backlinks 的 <!-- backlinks --> 冲突。
// 用法：node scripts/inject-backlinks-weak.mjs
import fs from 'node:fs'
import path from 'node:path'
import { buildGraph, linkTo, DOC_ROOT } from './scan-links.mjs'
import { isTypedPage } from './typed-page.mjs'

const START = '<!-- kb-backlinks -->'
const END = '<!-- /kb-backlinks -->'
const MAX_SHOW = 12
const REL_MAP = '00-学习路径/05 · 知识关系图'

const { docs, incoming, titleMap } = buildGraph()
const ORDER = ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13']
function sortSources(list) {
  return [...list].sort((a, b) => {
    const oa = ORDER.indexOf(a.slice(0, 2)), ob = ORDER.indexOf(b.slice(0, 2))
    if (oa !== ob) return oa - ob
    return (titleMap.get(a) || a).localeCompare(titleMap.get(b) || b, 'zh-CN')
  })
}

let checked = 0, injected = 0, skippedHasBack = 0
const injectedList = []
for (const rel of docs) {
  if (rel.startsWith('00-学习路径/')) continue
  const fp = path.join(DOC_ROOT, rel)
  let text = fs.readFileSync(fp, 'utf8')
  if (!isTypedPage(text)) continue
  const inc = incoming.get(rel)
  if (!inc || inc.size === 0) continue
  checked++

  // 幂等：本脚本已注入过的，跳过
  if (text.includes(START)) { skippedHasBack++; continue }

  // 判定是否「无回指」：只看附录/反链区里是否出现来源页标题（正文里出现是出链，不算）。
  // 已注入的 kb-backlinks 块也算回指区。
  const short = (s) => (titleMap.get(s) || s).replace(/^\d+\s*·\s*/, '').replace(/\.md$/, '').slice(0, 8)
  const ai = text.indexOf('::: details')
  const backRegion = ai >= 0 ? text.slice(ai) : ''
  const hasBack = [...inc].some((s) => { const k = short(s); return k && backRegion.includes(k) })
  if (hasBack) { skippedHasBack++; continue }

  const sorted = sortSources([...inc])
  const shown = sorted.slice(0, MAX_SHOW)
  const rest = sorted.length - shown.length
  const lines = shown.map((s) => `- ${linkTo(s, titleMap.get(s))}`)
  if (rest > 0) lines.push(`- 另有 ${rest} 篇，见 [知识关系图](</${REL_MAP}>)`)
  const block = [
    '', START, '',
    '::: info 被这些文档引用',
    '这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：',
    '', ...lines, '', ':::', END, '',
  ].join('\n')

  fs.writeFileSync(fp, text.trimEnd() + '\n' + block, 'utf8')
  injected++
  injectedList.push(`${rel} (${inc.size} 条)`)
}

console.log(`检查模板页 ${checked} 篇：已有回指 ${skippedHasBack} 篇，补入 ${injected} 篇`)
injectedList.forEach((x) => console.log('  补入 ' + x))
