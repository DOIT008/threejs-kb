// 校验 GLSL 教程内 chNN-sN 显式锚点：
// 1) 锚点所在文件的章节号必须等于 NN；
// 2) 引用 #chNN-sN 时，目标文件必须真的有这个锚点，且 NN 与目标文件章节号一致。
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()
const TUTORIAL = path.join(ROOT, 'docs', '14-GLSL教程')
const ANCHOR_RE = /<a\s+id="(ch(\d{2})-s\d+)"><\/a>/g
const LINK_RE = /\]\(\s*(?:<(\/[^>]+)>|(\/[^)\s]+))\s*\)/g
const issues = []

const files = fs.readdirSync(TUTORIAL).filter(f => f.endsWith('.md'))
const chapterOf = f => {
  const m = f.match(/^(\d{2})\s/)
  return m ? m[1] : null
}
const anchorIds = new Map()

for (const f of files) {
  const rel = `14-GLSL教程/${f}`
  const text = fs.readFileSync(path.join(TUTORIAL, f), 'utf8')
  const chapter = chapterOf(f)
  const ids = new Set()
  for (const m of text.matchAll(ANCHOR_RE)) {
    ids.add(m[1])
    if (chapter && m[2] !== chapter) {
      issues.push(`${rel}: 锚点 ${m[1]} 与文件章节号 ${chapter} 不一致`)
    }
  }
  anchorIds.set(rel, ids)
}

for (const f of files) {
  const rel = `14-GLSL教程/${f}`
  const text = fs.readFileSync(path.join(TUTORIAL, f), 'utf8')
  for (const m of text.matchAll(LINK_RE)) {
    const raw = ((m[1] || m[2]) || '').split('#')[0]
    const hash = ((m[1] || m[2]) || '').split('#')[1]
    if (!hash || !/^ch\d{2}-s\d+$/.test(hash)) continue
    let route = raw
    try { route = decodeURIComponent(route) } catch { /* 原样 */ }
    route = route.replace(/^\/+/, '').replace(/\.md$/, '')
    const targetRel = `${route}.md`
    const ids = anchorIds.get(targetRel)
    if (!ids) {
      issues.push(`${rel}: 锚点引用 ${hash} 的目标文件不存在：${targetRel}`)
      continue
    }
    if (!ids.has(hash)) {
      issues.push(`${rel}: 目标 ${targetRel} 没有锚点 ${hash}`)
      continue
    }
    const targetChapter = chapterOf(path.basename(targetRel))
    if (targetChapter && hash.slice(2, 4) !== targetChapter) {
      issues.push(`${rel}: 锚点 ${hash} 与目标文件章节号 ${targetChapter} 不一致`)
    }
  }
}

if (issues.length) {
  console.log(`[chapter-anchors] 发现 ${issues.length} 处问题：`)
  for (const i of issues) console.log(`  - ${i}`)
  process.exit(1)
}
console.log(`[chapter-anchors] 通过：${files.length} 篇教程，显式锚点与章节号全部一致`)
