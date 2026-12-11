/**
 * 生成案例 Playground 数据源。
 * 扫描 07-实战案例集 / 12-更多实战案例 的 md，提取第一个 ```html 代码块，
 * 输出 docs/.vitepress/theme/case-playground-data.json，供 CasePlayground.vue 按 id 查表。
 *
 * caseId 规则：c07-01 / c12-13（目录号-案例号），与案例页一一对应。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const docsDir = path.join(root, 'docs')

const SETS = [
  { dir: '07-实战案例集', prefix: 'c07' },
  { dir: '12-更多实战案例', prefix: 'c12' },
]

const out = {}

for (const { dir, prefix } of SETS) {
  const full = path.join(docsDir, dir)
  if (!fs.existsSync(full)) continue
  const files = fs.readdirSync(full).filter((f) => f.endsWith('.md')).sort()
  for (const file of files) {
    // 从「案例 01 · xxx.md」里取 01
    const m = file.match(/案例\s*(\d+)/)
    if (!m) continue
    const id = `${prefix}-${m[1].padStart(2, '0')}`
    const text = fs.readFileSync(path.join(full, file), 'utf8')
    const block = text.match(/```html\r?\n([\s\S]*?)```/)
    if (!block) continue // 案例 00 说明页没有代码块
    out[id] = {
      id,
      title: file.replace(/\.md$/, ''),
      source: block[1].trimEnd(),
    }
  }
}

const dest = path.join(docsDir, '.vitepress/theme/case-playground-data.json')
fs.writeFileSync(dest, JSON.stringify(out, null, 2), 'utf8')
const ids = Object.keys(out)
console.log(`[gen-case-playground-data] ${ids.length} cases -> ${dest}`)
console.log(ids.join(', '))
