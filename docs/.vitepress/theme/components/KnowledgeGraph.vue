<script setup>
/**
 * Three.js 知识图谱（力导向）。
 * 七项能力：全局知识地图 / 概念关系网络 / 原理关系网络 / 学习依赖网络 /
 *          智能知识导航 / 掌握程度系统 / 学习路径生成。
 * 掌握状态存 localStorage，仅本机生效。布局用固定种子，SSR 与客户端一致。
 */
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { withBase } from 'vitepress'
import { NODES, EDGES, DOMAINS, RELATION_LABEL, NAV_RULES } from '../kg-data.mjs'

const STORE_KEY = 'threejs-kb:kg-mastery:v1'
const STATES = [
  { label: '未开始', cls: 's0' },
  { label: '学习中', cls: 's1' },
  { label: '已掌握', cls: 's2' },
]

const mastery = ref({})
const selected = ref(null)
const mode = ref('all')            // all | prereq | principle | related —— 关系网络视图
const domainFilter = ref('all')    // 分类筛选
const onlyUnmastered = ref(false)
const navQuery = ref('')
const navResult = ref(null)
const ready = ref(false)

const rootEl = ref(null)
const isFull = ref(false)
async function toggleFull() {
  try {
    if (!document.fullscreenElement) { await rootEl.value?.requestFullscreen?.() }
    else { await document.exitFullscreen?.() }
  } catch (e) {}
}
function syncFull() { isFull.value = !!document.fullscreenElement }
function load() {
  try { const raw = localStorage.getItem(STORE_KEY); if (raw) mastery.value = JSON.parse(raw) || {} } catch (e) {}
  ready.value = true
}
onMounted(() => { load(); document.addEventListener('fullscreenchange', syncFull) })
onUnmounted(() => document.removeEventListener('fullscreenchange', syncFull))
function persist() { try { localStorage.setItem(STORE_KEY, JSON.stringify(mastery.value)) } catch (e) {} }
function stateOf(id) { return mastery.value[id] || 0 }
function setState(id, s) { mastery.value = { ...mastery.value, [id]: s }; persist() }
function cycle(id) { setState(id, (stateOf(id) + 1) % 3) }
function resetAll() { mastery.value = {}; persist() }
function nodeById(id) { return NODES.find(n => n.id === id) }
function domainOf(id) { return DOMAINS.find(d => d.id === nodeById(id)?.domain) }
function goDoc(doc) { if (doc) window.open(withBase(doc), '_self') }

// ---- 确定性力导向布局 ----
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const VB_W = 1200, VB_H = 780, NODE_W = 118, NODE_H = 28
const POS = (() => {
  const rnd = mulberry32(187)
  const cx = { math: 150, graphics: 360, three: 600, advance: 840, engineering: 1040, principle: 600 }
  const ns = NODES.map(n => ({
    id: n.id,
    x: cx[n.domain] + (rnd() - 0.5) * 150,
    y: 70 + rnd() * (VB_H - 150),
    vx: 0, vy: 0,
  }))
  const by = Object.fromEntries(ns.map(n => [n.id, n]))
  for (let it = 0; it < 300; it++) {
    for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) {
      const a = ns[i], b = ns[j]
      let dx = a.x - b.x, dy = a.y - b.y
      let d2 = dx * dx + dy * dy
      if (d2 < 9) { dx = (i - j) * 0.6 || 0.6; dy = 0.6; d2 = dx * dx + dy * dy }
      const d = Math.sqrt(d2), f = 2200 / d2
      const fx = dx / d * f, fy = dy / d * f
      a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy
    }
    for (const e of EDGES) {
      const a = by[e.from], b = by[e.to]; if (!a || !b) continue
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1
      const f = (d - 150) * 0.009
      const fx = dx / d * f, fy = dy / d * f
      a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy
    }
    for (const n of ns) {
      n.vx += (cx[nodeById(n.id).domain] - n.x) * 0.06
      n.vy += (VB_H / 2 - n.y) * 0.003
      n.vx *= 0.84; n.vy *= 0.84
      n.x += n.vx; n.y += n.vy
      n.x = Math.max(NODE_W / 2 + 6, Math.min(VB_W - NODE_W / 2 - 6, n.x))
      n.y = Math.max(34, Math.min(VB_H - 18, n.y))
    }
  }
  return by
})()

