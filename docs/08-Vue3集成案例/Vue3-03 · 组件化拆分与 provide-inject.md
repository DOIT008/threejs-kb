---
type: tutorial
description: 组件化拆分场景画布与场景内容，用 provide/inject 共享 Three 对象。
level: 进阶
template: manual
---

# Vue3-03：组件化拆分与 provide/inject

> **这篇做出什么**：组件化拆分场景画布与场景内容，用 provide/inject 共享 Three 对象。
>
> **什么时候看**：场景开始变大，想把画布和场景内容拆成组件并用 provide/inject 共享 Three 对象时 ｜ **什么时候跳过**：还只在一个组件里——先看 [Vue3-01 · 组件里的第一个 3D 场景](</08-Vue3集成案例/Vue3-01 · 组件里的第一个 3D 场景>)
> **一句话心智模型**：画布组件「搭台」（建场景/相机/渲染器），内容组件「唱戏」（往场景里加东西），provide/inject 把场景对象传下去。 <!-- kb-oneliner -->
>
> **知识链路**：[Vue3-01 · 组件里的第一个 3D 场景](</08-Vue3集成案例/Vue3-01 · 组件里的第一个 3D 场景>) → **本篇 Vue3-03 · 组件化拆分与 provide-inject** → [Vue3-04 · 用 composable 复用渲染循环](</08-Vue3集成案例/Vue3-04 · 用 composable 复用渲染循环>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [Vue3-01 · 组件里的第一个 3D 场景](</08-Vue3集成案例/Vue3-01 · 组件里的第一个 3D 场景>)
- [Vue3-02 · 滑杆控制面板联动 3D](</08-Vue3集成案例/Vue3-02 · 滑杆控制面板联动 3D>) —— 知道 ref / props / emit

## 文件 1：`src/components/SceneCanvas.vue`（父·搭台）

```vue
<template>
  <div>
    <div ref="container" class="canvas-box">
      <SpinningBox :color="boxColor" @picked="onPicked" />
    </div>
    <p class="log">{{ log }}</p>
  </div>
</template>

<script setup>
import { ref, shallowRef, provide, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import SpinningBox from './SpinningBox.vue'

const container = ref(null)
const boxColor = ref('#42b883')
const log = ref('点一下立方体试试')

// 三个核心对象用 shallowRef 装进「上下文」，传给子孙组件
const scene = shallowRef(null)
const camera = shallowRef(null)
const renderer = shallowRef(null)
const frameCallbacks = []                          // 收集「每帧要做的事」
const onFrame = fn => frameCallbacks.push(fn)
provide('threeCtx', { scene, camera, renderer, onFrame })  // 关键：provide

onMounted(() => {
  const w = container.value.clientWidth, h = container.value.clientHeight
  scene.value = new THREE.Scene()
  scene.value.background = new THREE.Color(0x101018)
  camera.value = new THREE.PerspectiveCamera(60, w / h, 0.1, 100)
  camera.value.position.set(0, 0, 5)
  renderer.value = new THREE.WebGLRenderer({ antialias: true })
  renderer.value.setSize(w, h)
  container.value.appendChild(renderer.value.domElement)

  renderer.value.setAnimationLoop(() => {
    frameCallbacks.forEach(fn => fn())      // 先让各子组件更新自己
    renderer.value.render(scene.value, camera.value)  // 再统一画一遍
  })
  window.addEventListener('resize', onResize)
})

function onResize() {
  const w = container.value.clientWidth, h = container.value.clientHeight
  camera.value.aspect = w / h
  camera.value.updateProjectionMatrix()
  renderer.value.setSize(w, h)
}
function onPicked() { log.value = '🎉 你点到立方体了！' }

onUnmounted(() => {
  renderer.value.setAnimationLoop(null)
  window.removeEventListener('resize', onResize)
  scene.value.traverse(o => {
    o.geometry?.dispose()
    if (Array.isArray(o.material)) o.material.forEach(m => m.dispose())
    else o.material?.dispose()
  })
  renderer.value.dispose()
  renderer.value.domElement.remove()
})
</script>

<style scoped>
.canvas-box { width: 100%; height: 400px; position: relative; }
.canvas-box :deep(canvas) { display: block; }
.log { font: 14px sans-serif; color: #42b883; }
</style>
```

## 文件 2：`src/components/SpinningBox.vue`（子·唱戏）

```vue
<template>
  <!-- 这是「逻辑组件」：不渲染 UI，只往父级场景里塞一个物体 -->
  <></>
</template>

<script setup>
import { inject, shallowRef, watch, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'

const props = defineProps({ color: { type: String, default: '#42b883' } })
const emit = defineEmits(['picked'])
const ctx = inject('threeCtx')       // 关键：inject 拿到父级提供的场景
const mesh = shallowRef(null)
const raycaster = new THREE.Raycaster()
const mouse = new THREE.Vector2()

onMounted(() => {
  mesh.value = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 1.6, 1.6),
    new THREE.MeshStandardMaterial({ color: props.color })
  )
  ctx.scene.value.add(mesh.value)    // 把物体加进父级场景

  const light = new THREE.DirectionalLight(0xffffff, 2)
  light.position.set(3, 5, 4)
  ctx.scene.value.add(light)
  ctx.scene.value.add(new THREE.AmbientLight(0xffffff, 0.5))

  // 点击检测（绑在父级的 canvas 上）
  ctx.renderer.value.domElement.addEventListener('pointerdown', onClick)
  // 向父级登记「每帧要干的活」，旋转逻辑自己管，渲染循环交给父级
  ctx.onFrame(() => { if (mesh.value) mesh.value.rotation.y += 0.01 })
})

function onClick(e) {
  const rect = ctx.renderer.value.domElement.getBoundingClientRect()
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(mouse, ctx.camera.value)
  if (raycaster.intersectObject(mesh.value).length) emit('picked')
}

watch(() => props.color, v => mesh.value?.material.color.set(v))

onUnmounted(() => {
  ctx.renderer.value?.domElement.removeEventListener('pointerdown', onClick)
  ctx.scene.value?.remove(mesh.value)
  mesh.value?.geometry.dispose()
  mesh.value?.material.dispose()
})
</script>
```

::: tip onFrame 是「任务登记处」
父组件 provide 了一个 `onFrame(fn)` 函数，子组件把「每帧要做的事」登记进去。父渲染循环统一执行所有登记的任务，再画一遍。这样每个物体各管各的行为，渲染循环却只有一份——比每个组件各开一个渲染循环优雅得多。案例 04 会把这套机制抽成可复用的 composable。
:::

::: tip 大白话时间
别让每个物体都自己开一部渲染循环——那就像一屋子人同时抢一个麦克风，画面打架还费显卡。物体只管登记"我每帧要转一下"，由搭台的那位统一喊"开拍"，一次把全体画完。全场永远只有一部摄影机在转。
:::

## 关键点拆解

::: tip provide/inject 是「直达电梯」
如果场景对象要传给孙组件，一层层 `props` 往下传会很累（父传子、子传孙……）。`provide('threeCtx', {...})` 像在父组件头顶挂了个公告板，任何后代组件用 `inject('threeCtx')` 就能直接拿到，不用管中间隔了几层。这里传的是三个 `shallowRef`，子组件通过 `.value` 访问同一份场景对象。
:::

::: tip 大白话时间
props 传数据是"一层层往下递纸条"，隔了三层就得递三回，中间人还容易把纸条弄丢。provide/inject 像在楼道里贴了张公共告示，任何后代路过都能直接抄走，管你隔了几层。这里抄走的是同一份场景对象，不是复印件。
:::

::: tip props 下去，emit 上来
这是 Vue 组件通信的黄金法则：**数据用 props 往下传，事件用 emit 往上抛**。父组件 `:color="boxColor"` 把颜色传下去；子组件点中立方体后 `emit('picked')` 告诉父组件；父组件 `@picked="onPicked"` 接住并更新页面文字。数据流清晰，单向可控。
:::

::: tip 逻辑组件为什么模板是空的
`SpinningBox` 不渲染任何可见的 Vue 元素，它的职责只是「在 3D 场景里放一个物体」。所以模板写个空标签占位即可，所有逻辑都在 `<script setup>` 里。这种模式在 3D 项目里很常见——组件代表场景中的一个「实体」。
:::

::: tip 什么时候用组件化
- 场景简单（就几个物体）：全塞一个组件里反而省事，别过度设计。
- 物体多、逻辑复杂、需要复用（比如几十个可交互零件）：拆组件 + provide/inject，代码清晰得多。
:::

## 常见误区

- **子组件自己 new 场景和渲染器**：应当父组件搭台（画布、场景、相机、循环），子组件只负责往里放物体。
- **每个子组件各自跑一个渲染循环**：统一由父组件循环执行所有登记的 onFrame 任务。
- **provide 的响应式对象随便传**：共享的 Three.js 对象不要被响应式包装，传普通对象或 shallowRef。

## 读后自检

- 能把场景拆成「画布父组件 + 多个内容子组件」
- 能写出 provide / inject 共享 onFrame 的注册模式
- 知道父子各自的生命周期清理责任

## 下一站

- [Vue3-04 · 用 composable 复用渲染循环](</08-Vue3集成案例/Vue3-04 · 用 composable 复用渲染循环>)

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

- [Vue3-02 · 滑杆控制面板联动 3D](</08-Vue3集成案例/Vue3-02 · 滑杆控制面板联动 3D>)
- [Vue3-04 · 用 composable 复用渲染循环](</08-Vue3集成案例/Vue3-04 · 用 composable 复用渲染循环>)
- [Vue3-06 · Pinia 管理场景状态](</08-Vue3集成案例/Vue3-06 · Pinia 管理场景状态>)

:::
<!-- /kb-backlinks -->
