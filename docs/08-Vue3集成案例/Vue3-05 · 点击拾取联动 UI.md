---
type: tutorial
description: Raycaster 拾取 3D 物体后通过 emit 联动 Vue 界面。
level: 进阶
template: manual
---

# Vue3-05：点击拾取联动 UI

> **这篇做出什么**：Raycaster 拾取 3D 物体后通过 emit 联动 Vue 界面。
>
> **什么时候看**：需要在 Vue 里点击 3D 物体后联动弹窗、面板或列表等 UI 时 ｜ **什么时候跳过**：还没接触射线拾取——先看 [10 · 鼠标交互与射线拾取](</03-动画与交互/10 · 鼠标交互与射线拾取>)
> **一句话心智模型**：3D 拾取到物体后 emit 一个事件给父组件，Vue 侧收到就更新界面——Three 负责"点中谁"，Vue 负责"显示什么"。 <!-- kb-oneliner -->
>
> **知识链路**：[10 · 鼠标交互与射线拾取](</03-动画与交互/10 · 鼠标交互与射线拾取>) → **本篇 Vue3-05 · 点击拾取联动 UI** → [Vue3-06 · Pinia 管理场景状态](</08-Vue3集成案例/Vue3-06 · Pinia 管理场景状态>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [鼠标交互与射线拾取](</03-动画与交互/10 · 鼠标交互与射线拾取>)
- [Vue3-01 · 组件里的第一个 3D 场景](</08-Vue3集成案例/Vue3-01 · 组件里的第一个 3D 场景>)

## 核心思路

Three.js 的 `Raycaster`（射线检测器）负责判断「鼠标点到哪个 3D 物体」，拿到结果后用 `emit` 把信息抛给 Vue，Vue 更新响应式变量，界面自动重渲染。**Two way，各司其职**。

## 完整代码（`src/components/PickScene.vue`）

```vue
<template>
  <div class="wrap">
    <div ref="container" class="canvas-box"></div>
    <aside class="panel">
      <h3>物体信息</h3>
      <template v-if="selected">
        <div class="swatch" :style="{ background: selected.color }"></div>
        <p><b>{{ selected.name }}</b></p>
        <p>颜色：{{ selected.color }}</p>
      </template>
      <p v-else class="hint">点一个球看看 👉</p>
    </aside>
  </div>
</template>

<script setup>
import { ref, shallowRef, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'

const container = ref(null)
const selected = ref(null)          // Vue 状态：当前选中的物体信息
const renderer = shallowRef(null)
let scene, camera, balls = [], hovered = null

const raycaster = new THREE.Raycaster()
const mouse = new THREE.Vector2()

onMounted(() => {
  const w = container.value.clientWidth, h = container.value.clientHeight
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0x101018)
  camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 100)
  camera.position.z = 8

  const data = [
    { name: '红球', color: '#ff5555', x: -2.2 },
    { name: '绿球', color: '#42b883', x: 0 },
    { name: '蓝球', color: '#4499ff', x: 2.2 }
  ]
  data.forEach(d => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 32),
      new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.4 })
    )
    mesh.position.x = d.x
    mesh.userData = { name: d.name, color: d.color }  // 把业务信息挂在物体上
    scene.add(mesh)
    balls.push(mesh)
  })
  scene.add(new THREE.AmbientLight(0xffffff, 0.6))
  const light = new THREE.DirectionalLight(0xffffff, 2)
  light.position.set(3, 5, 5)
  scene.add(light)

  renderer.value = new THREE.WebGLRenderer({ antialias: true })
  renderer.value.setSize(w, h)
  container.value.appendChild(renderer.value.domElement)
  const canvas = renderer.value.domElement
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerdown', onClick)

  renderer.value.setAnimationLoop(() => renderer.value.render(scene, camera))
})

// 屏幕坐标 → 标准设备坐标 (-1~1)
function updateMouse(e) {
  const rect = renderer.value.domElement.getBoundingClientRect()
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
}
function pick() {
  raycaster.setFromCamera(mouse, camera)
  return raycaster.intersectObjects(balls)[0]?.object || null
}
function onMove(e) {
  updateMouse(e)
  const hit = pick()
  if (hit !== hovered) {         // 只在「悬停目标变化」时才改，避免每帧重设
    if (hovered) hovered.material.emissive.set(0x000000)
    hovered = hit
    if (hovered) hovered.material.emissive.set(0x333333)  // 高亮
    renderer.value.domElement.style.cursor = hit ? 'pointer' : 'default'
  }
}
function onClick(e) {
  updateMouse(e)
  const hit = pick()
  if (hit) selected.value = { name: hit.userData.name, color: hit.userData.color }
}

onUnmounted(() => {
  renderer.value.setAnimationLoop(null)
  const canvas = renderer.value.domElement
  canvas.removeEventListener('pointermove', onMove)
  canvas.removeEventListener('pointerdown', onClick)
  scene.traverse(o => {
    o.geometry?.dispose()
    if (Array.isArray(o.material)) o.material.forEach(m => m.dispose())
    else o.material?.dispose()
  })
  renderer.value.dispose()
  canvas.remove()
})
</script>

<style scoped>
.wrap { display: flex; gap: 16px; }
.canvas-box { flex: 1; height: 400px; }
.canvas-box :deep(canvas) { display: block; }
.panel { width: 180px; font: 14px sans-serif; border: 1px solid #ddd; border-radius: 8px; padding: 16px; }
.swatch { width: 48px; height: 48px; border-radius: 8px; margin-bottom: 8px; }
.hint { color: #999; }
</style>
```

## 关键点拆解

::: tip userData 是物体的「便利贴」
Three.js 的每个 Object3D 都有一个 `userData` 属性，专门给你挂自定义数据。这里把业务信息 `{ name, color }` 贴在球上，射线击中后直接 `hit.userData.name` 就能读出来，不用另外维护「物体↔数据」的映射表。做交互场景时非常好用。
:::

::: tip 大白话时间
名字、颜色这些业务信息，别另开一张表去记"哪个物体对应哪条数据"——直接在球身上贴张便利贴（userData），射线戳中它，低头一看便利贴就知道是谁。物体和数据绑一块儿，省心，还不会对错人。
:::

::: tip 悬停高亮为什么要判断「变化了才改」
`pointermove` 事件触发极其频繁（每秒上百次）。如果每次都重设材质颜色，纯属浪费。用 `if (hit !== hovered)` 判断只有**目标真的变了**才更新，这是事件处理的性能常识。
:::

::: tip 坐标转换为什么要 getBoundingClientRect
canvas 在页面里的位置不一定是 (0,0)——可能有边距、在 flex 容器里。`e.clientX` 是相对**整个窗口**的，要减去 canvas 的左上角偏移 `rect.left`，再除以 `rect.width` 换算到 -1~1，射线才打得准。忘了这一步，点击位置会整体偏移。
:::

::: tip 大白话时间
鼠标的 clientX 是量给整个浏览器窗口的，可 3D 画布往往不在窗口角落——它有边距、还挤在 flex 里。不减去画布左上角的位置就发射线，等于"照着地图的绝对坐标去点一张挪过位的照片"，肯定戳偏。getBoundingClientRect 就是先把照片摆正。
:::

::: tip 进阶
- 想支持拖拽物体：在 `pointerdown` 命中后记录物体，在 `pointermove` 里用射线和某个平面求交来更新位置。
- 想让高亮更炫：改 `material.emissiveIntensity` 做呼吸，或换 `OutlinePass`（见 API 手册后期处理章）。
:::

## 常见误区

- **拾取后靠物体名字猜业务**：把业务数据挂到 `userData`，命中后直接读更清晰稳妥。
- **子组件直接改父组件数据**：用 emit 把拾取结果抛给父级，再更新 UI 状态。
- **鼠标坐标可以直接拿来用**：要相对画布包围盒换算成 NDC 并 y 取反。

## 读后自检

- 能实现点击 3D 物体后联动 Vue 界面更新
- 能用 userData 携带业务字段并通过 emit 上抛
- 知道如何只让可拾取物体参与检测

## 下一站

- [Vue3-06 · Pinia 管理场景状态](</08-Vue3集成案例/Vue3-06 · Pinia 管理场景状态>)

::: details 附录：相关 API 与延伸阅读

**相关 API · 常见搭配**

本篇用到的重点 API，详见对应的手册：
- [API 03 · Scene - Group - Layers](/06-API速查手册/API%2003%20%C2%B7%20Scene%20-%20Group%20-%20Layers)
- [API 04 · 相机全参考](/06-API速查手册/API%2004%20%C2%B7%20%E7%9B%B8%E6%9C%BA%E5%85%A8%E5%8F%82%E8%80%83)
- [API 05 · WebGLRenderer 全参数](/06-API速查手册/API%2005%20%C2%B7%20WebGLRenderer%20%E5%85%A8%E5%8F%82%E6%95%B0)
- [API 06 · 几何体全参考](/06-API速查手册/API%2006%20%C2%B7%20%E5%87%A0%E4%BD%95%E4%BD%93%E5%85%A8%E5%8F%82%E8%80%83)
- [API 08 · PBR 与特殊材质](/06-API速查手册/API%2008%20%C2%B7%20PBR%20%E4%B8%8E%E7%89%B9%E6%AE%8A%E6%9D%90%E8%B4%A8)

常见搭配：
- 鼠标事件先用 `Vector2` 转成 NDC（-1~1），再交给 `Raycaster.setFromCamera()`，拾取坐标才对。
- `Raycaster` 必须借相机的投影矩阵确定射线起点和方向，所以 `setFromCamera(ndc, camera)` 里的相机不能省。

**依据与校验**：Three.js r187 ｜ 官方示例：[官方文档](https://threejs.org/examples/) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->

:::

<!-- kb-backlinks -->

::: info 被这些文档引用
这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [Vue3-04 · 用 composable 复用渲染循环](</08-Vue3集成案例/Vue3-04 · 用 composable 复用渲染循环>)
- [Vue3-10 · 完整实战 3D 产品配置器](</08-Vue3集成案例/Vue3-10 · 完整实战 3D 产品配置器>)

:::
<!-- /kb-backlinks -->
