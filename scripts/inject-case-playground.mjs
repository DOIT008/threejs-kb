/**
 * 给每个案例 md 注入 <CasePlayground case-id="..." /> 组件标签。
 * 幂等：已注入的不会重复插入（检测 case-pg-start / case-pg-end 标记）。
 * 插入位置：一级标题之后、正文第一个二级标题之前。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const docsDir = path.resolve(__dirname, '../docs')

const SETS = [
  { dir: '07-实战案例集', prefix: 'c07' },
  { dir: '12-更多实战案例', prefix: 'c12' },
]

const START = '<!-- case-pg-start -->'
const END = '<!-- case-pg-end -->'
let changed = 0
let skipped = 0

for (const { dir, prefix } of SETS) {
  const full = path.join(docsDir, dir)
  if (!fs.existsSync(full)) continue
  for (const file of fs.readdirSync(full).filter((f) => f.endsWith('.md')).sort()) {
    const m = file.match(/案例\s*(\d+)/)
    if (!m) continue
    const id = `${prefix}-${m[1].padStart(2, '0')}`
    const fp = path.join(full, file)
    let text = fs.readFileSync(fp, 'utf8')

    // 没有 html 代码块的说明页（案例 00）跳过
    if (!/```html\r?\n/.test(text)) { skipped++; continue }
    if (text.includes(START)) { skipped++; continue }

    const block = `${START}\n<CasePlayground case-id="${id}" />\n${END}\n\n`
    const lines = text.split(/\r?\n/)
    // 找到一级标题行，插在其后（连同空行）
    let insertAt = -1
    for (let i = 0; i < lines.length; i++) {
      if (/^#\s+/.test(lines[i])) { insertAt = i + 1; break }
    }
    if (insertAt < 0) insertAt = 0
    // 跳过标题后已有的空行，让组件紧跟标题
    while (insertAt < lines.length && lines[insertAt].trim() === '') insertAt++
    lines.splice(insertAt, 0, ...block.replace(/\n$/, '').split('\n'), '')

    // 保持原文件的换行风格
    const eol = text.includes('\r\n') ? '\r\n' : '\n'
    fs.writeFileSync(fp, lines.join(eol), 'utf8')
    changed++
    console.log(`injected ${id} -> ${file}`)
  }
}
console.log(`\ndone: ${changed} injected, ${skipped} skipped`)
