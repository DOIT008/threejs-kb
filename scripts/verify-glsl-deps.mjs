/**
 * 检查 GLSL 教程中标注为「完整性：可运行 Shader」的代码块：
 * 1. 必须有 main()；
 * 2. 使用的 u/v/a/t 开头自定义变量必须在同一代码块中声明；
 * 3. 只检查标注为完整可运行的块，片段示例不强制完整。
 */
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve('docs/14-GLSL教程')
const BUILTIN = new Set([
  'position', 'normal', 'uv', 'uv1', 'uv2', 'color',
  'modelMatrix', 'modelViewMatrix', 'projectionMatrix', 'viewMatrix',
  'normalMatrix', 'cameraPosition', 'isOrthographic',
  'gl_Position', 'gl_PointSize', 'gl_FragColor', 'gl_FragCoord',
  'gl_FrontFacing', 'gl_PointCoord', 'gl_FragDepth', 'gl_FragDepthEXT'
])

const files = fs.readdirSync(ROOT).filter((f) => f.endsWith('.md')).sort()
let problems = 0
let checkedBlocks = 0

for (const file of files) {
  const full = path.join(ROOT, file)
  const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    if (!/^```glsl\b/i.test(lines[i])) continue
    const end = lines.findIndex((l, j) => j > i && /^```\s*$/.test(l))
    if (end === -1) continue
    const body = lines.slice(i + 1, end).join('\n')
    const section = lines.slice(0, i).reverse().findIndex((l) => /^##\s/.test(l))
    const lookBack = section === -1 ? i : section
    const labelled = lines.slice(Math.max(0, i - lookBack), i)
      .some((l) => /完整性[:：]\s*可运行/.test(l))
    if (!labelled) { i = end; continue }

    checkedBlocks++
    const label = lines.slice(Math.max(0, i - lookBack), i)
      .reverse().find((l) => /完整性[:：]\s*可运行/.test(l))?.trim() || '(未命名)'
    const errs = []
    if (!/\bvoid\s+main\s*\(/.test(body)) errs.push('缺少 void main()')

    const clean = body
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/\/\/.*$/gm, ' ')
    const declared = new Set()
    for (const m of clean.matchAll(/\b(uniform|varying|attribute|in|out)\s+(?:lowp|mediump|highp\s+)?\w+\s+(\w+)/g)) {
      declared.add(m[2])
    }
    const used = new Set()
    for (const m of clean.matchAll(/\b([uvat][A-Z]\w*)\b/g)) used.add(m[1])
    for (const name of used) {
      if (BUILTIN.has(name)) continue
      if (!declared.has(name)) errs.push(`使用了未声明的自定义变量 ${name}`)
    }
    if (errs.length) {
      problems += errs.length
      console.log(`FAIL  ${file}:${i + 1}  ${label}`)
      for (const e of errs) console.log(`      - ${e}`)
    }
    i = end
  }
}

console.log(`\n检查 ${checkedBlocks} 个可运行 GLSL 代码块，发现 ${problems} 个问题。`)
process.exit(problems ? 1 : 0)
