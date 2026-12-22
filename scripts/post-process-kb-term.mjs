/**
 * 构建后处理：给产物 HTML 里 ≤8 字的 <strong>（术语/关键词）加 .kb-term 类。
 *
 * 为什么在构建后做：本安装的 VitePress 不支持 markdown.rehypePlugins 选项
 * （dist 中无该选项实现），而 CSS 无法按文本长度选择元素，故在
 * vitepress build 完成后对 dist/*.html 做一次确定性改写。
 *
 * 规则（与 custom.css 的 .vp-doc strong.kb-term 配套）：
 * - <strong>文本</strong> 且文本长度 1~8 字 → 加 class="kb-term"
 * - 长句强调、已有 class 的 <strong> 一律不动
 * - 只处理 vp-doc 容器内（页面正文），跳过侧边栏/导航/页头
 *
 * 运行：node scripts/post-process-kb-term.mjs（docs:build 已自动调用）
 */
import fs from 'node:fs'
import path from 'node:path'

const DIST = path.join(process.cwd(), 'docs/.vitepress/dist')
const MAX_LEN = 8

function walk(dir, out) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name)
    const st = fs.statSync(full)
    if (st.isDirectory()) walk(full, out)
    else if (name.endsWith('.html')) out.push(full)
  }
}

const files = []
walk(DIST, files)
if (!files.length) {
  console.error('[kb-term] 未找到 dist HTML，请先运行 vitepress build')
  process.exit(1)
}

const re = /<strong>([^<]{1,8})<\/strong>/g

let touched = 0
for (const file of files) {
  const src = fs.readFileSync(file, 'utf8')
  // 只处理 vp-doc 正文容器内的加粗——侧边栏/导航/页头不含 vp-doc 类
  const docIdx = src.indexOf('class="vp-doc')
  if (docIdx === -1) continue // 非文档页（如首页），跳过
  // 回退到 <div 开始
  const docStart = src.lastIndexOf('<div', docIdx)
  const mainEnd = src.indexOf('</main>', docStart)
  const contentEnd = mainEnd !== -1 ? mainEnd : src.length
  const before = src.slice(0, docStart)
  const content = src.slice(docStart, contentEnd)
  const after = src.slice(contentEnd)

  let count = 0
  const newContent = content.replace(re, (m, text) => {
    if (/[<>=]/.test(text)) return m
    count++
    return `<strong class="kb-term">${text}</strong>`
  })

  if (count) {
    fs.writeFileSync(file, before + newContent + after)
    touched += count
  }
}

console.log(`[kb-term] ${files.length} 个 HTML，染色 ${touched} 处术语级加粗`)
if (touched === 0) {
  console.error('[kb-term] 未命中任何加粗，请检查规则')
  process.exit(1)
}
