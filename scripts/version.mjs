// Three.js 版本唯一来源 —— 所有脚本从这里导入，不要在别处硬编码 r187 / 0.187.0。
// 升级流程见 docs/09-生产级专题/05 · Three.js 版本升级预案.md
// 升级命令：node scripts/bump-version.mjs r188
export const REVISION = 'r187'
export const NPM_VERSION = '0.187.0'
export const RELEASE_DATE = '2026 年 10 月'

// 由上面三个常量派生，脚本一律引用这些，不再各自拼 URL
export const RAW = `https://raw.githubusercontent.com/mrdoob/three.js/${REVISION}/src/`
export const UNPKG = `https://unpkg.com/three@${NPM_VERSION}/`
export const JSDELIVR = `https://cdn.jsdelivr.net/npm/three@${NPM_VERSION}/`
