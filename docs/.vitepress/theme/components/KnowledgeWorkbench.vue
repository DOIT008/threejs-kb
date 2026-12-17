<script setup>
/**
 * 知识体系工作台（对齐《知识体系工作台详细设计文档》v1.0）
 * 7 视图：知识地图 / 概念关系 / API 关系 / 原理网络 / 学习路径 / 学习进度 / 数据维护
 * 图谱用 Cytoscape.js + 固定坐标的集群网格布局，保证节点不重叠、覆盖全部节点。
 * 个人学习数据存 localStorage，可 JSON 导入导出。不依赖 AI / 后端。
 */
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { withBase } from 'vitepress'
import categories from '../kg/categories.json'
import allNodes from '../kg/nodes.json'
import relations from '../kg/relations.json'
import paths from '../kg/paths.json'
import articles from '../kg/article-index.json'

/* ---------------- 常量与元数据 ---------------- */
const STORE_KEY = 'threejs-kb:wb-learning:v1'
const MASTERY = [
  { key: 'not-started', label: '未开始', color: '#475569' },
  { key: 'learning', label: '学习中', color: '#f59e0b' },
  { key: 'understood', label: '已理解', color: '#22d3ee' },
  { key: 'applicable', label: '能应用', color: '#10b981' },
]
const REL_META = {
  prerequisite: { label: '学习依赖', color: '#fb923c', arrow: 'triangle', style: 'solid', directed: true, desc: '先学来源，再学目标' },
  contains:     { label: '组成',     color: '#22d3ee', arrow: 'triangle', style: 'solid', directed: true, desc: '整体 → 组成部分' },
  uses:         { label: '使用',     color: '#60a5fa', arrow: 'triangle', style: 'solid', directed: true, desc: 'API 之间的协作' },
  explains:     { label: '原理解释', color: '#c084fc', arrow: 'triangle', style: 'dashed', directed: true, desc: '表层 → 底层机制' },
  implements:   { label: '实现落地', color: '#34d399', arrow: 'triangle', style: 'solid', directed: true, desc: '用 API 实现某目标' },
  related:      { label: '概念关联', color: '#94a3b8', arrow: 'none',     style: 'solid', directed: false, desc: '有意义但非依赖' },
  contrasts:    { label: '对比易混', color: '#facc15', arrow: 'none',     style: 'dotted', directed: false, desc: '适合并列比较' },
}
const VIEWS = [
  { id: 'map',       label: '知识地图', hint: '全部 10 个知识集群的全景，点集群或节点深入' },
  { id: 'concept',   label: '概念关系', hint: '以概念/数学为中心，连同它们的邻居与全部关系（虚线为关联的邻居）' },
  { id: 'api',       label: 'API 关系', hint: '以 API 为中心，展示它与其它 API 及知识的全部关联（虚线为关联的邻居）' },
  { id: 'principle', label: '原理网络', hint: '以原理为中心，展示连接它的 API 与底层机制（虚线为关联的邻居）' },
  { id: 'path',      label: '学习路径', hint: '按前置依赖排出顺序，并解释每一步' },
  { id: 'progress',  label: '学习进度', hint: '四级掌握状态、笔记与复习计划' },
  { id: 'admin',     label: '数据维护', hint: '检查关系、文章与数据健康度' },
]
const GRAPH_VIEWS = ['map', 'concept', 'api', 'principle']
// 每个图谱视图的锚点类型：以锚点为中心，连同它的一跳邻居和全部关系一起展示。
// 这样 API↔知识、API↔API、概念↔原理的关联不会因为「另一端类型不同」而被过滤掉。
// 只设锚点类型，不再限制关系类型——关系由「两端是否可见」自然决定。
const VIEW_SCOPE = {
  map:       { anchors: null },                    // 全景：全部节点
  concept:   { anchors: ['concept', 'math'] },
  api:       { anchors: ['api', 'workflow'] },
  principle: { anchors: ['principle'] },
}
// 锚点集合（按当前视图）
const anchorIds = computed(() => {
  const a = VIEW_SCOPE[view.value]?.anchors
  if (!a) return null
  return new Set(allNodes.filter((n) => a.includes(n.type)).map((n) => n.id))
})
// 锚点 + 一跳邻居的可见 id 集合
const scopeIds = computed(() => {
  const anchor = anchorIds.value
  if (!anchor) return null
  const ids = new Set(anchor)
  for (const e of relations) {
    if (anchor.has(e.sourceId)) ids.add(e.targetId)
    else if (anchor.has(e.targetId)) ids.add(e.sourceId) // 一跳即可
  }
  return ids
})

/* ---------------- 数据索引 ---------------- */
const nodeById = Object.fromEntries(allNodes.map((n) => [n.id, n]))
const catById = Object.fromEntries(categories.map((c) => [c.id, c]))
const articleByRoute = Object.fromEntries(articles.map((a) => [a.route, a]))
const statusCount = { node: allNodes.length, rel: relations.length, path: paths.length, article: articles.length, cat: categories.length }

/* ---------------- 视图与筛选状态 ---------------- */
const view = ref('map')
const selected = ref(null)          // 选中节点 id
const selectedRel = ref(null)       // 选中关系 id
const domainFilter = ref('all')     // 集群筛选
const typeFilter = ref('all')       // 节点类型筛选
const relFilter = ref('all')        // 关系类型筛选
const masteryFilter = ref('all')    // 掌握状态筛选
const oneHop = ref(false)           // 只看一层邻居
const listMode = ref(false)         // 图谱/列表切换
const linkView = ref('focus')       // 关系显示：focus=只亮选中节点的一跳，all=全部显示
const sideOpen = ref(false)         // 左侧集群面板（浮层）是否展开
const search = ref('')
const collapsed = ref(new Set())    // 折叠的集群
const ready = ref(false)

/* ---------------- 学习记录（localStorage） ---------------- */
const records = ref({})             // { [nodeId]: { status, notes, lastStudiedAt, nextReviewAt, reviewCount, updatedAt } }
function loadRecords() {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && parsed.records && typeof parsed.records === 'object') records.value = parsed.records
    }
  } catch (e) {}
}
function saveRecords() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ schemaVersion: 1, updatedAt: new Date().toISOString(), records: records.value }))
  } catch (e) {}
}
function rec(id) { return records.value[id] || {} }
function masteryOf(id) { return rec(id).status || 'not-started' }
function setMastery(id, status) {
  const now = new Date().toISOString()
  records.value = { ...records.value, [id]: { ...rec(id), status, updatedAt: now, lastStudiedAt: now } }
  saveRecords()
  if (cyInst) refreshCy()
}
function setNotes(id, notes) {
  records.value = { ...records.value, [id]: { ...rec(id), notes, updatedAt: new Date().toISOString() } }
  saveRecords()
}
function setReview(id, days) {
  const next = new Date(Date.now() + days * 86400000).toISOString().slice(0, 10)
  records.value = { ...records.value, [id]: { ...rec(id), nextReviewAt: next, reviewCount: (rec(id).reviewCount || 0) + 1, updatedAt: new Date().toISOString() } }
  saveRecords()
}

