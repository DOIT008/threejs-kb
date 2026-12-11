<script setup>
/**
 * 案例 Playground：把案例页里的完整 demo.html 放进 iframe 沙箱直接运行，
 * 支持「效果 / 源码」切换、改源码防抖实时刷新、localStorage 记住改动、一键恢复初始代码。
 *
 * 数据源由 scripts/gen-case-playground-data.mjs 从案例 md 提取到 case-playground-data.json。
 * 关键：源码展示的是原始（含 CDN）代码，方便复制；但送进 iframe 运行前把 CDN 改写成本站
 * 已本地化的 vendor 资源，解决国内 unpkg/jsdelivr 打不开导致黑屏的问题。
 */
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { withBase } from 'vitepress'
import caseData from '../case-playground-data.json'

const props = defineProps({
  caseId: { type: String, required: true }, // 如 c07-01
  height: { type: Number, default: 520 },   // 舞台高度 px
})

const entry = computed(() => caseData[props.caseId] || null)
const initialCode = computed(() => entry.value?.source || '')
const STORE_KEY = computed(() => `kb-case-playground:${props.caseId}`)

const code = ref('')
const view = ref('preview')          // preview | source | split
const autoRun = ref(true)            // 防抖自动刷新
const runCount = ref(0)
const errorMsg = ref('')
const srcdoc = ref('')
const dirty = ref(false)             // 是否被改过（用于提示）
const copied = ref(false)

let debounceTimer = null
const iframeEl = ref(null)

