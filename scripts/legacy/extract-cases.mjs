// 从 Markdown 文档中抽取完整 HTML 代码块到 examples/ 目录，供浏览器批量校验。
// 用法：node scripts/extract-cases.mjs
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const DOC_ROOT = path.join(ROOT, 'docs')
const OUT_DIR = path.join(ROOT, 'examples')

function walk(dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.vitepress') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else if (entry.name.endsWith('.md')) out.push(full)
  }
  return out
}

fs.mkdirSync(OUT_DIR, { recursive: true })
const manifest = []
let n = 0
for (const file of walk(DOC_ROOT).sort()) {
  const text = fs.readFileSync(file, 'utf8')
  const re = /```html\s*\n([\s\S]*?)\n```/g
  let m
  let idx = 0
  while ((m = re.exec(text))) {
    idx++
    const code = m[1]
    if (!/<!DOCTYPE/i.test(code)) continue // 跳过片段
    n++
    const rel = path.relative(DOC_ROOT, file).replace(/\\/g, '/')
    const id = `case-${String(n).padStart(2, '0')}`
    const name = `${id}.html`
    fs.writeFileSync(path.join(OUT_DIR, name), code, 'utf8')
    // 自包含判定：用 importmap 从 CDN 加载 three，且没有本地 /src 依赖
    const cdn = /https:\/\/(?:unpkg\.com\/three@|cdn\.jsdelivr\.net\/npm\/three@)/.test(code)
    const localModule = /src=["']\/src\//.test(code)
    manifest.push({
      id,
      file: name,
      title: path.basename(file, '.md'),
      source: rel,
      block: idx,
      selfContained: cdn && !localModule,
      cdn: cdn ? 'yes' : 'no',
      localModule: localModule ? 'yes' : 'no',
    })
  }
}
fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8')
console.log(`已抽取 ${manifest.length} 个完整 HTML 案例到 examples/`)
console.log(`自包含可独立运行：${manifest.filter((m) => m.selfContained).length} 个`)
console.log(`依赖本地模块（跳过浏览器校验）：${manifest.filter((m) => !m.selfContained).length} 个`)
for (const m of manifest.filter((m) => !m.selfContained)) console.log('  跳过', m.id, m.source)
