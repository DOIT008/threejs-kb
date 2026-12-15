// 手写模板页保护：frontmatter 带 type: 的页面已按「单篇职责」模板人工重写，
// 旧的注入脚本（精读验收、when-why-how、官方文档、API 搭配、反链、学习路线）不再覆盖它们。
// 用法：import { isTypedPage, getPageType } from './typed-page.mjs'

const TYPES = ['tutorial', 'reference', 'explanation', 'guide']

export function getPageType(text) {
  const fm = String(text || '').match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!fm) return null
  const m = fm[1].match(/^\s*type:\s*["']?([a-z]+)["']?\s*$/m)
  return m && TYPES.includes(m[1]) ? m[1] : null
}

export function isTypedPage(text) {
  return !!getPageType(text)
}
