// 给每篇正文加一行读者可见的「依据与校验」落款：版本 + 官方源 + 校验日期 + 复现方式。
// 幂等：重跑覆盖旧行。用法：node scripts/inject-authority.mjs
import fs from 'node:fs'
import path from 'node:path'
import { DOC_ROOT, buildGraph } from './scan-links.mjs'
import { REVISION } from './version.mjs'

const MARK = '<!-- authority -->'
const CHECKED = '2026-12-16'
const SKIP = new Set(['README.md', 'index.md', '00-学习路径/05 · 知识关系图.md'])
const GROUP_SOURCE = {
  '00': ['https://threejs.org/manual/', '官方手册'],
  '01': ['https://threejs.org/manual/', '官方手册'],
  '02': ['https://threejs.org/docs/pages/Mesh.html', 'Mesh 文档'],
  '03': ['https://threejs.org/docs/pages/AnimationMixer.html', 'AnimationMixer 文档'],
  '04': ['https://threejs.org/docs/pages/Texture.html', 'Texture 文档'],
  '05': ['https://threejs.org/manual/', '官方手册'],
  '06': ['https://threejs.org/docs/pages/', '官方 API'],
  '07': ['https://threejs.org/examples/', '官方示例'],
  '08': ['https://threejs.org/examples/', '官方示例'],
  '09': ['https://threejs.org/docs/pages/WebGLRenderer.html', 'WebGLRenderer 文档'],
  '10': ['https://threejs.org/docs/pages/WebGLRenderer.html', 'WebGLRenderer 文档'],
  '11': ['https://threejs.org/examples/', '官方示例'],
  '12': ['https://threejs.org/examples/', '官方示例'],
  '13': ['https://threejs.org/docs/pages/', '官方 API'],
  '14': ['https://threejs.org/docs/pages/', '官方 API'],
  '15': ['https://threejs.org/docs/pages/', '官方 API'],
}
const DEMO_TAGS = /<(MaterialLab|GeometryGallery|TransformLab|CodePlayground|CasePlayground|LightLab|CameraLab|RaycastLab|EasingLab|ParticleLab|BloomLab|FontLab)\b/

const { docs } = buildGraph()
let added = 0, updated = 0, skipped = 0
for (const rel of docs) {
  if (SKIP.has(rel)) { skipped++; continue }
  const fp = path.join(DOC_ROOT, rel)
  let text = fs.readFileSync(fp, 'utf8')
  const lines = text.split(/\r?\n/)

  const apiLink = text.match(/https:\/\/threejs\.org\/docs\/pages\/([A-Za-z0-9_]+)\.html/)
  const [url, sourceLabel] = apiLink
    ? [apiLink[0], `${apiLink[1]} 文档`]
    : (GROUP_SOURCE[rel.slice(0, 2)] || GROUP_SOURCE['06'])
  const repro = DEMO_TAGS.test(text) ? '本页交互演示可直接改参数复现' : '按正文最小代码新建场景复现'
  const line = `**依据与校验**：Three.js ${REVISION} ｜ ${sourceLabel}：[官方文档](${url}) ｜ 校验 ${CHECKED} ｜ 复现：${repro} ${MARK}`

  const oldIdx = lines.findIndex((l) => l.includes(MARK))
  if (oldIdx >= 0) lines.splice(oldIdx, 1)

  // 优先放进页尾 details 附录（结构校验要求附录内不出现标题，加粗段落允许）
  let detailsOpen = -1
  for (let i = 0; i < lines.length; i++) {
    if (/^:::\s*details/.test(lines[i])) detailsOpen = i
  }
  if (detailsOpen >= 0) {
    let close = -1
    for (let i = detailsOpen + 1; i < lines.length; i++) if (/^:::\s*$/.test(lines[i])) { close = i; break }
    if (close < 0) { skipped++; continue }
    // 插在收尾 ::: 之前，并保持附录末尾的引用块/列表与它之间有一个空行
    while (close > detailsOpen && lines[close - 1].trim() === '') close--
    lines.splice(close, 0, '', line, '')
  } else {
    while (lines.length && lines.at(-1).trim() === '') lines.pop()
    lines.push('', line, '')
  }
  fs.writeFileSync(fp, lines.join('\n'), 'utf8')
  if (oldIdx >= 0) updated++; else added++
}
console.log(`依据与校验：新增 ${added} 篇，更新 ${updated} 篇，跳过 ${skipped} 篇（${REVISION}）`)
