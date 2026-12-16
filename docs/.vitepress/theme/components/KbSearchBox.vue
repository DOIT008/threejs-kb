<script setup>
// 站内搜索：按类型 / 难度筛选 + 按分组懒加载索引（替换 VitePress 默认 VPLocalSearchBox）
// 生产：读取 /search-index/manifest.json 与各组 g-XX.json（scripts/build-search-index.mjs 生成）
// 开发：回退到 VitePress 内置单索引 @localSearchIndex（配合已入库的 search-meta.json 做筛选）
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import MiniSearch from 'minisearch'
import { withBase, useData } from 'vitepress'
import { searchTokenize } from '../../search-tokenize.mjs'
import devMeta from '../search-meta.json'

const emit = defineEmits(['close'])

const TYPE_CHIPS = [
  { key: 'tutorial', label: '教程' },
  { key: 'case', label: '案例' },
  { key: 'guide', label: '指南' },
  { key: 'explanation', label: '解释' },
  { key: 'reference', label: '参考' }
]
const LEVEL_LIST = ['入门', '进阶', '实战']
const TYPE_TEXT = { tutorial: '教程', case: '案例', guide: '指南', explanation: '解释', reference: '参考' }

const { localeIndex } = useData()
const inputEl = ref(null)
const resultsEl = ref(null)
const query = ref('')
const typeFilter = ref('all')
const levelFilter = ref('all')
const selectedIndex = ref(-1)
const loading = ref(false)
const failed = ref(false)
const ready = ref(false)
const manifest = shallowRef(null)
const pagesMeta = shallowRef({})
const groups = shallowRef(new Map()) // groupId -> MiniSearch
const loadedCount = ref(0)
const totalGroups = computed(() => (manifest.value ? manifest.value.groups.length : 0))

const hasQuery = computed(() => query.value.trim().length > 0)

/* ---------- 元数据 / 分组加载 ---------- */

function loadIndexOptions() {
  return {
    fields: ['title', 'titles', 'text', 'symptoms'],
    storeFields: ['title', 'titles', 'symptoms'],
    tokenize: searchTokenize,
    searchOptions: { fuzzy: 0.2, prefix: true, boost: { title: 4, symptoms: 3, text: 2, titles: 1 } }
  }
}

async function loadAll() {
  loading.value = true
  failed.value = false
  try {
    let mf
    if (import.meta.env.DEV) throw new Error('dev-fallback')
    const res = await fetch(withBase('/search-index/manifest.json'), { cache: 'no-cache' })
    if (!res.ok) throw new Error('manifest ' + res.status)
    mf = await res.json()
    manifest.value = mf
    pagesMeta.value = mf.pages || {}
    loadedCount.value = 0
    // 当前页所在分组优先，先出结果；其余并发懒加载
    const cur = (decodeURIComponent(location.pathname).replace(withBase('/'), '').match(/^(\d{2})/) || [])[1]
    const ordered = [...mf.groups].sort((a, b) => (a.id === cur ? -1 : 0) - (b.id === cur ? -1 : 0))
    const map = new Map(groups.value)
    await Promise.all(
      ordered.map(async (g) => {
        try {
          const r = await fetch(withBase('/search-index/' + g.file), { cache: 'force-cache' })
          if (!r.ok) throw new Error(String(r.status))
          const text = await r.text()
          map.set(g.id, MiniSearch.loadJSON(text, loadIndexOptions()))
        } catch (e) {
          /* 单个分组失败不影响其它分组 */
        }
        loadedCount.value = map.size
        groups.value = new Map(map)
      })
    )
    ready.value = true
  } catch (e) {
    // 开发模式：回退到 VitePress 内置索引
    try {
      if (!import.meta.env.DEV) throw e
      const mod = await import('@localSearchIndex')
      const idx = mod.default || mod
      const loader = idx[localeIndex.value] || idx.root || idx['']
      const chunk = await loader()
      const index = MiniSearch.loadJSON(chunk.default, loadIndexOptions())
      groups.value = new Map([['all', index]])
      pagesMeta.value = devMeta.pages || {}
      manifest.value = { groups: [{ id: 'all', file: '', pages: Object.keys(pagesMeta.value).length, sections: 0 }], pages: pagesMeta.value }
      loadedCount.value = 1
      ready.value = true
    } catch (e2) {
      failed.value = true
    }
  } finally {
    loading.value = false
  }
}