/* ---------------- 导出 / 导入 ---------------- */
function exportData() {
  const payload = { schemaVersion: 1, exportedAt: new Date().toISOString(), app: 'threejs-kb-workbench', records: records.value }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `threejs-kb-学习记录-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}
const importMsg = ref('')
async function importData(e) {
  const file = e.target.files?.[0]
  if (!file) return
  importMsg.value = ''
  try {
    const text = await file.text()
    const data = JSON.parse(text)
    if (!data || data.schemaVersion !== 1 || !data.records || typeof data.records !== 'object') throw new Error('格式不符')
    // 只接受已知节点的状态字段，过滤未知 id 与非法值
    const clean = {}
    for (const [id, r] of Object.entries(data.records)) {
      if (!nodeById[id]) continue
      const status = MASTERY.some((m) => m.key === r.status) ? r.status : 'not-started'
      clean[id] = {
        status,
        notes: typeof r.notes === 'string' ? r.notes.slice(0, 5000) : '',
        nextReviewAt: typeof r.nextReviewAt === 'string' ? r.nextReviewAt : '',
        reviewCount: Number.isInteger(r.reviewCount) ? r.reviewCount : 0,
        updatedAt: r.updatedAt || new Date().toISOString(),
      }
    }
    records.value = clean
    saveRecords()
    importMsg.value = `已恢复 ${Object.keys(clean).length} 条记录`
  } catch (err) {
    importMsg.value = '导入失败：文件不是有效的学习记录 JSON（未改动现有数据）'
  }
  e.target.value = ''
}

/* ---------------- 图谱元素构建 ---------------- */
const visibleNodes = computed(() => {
  const ids = GRAPH_VIEWS.includes(view.value) ? scopeIds.value : null
  return allNodes.filter((n) => {
    // 锚点视图：锚点 + 一跳邻居都在内；手工「类型筛选」可进一步收窄
    if (ids && !ids.has(n.id)) return false
    if (typeFilter.value !== 'all' && n.type !== typeFilter.value) return false
    if (domainFilter.value !== 'all' && n.categoryId !== domainFilter.value) return false
    if (masteryFilter.value !== 'all' && masteryOf(n.id) !== masteryFilter.value) return false
    if (search.value.trim()) {
      const q = search.value.trim().toLowerCase()
      const hay = [n.title, n.summary, ...(n.aliases || []), ...(n.tags || [])].join(' ').toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})
const visibleNodeIds = computed(() => new Set(visibleNodes.value.map((n) => n.id)))
const visibleEdges = computed(() => {
  return relations.filter((e) => {
    if (!visibleNodeIds.value.has(e.sourceId) || !visibleNodeIds.value.has(e.targetId)) return false
    // 关系类型筛选（默认 all，展示全部关系，保证关联不丢）
    if (relFilter.value !== 'all' && e.type !== relFilter.value) return false
    return true
  })
})
// 节点是否为当前视图锚点（用于视觉区分：锚点实心、邻居弱化）
const isAnchor = (n) => {
  const a = anchorIds.value
  return !a || a.has(n.id)
}
// 一层邻居
const neighborSet = computed(() => {
  if (!oneHop.value || !selected.value) return null
  const s = new Set([selected.value])
  for (const e of relations) {
    if (e.sourceId === selected.value) s.add(e.targetId)
    if (e.targetId === selected.value) s.add(e.sourceId)
  }
  return s
})

// 固定坐标网格布局：集群按 5 列排布，集群内节点 2 列网格，绝不重叠
const GRID_COLS = 4, CELL_W = 320, ROW_H = 300, NODE_W = 148, NODE_H = 50, GAP = 12, PAD_X = 12, PAD_Y = 44
function buildElements() {
  const els = []
  const nodesByCat = {}
  for (const n of visibleNodes.value) (nodesByCat[n.categoryId] ||= []).push(n)
  const catList = categories.filter((c) => nodesByCat[c.id]?.length)
  catList.forEach((c, ci) => {
    const row = Math.floor(ci / GRID_COLS), col = ci % GRID_COLS
    const ox = col * CELL_W, oy = row * ROW_H
    const list = nodesByCat[c.id]
    const isCollapsed = collapsed.value.has(c.id)
    if (isCollapsed) {
      // 折叠：父节点作为独立节点，需显式 position
      els.push({
        data: { id: `cat:${c.id}`, label: `${c.name} · ${list.length}`, color: c.color, isParent: true, catId: c.id },
        position: { x: ox + CELL_W / 2, y: oy + ROW_H / 2 },
      })
      return
    }
    els.push({ data: { id: `cat:${c.id}`, label: c.name, color: c.color, isParent: true, catId: c.id } })
    list.forEach((n, i) => {
      const gc = i % 2, gr = Math.floor(i / 2)
      const x = ox + PAD_X + NODE_W / 2 + gc * (NODE_W + GAP)
      const y = oy + PAD_Y + NODE_H / 2 + gr * (NODE_H + GAP)
      els.push({
        data: {
          id: n.id, label: n.title, parent: `cat:${c.id}`, color: c.color,
          mastery: masteryOf(n.id), type: n.type, isParent: false,
        },
        classes: isAnchor(n) ? '' : 'neighbor',
        position: { x, y },
      })
    })
  })
  for (const e of visibleEdges.value) {
    const m = REL_META[e.type]
    els.push({ data: { id: e.id, source: e.sourceId, target: e.targetId, relType: e.type, color: m.color, label: e.type === 'related' || e.type === 'contrasts' ? '' : m.label } })
  }
  return els
}

/* ---------------- Cytoscape 样式 ---------------- */
const CY_STYLE = [
  {
    selector: 'node',
    style: {
      'shape': 'round-rectangle',
      'width': NODE_W, 'height': NODE_H,
      'background-color': '#16263d',
      'border-width': 2,
      'border-color': 'data(color)',
      'label': 'data(label)',
      'color': '#dbe6f5',
      'font-size': 11,
      'font-weight': 500,
      'text-wrap': 'wrap',
      'text-max-width': '136px',
      'text-valign': 'center',
      'text-halign': 'center',
      'line-height': 1.25,
      'overlay-opacity': 0,
      'transition-property': 'opacity, border-color, background-color',
      'transition-duration': '180ms',
    },
  },
  {
    selector: 'node[mastery = "learning"]',
    style: { 'background-color': '#3b2e12', 'background-opacity': 1 },
  },
  {
    selector: 'node[mastery = "understood"]',
    style: { 'background-color': '#0c3340', 'background-opacity': 1 },
  },
  {
    selector: 'node[mastery = "applicable"]',
    style: { 'background-color': '#0b3b2e', 'background-opacity': 1 },
  },
  {
    selector: 'node:selected',
    style: { 'border-width': 4, 'border-color': '#ffffff', 'color': '#ffffff', 'font-weight': 700 },
  },
  {
    selector: 'node.faded',
    style: { 'opacity': 0.12 },
  },
  {
    selector: 'node:parent',
    style: {
      'shape': 'round-rectangle',
      'background-color': '#0f1a2a',
      'background-opacity': 0.55,
      'border-width': 1.5,
      'border-color': 'data(color)',
      'border-style': 'dashed',
      'label': 'data(label)',
      'color': 'data(color)',
      'font-size': 13,
      'font-weight': 700,
      'text-valign': 'top',
      'text-halign': 'center',
      'text-margin-y': -6,
      'padding': '14px',
    },
  },
  {
    selector: 'edge',
    style: {
      'width': 1.6,
      'line-color': 'data(color)',
      'curve-style': 'bezier',
      'opacity': 0.5,
      'target-arrow-color': 'data(color)',
      'target-arrow-shape': 'triangle',
      'arrow-scale': 0.9,
      'line-style': 'solid',
      'label': 'data(label)',
      'font-size': 8,
      'color': '#7c90aa',
      'text-background-color': '#0c131f',
      'text-background-opacity': 0.75,
      'text-background-padding': '2px',
      'transition-property': 'opacity, width',
      'transition-duration': '180ms',
    },
  },
  { selector: 'edge[relType = "contrasts"]', style: { 'line-style': 'dotted', 'target-arrow-shape': 'none' } },
  { selector: 'edge[relType = "related"]',   style: { 'target-arrow-shape': 'none', 'opacity': 0.32 } },
  { selector: 'edge[relType = "explains"]',  style: { 'line-style': 'dashed' } },
  // 当前视图的邻居节点（非锚点）：弱化但仍可读，让锚点关系更突出
  { selector: 'node.neighbor', style: { 'opacity': 0.72 } },
  // 高亮关系两端的节点：加粗高亮边框，明确「关联目标」
  { selector: 'node.rel-end', style: { 'border-width': 3.5, 'border-color': '#ffffff', 'color': '#ffffff' } },
  { selector: 'edge:selected', style: { 'width': 4, 'opacity': 1, 'color': '#fff' } },
  { selector: 'edge.hi', style: { 'width': 3, 'opacity': 1 } },
  { selector: 'edge.faded', style: { 'opacity': 0.08 } },
  // focus 模式未选中节点时，全部关系退为极淡背景，只让节点清晰可辨
  { selector: 'edge.bg', style: { 'opacity': 0.07, 'width': 1 } },
]

/* ---------------- 图谱实例与交互 ---------------- */
let cytoscapeLib = null
let cyInst = null
const cyBox = ref(null)
async function initCy() {
  if (!cyBox.value) return
  cytoscapeLib = (await import('cytoscape')).default
  cyInst = cytoscapeLib({
    container: cyBox.value,
    elements: buildElements(),
    style: CY_STYLE,
    layout: { name: 'preset' },
    minZoom: 0.25,
    maxZoom: 3,
    wheelSensitivity: 0.25,
    boxSelectionEnabled: false,
  })
  cyInst.on('tap', 'node', (evt) => {
    const id = evt.target.id()
    if (id.startsWith('cat:')) {
      const catId = id.slice(4)
      if (collapsed.value.has(catId)) toggleCat(catId)
      else { domainFilter.value = domainFilter.value === catId ? 'all' : catId }
      return
    }
    selected.value = selected.value === id ? null : id
    selectedRel.value = null
  })
  cyInst.on('tap', 'edge', (evt) => {
    selectedRel.value = evt.target.id()
    selected.value = null
  })
  cyInst.on('tap', (evt) => {
    if (evt.target === cyInst) { selected.value = null; selectedRel.value = null }
  })
  cyInst.on('dbltap', 'node', (evt) => {
    const id = evt.target.id()
    if (id.startsWith('cat:')) return
    selected.value = id
    oneHop.value = true
    focusNode(id)
  })
  await nextTick()
  cyInst.layout({ name: 'preset', animate: false }).run()
  cyInst.fit(undefined, 30)
  applyHighlight()
}
function refreshCy() {
  if (!cyInst) return
  cyInst.batch(() => {
    cyInst.elements().remove()
    cyInst.add(buildElements())
  })
  // 显式跑 preset 布局，确保新增元素的坐标生效，再 fit 到全图
  cyInst.layout({ name: 'preset', animate: false }).run()
  cyInst.fit(undefined, 30)
  applyHighlight()
}
function resetView() {
  if (!cyInst) return
  cyInst.fit(undefined, 30)
}
const rootEl = ref(null)
const isFull = ref(false)
async function toggleFull() {
  try {
    if (!document.fullscreenElement) await rootEl.value?.requestFullscreen?.()
    else await document.exitFullscreen?.()
  } catch (e) {}
}
function syncFull() { isFull.value = !!document.fullscreenElement }
function focusNode(id) {
  if (!cyInst) return
  const el = cyInst.getElementById(id)
  if (el && el.length) cyInst.animate({ fit: { eles: el.closedNeighborhood(), padding: 60 } }, { duration: 350 })
}
function applyHighlight() {
  if (!cyInst) return
  cyInst.elements().removeClass('faded hi rel-end bg')
  // all 模式：显示全部关系，只做基本高亮，不淡化任何元素
  if (linkView.value === 'all') {
    if (selected.value) {
      const keepEdges = new Set()
      for (const e of relations) if (e.sourceId === selected.value || e.targetId === selected.value) keepEdges.add(e.id)
      cyInst.edges().forEach((e) => {
        if (keepEdges.has(e.id)) { e.addClass('hi'); e.source().addClass('rel-end'); e.target().addClass('rel-end') }
      })
    }
    return
  }
  // focus 模式（默认）：未选中时所有边退为背景，节点清晰；选中时只亮一跳
  if (!selected.value && !selectedRel.value) {
    cyInst.edges().addClass('bg')
    return
  }
  if (selected.value) {
    const node = cyInst.getElementById(selected.value)
    // 用 relations 数据显式收集一跳邻居，避免 compound 图下 closedNeighborhood() 漏掉
    // 跨集群的端点，以及把集群父框误判为「非邻居」而整体置灰。
    const keepNodes = new Set([selected.value])
    const keepEdges = new Set()
    for (const e of relations) {
      if (e.sourceId === selected.value || e.targetId === selected.value) {
        keepNodes.add(e.sourceId)
        keepNodes.add(e.targetId)
        keepEdges.add(e.id)
      }
    }
    // 普通节点：不在 keep 里的才灰；集群父框（:parent）永不置灰，否则目标节点所在的框会一起变暗
    cyInst.nodes(':parent').removeClass('faded')
    cyInst.nodes().not(':parent').forEach((n) => {
      if (!keepNodes.has(n.id())) n.addClass('faded')
    })
    cyInst.edges().forEach((e) => {
      if (!keepEdges.has(e.id())) e.addClass('faded')
      else {
        e.addClass('hi')
        e.source().addClass('rel-end')
        e.target().addClass('rel-end')
      }
    })
  } else if (selectedRel.value) {
    const edge = cyInst.getElementById(selectedRel.value)
    // 关系高亮时，两端节点也要保持可见（否则关联线「目标灰掉」）
    const s = edge.source(), t = edge.target()
    cyInst.nodes(':parent').removeClass('faded')
    cyInst.nodes().not(':parent').forEach((n) => {
      if (!n.same(s) && !n.same(t)) n.addClass('faded')
      else n.removeClass('faded')
    })
    cyInst.edges().not(edge).addClass('faded')
    edge.addClass('hi')
  }
}
function toggleCat(catId) {
  const s = new Set(collapsed.value)
  s.has(catId) ? s.delete(catId) : s.add(catId)
  collapsed.value = s
}
function expandAll() { collapsed.value = new Set() }
function collapseAll() { collapsed.value = new Set(categories.map((c) => c.id)) }

/* ---------------- 关系详情 / 文章跳转 ---------------- */
const selectedRelObj = computed(() => relations.find((r) => r.id === selectedRel.value) || null)
function relLabel(type) { return REL_META[type]?.label || type }
function goArticle(route) { if (route) window.open(withBase(route), '_self') }
function selectNode(id) {
  if (!nodeById[id]) return
  view.value = 'map'
  domainFilter.value = 'all'
  selected.value = id
  nextTick(() => focusNode(id))
}

/* ---------------- 节点关系分组（详情面板） ---------------- */
function relsOf(id) {
  const out = { prerequisite: [], contains: [], uses: [], explains: [], implements: [], related: [], contrasts: [] }
  for (const r of relations) {
    if (r.sourceId === id) out[r.type].push({ dir: 'out', other: r.targetId, r })
    else if (r.targetId === id) out[r.type].push({ dir: 'in', other: r.sourceId, r })
  }
  return out
}

/* ---------------- 学习路径：反向收集 + 拓扑排序 + 逐步解释 ---------------- */
const pathTarget = ref('pbr')
const derivedPath = ref(null)
function buildPath(targetId) {
  const deps = new Map() // id -> [{ from, r }]
  function collect(id) {
    if (deps.has(id)) return
    const arr = []
    deps.set(id, arr)
    for (const r of relations) if (r.type === 'prerequisite' && r.targetId === id) { arr.push({ from: r.sourceId, r }); collect(r.sourceId) }
  }
  collect(targetId)
  const indeg = new Map()
  for (const [id, arr] of deps) indeg.set(id, arr.length)
  const order = [], queue = [...deps.keys()].filter((id) => indeg.get(id) === 0)
  const done = new Set()
  while (queue.length) {
    const u = queue.shift()
    if (done.has(u)) continue
    done.add(u); order.push(u)
    for (const [id, arr] of deps) {
      if (arr.some((x) => x.from === u)) {
        indeg.set(id, indeg.get(id) - 1)
        if (indeg.get(id) === 0) queue.push(id)
      }
    }
  }
  const cycle = order.length !== deps.size
  const steps = order.map((id, i) => {
    const inc = deps.get(id) || []
    const why = inc.length
      ? inc.map((x) => `“${nodeById[x.from]?.title}”是前置：${x.r.description || relLabel('prerequisite')}`).join('；')
      : '无前置依赖，可作为起点'
    const arts = nodeById[id]?.articleIds || []
    return { id, index: i + 1, why, arts, mastery: masteryOf(id) }
  })
  return { steps, cycle, target: targetId }
}
function generatePath() { derivedPath.value = buildPath(pathTarget.value) }
const presetPath = ref(paths[0]?.id || '')
const chosenPreset = computed(() => paths.find((p) => p.id === presetPath.value))

/* ---------------- 总览指标 ---------------- */
const stats = computed(() => {
  const s = { total: allNodes.length, related: 0, understood: 0, learning: 0, toReview: 0, noArticle: 0, lowConf: 0 }
  const connected = new Set()
  for (const r of relations) { connected.add(r.sourceId); connected.add(r.targetId); if (r.confidence === 'low') s.lowConf++ }
  for (const n of allNodes) {
    if (connected.has(n.id)) s.related++
    if (!(n.articleIds || []).length) s.noArticle++
    const m = masteryOf(n.id)
    if (m === 'understood' || m === 'applicable') s.understood++
    if (m === 'learning') s.learning++
    const nr = rec(n.id).nextReviewAt
    if (nr && nr <= new Date().toISOString().slice(0, 10)) s.toReview++
  }
  return s
})

/* ---------------- 知识枢纽与节点指标（文档第十章：四项指标分开，不混成分数） ---------------- */
// 每个节点的连接度（语义关系数）
const degreeOf = (id) => relations.reduce((c, r) => c + (r.sourceId === id || r.targetId === id ? 1 : 0), 0)
// 枢纽节点：连接度最高的若干个，作为「从哪看起」的引导
const hubs = computed(() => [...allNodes].sort((a, b) => degreeOf(b.id) - degreeOf(a.id)).slice(0, 6))
// 单节点的四项独立指标
function nodeMetrics(id) {
  const articleCount = (nodeById[id]?.articleIds || []).length      // 文档引用量
  const relCount = degreeOf(id)                                     // 语义关系数
  // 学习依赖度：以该节点为前置，被后续节点依赖的条数（出度）
  const depOut = relations.filter((r) => r.type === 'prerequisite' && r.sourceId === id).length
  // 个人未掌握的关联数
  const neighbors = new Set()
  for (const r of relations) {
    if (r.sourceId === id) neighbors.add(r.targetId)
    else if (r.targetId === id) neighbors.add(r.sourceId)
  }
  const unmastered = [...neighbors].filter((n) => !['understood', 'applicable'].includes(masteryOf(n))).length
  return { articleCount, relCount, depOut, unmastered }
}

/* ---------------- 反向追溯（文档第六章）：一个问题入口回答四个问题 ---------------- */
function traceOf(id) {
  const rels = relsOf(id)
  // 和谁易混/区别：contrasts
  const contrasts = [...rels.contrasts.map((x) => x.other)]
  // 在哪些 API 中使用：uses / implements 里以本节点为来源，目标是 api 的；以及指向本节点的 uses
  const usedIn = [
    ...rels.uses.filter((x) => x.dir === 'in' && nodeById[x.other]?.type === 'api').map((x) => x.other),
    ...rels.implements.filter((x) => x.dir === 'in' && nodeById[x.other]?.type === 'api').map((x) => x.other),
  ]
  // 哪些案例用到：articleIds 中类型为 project/example 的
  const cases = (nodeById[id]?.articleIds || []).filter((a) => ['project', 'example'].includes(articleByRoute[a]?.type))
  return {
    solves: nodeById[id]?.summary || '',
    contrasts: [...new Set(contrasts)],
    usedIn: [...new Set(usedIn)],
    cases,
  }
}

/* ---------------- 知识缺口分析（文档第七章）：目标节点的未掌握前置 ---------------- */
function gapOf(id) {
  // 反向遍历 prerequisite：要学 id，先掌握哪些前置
  const seen = new Set()
  const gaps = []
  function walk(cur) {
    for (const r of relations) {
      if (r.type === 'prerequisite' && r.targetId === cur && !seen.has(r.sourceId)) {
        seen.add(r.sourceId)
        const m = masteryOf(r.sourceId)
        if (!['understood', 'applicable'].includes(m)) gaps.push({ id: r.sourceId, via: cur })
        walk(r.sourceId)
      }
    }
  }
  walk(id)
  return gaps
}

/* ---------------- 数据健康报告（文档 15 章） ---------------- */
const health = computed(() => {
  const issues = []
  const seen = new Set()
  for (const n of allNodes) {
    if (seen.has(n.id)) issues.push({ level: 'error', text: `重复节点 ID：${n.id}` })
    seen.add(n.id)
    if (!(n.articleIds || []).length) issues.push({ level: 'warn', text: `节点“${n.title}”没有关联文章` })
  }
  const ids = new Set(allNodes.map((n) => n.id))
  const pairs = new Set(), directed = new Set(['prerequisite', 'contains', 'uses', 'explains', 'implements'])
  for (const r of relations) {
    if (!ids.has(r.sourceId)) issues.push({ level: 'error', text: `关系 ${r.id} 的 source 不存在：${r.sourceId}` })
    if (!ids.has(r.targetId)) issues.push({ level: 'error', text: `关系 ${r.id} 的 target 不存在：${r.targetId}` })
    if (r.confidence === 'low') issues.push({ level: 'warn', text: `关系 ${r.id} 置信度低，勿用于核心路径：${r.description || ''}` })
    const key = directed.has(r.type) ? `${r.type}:${r.sourceId}->${r.targetId}` : `${r.type}:${[r.sourceId, r.targetId].sort().join('|')}`
    if (pairs.has(key)) issues.push({ level: 'warn', text: `重复关系：${key}` })
    pairs.add(key)
  }
  // 孤立节点
  const connected = new Set()
  for (const r of relations) { connected.add(r.sourceId); connected.add(r.targetId) }
  for (const n of allNodes) if (!connected.has(n.id)) issues.push({ level: 'warn', text: `孤立节点：${n.title}` })
  // prerequisite 环
  const adj = new Map()
  for (const r of relations) if (r.type === 'prerequisite') (adj.get(r.sourceId) || adj.set(r.sourceId, []).get(r.sourceId)).push(r.targetId)
  const color = new Map()
  function dfs(u) { color.set(u, 1); for (const v of adj.get(u) || []) { if (color.get(v) === 1) return true; if (!color.get(v) && dfs(v)) return true } color.set(u, 2); return false }
  let cyc = false
  for (const id of ids) if (!color.get(id) && dfs(id)) { cyc = true; break }
  if (cyc) issues.push({ level: 'error', text: 'prerequisite 学习依赖存在循环，路径排序不可靠' })
  return { issues, errors: issues.filter((i) => i.level === 'error').length, warns: issues.filter((i) => i.level === 'warn').length }
})

/* ---------------- 生命周期 ---------------- */
watch([view, domainFilter, typeFilter, relFilter, masteryFilter, search, collapsed], () => {
  if (GRAPH_VIEWS.includes(view.value)) nextTick(refreshCy)
}, { deep: true })
watch(selected, () => applyHighlight())
watch(selectedRel, () => applyHighlight())
watch(linkView, () => { applyHighlight(); if (cyInst) cyInst.fit(undefined, 30) })

let ro = null
onMounted(async () => {
  loadRecords()
  ready.value = true
  if (GRAPH_VIEWS.includes(view.value)) await initCy()
  ro = new ResizeObserver(() => { if (cyInst) cyInst.resize() })
  if (cyBox.value) ro.observe(cyBox.value)
  document.addEventListener('fullscreenchange', syncFull)
})
onBeforeUnmount(() => { ro?.disconnect(); cyInst?.destroy(); document.removeEventListener('fullscreenchange', syncFull) })
</script>

<template>
  <div class="wb" :class="{ 'wb-full': isFull }" ref="rootEl">
    <!-- 标题 + 状态 -->
    <div class="wb-head">
      <div class="wb-brand">
        <span class="wb-logo">◉</span>
        <div>
          <strong>Three.js 知识体系工作台</strong>
          <span class="wb-sub">{{ statusCount.node }} 个知识节点 · {{ statusCount.rel }} 条语义关系 · {{ statusCount.cat }} 个集群 · {{ statusCount.article }} 篇文章</span>
        </div>
      </div>
      <div class="wb-head-actions">
        <div class="wb-legend-mastery">
          <span v-for="m in MASTERY" :key="m.key" class="wb-ml"><i :style="{ background: m.color }"></i>{{ m.label }}</span>
        </div>
        <button class="wb-btn wb-fullbtn" @click="toggleFull">{{ isFull ? '退出全屏' : '⛶ 全屏' }}</button>
      </div>
    </div>

    <!-- 7 视图导航 -->
    <div class="wb-tabs" role="tablist">
      <button v-for="v in VIEWS" :key="v.id" :class="['wb-tab', view === v.id ? 'active' : '']" @click="view = v.id" role="tab">
        {{ v.label }}
      </button>
    </div>
    <p class="wb-hint">{{ VIEWS.find((v) => v.id === view)?.hint }}</p>

    <!-- ============ 图谱类视图：三栏 ============ -->
    <template v-if="GRAPH_VIEWS.includes(view)">
      <!-- 搜索 + 视图内筛选 -->
      <div class="wb-toolbar">
        <div class="wb-search">
          <span>⌕</span>
          <input v-model="search" placeholder="搜节点名 / 别名 / 标签，如 四元数、Raycaster、阴影…" aria-label="搜索知识节点" />
          <button v-if="search" class="wb-x" @click="search = ''">✕</button>
        </div>
        <div class="wb-filters">
          <select v-model="domainFilter" class="wb-sel" aria-label="集群筛选">
            <option value="all">全部集群</option>
            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
          <select v-model="typeFilter" class="wb-sel" aria-label="节点类型">
            <option value="all">全部类型</option>
            <option v-for="t in ['concept', 'api', 'principle', 'math', 'workflow', 'pattern', 'project']" :key="t" :value="t">{{ t }}</option>
          </select>
          <select v-model="relFilter" class="wb-sel" aria-label="关系类型">
            <option value="all">全部关系</option>
            <option v-for="(m, k) in REL_META" :key="k" :value="k">{{ m.label }}</option>
          </select>
          <select v-model="masteryFilter" class="wb-sel" aria-label="掌握状态">
            <option value="all">全部状态</option>
            <option v-for="m in MASTERY" :key="m.key" :value="m.key">{{ m.label }}</option>
          </select>
          <label class="wb-check"><input type="checkbox" v-model="oneHop" /> 只看一层</label>
          <button class="wb-btn" @click="listMode = !listMode">{{ listMode ? '图谱' : '列表' }}</button>
        </div>
      </div>

      <!-- 图谱工具条 -->
      <div class="wb-graphtools">
        <span class="wb-count">{{ visibleNodes.length }} 节点 · {{ visibleEdges.length }} 关系</span>
        <button class="wb-btn" @click="sideOpen = !sideOpen">{{ sideOpen ? '收起集群' : '▦ 集群导航' }}</button>
        <div class="wb-seg" role="group" aria-label="关系显示">
          <button :class="['wb-seg-b', linkView === 'focus' ? 'on' : '']" @click="linkView = 'focus'">聚焦关系</button>
          <button :class="['wb-seg-b', linkView === 'all' ? 'on' : '']" @click="linkView = 'all'">全部关系</button>
        </div>
        <button class="wb-btn" @click="expandAll">展开集群</button>
        <button class="wb-btn" @click="collapseAll">折叠集群</button>
        <button class="wb-btn" @click="resetView">重置视图</button>
        <span class="wb-tip">单击节点看详情并高亮关系 · 双击聚焦 · 滚轮缩放 · 拖拽平移</span>
      </div>

      <!-- 从哪看起：枢纽引导 -->
      <div v-if="!selected && !selectedRel" class="wb-guide">
        <span class="wb-guide-t">从这几个枢纽看起 →</span>
        <button v-for="h in hubs" :key="h.id" class="wb-guide-b" @click="selectNode(h.id)">{{ h.title }}</button>
        <span class="wb-guide-hint">连接最多、最值得先理解的知识</span>
      </div>

      <!-- 主体：全宽画布 + 浮层集群 + 滑出详情 -->
      <div class="wb-body" :class="{ 'wb-list': listMode }">
        <!-- 左：集群导航（浮层，sideOpen 控制） -->
        <aside class="wb-side" :class="{ 'wb-side-open': sideOpen }">
          <div class="wb-side-t">知识集群 <button class="wb-x" @click="sideOpen = false">✕</button></div>
          <div v-for="c in categories" :key="c.id" class="wb-cat">
            <button class="wb-cat-h" @click="domainFilter = domainFilter === c.id ? 'all' : c.id">
              <i :style="{ background: c.color }"></i>{{ c.name }}
              <span class="wb-cat-n">{{ allNodes.filter((n) => n.categoryId === c.id).length }}</span>
              <span class="wb-cat-fold" @click.stop="toggleCat(c.id)">{{ collapsed.has(c.id) ? '＋' : '－' }}</span>
            </button>
            <template v-if="!collapsed.has(c.id)">
              <button v-for="n in allNodes.filter((x) => x.categoryId === c.id)" :key="n.id"
                :class="['wb-side-node', selected === n.id ? 'active' : '']" @click="selectNode(n.id)">
                <i :style="{ background: MASTERY.find((m) => m.key === masteryOf(n.id))?.color }"></i>{{ n.title }}
              </button>
            </template>
          </div>
        </aside>

        <!-- 中：图谱或列表 -->
        <div class="wb-canvas-wrap">
          <div v-show="!listMode" ref="cyBox" class="wb-canvas"></div>
          <div v-if="listMode" class="wb-listview">
            <div v-for="n in visibleNodes" :key="n.id" class="wb-listrow" @click="selected = n.id">
              <i :style="{ background: MASTERY.find((m) => m.key === masteryOf(n.id))?.color }"></i>
              <div>
                <strong>{{ n.title }}</strong>
                <span class="wb-listmeta">{{ catById[n.categoryId]?.name }} · {{ n.type }} · 难度 {{ n.difficulty || '—' }}</span>
                <p>{{ n.summary }}</p>
              </div>
            </div>
            <div v-if="!visibleNodes.length" class="wb-empty-inline">没有符合条件的节点，试试放宽筛选。</div>
          </div>
          <!-- 关系图例 -->
          <div class="wb-rel-legend">
            <span v-for="(m, k) in REL_META" :key="k" class="wb-rl">
              <i :style="{ background: m.color, borderStyle: m.style === 'dotted' ? 'dotted' : m.style === 'dashed' ? 'dashed' : 'solid' }"></i>{{ m.label }}
            </span>
          </div>
        </div>

        <!-- 右：详情（选中节点/关系时滑出） -->
        <aside class="wb-detail" :class="{ 'wb-detail-open': selected || selectedRel }">
          <!-- 关系详情 -->
          <template v-if="selectedRelObj && !selected">
            <div class="wb-d-head"><strong>关系说明</strong><button class="wb-btn" @click="selectedRel = null">✕</button></div>
            <div class="wb-rel-badge" :style="{ color: REL_META[selectedRelObj.type]?.color, borderColor: REL_META[selectedRelObj.type]?.color }">
              {{ relLabel(selectedRelObj.type) }}
            </div>
            <p class="wb-rel-desc">{{ selectedRelObj.description || '（暂无说明）' }}</p>
            <div class="wb-rel-ends">
              <button @click="selectNode(selectedRelObj.sourceId)">{{ nodeById[selectedRelObj.sourceId]?.title }}</button>
              <span>{{ REL_META[selectedRelObj.type]?.directed ? '→' : '↔' }}</span>
              <button @click="selectNode(selectedRelObj.targetId)">{{ nodeById[selectedRelObj.targetId]?.title }}</button>
            </div>
            <div class="wb-field"><div class="wb-label">置信度</div><div class="wb-muted">{{ selectedRelObj.confidence === 'high' ? '高（已核验）' : selectedRelObj.confidence === 'medium' ? '中' : '低（勿用于核心路径）' }}</div></div>
          </template>

          <!-- 节点详情 -->
          <template v-else-if="selected && nodeById[selected]">
            <div class="wb-d-head"><strong>{{ nodeById[selected].title }}</strong><button class="wb-btn" @click="selected = null">✕</button></div>
            <div class="wb-tags">
              <span class="wb-tag" :style="{ color: catById[nodeById[selected].categoryId]?.color, borderColor: catById[nodeById[selected].categoryId]?.color }">
                {{ catById[nodeById[selected].categoryId]?.name }}
              </span>
              <span class="wb-tag">{{ nodeById[selected].type }}</span>
              <span class="wb-tag">难度 {{ nodeById[selected].difficulty || '—' }}</span>
            </div>
            <p class="wb-summary">{{ nodeById[selected].summary }}</p>

            <div class="wb-field">
              <div class="wb-label">掌握状态</div>
              <div class="wb-mstates">
                <button v-for="m in MASTERY" :key="m.key" :class="['wb-mstate', masteryOf(selected) === m.key ? 'active' : '']"
                  :style="masteryOf(selected) === m.key ? { background: m.color, borderColor: m.color } : {}"
                  @click="setMastery(selected, m.key)">{{ m.label }}</button>
              </div>
            </div>

            <!-- 四项独立指标：不混成一个分数 -->
            <div class="wb-field">
              <div class="wb-label">这个知识的多维画像</div>
              <div class="wb-metrics">
                <div class="wb-metric"><b>{{ nodeMetrics(selected).articleCount }}</b><span>篇文档</span></div>
                <div class="wb-metric"><b>{{ nodeMetrics(selected).relCount }}</b><span>条关系</span></div>
                <div class="wb-metric"><b>{{ nodeMetrics(selected).depOut }}</b><span>项依赖它</span></div>
                <div class="wb-metric" :class="{ hot: nodeMetrics(selected).unmastered > 0 }"><b>{{ nodeMetrics(selected).unmastered }}</b><span>未掌握关联</span></div>
              </div>
            </div>

            <!-- 缺口分析 -->
            <div v-if="gapOf(selected).length" class="wb-field wb-gap">
              <div class="wb-label">⚠ 前置缺口（{{ gapOf(selected).length }} 个未掌握）</div>
              <div class="wb-gap-hint">学好它之前，建议先掌握这些前置：</div>
              <button v-for="g in gapOf(selected)" :key="g.id" class="wb-gap-item" @click="selectNode(g.id)">
                {{ nodeById[g.id]?.title }}
                <span>{{ MASTERY.find((m) => m.key === masteryOf(g.id))?.label }}</span>
              </button>
            </div>

            <!-- 反向追溯：四个问题 -->
            <div class="wb-field wb-trace">
              <div class="wb-label">反向追溯</div>
              <div class="wb-trace-row" v-if="traceOf(selected).contrasts.length">
                <span class="wb-trace-k">易混对比</span>
                <button v-for="x in traceOf(selected).contrasts" :key="x" class="wb-trace-v" @click="selectNode(x)">{{ nodeById[x]?.title }}</button>
              </div>
              <div class="wb-trace-row" v-if="traceOf(selected).usedIn.length">
                <span class="wb-trace-k">用在哪些 API</span>
                <button v-for="x in traceOf(selected).usedIn" :key="x" class="wb-trace-v" @click="selectNode(x)">{{ nodeById[x]?.title }}</button>
              </div>
              <div class="wb-trace-row" v-if="traceOf(selected).cases.length">
                <span class="wb-trace-k">实战案例</span>
                <button v-for="a in traceOf(selected).cases" :key="a" class="wb-trace-v" @click="goArticle(a)">{{ articleByRoute[a]?.title || a }} ↗</button>
              </div>
            </div>

            <div class="wb-field">
              <div class="wb-label">关联文章（{{ (nodeById[selected].articleIds || []).length }}）</div>
              <button v-for="a in (nodeById[selected].articleIds || [])" :key="a" class="wb-doc" @click="goArticle(a)">
                {{ articleByRoute[a]?.title || a }} ↗
              </button>
              <div v-if="!(nodeById[selected].articleIds || []).length" class="wb-muted">暂无</div>
            </div>

            <div v-for="(list, type) in relsOf(selected)" :key="type" class="wb-field" v-show="list.length">
              <div class="wb-label" :style="{ color: REL_META[type]?.color }">{{ relLabel(type) }}（{{ list.length }}）</div>
              <div v-for="x in list" :key="x.r.id" class="wb-relrow">
                <button class="wb-relitem" @click="selectNode(x.other)">
                  <span class="wb-dir">{{ x.dir === 'out' ? '→' : '←' }}</span>{{ nodeById[x.other]?.title }}
                </button>
                <span class="wb-relwhy">{{ x.r.description }}</span>
              </div>
            </div>
          </template>

          <div v-else class="wb-empty">
            <div class="wb-empty-logo">◉</div>
            <p>点一个节点，这里显示它的摘要、前置/后续、关联 API、对应原理、文章与掌握状态。</p>
            <p class="wb-muted">点一条连线，显示这条关系的类型、方向与说明。</p>
          </div>
        </aside>
      </div>
    </template>

    <!-- ============ 学习路径视图 ============ -->
    <template v-else-if="view === 'path'">
      <div class="wb-panel">
        <h3>预设学习路线</h3>
        <div class="wb-preset-list">
          <button v-for="p in paths" :key="p.id" :class="['wb-preset', presetPath === p.id ? 'active' : '']" @click="presetPath = p.id">
            <strong>{{ p.name }}</strong><span>{{ p.goal }}</span>
          </button>
        </div>
        <div v-if="chosenPreset" class="wb-preset-detail">
          <p class="wb-muted">{{ chosenPreset.note }}</p>
          <div class="wb-pathflow">
            <template v-for="(id, i) in chosenPreset.nodeIds" :key="id">
              <button class="wb-step" @click="selectNode(id)">{{ nodeById[id]?.title }}</button>
              <span v-if="i < chosenPreset.nodeIds.length - 1" class="wb-arrow">→</span>
            </template>
          </div>
        </div>
      </div>

      <div class="wb-panel">
        <h3>按目标节点生成路径（只依据“学习依赖”关系）</h3>
        <div class="wb-genbar">
          <select v-model="pathTarget" class="wb-sel" aria-label="目标节点">
            <option v-for="n in allNodes" :key="n.id" :value="n.id">{{ n.title }}</option>
          </select>
          <button class="wb-primary" @click="generatePath">生成学习顺序</button>
        </div>
        <div v-if="derivedPath" class="wb-derived">
          <p v-if="derivedPath.cycle" class="wb-alert">⚠ 检测到依赖循环，顺序仅供参考，请先到「数据维护」修正。</p>
          <div v-for="s in derivedPath.steps" :key="s.id" class="wb-dstep">
            <span class="wb-dstep-n">{{ s.index }}</span>
            <div class="wb-dstep-body">
              <div class="wb-dstep-h">
                <button @click="selectNode(s.id)">{{ nodeById[s.id]?.title }}</button>
                <span class="wb-dstep-m" :style="{ color: MASTERY.find((m) => m.key === s.mastery)?.color }">{{ MASTERY.find((m) => m.key === s.mastery)?.label }}</span>
              </div>
              <p class="wb-why"><b>为什么学：</b>{{ s.why }}</p>
              <div class="wb-dstep-arts">
                <button v-for="a in s.arts.slice(0, 2)" :key="a" @click="goArticle(a)">{{ articleByRoute[a]?.title || a }} ↗</button>
              </div>
            </div>
          </div>
        </div>
        <p v-else class="wb-muted">选择一个目标节点，点“生成学习顺序”，系统会回溯全部前置依赖并拓扑排序，逐步解释原因。</p>
      </div>
    </template>

    <!-- ============ 学习进度视图 ============ -->
    <template v-else-if="view === 'progress'">
      <div class="wb-statgrid">
        <div class="wb-stat"><b>{{ stats.total }}</b><span>节点总数</span></div>
        <div class="wb-stat"><b>{{ stats.related }}</b><span>已建关系节点</span></div>
        <div class="wb-stat"><b>{{ stats.understood }}</b><span>已理解/能应用</span></div>
        <div class="wb-stat"><b>{{ stats.learning }}</b><span>学习中</span></div>
        <div class="wb-stat"><b>{{ stats.toReview }}</b><span>待复习</span></div>
        <div class="wb-stat"><b>{{ stats.noArticle }}</b><span>无文章节点</span></div>
      </div>
      <div class="wb-panel">
        <div class="wb-progress-head">
          <h3>逐节点记录</h3>
          <div class="wb-io">
            <button class="wb-btn" @click="exportData">导出 JSON</button>
            <label class="wb-btn wb-upload">导入 JSON<input type="file" accept="application/json" @change="importData" /></label>
          </div>
        </div>
        <p v-if="importMsg" class="wb-importmsg">{{ importMsg }}</p>
        <p class="wb-muted">状态为你自己的自评，不是能力测试；记录只存本机浏览器，可导出备份。</p>
        <div class=" wb-progtable">
          <div v-for="n in allNodes" :key="n.id" class="wb-progrow">
            <div class="wb-pr-name">
              <i :style="{ background: catById[n.categoryId]?.color }"></i>
              <button @click="selectNode(n.id)">{{ n.title }}</button>
            </div>
            <div class="wb-pr-states">
              <button v-for="m in MASTERY" :key="m.key" :class="['wb-mstate', masteryOf(n.id) === m.key ? 'active' : '']"
                :style="masteryOf(n.id) === m.key ? { background: m.color, borderColor: m.color } : {}"
                @click="setMastery(n.id, m.key)">{{ m.label }}</button>
            </div>
            <div class="wb-pr-review">
              <span v-if="rec(n.id).nextReviewAt" class="wb-muted">复习 {{ rec(n.id).nextReviewAt }}</span>
              <button v-for="d in [1, 3, 7, 14]" :key="d" class="wb-btn wb-tiny" @click="setReview(n.id, d)" :title="`${d} 天后复习`">{{ d }}天</button>
            </div>
            <input class="wb-note" :value="rec(n.id).notes || ''" @input="setNotes(n.id, $event.target.value)" placeholder="笔记（自动保存）" />
          </div>
        </div>
      </div>
    </template>

    <!-- ============ 数据维护视图 ============ -->
    <template v-else-if="view === 'admin'">
      <div class="wb-panel">
        <h3>数据健康报告</h3>
        <div class="wb-statgrid wb-statgrid-sm">
          <div class="wb-stat"><b>{{ statusCount.node }}</b><span>节点</span></div>
          <div class="wb-stat"><b>{{ statusCount.rel }}</b><span>关系</span></div>
          <div class="wb-stat"><b class="bad">{{ health.errors }}</b><span>错误</span></div>
          <div class="wb-stat"><b class="warn">{{ health.warns }}</b><span>警告</span></div>
        </div>
        <p v-if="!health.issues.length" class="wb-ok">✓ 未发现问题：ID 唯一、关系引用完整、无重复、无依赖环、无孤立节点。</p>
        <ul v-else class="wb-issues">
          <li v-for="(it, i) in health.issues" :key="i" :class="it.level"><b>{{ it.level === 'error' ? '错误' : '警告' }}</b> {{ it.text }}</li>
        </ul>
        <p class="wb-muted">公共知识数据在 <code>docs/.vitepress/theme/kg/</code>，纳入版本控制；构建期由 <code>scripts/verify-kg.mjs</code> 做同样校验并阻断坏数据上线。</p>
      </div>
      <div class="wb-panel">
        <h3>知识枢纽（连接度最高）</h3>
        <p class="wb-muted">按语义关系数排序。枢纽节点连接多、影响面广，值得优先理解和维护。注意：连接度高不等于文档引用多，两者分开看。</p>
        <div class="wb-hub-list">
          <button v-for="(h, i) in hubs" :key="h.id" class="wb-hub" @click="selectNode(h.id)">
            <span class="wb-hub-n">{{ i + 1 }}</span>
            <span class="wb-hub-t">{{ h.title }}</span>
            <span class="wb-hub-d">{{ degreeOf(h.id) }} 条关系 · {{ (h.articleIds || []).length }} 篇文档</span>
          </button>
        </div>
      </div>
    </template>

    <p class="wb-foot">依据 Three.js r187 ｜ 概念与关系取自本库主干篇目并人工核验 ｜ 学习状态仅存本机浏览器 <!-- authority --></p>
  </div>
</template>

<style scoped>
.wb {
  --pnl: #111c2e; --bd: #263a55; --tx: #dbe6f5; --dim: #8698b0; --cy: #22d3ee; --bg: #0c131f;
  background: var(--bg); color: var(--tx); border: 1px solid var(--bd); border-radius: 12px;
  padding: 16px 18px; margin: 18px 0; font-size: 13px; line-height: 1.55;
}
.wb button, .wb input, .wb select { font-family: inherit; font-size: inherit; }
.wb button { cursor: pointer; }
.wb-head { display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; align-items: center; }
.wb-head-actions { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.wb-fullbtn { color: var(--cy); border-color: var(--cy); font-weight: 700; }
.wb-brand { display: flex; gap: 10px; align-items: center; }
.wb-logo { font-size: 28px; color: var(--cy); }
.wb-brand strong { font-size: 18px; color: #fff; display: block; }
.wb-sub { color: var(--dim); font-size: 11px; }
.wb-legend-mastery { display: flex; flex-wrap: wrap; gap: 10px; }
.wb-ml { display: inline-flex; align-items: center; gap: 4px; color: var(--dim); font-size: 11px; }
.wb-ml i { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
.wb-tabs { display: flex; flex-wrap: wrap; gap: 4px; margin: 14px 0 6px; border-bottom: 1px solid var(--bd); }
.wb-tab { background: transparent; color: var(--dim); border: none; border-bottom: 2px solid transparent; padding: 8px 14px; font-weight: 600; }
.wb-tab:hover { color: var(--tx); }
.wb-tab.active { color: var(--cy); border-bottom-color: var(--cy); }
.wb-hint { color: var(--dim); font-size: 11px; margin: 2px 0 12px; }
.wb-btn { background: var(--pnl); color: var(--dim); border: 1px solid var(--bd); border-radius: 6px; padding: 4px 10px; }
.wb-btn:hover { color: var(--cy); border-color: var(--cy); }
.wb-primary { background: var(--cy); color: #06121a; border: none; border-radius: 6px; padding: 7px 16px; font-weight: 700; }
.wb-x { background: transparent; color: var(--dim); border: none; }

/* 工具条 */
.wb-toolbar { display: flex; flex-wrap: wrap; gap: 10px; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.wb-search { display: flex; align-items: center; gap: 6px; background: var(--pnl); border: 1px solid var(--bd); border-radius: 8px; padding: 5px 10px; min-width: 280px; flex: 1; }
.wb-search span { color: var(--cy); font-size: 17px; }
.wb-search input { flex: 1; background: transparent; color: var(--tx); border: none; outline: none; min-width: 120px; }
.wb-filters { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.wb-sel { background: var(--pnl); color: var(--tx); border: 1px solid var(--bd); border-radius: 6px; padding: 4px 8px; }
.wb-check { display: inline-flex; gap: 4px; align-items: center; color: var(--dim); cursor: pointer; }
.wb-graphtools { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 8px; }
.wb-count { color: var(--cy); font-weight: 600; }
.wb-tip { color: #5c6e86; font-size: 11px; margin-left: auto; }

/* 全宽画布 + 浮层侧栏/详情（默认就好用，不挤压图谱） */
.wb-body { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; align-items: stretch; }
.wb-side, .wb-detail { background: var(--pnl); border: 1px solid var(--bd); border-radius: 8px; padding: 10px; overflow-y: auto; }
.wb-side-t { color: var(--cy); font-size: 11px; font-weight: 700; letter-spacing: .04em; margin-bottom: 8px; }
/* 左侧集群：浮层，默认隐藏 */
.wb-side {
  position: absolute; top: 0; left: 0; z-index: 6;
  width: 232px; max-height: 660px;
  box-shadow: 8px 8px 24px rgba(0,0,0,.45);
  transform: translateX(-110%); opacity: 0; pointer-events: none;
  transition: transform .22s ease, opacity .22s ease;
}
.wb-side.wb-side-open { transform: translateX(0); opacity: 1; pointer-events: auto; }
/* 右侧详情：滑出抽屉，默认隐藏 */
.wb-detail {
  position: absolute; top: 0; right: 0; z-index: 6;
  width: 340px; max-height: 660px;
  box-shadow: -8px 8px 24px rgba(0,0,0,.45);
  transform: translateX(110%); opacity: 0; pointer-events: none;
  transition: transform .22s ease, opacity .22s ease;
}
.wb-detail.wb-detail-open { transform: translateX(0); opacity: 1; pointer-events: auto; }
.wb-cat { margin-bottom: 6px; }
.wb-cat-h { display: flex; align-items: center; gap: 6px; width: 100%; text-align: left; background: transparent; color: var(--tx); border: none; padding: 4px 2px; font-weight: 700; font-size: 12px; }
.wb-cat-h i { width: 9px; height: 9px; border-radius: 2px; flex: 0 0 auto; }
.wb-cat-n { color: var(--dim); font-weight: 400; font-size: 10px; }
.wb-cat-fold { margin-left: auto; color: var(--dim); font-size: 14px; line-height: 1; padding: 0 4px; }
.wb-cat-fold:hover { color: var(--cy); }
.wb-side-node { display: flex; gap: 7px; align-items: center; width: 100%; text-align: left; background: transparent; color: var(--tx); border: none; border-radius: 5px; padding: 3px 4px 3px 12px; font-size: 11.5px; }
.wb-side-node:hover { background: #1b2b43; }
.wb-side-node.active { background: #164e63; color: #fff; }
.wb-side-node i { width: 7px; height: 7px; border-radius: 50%; flex: 0 0 auto; }

.wb-canvas-wrap { position: relative; background: radial-gradient(circle at 50% 40%, #101e31 0%, #0c131f 72%); border: 1px solid var(--bd); border-radius: 8px; overflow: hidden; }
.wb-canvas { width: 100%; height: 100%; }
.wb-rel-legend { position: absolute; left: 10px; bottom: 8px; display: flex; flex-wrap: wrap; gap: 8px; background: rgba(12,19,31,.82); border: 1px solid var(--bd); border-radius: 6px; padding: 5px 8px; max-width: calc(100% - 20px); }
.wb-rl { display: inline-flex; align-items: center; gap: 4px; color: var(--dim); font-size: 10px; }
.wb-rl i { width: 14px; height: 0; border-top-width: 2px; display: inline-block; }
.wb-listview { overflow-y: auto; padding: 8px; }
.wb-listrow { display: flex; gap: 10px; padding: 8px; border-bottom: 1px solid var(--bd); cursor: pointer; }
.wb-listrow:hover { background: #16263d; }
.wb-listrow > i { width: 9px; height: 9px; border-radius: 50%; margin-top: 5px; flex: 0 0 auto; }
.wb-listrow strong { color: #fff; font-size: 13px; }
.wb-listmeta { color: var(--dim); font-size: 10px; margin-left: 8px; }
.wb-listrow p { color: var(--dim); font-size: 11px; margin: 2px 0 0; }
.wb-empty-inline { color: var(--dim); padding: 20px; text-align: center; }

/* 详情 */
.wb-d-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.wb-d-head strong { font-size: 15px; color: #fff; }
.wb-tags { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 8px; }
.wb-tag { font-size: 10px; border: 1px solid var(--bd); color: var(--dim); border-radius: 10px; padding: 1px 8px; }
.wb-summary { color: var(--tx); font-size: 12px; margin: 0 0 12px; }
.wb-field { margin-bottom: 13px; }
/* 四项独立指标 */
.wb-metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }
.wb-metric { background: #16263d; border: 1px solid var(--bd); border-radius: 6px; padding: 6px 2px; text-align: center; }
.wb-metric b { display: block; font-size: 15px; color: var(--cy); }
.wb-metric span { display: block; font-size: 9px; color: var(--dim); margin-top: 2px; }
.wb-metric.hot b { color: #f59e0b; }
/* 前置缺口 */
.wb-gap { background: #2a1f10; border: 1px solid #7c5a1e; border-radius: 7px; padding: 8px 10px; }
.wb-gap .wb-label { color: #f59e0b; }
.wb-gap-hint { color: var(--dim); font-size: 10.5px; margin-bottom: 5px; }
.wb-gap-item { display: flex; justify-content: space-between; width: 100%; text-align: left; background: transparent; color: var(--tx); border: 1px solid var(--bd); border-radius: 5px; padding: 3px 8px; margin-bottom: 3px; font-size: 11px; }
.wb-gap-item:hover { border-color: #f59e0b; }
.wb-gap-item span { color: #f59e0b; font-size: 10px; }
/* 反向追溯 */
.wb-trace-row { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; margin-bottom: 5px; }
.wb-trace-k { color: var(--dim); font-size: 10px; min-width: 62px; }
.wb-trace-v { background: #1b2b43; color: var(--tx); border: 1px solid var(--bd); border-radius: 10px; padding: 2px 8px; font-size: 10px; }
.wb-trace-v:hover { border-color: var(--cy); color: #fff; }
/* 枢纽列表 */
.wb-hub-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 6px; }
.wb-hub { display: flex; align-items: center; gap: 8px; text-align: left; background: #16263d; color: var(--tx); border: 1px solid var(--bd); border-radius: 7px; padding: 6px 9px; }
.wb-hub:hover { border-color: var(--cy); }
.wb-hub-n { flex: 0 0 auto; width: 20px; height: 20px; line-height: 20px; text-align: center; border-radius: 50%; background: #164e63; color: #fff; font-size: 10px; font-weight: 700; }
.wb-hub-t { font-size: 11.5px; font-weight: 600; }
.wb-hub-d { margin-left: auto; color: var(--dim); font-size: 9.5px; }
.wb-label { color: var(--cy); font-size: 10px; font-weight: 700; letter-spacing: .04em; margin-bottom: 5px; text-transform: uppercase; }
.wb-mstates { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
.wb-mstate { background: transparent; border: 1px solid var(--bd); color: var(--dim); border-radius: 5px; padding: 5px 2px; font-size: 10.5px; }
.wb-mstate.active { color: #fff; font-weight: 700; }
.wb-doc { display: block; background: transparent; color: var(--cy); border: none; padding: 2px 0; text-align: left; font-size: 11px; }
.wb-doc:hover { text-decoration: underline; }
.wb-relrow { margin: 3px 0; }
.wb-relitem { background: #1b2b43; color: var(--tx); border: 1px solid var(--bd); border-radius: 5px; padding: 2px 7px; font-size: 11px; }
.wb-relitem:hover { border-color: var(--cy); color: #fff; }
.wb-dir { color: var(--cy); margin-right: 3px; }
.wb-relwhy { display: block; color: #6b7c92; font-size: 10px; margin: 2px 0 0 4px; line-height: 1.4; }
.wb-rel-badge { display: inline-block; font-size: 11px; border: 1px solid; border-radius: 10px; padding: 2px 10px; margin-bottom: 8px; }
.wb-rel-desc { color: var(--tx); font-size: 12px; }
.wb-rel-ends { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 10px 0 16px; }
.wb-rel-ends button { background: #1b2b43; color: var(--tx); border: 1px solid var(--bd); border-radius: 5px; padding: 3px 8px; font-size: 11px; }
.wb-rel-ends span { color: var(--cy); }
.wb-muted { color: var(--dim); font-size: 11px; }
.wb-empty { text-align: center; color: var(--dim); padding: 12px 6px; }
.wb-empty-logo { font-size: 36px; color: var(--cy); margin: 30px 0 10px; }
.wb-empty p { font-size: 12px; }

/* 面板通用 */
.wb-panel { background: var(--pnl); border: 1px solid var(--bd); border-radius: 8px; padding: 14px 16px; margin-bottom: 12px; }
.wb-panel h3 { margin: 0 0 10px; font-size: 14px; color: #fff; }
.wb-preset-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 8px; }
.wb-preset { text-align: left; background: transparent; border: 1px solid var(--bd); border-radius: 8px; padding: 8px 10px; color: var(--tx); }
.wb-preset:hover { border-color: var(--cy); }
.wb-preset.active { border-color: var(--cy); background: #103040; }
.wb-preset strong { display: block; font-size: 12px; }
.wb-preset span { color: var(--dim); font-size: 10.5px; }
.wb-preset-detail { margin-top: 12px; }
.wb-pathflow { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; margin-top: 8px; }
.wb-step { background: #1b2b43; color: var(--tx); border: 1px solid var(--bd); border-radius: 6px; padding: 5px 10px; }
.wb-step:hover { border-color: var(--cy); color: #fff; }
.wb-arrow { color: var(--cy); }
.wb-genbar { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
.wb-derived { margin-top: 8px; }
.wb-dstep { display: flex; gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--bd); }
.wb-dstep-n { flex: 0 0 auto; width: 24px; height: 24px; border-radius: 50%; background: #164e63; color: #fff; text-align: center; line-height: 24px; font-weight: 700; }
.wb-dstep-body { flex: 1; }
.wb-dstep-h { display: flex; gap: 10px; align-items: center; }
.wb-dstep-h button { background: transparent; color: #fff; border: none; font-weight: 700; font-size: 13px; padding: 0; }
.wb-dstep-h button:hover { color: var(--cy); }
.wb-dstep-m { font-size: 10px; }
.wb-why { color: var(--dim); font-size: 11px; margin: 3px 0; }
.wb-why b { color: #9fb3cc; }
.wb-dstep-arts { display: flex; flex-wrap: wrap; gap: 6px; }
.wb-dstep-arts button { background: transparent; color: var(--cy); border: none; font-size: 10.5px; padding: 0; }
.wb-alert { color: #fbbf24; background: #3b2e12; border: 1px solid #f59e0b; border-radius: 6px; padding: 6px 10px; font-size: 11px; }

/* 进度 */
.wb-statgrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; margin-bottom: 12px; }
.wb-statgrid-sm { grid-template-columns: repeat(4, minmax(90px, 1fr)); }
.wb-stat { background: var(--pnl); border: 1px solid var(--bd); border-radius: 8px; padding: 10px; text-align: center; }
.wb-stat b { display: block; font-size: 22px; color: var(--cy); }
.wb-stat b.bad { color: #f87171; }
.wb-stat b.warn { color: #fbbf24; }
.wb-stat span { color: var(--dim); font-size: 10.5px; }
.wb-progress-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
.wb-io { display: flex; gap: 6px; }
.wb-upload { position: relative; overflow: hidden; display: inline-block; }
.wb-upload input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
.wb-importmsg { color: var(--cy); font-size: 11px; }
.wb-pr-name { grid-area: name; display: flex; gap: 6px; align-items: center; }
.wb-pr-name i { width: 8px; height: 8px; border-radius: 2px; flex: 0 0 auto; }
.wb-pr-name button { background: transparent; color: var(--tx); border: none; padding: 0; font-size: 12px; text-align: left; }
.wb-pr-name button:hover { color: var(--cy); }
.wb-pr-states { grid-area: states; display: grid; grid-template-columns: repeat(4, 1fr); gap: 3px; }
.wb-pr-review { grid-area: review; display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.wb-tiny { padding: 2px 6px; font-size: 10px; }
.wb-note { grid-area: note; background: #0c131f; color: var(--tx); border: 1px solid var(--bd); border-radius: 5px; padding: 4px 8px; width: 100%; }
.wb-progrow { display: grid; grid-template-columns: minmax(140px, 1fr) minmax(220px, 1.4fr) minmax(160px, 1fr); grid-template-areas: "name states review" "note note note"; gap: 6px 10px; padding: 8px 0; border-bottom: 1px solid var(--bd); align-items: center; }

/* 维护 */
.wb-ok { color: #6ee7b7; background: #0b3b2e; border: 1px solid #10b981; border-radius: 6px; padding: 8px 12px; }
.wb-issues { list-style: none; padding: 0; }
.wb-issues li { padding: 6px 10px; margin: 4px 0; border-radius: 6px; font-size: 11.5px; }
.wb-issues li.error { background: #3b1d1d; border: 1px solid #b91c1c; color: #fca5a5; }
.wb-issues li.warn { background: #3b2e12; border: 1px solid #f59e0b; color: #fcd34d; }
.wb-issues li b { margin-right: 6px; }
.wb code { background: #0c131f; padding: 1px 5px; border-radius: 4px; color: var(--cy); }
.wb-foot { color: #6b7c92; font-size: 11px; margin: 14px 2px 0; }

/* 默认画布高度：全宽铺开，图大而清晰 */
.wb-canvas, .wb-canvas-wrap, .wb-listview { height: 720px; min-height: 720px; }

/* 关系显示分段切换 */
.wb-seg { display: inline-flex; border: 1px solid var(--bd); border-radius: 6px; overflow: hidden; }
.wb-seg-b { background: transparent; color: var(--dim); border: none; padding: 4px 10px; }
.wb-seg-b.on { background: #164e63; color: #fff; font-weight: 700; }

/* 从哪看起：枢纽引导条 */
.wb-guide { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 8px; padding: 7px 10px;
  background: linear-gradient(90deg, #10283a, #0f1c2e); border: 1px solid var(--bd); border-left: 3px solid var(--cy); border-radius: 6px; }
.wb-guide-t { color: var(--cy); font-size: 11.5px; font-weight: 700; margin-right: 2px; }
.wb-guide-b { background: #1b2b43; color: var(--tx); border: 1px solid var(--bd); border-radius: 12px; padding: 2px 9px; font-size: 10.5px; }
.wb-guide-b:hover { border-color: var(--cy); color: #fff; }
.wb-guide-hint { color: #5c6e86; font-size: 10px; margin-left: auto; }

/* 全屏：工作台占满视口 */
.wb.wb-full { position: fixed; inset: 0; z-index: 9999; margin: 0; border-radius: 0; overflow: auto; padding: 14px 20px; }
.wb.wb-full .wb-canvas, .wb.wb-full .wb-canvas-wrap, .wb.wb-full .wb-listview { height: calc(100vh - 250px); min-height: calc(100vh - 250px); }
.wb.wb-full .wb-side, .wb.wb-full .wb-detail { max-height: calc(100vh - 250px); }

@media (max-width: 1100px) {
  .wb-canvas, .wb-canvas-wrap, .wb-listview { height: 560px; min-height: 560px; }
  .wb-side, .wb-detail { position: absolute; width: min(88vw, 340px); }
  .wb-guide-hint { display: none; }
}
</style>
