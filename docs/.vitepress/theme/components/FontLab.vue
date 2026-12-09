<script setup>
/**
 * 字体实验室：同一段文字，两条实现路线切换对比。
 * 1) TextGeometry —— 真几何体，挤出厚度，实时调参数
 * 2) CSS2DRenderer —— HTML 标签贴到 3D 坐标（支持中文）
 */
import { ref, watch, onBeforeUnmount } from 'vue'
import { useThreeStage } from '../composables/useThreeStage.js'
import { FontLoader } from 'three/addons/loaders/FontLoader.js'
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js'
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js'

const el = ref(null)
const mode = ref('geometry')
const label = ref('HELLO 3D')
const size = ref(1)
const depth = ref(0.4)
const bevel = ref(true)
const status = ref('加载字体中…')

const BASE = import.meta.env.BASE_URL || '/'
const FONT_URL = `${BASE}fonts/helvetiker_regular.typeface.json`.replace(/\/+/g, '/')

const {
  ready, onFrame, onResize, setRenderOverride, clearWorld,
  getWorld, getScene, getCamera, getRenderer, THREE,
} = useThreeStage(el, {
  cameraPos: [0, 0.4, 6],
  background: 0x0f1420,
  grid: false,
  environment: false,
  fog: false,
})

let font = null
let textMesh = null
let labelRenderer = null
let labelObj = null
let renderCleanup = null

function disposeText() {
  if (textMesh) {
    getWorld().remove(textMesh)
    textMesh.geometry?.dispose()
    textMesh.material?.dispose()
    textMesh = null
  }
  if (labelObj) {
    labelObj.removeFromParent()
    labelObj.element.remove()
    labelObj = null
  }
}

function buildGeometry() {
  if (!font) return
  disposeText()
  const geo = new TextGeometry(label.value || '3D', {
    font,
    size: size.value,
    depth: depth.value,
    curveSegments: 12,
    bevelEnabled: bevel.value,
    bevelThickness: bevel.value ? 0.03 : 0,
    bevelSize: bevel.value ? 0.02 : 0,
    bevelSegments: 3,
  })
  geo.center() // 内置居中，省去手算包围盒
  textMesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    color: 0x8fd4ff, metalness: 0.55, roughness: 0.25,
  }))
  getWorld().add(textMesh)
  status.value = `TextGeometry：${geo.attributes.position.count.toLocaleString()} 个顶点`
}

function buildCSS2D() {
  disposeText()
  if (!labelRenderer) {
    labelRenderer = new CSS2DRenderer()
    const dom = labelRenderer.domElement
    dom.style.position = 'absolute'
    dom.style.inset = '0'
    dom.style.pointerEvents = 'none'
    el.value.appendChild(dom)
  }
  const div = document.createElement('div')
  div.className = 'font-lab-label'
  div.textContent = label.value || '中文标签'
  labelObj = new CSS2DObject(div)
  labelObj.position.set(0, 0, 0)
  getWorld().add(labelObj)
  labelRenderer.setSize(el.value.clientWidth || 640, el.value.clientHeight || 420)
  status.value = 'CSS2D：普通 HTML 元素，永远正对相机'
}

function rebuild() {
  if (!ready.value) return
  if (mode.value === 'geometry') buildGeometry()
  else buildCSS2D()
}

watch(ready, (v) => {
  if (!v) return
  // CSS2D 的渲染器要叠在 WebGL canvas 上面，每帧额外画一次
  const baseRender = () => getRenderer().render(getScene(), getCamera())
  setRenderOverride(() => {
    baseRender()
    if (mode.value === 'css2d' && labelRenderer) labelRenderer.render(getScene(), getCamera())
  })
  onResize((w, h) => { if (labelRenderer) labelRenderer.setSize(w, h) })
  onFrame(({ elapsed }) => {
    if (textMesh) {
      textMesh.rotation.y = Math.sin(elapsed * 0.7) * 0.45
      textMesh.rotation.x = Math.sin(elapsed * 0.4) * 0.1
    }
  })
  // 字体按需加载：只有几何体模式才真正需要
  new FontLoader().load(
    FONT_URL,
    (f) => { font = f; if (mode.value === 'geometry') rebuild() },
    undefined,
    () => { status.value = '字体加载失败，试试切到 CSS2D' }
  )
  rebuild()
})

watch(mode, rebuild)
// 文字内容在两条路里都要同步；尺寸/倒角只在几何体模式有意义
watch(label, rebuild)
watch([size, depth, bevel], () => { if (mode.value === 'geometry') rebuild() })

onBeforeUnmount(() => {
  disposeText()
  if (labelRenderer) {
    labelRenderer.domElement.remove()
    labelRenderer = null
  }
  setRenderOverride(null)
  renderCleanup = null
})
</script>

<template>
  <div class="demo-box">
    <div ref="el" class="demo-canvas"></div>
    <div class="demo-panel">
      <div class="demo-panel-title">字体实验室 · 两条路</div>
      <p class="demo-panel-hint">同一段文字，两种实现方式。切换看「几何体 / HTML 标签」的本质差别。</p>
      <label>实现路线
        <select v-model="mode">
          <option value="geometry">① TextGeometry（真 3D 几何体）</option>
          <option value="css2d">② CSS2DRenderer（HTML 标签）</option>
        </select>
      </label>
      <label>文字内容 <input v-model="label" type="text" maxlength="20" /></label>
      <template v-if="mode === 'geometry'">
        <label>字号 size <b>{{ size.toFixed(2) }}</b><input v-model.number="size" type="range" min="0.4" max="2" step="0.05" /></label>
        <label>厚度 depth <b>{{ depth.toFixed(2) }}</b><input v-model.number="depth" type="range" min="0" max="1.2" step="0.05" /></label>
        <label class="font-lab-check"><input v-model="bevel" type="checkbox" /> 开启倒角 bevel</label>
      </template>
      <p class="demo-panel-hint">{{ status }}</p>
      <p class="demo-panel-hint" v-if="mode === 'css2d'">试试输入中文——HTML 标签天然支持。但它是平面的，永远正对相机，不会被 3D 物体遮挡。想做中文立体字，用 facetype.js 转字体 + TextGeometry。</p>
    </div>
  </div>
</template>