/* ---------- 筛选 ---------- */

const typeCounts = computed(() => {
  const c = {}
  for (const p of Object.values(pagesMeta.value)) c[p.type] = (c[p.type] || 0) + 1
  return c
})
const levelCounts = computed(() => {
  const c = {}
  for (const p of Object.values(pagesMeta.value)) if (p.level) c[p.level] = (c[p.level] || 0) + 1
  return c
})
const levels = computed(() => LEVEL_LIST.filter((l) => levelCounts.value[l] > 0))

/* ---------- 搜索 ---------- */

const results = computed(() => {
  const q = query.value.trim()
  if (!q || !groups.value.size) return []
  const merged = []
  for (const [, index] of groups.value) {
    let hits = []
    try {
      hits = index.search(q, { fuzzy: 0.2, prefix: true, boost: { title: 4, symptoms: 3, text: 2, titles: 1 } })
    } catch (e) {
      hits = []
    }
    for (const h of hits) {
      const route = String(h.id).split('#')[0]
      const meta = pagesMeta.value[route]
      if (typeFilter.value !== 'all' && (!meta || meta.type !== typeFilter.value)) continue
      if (levelFilter.value !== 'all' && (!meta || meta.level !== levelFilter.value)) continue
      merged.push({ id: h.id, route, title: h.title, titles: h.titles || [], score: h.score, meta })
    }
  }
  merged.sort((a, b) => b.score - a.score)
  return merged.slice(0, 20)
})

function hrefOf(r) {
  const [route, anchor] = String(r.id).split('#')
  return withBase('/' + route) + (anchor ? '#' + anchor : '')
}
function chainOf(meta, title) {
  if (!meta) return ''
  const up = (meta.up || []).map((n) => n.t)
  const down = (meta.down || []).map((n) => n.t)
  if (!up.length && !down.length) return ''
  return [...up, title, ...down].join(' → ')
}

watch([query, typeFilter, levelFilter], () => {
  selectedIndex.value = -1
  nextTick(() => {
    resultsEl.value?.scrollTo?.({ top: 0 })
  })
})
watch(results, (r) => {
  selectedIndex.value = r.length ? 0 : -1
})

function move(delta) {
  const n = results.value.length
  if (!n) return
  selectedIndex.value = (selectedIndex.value + delta + n) % n
  nextTick(() => {
    document.getElementById('kb-search-item-' + selectedIndex.value)?.scrollIntoView({ block: 'nearest' })
  })
}
function onKeydown(e) {
  if (e.isComposing) return
  if (e.key === 'ArrowDown') { e.preventDefault(); move(1) }
  else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1) }
  else if (e.key === 'Enter') {
    const cur = results.value[selectedIndex.value]
    if (cur) { e.preventDefault(); go(cur) }
  } else if (e.key === 'Escape') { e.preventDefault(); emit('close') }
}
function go(r) {
  emit('close')
  window.location.assign(hrefOf(r))
}
function reset() {
  query.value = ''
  typeFilter.value = 'all'
  levelFilter.value = 'all'
  nextTick(() => inputEl.value?.focus())
}

/* ---------- 打开 / 关闭副作用 ---------- */

let prevOverflow = ''
function onPop() {
  emit('close')
}
onMounted(() => {
  prevOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  window.history.pushState(null, '', null)
  window.addEventListener('popstate', onPop)
  nextTick(() => inputEl.value?.focus())
  loadAll()
})
onBeforeUnmount(() => {
  document.body.style.overflow = prevOverflow
  window.removeEventListener('popstate', onPop)
})
</script>