function edgePath(e) {
  const a = POS[e.from], b = POS[e.to]
  if (!a || !b) return ''
  const x1 = a.x + NODE_W / 2, y1 = a.y, x2 = b.x - NODE_W / 2, y2 = b.y
  const dx = Math.max(20, Math.abs(x2 - x1) * 0.4)
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`
}

function inDomain(id) { return domainFilter.value === 'all' || nodeById(id)?.domain === domainFilter.value }
function edgeVisible(e) {
  if (mode.value !== 'all' && e.type !== mode.value) return false
  if (!inDomain(e.from) || !inDomain(e.to)) return false
  return true
}
const neighbors = computed(() => {
  if (!selected.value) return null
  const s = new Set([selected.value])
  for (const e of EDGES) {
    if (e.from === selected.value) s.add(e.to)
    if (e.to === selected.value) s.add(e.from)
  }
  return s
})
function nodeDim(id) {
  if (!inDomain(id)) return true
  if (onlyUnmastered.value && stateOf(id) === 2) return true
  if (neighbors.value && !neighbors.value.has(id)) return true
  return false
}
function edgeDim(e) {
  if (!edgeVisible(e)) return true
  if (onlyUnmastered.value && (stateOf(e.from) === 2 || stateOf(e.to) === 2)) return true
  if (neighbors.value && e.from !== selected.value && e.to !== selected.value) return true
  return false
}
function selectNode(id) { selected.value = selected.value === id ? null : id; navResult.value = null }

const counts = computed(() => { const c = { 0: 0, 1: 0, 2: 0 }; NODES.forEach(n => c[stateOf(n.id)]++); return c })
const masteredPct = computed(() => Math.round(counts.value[2] / NODES.length * 100))

// 学习依赖：前置 / 后续
function prereqOf(id) { return EDGES.filter(e => e.type === 'prereq' && e.to === id).map(e => e.from) }
function nextOf(id) { return EDGES.filter(e => e.type === 'prereq' && e.from === id).map(e => e.to) }
function relatedOf(id, type) {
  return EDGES.filter(e => e.type === type && (e.from === id || e.to === id)).map(e => e.from === id ? e.to : e.from)
}

// 学习路径生成：从源头到目标的先学顺序
function learningPath(id) {
  const order = [], seen = new Set()
  const visit = nid => {
    if (seen.has(nid)) return
    seen.add(nid)
    for (const p of prereqOf(nid)) visit(p)
    order.push(nid)
  }
  visit(id)
  return order
}

// 智能知识导航
function runNav() {
  const q = navQuery.value.trim().toLowerCase()
  if (!q) { navResult.value = null; return }
  const hits = []
  for (const r of NAV_RULES) {
    if (r.q.some(k => q.includes(k.toLowerCase()) || k.toLowerCase().includes(q))) hits.push(...r.docs)
  }
  // 兜底：按概念名 / 文档名匹配
  for (const n of NODES) if (n.name.toLowerCase().includes(q)) hits.push(n.doc)
  navResult.value = [...new Set(hits)]
}

const visibleEdges = computed(() => EDGES.filter(edgeVisible))
</script>

<template>
  <div class="kg" :class="{ 'kg-full': isFull }" ref="rootEl">
    <!-- 标题条 -->
    <div class="kg-head">
      <div class="kg-title">
        <span class="kg-logo">◉</span>
        <div>
          <strong>Three.js 知识图谱</strong>
          <span class="kg-sub">{{ NODES.length }} 个核心概念 · {{ EDGES.length }} 条语义关系 · 6 大知识集群</span>
        </div>
      </div>
      <div class="kg-mastery">
        <span class="kg-m kg-m0">{{ counts[0] }} 未开始</span>
        <span class="kg-m kg-m1">{{ counts[1] }} 学习中</span>
        <span class="kg-m kg-m2">{{ counts[2] }} 已掌握</span>
        <b class="kg-pct">{{ masteredPct }}%</b>
        <button class="kg-btn kg-fullbtn" @click="toggleFull" :title="isFull ? '退出全屏 (Esc)' : '全屏查看'">{{ isFull ? '退出全屏' : '⛶ 全屏' }}</button>
        <button class="kg-btn" @click="resetAll">清空</button>
      </div>
    </div>

    <!-- 智能知识导航 -->
    <div class="kg-nav">
      <span class="kg-nav-icon">⌕</span>
      <input
        class="kg-nav-input" v-model="navQuery" @keyup.enter="runNav"
        placeholder="输入问题或现象，定位知识：如「模型看不见」「颜色偏暗」「阴影锯齿」…"
        aria-label="智能知识导航"
      />
      <button class="kg-nav-btn" @click="runNav">定位知识</button>
    </div>
    <div v-if="navResult" class="kg-nav-result">
      <template v-if="navResult.length">
        <span class="kg-nav-res-title">定位到 {{ navResult.length }} 篇文档：</span>
        <button v-for="d in navResult" :key="d" class="kg-nav-link" @click="goDoc(d)">{{ d }} ↗</button>
      </template>
      <span v-else class="kg-muted">没匹配到，试试更常见的说法（如「黑屏」「内存」「拾取」「环境贴图」）。顶部搜索框也支持完整检索。</span>
      <button class="kg-nav-close" @click="navResult = null; navQuery = ''">✕</button>
    </div>

    <!-- 关系网络 / 分类 / 掌握筛选 -->
    <div class="kg-controls">
      <div class="kg-modes">
        <button :class="['kg-mode', mode === 'all' ? 'active' : '']" @click="mode = 'all'">全局地图</button>
        <button :class="['kg-mode', mode === 'prereq' ? 'active' : '']" @click="mode = 'prereq'">学习依赖</button>
        <button :class="['kg-mode', mode === 'principle' ? 'active' : '']" @click="mode = 'principle'">原理关系</button>
        <button :class="['kg-mode', mode === 'related' ? 'active' : '']" @click="mode = 'related'">概念关系</button>
      </div>
      <div class="kg-filters">
        <select v-model="domainFilter" class="kg-select" aria-label="知识集群筛选">
          <option value="all">全部集群</option>
          <option v-for="d in DOMAINS" :key="d.id" :value="d.id">{{ d.name }}</option>
        </select>
        <label class="kg-check"><input type="checkbox" v-model="onlyUnmastered" /> 只看未掌握</label>
      </div>
    </div>

    <!-- 三栏主体 -->
    <div class="kg-body">
      <!-- 左：知识集群导航 -->
      <aside class="kg-side">
        <div class="kg-side-title">知识集群</div>
        <div v-for="d in DOMAINS" :key="d.id" class="kg-group">
          <button class="kg-group-name" @click="domainFilter = domainFilter === d.id ? 'all' : d.id">
            <i class="kg-dot-domain" :style="{ background: d.color }"></i>{{ d.name }}
          </button>
          <template v-if="domainFilter === 'all' || domainFilter === d.id">
            <button
              v-for="n in NODES.filter(x => x.domain === d.id)" :key="n.id"
              :class="['kg-side-node', selected === n.id ? 'active' : '', onlyUnmastered && stateOf(n.id) === 2 ? 'gone' : '']"
              @click="selectNode(n.id)"
            >
              <i :class="['kg-dot', 'kg-' + STATES[stateOf(n.id)].cls]"></i>{{ n.name }}
            </button>
          </template>
        </div>
      </aside>

      <!-- 中：力导向图 -->
      <div class="kg-canvas">
        <div class="kg-mode-note">
          {{ mode === 'all' ? '全部语义关系' : (mode === 'prereq' ? '学习依赖：先学 → 后学' : (mode === 'principle' ? '原理关系：从 API 深入底层机制' : '概念关系：相关 / 易混概念')) }}
          <span class="kg-edge-count">{{ visibleEdges.length }} 条关系</span>
        </div>
        <svg :viewBox="`0 0 ${VB_W} ${VB_H}`" class="kg-svg" role="img" aria-label="Three.js 概念知识图谱">
          <defs>
            <marker id="kg-ap" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#22d3ee" />
            </marker>
            <marker id="kg-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#f472b6" />
            </marker>
          </defs>
          <g v-for="(e, i) in visibleEdges" :key="'e'+i" :class="['kg-edge','e-'+e.type, edgeDim(e) ? 'dim' : '']">
            <path :d="edgePath(e)" :marker-end="e.type === 'prereq' ? 'url(#kg-ap)' : (e.type === 'principle' ? 'url(#kg-arr)' : '')" />
          </g>
          <g
            v-for="n in NODES" :key="n.id"
            :class="['kg-node', nodeDim(n.id) ? 'dim' : '', selected === n.id ? 'sel' : '']"
            :transform="`translate(${POS[n.id].x - NODE_W/2}, ${POS[n.id].y - NODE_H/2})`"
            @click="selectNode(n.id)"
          >
            <rect class="kg-box" :width="NODE_W" :height="NODE_H" rx="8"
              :stroke="domainOf(n.id)?.color" />
            <circle class="kg-dot" :cx="11" :cy="NODE_H/2" r="5.5" @click.stop="cycle(n.id)" />
            <text class="kg-txt" :x="21" :y="NODE_H/2 + 4">{{ n.name }}</text>
          </g>
        </svg>
      </div>

      <!-- 右：详情面板 -->
      <aside class="kg-detail">
        <template v-if="selected">
          <div class="kg-detail-head">
            <strong>{{ nodeById(selected).name }}</strong>
            <button class="kg-btn" @click="selected = null">✕</button>
          </div>
          <span class="kg-tag" :style="{ color: domainOf(selected)?.color, borderColor: domainOf(selected)?.color }">
            {{ domainOf(selected)?.name }}
          </span>

          <!-- 掌握程度系统 -->
          <div class="kg-field">
            <div class="kg-label">掌握程度</div>
            <div class="kg-states">
              <button v-for="(s, i) in STATES" :key="i"
                :class="['kg-state', 'kg-' + s.cls, stateOf(selected) === i ? 'active' : '']"
                @click="setState(selected, i)">{{ s.label }}</button>
            </div>
          </div>

          <!-- 文档 -->
          <div class="kg-field">
            <div class="kg-label">对应文档</div>
            <button class="kg-doc" @click="goDoc(nodeById(selected).doc)">{{ nodeById(selected).doc }} ↗</button>
          </div>

          <!-- 学习依赖网络：前置 / 后续 -->
          <div class="kg-field" v-if="prereqOf(selected).length || nextOf(selected).length">
            <div class="kg-label">学习依赖</div>
            <div v-if="prereqOf(selected).length" class="kg-rel-row">
              <span class="kg-rel-k">先学</span>
              <button v-for="id in prereqOf(selected)" :key="id" class="kg-rel" @click="selectNode(id)">{{ nodeById(id).name }}</button>
            </div>
            <div v-if="nextOf(selected).length" class="kg-rel-row">
              <span class="kg-rel-k">再学</span>
              <button v-for="id in nextOf(selected)" :key="id" class="kg-rel next" @click="selectNode(id)">{{ nodeById(id).name }}</button>
            </div>
          </div>

          <!-- 学习路径生成 -->
          <div class="kg-field">
            <div class="kg-label">学习路径 · 从零到它</div>
            <div class="kg-path">
              <template v-for="(id, i) in learningPath(selected)" :key="id">
                <button class="kg-path-n" @click="selectNode(id)">{{ nodeById(id).name }}</button>
                <span v-if="i < learningPath(selected).length - 1" class="kg-arrow">→</span>
              </template>
            </div>
          </div>

          <!-- 概念关系 / 原理关系 -->
          <div class="kg-field" v-for="t in ['related','principle']" :key="t">
            <div class="kg-label">{{ RELATION_LABEL[t] }}</div>
            <div class="kg-rel-row">
              <template v-if="relatedOf(selected, t).length">
                <button v-for="id in relatedOf(selected, t)" :key="id" class="kg-rel" @click="selectNode(id)">{{ nodeById(id).name }}</button>
              </template>
              <span v-else class="kg-muted">无</span>
            </div>
          </div>
        </template>

        <!-- 未选中：空白引导 -->
        <div v-else class="kg-empty">
          <div class="kg-empty-logo">◉</div>
          <p>点一个概念节点，这里显示它的：</p>
          <ul>
            <li>掌握程度（可标记）</li>
            <li>对应文档（可跳转）</li>
            <li>学习依赖（先学 / 再学）</li>
            <li>学习路径（从零到它）</li>
            <li>相关 / 原理关系</li>
          </ul>
          <p class="kg-empty-hint">左侧按知识集群列出全部概念；上方四个按钮切换关系网络视图。</p>
        </div>
      </aside>
    </div>

    <p class="kg-foot">
      掌握状态仅存本机浏览器（localStorage），不跨设备。操作：点圆点切换掌握状态 · 点节点看详情 · 详情里点文档名跳转 · 顶部输入问题可定位知识。
    </p>
  </div>
</template>

<style scoped>
.kg {
  --b: #16263d; --pnl: #111c2e; --bd: #263a55; --tx: #dbe6f5; --dim: #8698b0; --cy: #22d3ee;
  background: #0c131f; color: var(--tx); border: 1px solid var(--bd); border-radius: 12px;
  padding: 16px; margin: 18px 0; font-size: 13px; line-height: 1.5;
}
.kg button, .kg input, .kg select { font-family: inherit; font-size: inherit; }
.kg-head { display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.kg-title { display: flex; gap: 10px; align-items: center; }
.kg-logo { font-size: 26px; color: var(--cy); }
.kg-title strong { font-size: 17px; color: #fff; display: block; }
.kg-sub { color: var(--dim); font-size: 11px; }
.kg-mastery { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
.kg-m { padding: 2px 9px; border-radius: 10px; font-size: 11px; font-weight: 600; }
.kg-m0 { background: #1e293b; color: #94a3b8; }
.kg-m1 { background: #78350f; color: #fcd34d; }
.kg-m2 { background: #064e3b; color: #6ee7b7; }
.kg-pct { color: var(--cy); font-size: 15px; }
.kg-btn { background: var(--pnl); color: var(--dim); border: 1px solid var(--bd); border-radius: 6px; padding: 3px 9px; cursor: pointer; }
.kg-btn:hover { color: var(--cy); border-color: var(--cy); }
.kg-nav { display: flex; gap: 6px; align-items: center; background: var(--pnl); border: 1px solid var(--bd); border-radius: 8px; padding: 5px 8px; margin-bottom: 8px; }
.kg-nav-icon { color: var(--cy); font-size: 18px; }
.kg-nav-input { flex: 1; min-width: 120px; background: transparent; color: var(--tx); border: none; outline: none; }
.kg-nav-btn { background: var(--cy); color: #06121a; border: none; border-radius: 6px; padding: 5px 12px; font-weight: 700; cursor: pointer; }
.kg-nav-result { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; background: #102030; border: 1px solid var(--bd); border-radius: 8px; padding: 8px 10px; margin-bottom: 10px; }
.kg-nav-res-title { color: var(--dim); font-size: 11px; }
.kg-nav-link { background: transparent; color: var(--cy); border: none; cursor: pointer; font-size: 11px; padding: 2px 4px; }
.kg-nav-link:hover { text-decoration: underline; }
.kg-nav-close { margin-left: auto; background: transparent; color: var(--dim); border: none; cursor: pointer; }
.kg-controls { display: flex; flex-wrap: wrap; gap: 10px; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.kg-modes { display: flex; flex-wrap: wrap; gap: 5px; }
.kg-mode { background: transparent; color: var(--dim); border: 1px solid var(--bd); border-radius: 6px; padding: 4px 11px; cursor: pointer; }
.kg-mode.active { background: #164e63; color: #fff; border-color: var(--cy); }
.kg-filters { display: flex; gap: 12px; align-items: center; }
.kg-select { background: var(--pnl); color: var(--tx); border: 1px solid var(--bd); border-radius: 6px; padding: 4px 8px; }
.kg-check { display: flex; gap: 5px; align-items: center; color: var(--dim); cursor: pointer; }
.kg-body { display: grid; grid-template-columns: 176px minmax(0, 1fr) 262px; gap: 12px; align-items: start; }
@media (max-width: 1000px) { .kg-body { grid-template-columns: 1fr; } }
.kg-side, .kg-detail { background: var(--pnl); border: 1px solid var(--bd); border-radius: 8px; padding: 10px; max-height: 600px; overflow-y: auto; }
.kg-side-title { color: var(--cy); font-size: 11px; font-weight: 700; letter-spacing: .04em; margin-bottom: 8px; }
.kg-group { margin-bottom: 8px; }
.kg-group-name { display: flex; gap: 6px; align-items: center; width: 100%; text-align: left; background: transparent; color: var(--dim); border: none; border-left: 2px solid var(--bd); padding: 3px 5px; cursor: pointer; font-size: 11px; font-weight: 700; }
.kg-group-name:hover { color: var(--tx); }
.kg-dot-domain { width: 8px; height: 8px; border-radius: 2px; flex: 0 0 auto; }
.kg-side-node { display: flex; gap: 7px; align-items: center; width: 100%; text-align: left; background: transparent; color: var(--tx); border: none; border-radius: 5px; padding: 3px 6px 3px 13px; cursor: pointer; font-size: 12px; }
.kg-side-node:hover { background: #1b2b43; }
.kg-side-node.active { background: #164e63; color: #fff; }
.kg-side-node.gone { opacity: .28; }
.kg-dot { flex: 0 0 auto; width: 9px; height: 9px; border-radius: 50%; cursor: pointer; }
.kg-dot.kg-s0 { background: #6b7280; }
.kg-dot.kg-s1 { background: #f59e0b; }
.kg-dot.kg-s2 { background: #10b981; }
.kg-canvas { background: radial-gradient(circle at 50% 45%, #101e31 0%, #0c131f 72%); border: 1px solid var(--bd); border-radius: 8px; overflow: hidden; position: relative; }
.kg-mode-note { position: absolute; top: 8px; left: 10px; color: var(--dim); font-size: 11px; z-index: 2; }
.kg-edge-count { color: var(--cy); margin-left: 8px; }
.kg-svg { width: 100%; display: block; }
.kg-edge path { fill: none; transition: opacity .18s; }
.kg-edge.e-prereq path { stroke: #22d3ee; stroke-width: 1.4; opacity: .75; }
.kg-edge.e-related path { stroke: #94a3b8; stroke-width: 1.1; stroke-dasharray: 4 4; opacity: .5; }
.kg-edge.e-principle path { stroke: #f472b6; stroke-width: 1.4; stroke-dasharray: 2 4; opacity: .7; }
.kg-edge.dim { opacity: .06; }
.kg-node { cursor: pointer; transition: opacity .18s; }
.kg-node.dim { opacity: .16; }
.kg-box { fill: #16263d; stroke-width: 1.6; }
.kg-node.sel .kg-box { stroke: #fff !important; stroke-width: 2.5; filter: drop-shadow(0 0 6px #22d3eeaa); }
.kg-txt { fill: var(--tx); font-size: 12px; pointer-events: none; }
.kg-fullbtn { color: var(--cy); border-color: var(--cy); font-weight: 700; }
.kg-copyhint { color: var(--dim); font-size: 11px; cursor: pointer; background: transparent; border: none; padding: 0 4px; }
.kg-copyhint:hover { color: var(--cy); }

/* 全屏：占满视口，画布与节点等比放大数倍，文字清晰 */
.kg.kg-full {
  position: fixed; inset: 0; z-index: 9999; margin: 0; border: none; border-radius: 0;
  width: 100vw; height: 100vh; overflow: auto; padding: 14px 20px;
}
.kg.kg-full .kg-body { grid-template-columns: 200px minmax(0, 1fr) 300px; gap: 16px; }
.kg.kg-full .kg-side, .kg.kg-full .kg-detail { max-height: calc(100vh - 190px); }
.kg.kg-full .kg-canvas { min-height: calc(100vh - 190px); }
.kg.kg-full .kg-svg { max-height: calc(100vh - 210px); }
@media (max-width: 1000px) { .kg.kg-full .kg-body { grid-template-columns: 1fr; } }
.kg-detail-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.kg-detail-head strong { font-size: 15px; color: #fff; }
.kg-tag { display: inline-block; font-size: 10px; border: 1px solid; border-radius: 10px; padding: 1px 8px; margin-bottom: 10px; }
.kg-field { margin-bottom: 12px; }
.kg-label { color: var(--cy); font-size: 10px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; margin-bottom: 5px; }
.kg-states { display: flex; gap: 4px; }
.kg-state { flex: 1; background: transparent; border: 1px solid var(--bd); color: var(--dim); border-radius: 5px; padding: 5px 2px; cursor: pointer; font-size: 11px; }
.kg-state.active.kg-s0 { background: #334155; color: #fff; }
.kg-state.active.kg-s1 { background: #78350f; color: #fcd34d; border-color: #f59e0b; }
.kg-state.active.kg-s2 { background: #064e3b; color: #6ee7b7; border-color: #10b981; }
.kg-doc { background: transparent; color: var(--cy); border: none; cursor: pointer; padding: 0; text-align: left; font-size: 11px; word-break: break-all; }
.kg-doc:hover { text-decoration: underline; }
.kg-rel-row { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; margin: 4px 0; }
.kg-rel-k { color: var(--dim); font-size: 10px; width: 28px; flex: 0 0 auto; }
.kg-rel, .kg-path-n { background: #1b2b43; color: var(--tx); border: 1px solid var(--bd); border-radius: 5px; padding: 3px 7px; cursor: pointer; font-size: 11px; }
.kg-rel:hover, .kg-path-n:hover { border-color: var(--cy); color: #fff; }
.kg-rel.next { border-color: #0e7490; }
.kg-path { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.kg-arrow { color: var(--dim); font-size: 10px; }
.kg-muted { color: var(--dim); font-size: 11px; }
.kg-empty { color: var(--dim); text-align: center; padding: 10px 4px; }
.kg-empty-logo { font-size: 34px; color: var(--cy); margin: 24px 0 10px; }
.kg-empty p { font-size: 12px; }
.kg-empty ul { text-align: left; display: inline-block; padding-left: 18px; margin: 8px 0; font-size: 12px; }
.kg-empty li { margin: 3px 0; }
.kg-empty-hint { font-size: 11px; color: #6b7c92; margin-top: 12px; }
.kg-foot { color: #6b7c92; font-size: 11px; margin: 10px 2px 0; }
</style>
