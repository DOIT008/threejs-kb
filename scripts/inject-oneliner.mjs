// 把「一句话心智模型」插入开篇引用块之后、前置知识之前。
// 用 > 引用行（首行加粗标签），不引入 H2，避免混入右侧目录。
// 幂等：已有「心智模型」标记则跳过。
import fs from 'fs'
import path from 'node:path'
import { ONE_LINERS } from './oneliner-data.mjs'

const ROOT = 'E:/知识库/threejs-kb/docs'
let done = 0, skip = 0, missing = 0

for (const [rel, sentence] of Object.entries(ONE_LINERS)) {
  const f = path.join(ROOT, rel)
  if (!fs.existsSync(f)) { console.log('文件不存在:', rel); missing++; continue }
  const src = fs.readFileSync(f, 'utf8')
  if (/心智模型[：:]/.test(src) && !/一句话心智模型/.test(src)) { /* 允许正文里别处提到 */ }
  // 幂等检测：开篇区域已有注入标记
  const lines = src.split('\n')
  const h1 = lines.findIndex((l) => /^#\s/.test(l))
  const head = lines.slice(h1, h1 + 15).join('\n')
  if (/<!-- kb-oneliner -->/.test(head)) { skip++; continue }

  // 找引用块最后一行
  let i = h1 + 1
  while (i < lines.length && lines[i].trim() === '') i++
  if (i >= lines.length || !/^>\s/.test(lines[i])) { skip++; continue }
  let quoteLast = i
  while (quoteLast < lines.length && (/^>\s/.test(lines[quoteLast]) || lines[quoteLast].trim() === '>')) quoteLast++

  const inject = [
    `> **一句话心智模型**：${sentence} <!-- kb-oneliner -->`,
    '>',
  ]
  const newLines = [
    ...lines.slice(0, quoteLast),
    ...inject,
    ...lines.slice(quoteLast),
  ]
  // 规整连续空行
  const cleaned = []
  for (const l of newLines) {
    if (l.trim() === '' && cleaned.length && cleaned[cleaned.length - 1].trim() === '') continue
    cleaned.push(l)
  }
  fs.writeFileSync(f, cleaned.join('\n'), 'utf8')
  done++
}

console.log(`注入: ${done}  跳过(已存在/无引用块): ${skip}  文件不存在: ${missing}`)