<template>
  <Teleport to="body">
    <div class="kb-search" role="dialog" aria-modal="true" aria-label="站内搜索" @keydown="onKeydown">
      <div class="kb-search-backdrop" @click="emit('close')" />
      <div class="kb-search-panel">
        <div class="kb-search-bar">
          <svg class="kb-search-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4.2-4.2" />
          </svg>
          <input
            ref="inputEl"
            v-model="query"
            type="search"
            class="kb-search-input"
            placeholder="搜索教程、案例、现象、API…（支持中英文与同义词）"
            aria-label="搜索关键词"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            maxlength="64"
            enterkeyhint="go"
          />
          <button v-if="query" type="button" class="kb-search-clearbtn" aria-label="清空搜索" @click="reset">✕</button>
          <kbd class="kb-search-esc">Esc</kbd>
        </div>

        <div class="kb-search-filters" aria-label="搜索筛选">
          <div class="kb-filter-row" role="group" aria-label="按类型筛选">
            <span class="kb-filter-name">类型</span>
            <button
              type="button"
              class="kb-chip"
              :class="{ active: typeFilter === 'all' }"
              :aria-pressed="typeFilter === 'all'"
              @click="typeFilter = 'all'"
            >全部</button>
            <button
              v-for="t in TYPE_CHIPS"
              :key="t.key"
              type="button"
              class="kb-chip"
              :class="{ active: typeFilter === t.key }"
              :aria-pressed="typeFilter === t.key"
              @click="typeFilter = typeFilter === t.key ? 'all' : t.key"
            >{{ t.label }}<span v-if="typeCounts[t.key]" class="kb-chip-num">{{ typeCounts[t.key] }}</span></button>
          </div>
          <div v-if="levels.length" class="kb-filter-row" role="group" aria-label="按难度筛选">
            <span class="kb-filter-name">难度</span>
            <button
              type="button"
              class="kb-chip"
              :class="{ active: levelFilter === 'all' }"
              :aria-pressed="levelFilter === 'all'"
              @click="levelFilter = 'all'"
            >全部</button>
            <button
              v-for="lv in levels"
              :key="lv"
              type="button"
              class="kb-chip"
              :class="{ active: levelFilter === lv }"
              :aria-pressed="levelFilter === lv"
              @click="levelFilter = levelFilter === lv ? 'all' : lv"
            >{{ lv }}<span v-if="levelCounts[lv]" class="kb-chip-num">{{ levelCounts[lv] }}</span></button>
          </div>
        </div>

        <ul ref="resultsEl" class="kb-search-results" role="listbox" aria-label="搜索结果">
          <li
            v-for="(r, i) in results"
            :id="'kb-search-item-' + i"
            :key="r.id"
            class="kb-result"
            :class="{ selected: i === selectedIndex }"
            role="option"
            :aria-selected="i === selectedIndex"
          >
            <a :href="hrefOf(r)" class="kb-result-link" tabindex="-1" @click="emit('close')">
              <span class="kb-result-path">
                <template v-for="(t, ti) in r.titles" :key="ti">{{ t }}<span class="kb-result-sep">›</span></template>
              </span>
              <span class="kb-result-title">{{ r.title }}</span>
              <span v-if="r.meta" class="kb-result-tags">
                <span class="kb-result-tag">{{ TYPE_TEXT[r.meta.type] || r.meta.type }}</span>
                <span v-if="r.meta.level" class="kb-result-tag ghost">{{ r.meta.level }}</span>
              </span>
              <span v-if="chainOf(r.meta, r.title)" class="kb-result-chain">链路：{{ chainOf(r.meta, r.title) }}</span>
            </a>
          </li>
          <li v-if="hasQuery && !results.length" class="kb-search-empty">
            <template v-if="failed">搜索索引加载失败，请刷新页面重试。</template>
            <template v-else-if="!ready || loadedCount < totalGroups">正在加载索引（{{ loadedCount }}/{{ totalGroups || '…' }}）…</template>
            <template v-else>没有找到与「{{ query }}」匹配的{{ typeFilter !== 'all' ? TYPE_TEXT[typeFilter] : '' }}内容{{ levelFilter !== 'all' ? '（' + levelFilter + '）' : '' }}，试试换个词或放宽筛选。</template>
          </li>
          <li v-if="!hasQuery" class="kb-search-empty">
            <template v-if="failed">搜索索引加载失败，请刷新页面重试。</template>
            <template v-else>输入关键词开始搜索；可先用下方「类型 / 难度」收窄范围。</template>
          </li>
        </ul>

        <div class="kb-search-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
          <span><kbd>Enter</kbd> 打开</span>
          <span><kbd>Esc</kbd> 关闭</span>
          <span v-if="manifest" class="kb-search-progress">索引分组 {{ loadedCount }}/{{ totalGroups }}</span>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.kb-search {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 10vh 16px 16px;
  box-sizing: border-box;
}
.kb-search-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(10, 12, 20, 0.55);
  backdrop-filter: blur(2px);
}
.kb-search-panel {
  position: relative;
  width: min(680px, 100%);
  max-height: 78vh;
  display: flex;
  flex-direction: column;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.28);
  overflow: hidden;
}
.kb-search-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--vp-c-divider);
}
.kb-search-icon {
  width: 18px;
  height: 18px;
  flex: none;
  fill: none;
  stroke: var(--vp-c-text-2);
  stroke-width: 2;
  stroke-linecap: round;
}
.kb-search-input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--vp-c-text-1);
  font-size: 15px;
  line-height: 1.5;
}
.kb-search-input::placeholder {
  color: var(--vp-c-text-3);
}
.kb-search-clearbtn {
  flex: none;
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 12px;
  cursor: pointer;
}
.kb-search-esc {
  flex: none;
  padding: 2px 6px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 5px;
  font-size: 11px;
  color: var(--vp-c-text-3);
  font-family: var(--vp-font-family-mono, monospace);
}
.kb-search-filters {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-soft);
}
.kb-filter-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.kb-filter-name {
  flex: none;
  width: 32px;
  font-size: 12px;
  color: var(--vp-c-text-3);
}
.kb-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 999px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  font-size: 12.5px;
  line-height: 1.5;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s, background 0.15s;
}
.kb-chip:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-brand-1);
}
.kb-chip.active {
  border-color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-weight: 600;
}
.kb-chip-num {
  font-size: 11px;
  opacity: 0.7;
}
.kb-search-results {
  flex: 1;
  margin: 0;
  padding: 8px;
  list-style: none;
  overflow-y: auto;
  min-height: 80px;
}
.kb-result {
  border-radius: 8px;
}
.kb-result.selected {
  background: var(--vp-c-bg-soft);
}
.kb-result-link {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  padding: 9px 10px;
  border-radius: 8px;
  text-decoration: none;
  color: var(--vp-c-text-1);
}
.kb-result.selected .kb-result-link {
  color: var(--vp-c-brand-1);
}
.kb-result-path {
  width: 100%;
  font-size: 12px;
  color: var(--vp-c-text-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.kb-result-sep {
  margin: 0 4px;
  opacity: 0.6;
}
.kb-result-title {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.45;
}
.kb-result-tags {
  flex: none;
  display: inline-flex;
  gap: 4px;
}
.kb-result-tag {
  padding: 0 6px;
  border-radius: 4px;
  font-size: 11px;
  line-height: 18px;
  color: var(--vp-c-brand-1);
  background: var(--vp-c-brand-soft);
}
.kb-result-tag.ghost {
  color: var(--vp-c-text-3);
  background: var(--vp-c-bg-soft);
}
.kb-search-empty {
  padding: 22px 12px;
  text-align: center;
  font-size: 13px;
  color: var(--vp-c-text-3);
  line-height: 1.7;
}
.kb-search-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  padding: 8px 14px;
  border-top: 1px solid var(--vp-c-divider);
  font-size: 12px;
  color: var(--vp-c-text-3);
}
.kb-search-foot kbd {
  display: inline-block;
  margin-right: 3px;
  padding: 1px 5px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 4px;
  font-size: 11px;
  font-family: var(--vp-font-family-mono, monospace);
  background: var(--vp-c-bg-soft);
}
.kb-result-chain {
  flex: 1 0 100%;
  padding-top: 2px;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--vp-c-text-3);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.kb-search-progress {
  margin-left: auto;
}
@media (max-width: 640px) {
  .kb-search { padding: 6vh 10px 10px; }
  .kb-search-esc, .kb-search-foot { display: none; }
}
</style>
