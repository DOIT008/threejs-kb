// 本地搜索分词（构建索引与前端查询共用，保证两端口径一致）
// 1) 中文 bigram 分词：MiniSearch 默认把连续中文当成一个整词，词只要不在句首就搜不到。
//    英文/数字标识符保持整词。
// 2) 全角字母/数字/标点 → 半角（避免「ｒａｙｃａｓｔ」「ＡＰＩ」搜不到）
// 3) 同义词扩展：中英各补一个规范词，让口语叫法和英文标识符互搜。
// 注意：函数保持自包含（不引用模块内其它变量），方便被序列化/内联到客户端。
export const searchTokenize = (text) => {
  const tokens = []
  if (!text) return tokens
  const src = String(text)
    .replace(/[\uFF01-\uFF5E]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/\u3000/g, ' ')
  const re = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]+|[A-Za-z_$][A-Za-z0-9_$]*|\d+(?:\.\d+)?/g
  let match
  while ((match = re.exec(src))) {
    const part = match[0]
    if (/^[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/.test(part)) {
      if (part.length === 1) tokens.push(part)
      else for (let i = 0; i < part.length - 1; i++) tokens.push(part.slice(i, i + 2))
    } else {
      tokens.push(part)
    }
  }
  const low = src.toLowerCase()
  const SYN = [
    ['泛光', 'bloom'], ['辉光', 'bloom'], ['bloom', '泛光'],
    ['拾取', 'raycast'], ['点选', 'raycast'], ['raycast', '拾取'],
    ['泄漏', 'dispose'], ['dispose', '释放'],
    ['抗锯齿', 'antialias'], ['antialias', '抗锯齿'],
    ['实例化', 'instancedmesh'], ['instancedmesh', '实例化'],
    ['环境贴图', 'envmap'], ['envmap', '环境贴图'],
    ['视锥', 'frustum'], ['frustum', '视锥'],
    ['补间', 'tween'], ['tween', '补间'],
    ['后处理', 'postprocessing'], ['后期处理', 'postprocessing'], ['postprocessing', '后期'],
    ['物理引擎', 'physics'], ['physics', '物理'],
    ['帧率', 'fps'], ['掉帧', 'fps']
  ]
  for (const [from, to] of SYN) {
    if (low.indexOf(from) !== -1) tokens.push(to)
  }
  return tokens
}

// 页面类型的中文名与筛选顺序（搜索筛选与页面元数据共用）
export const TYPE_LABELS = {
  tutorial: '教程',
  guide: '指南',
  explanation: '解释',
  reference: '参考',
  case: '案例',
}
export const LEVELS = ['入门', '进阶', '实战']
