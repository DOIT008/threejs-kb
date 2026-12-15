// 手写模板页保护：frontmatter 同时带 `type:` 与 `template: manual` 的页面，
// 是已按「单篇职责」四类模板人工重写/重排的页面，旧的注入脚本
// （精读验收、when-why-how、官方文档、API 搭配、反链、学习路线）不再覆盖它们。
// 仅带 type 的普通页（全站元数据标注）仍允许注入脚本维护自动块。
// 用法：import { isTypedPage, getPageType } from './typed-page.mjs'

const TYPES = ['tutorial', 'reference', 'explanation', 'guide']

export function getPageType(text) {
  const fm = String(text || '').match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!fm) return null
  const m = fm[1].match(/^\s*type:\s*["']?([a-z]+)["']?\s*$/m)
  return m && TYPES.includes(m[1]) ? m[1] : null
}

export function isTypedPage(text) {
  const s = String(text || '')
  if (!getPageType(s)) return false
  const fm = s.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  return !!fm && /^\s*template:\s*["']?manual["']?\s*$/m.test(fm[1])
}