// 把案例中写死的公网 CDN 改写成站点内的本地 vendor 资源。
// 只在运行时替换，源码框里保留原版方便用户复制到本地使用。
function localize(html) {
  const b = (p) => withBase(p)
  return html
    .replace(/https:\/\/unpkg\.com\/three@0\.187\.0\/build\/three\.module\.js/g, b('/vendor/three/build/three.module.js'))
    .replace(/https:\/\/unpkg\.com\/three@0\.187\.0\/examples\/jsm\//g, b('/vendor/three/examples/jsm/'))
    .replace(/https:\/\/cdn\.jsdelivr\.net\/gh\/mrdoob\/three\.js@r187\/examples\/fonts\/helvetiker_bold\.typeface\.json/g, b('/vendor/three/fonts/helvetiker_bold.typeface.json'))
    .replace(/https:\/\/threejs\.org\/examples\/models\/gltf\/RobotExpressive\/RobotExpressive\.glb/g, b('/vendor/three/models/RobotExpressive.glb'))
}

// 注入一段错误捕获脚本：把 iframe 内的运行时错误/未处理 Promise 通过 postMessage 抛给父页展示。
function withErrorHook(html) {
  const hook = `<script>
window.addEventListener('error', function(e){ parent.postMessage({__kbCase:'error', msg:(e.message||String(e.error))+' @'+(e.filename||'').split('/').pop()+':'+e.lineno}, '*'); });
window.addEventListener('unhandledrejection', function(e){ parent.postMessage({__kbCase:'error', msg:'Promise: '+String(e.reason)}, '*'); });
<\/script>`
  return html.replace(/<head[^>]*>/i, (m) => m + hook)
}

function run() {
  if (!initialCode.value) return
  errorMsg.value = ''
  srcdoc.value = withErrorHook(localize(code.value))
  runCount.value++
}

function scheduleRun() {
  saveCode()
  if (!autoRun.value) return
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(run, 500)
}

function saveCode() {
  dirty.value = code.value !== initialCode.value
  try {
    if (dirty.value) localStorage.setItem(STORE_KEY.value, code.value)
    else localStorage.removeItem(STORE_KEY.value)
  } catch (e) { /* 隐私模式下 localStorage 可能不可用，忽略 */ }
}

function resetCode() {
  code.value = initialCode.value
  dirty.value = false
  try { localStorage.removeItem(STORE_KEY.value) } catch (e) {}
  run()
}

function manualRun() {
  clearTimeout(debounceTimer)
  saveCode()
  run()
}

async function copyCode() {
  try {
    await navigator.clipboard.writeText(code.value)
    copied.value = true
    setTimeout(() => { copied.value = false }, 1500)
  } catch (e) {
    errorMsg.value = '复制失败，请手动选中源码复制'
  }
}

function onMessage(e) {
  const d = e.data
  if (d && d.__kbCase === 'error') {
    // 只接受来自本页 iframe 的消息（srcdoc iframe 的 source 即本窗）
    if (iframeEl.value && e.source === iframeEl.value.contentWindow) {
      errorMsg.value = d.msg
    }
  }
}

onMounted(() => {
  let restored = ''
  try { restored = localStorage.getItem(STORE_KEY.value) || '' } catch (e) {}
  code.value = restored || initialCode.value
  dirty.value = !!restored
  window.addEventListener('message', onMessage)
  run()
})

watch(() => props.caseId, () => {
  let restored = ''
  try { restored = localStorage.getItem(STORE_KEY.value) || '' } catch (e) {}
  code.value = restored || initialCode.value
  dirty.value = !!restored
  run()
})

watch(code, scheduleRun)
watch(autoRun, (v) => { if (v) scheduleRun() })

onBeforeUnmount(() => {
  clearTimeout(debounceTimer)
  window.removeEventListener('message', onMessage)
})
</script>

<template>
  <div v-if="entry" class="case-pg">
    <div class="case-pg-bar">
      <div class="case-pg-title"><span class="case-pg-dot"></span>{{ entry.title }}</div>
      <div class="case-pg-tabs" role="tablist" aria-label="案例视图切换">
        <button :class="{ active: view === 'preview' }" @click="view = 'preview'">效果</button>
        <button :class="{ active: view === 'source' }" @click="view = 'source'">源码</button>
        <button :class="{ active: view === 'split' }" @click="view = 'split'">分屏</button>
      </div>
    </div>

    <div class="case-pg-body" :class="`is-${view}`">
      <div v-show="view === 'preview' || view === 'split'" class="case-pg-stage">
        <iframe
          ref="iframeEl"
          :srcdoc="srcdoc"
          :style="{ height: height + 'px' }"
          sandbox="allow-scripts allow-same-origin allow-modals allow-pointer-lock"
          title="案例运行预览"
        ></iframe>
        <div v-if="errorMsg" class="case-pg-error">✗ 运行出错：{{ errorMsg }}</div>
      </div>
      <div v-show="view === 'source' || view === 'split'" class="case-pg-editor">
        <textarea
          v-model="code"
          spellcheck="false"
          wrap="off"
          aria-label="案例源码编辑区"
        ></textarea>
      </div>
    </div>

    <div class="case-pg-tools">
      <label class="case-pg-auto">
        <input type="checkbox" v-model="autoRun" /> 自动运行
      </label>
      <button v-if="!autoRun" class="case-pg-btn primary" @click="manualRun">▶ 运行</button>
      <span class="case-pg-status">
        已运行 {{ runCount }} 次
        <em v-if="dirty">· 已修改</em>
        <em v-else-if="runCount > 1">· 已恢复初始</em>
      </span>
      <span class="case-pg-spacer"></span>
      <button class="case-pg-btn" @click="copyCode">{{ copied ? '✓ 已复制' : '复制源码' }}</button>
      <button class="case-pg-btn" :disabled="!dirty" @click="resetCode">↺ 恢复初始</button>
    </div>
    <p class="case-pg-tip">改源码后自动重跑（约 0.5 秒防抖）。这是完整 HTML，复制源码可存成 <code>demo.html</code> 独立运行；预览用的是本站内置的 Three.js 资源，无需外网。</p>
  </div>
  <div v-else class="case-pg case-pg-missing">未找到案例数据：{{ caseId }}（请重新运行 <code>node scripts/gen-case-playground-data.mjs</code>）</div>
</template>
