---
type: tutorial
description: 用 Pinia 管理跨组件的场景状态（只放普通配置，不放 Three 对象）。
level: 进阶
template: manual
---

# Vue3-06：用 Pinia 管理场景状态

> **这篇做出什么**：用 Pinia 管理跨组件的场景状态（只放普通配置，不放 Three 对象）。
>
> **什么时候看**：多个组件要共享场景配置 / 选中状态，想用 Pinia 统一管理时 ｜ **什么时候跳过**：组件之间还没共享状态——先看 [Vue3-03 · 组件化拆分与 provide-inject](</08-Vue3集成案例/Vue3-03 · 组件化拆分与 provide-inject>)
> **一句话心智模型**：Pinia 只放「普通配置数据」（颜色、开关、参数），不放 Three 实例；前者要响应式联动 UI，后者放进响应式反而出错。 <!-- kb-oneliner -->
>
> **知识链路**：[Vue3-03 · 组件化拆分与 provide-inject](</08-Vue3集成案例/Vue3-03 · 组件化拆分与 provide-inject>) → **本篇 Vue3-06 · Pinia 管理场景状态** → [Vue3-07 · GLTF 加载与进度条](</08-Vue3集成案例/Vue3-07 · GLTF 加载与进度条>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [Vue3-03 · 组件化拆分与 provide-inject](</08-Vue3集成案例/Vue3-03 · 组件化拆分与 provide-inject>)
- 了解 Pinia 基本用法（defineStore / storeToRefs）

## 为什么需要 Pinia

案例 02 里控件和画布写在一个组件，用 `watch` 直接连就行。但当控件在 A 组件、画布在 B 组件、信息面板在 C 组件时，`props`/`emit` 传来传去会很痛苦。**Pinia** 是 Vue3 官方状态管理库，把这些共享配置放进一个全局 store，谁需要谁读。

::: warning 还是那条铁律
Pinia store 里**只放普通配置**（颜色字符串、数字、布尔值），不要放 Three.js 对象！`THREE.Mesh`、`THREE.Scene` 一旦被 Pinia 的响应式包装，照样出事。3D 对象留在组件内用 `shallowRef` 管。
:::

::: tip 大白话时间
Pinia 会把放进白板的东西里里外外都"登记造册"（响应式代理）。纯数据（颜色字符串、数字）登记了没事；可你要是把 THREE.Mesh 这种精密机器塞进去，被它一登记就认不出原样了。所以白板上只许贴便签，机器留在组件里用 shallowRef 单独藏着。
:::

## 文件 1：`src/stores/scene.js`

```js
import { defineStore } from 'pinia'

export const useSceneStore = defineStore('scene', {
  state: () => ({
    color: '#42b883',    // 颜色
    speed: 1,            // 转速
    shape: 'box',        // 'box' | 'sphere' | 'torus'
    visible: true        // 显示/隐藏
  }),
  actions: {
    setColor(c) { this.color = c },
    reset() { this.$reset() }        // Pinia 内置：恢复初始值
  }
})
```

## 文件 2：`src/components/ControlPanel.vue`（控制方）

```vue
<template>
  <div class="panel">
    <h3>控制面板</h3>
    <label>颜色 <input type="color" :value="store.color" @input="store.setColor($event.target.value)"></label>
    <label>转速 <input type="range" v-model.number="store.speed" min="0" max="4" step="0.1"></label>
    <label>形状
      <select v-model="store.shape">
        <option value="box">立方体</option>
        <option value="sphere">球</option>
        <option value="torus">圆环</option>
      </select>
    </label>
    <label><input type="checkbox" v-model="store.visible"> 显示物体</label>
    <button @click="store.reset()">重置</button>
  </div>
</template>

<script setup>
import { useSceneStore } from '../stores/scene'
const store = useSceneStore()   // 直接拿到全局 store，不用 provide/inject
</script>

<style scoped>
.panel { font: 14px sans-serif; display: flex; flex-direction: column; gap: 10px; }
.panel label { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
</style>
```

## 文件 3：`src/components/SceneView.vue`（显示方）

```vue
<template>
  <div ref="container" class="canvas-box"></div>
</template>

<script setup>
import { ref, shallowRef, watch, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { storeToRefs } from 'pinia'
import { useSceneStore } from '../stores/scene'

const store = useSceneStore()
const { color, speed, shape, visible } = storeToRefs(store)  // 解构后仍是响应式

const container = ref(null)
let scene, camera, renderer, mesh, angle = 0, lastTime = 0

const geometries = {
  box:    () => new THREE.BoxGeometry(1.8, 1.8, 1.8),
  sphere: () => new THREE.SphereGeometry(1.2, 48, 32),
  torus:  () => new THREE.TorusGeometry(1.1, 0.45, 32, 100)
}

onMounted(() => {
  const w = container.value.clientWidth, h = container.value.clientHeight
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0x101018)
  camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 100)
  camera.position.z = 5

  mesh = new THREE.Mesh(
    geometries[shape.value](),
    new THREE.MeshStandardMaterial({ color: color.value, roughness: 0.35 })
  )
  scene.add(mesh)
  scene.add(new THREE.AmbientLight(0xffffff, 0.6))
  const light = new THREE.DirectionalLight(0xffffff, 2)
  light.position.set(3, 5, 4)
  scene.add(light)

  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(w, h)
  container.value.appendChild(renderer.domElement)

  renderer.setAnimationLoop((time) => {
    const dt = Math.min((time - lastTime) / 1000, 0.05)
    lastTime = time
    angle += dt * speed.value
    mesh.rotation.y = angle
    renderer.render(scene, camera)
  })
  window.addEventListener('resize', onResize)
})

// —— store 变化 → 更新 3D ——
watch(color, v => mesh?.material.color.set(v))
watch(visible, v => { if (mesh) mesh.visible = v })
watch(shape, v => {
  if (!mesh) return
  mesh.geometry.dispose()              // 换几何体：先释放旧的！
  mesh.geometry = geometries[v]()
})

function onResize() {
  const w = container.value.clientWidth, h = container.value.clientHeight
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.setSize(w, h)
}

onUnmounted(() => {
  renderer.setAnimationLoop(null)
  window.removeEventListener('resize', onResize)
  scene.traverse(o => {
    o.geometry?.dispose()
    if (Array.isArray(o.material)) o.material.forEach(m => m.dispose())
    else o.material?.dispose()
  })
  renderer.dispose()
  renderer.domElement.remove()
})
</script>

<style scoped>
.canvas-box { width: 100%; height: 400px; }
.canvas-box :deep(canvas) { display: block; }
</style>
```

## 关键点拆解

::: tip storeToRefs 是「保持连接的解构」
直接 `const { color } = store` 会把值取出来，丢失响应式——之后 store.color 变了，这里的 color 不会跟着变。`storeToRefs(store)` 解构出来的是 ref，**保持和 store 的连接**，watch 才能监听得到。这是 Pinia 最常用的辅助函数。
:::

::: tip 大白话时间
直接 `const { color } = store` 抄走的是一个死数值——白板后来改成蓝色，你手里这张旧纸条还是红的。`storeToRefs` 抄走的是一根"对讲机"，白板那头一喊，你这边立刻听见。所以想 watch 变化，就得用它来解构。
:::

::: tip 换几何体必须先 dispose
`watch(shape, ...)` 里换形状时，先 `mesh.geometry.dispose()` 把旧几何体的显存释放，再赋新的。如果不 dispose，每次切形状都泄漏一块显存，来回切几十次显存就爆了。这个习惯从案例 08 就强调过，这里再次印证它有多重要。
:::

::: tip speed  Again，不 watch
`store.speed` 在渲染循环里每帧读 `speed.value` 就行，不用 watch。再次体会那条原则：**连续量直接读，偶尔改的才 watch**。
:::

::: tip 用 Setup Store 写更简洁
Pinia 也支持组合式写法：`defineStore('scene', () => { const color = ref('#42b883'); const speed = ref(1); return { color, speed } })`。习惯了 Vue3 组合式 API 会觉得这种更顺手，两种写法功能等价。
:::

## 常见误区

- **把 Mesh / Scene 放进 Pinia 统一管理**：store 只放普通配置（颜色、数字、布尔），Three.js 对象留在组件或 composable 里。
- **响应式状态越多越方便**：大对象被深度代理会拖性能甚至出错，只放轻量纯数据。
- **store 变了场景就会自动更新**：仍需在场景侧 watch 或每帧读取 store 的值来应用。

## 读后自检

- 能用 Pinia 存放配置类状态并驱动 3D 场景
- 能说出哪些东西能进 store、哪些绝对不能
- 知道由谁负责把 store 变化同步到 Three.js 对象

## 下一站

- [Vue3-07 · GLTF 加载与进度条](</08-Vue3集成案例/Vue3-07 · GLTF 加载与进度条>)

::: details 附录：相关 API 与延伸阅读

**相关 API · 常见搭配**

本篇用到的重点 API，详见对应的手册：
- [API 03 · Scene - Group - Layers](/06-API速查手册/API%2003%20%C2%B7%20Scene%20-%20Group%20-%20Layers)
- [API 04 · 相机全参考](/06-API速查手册/API%2004%20%C2%B7%20%E7%9B%B8%E6%9C%BA%E5%85%A8%E5%8F%82%E8%80%83)
- [API 05 · WebGLRenderer 全参数](/06-API速查手册/API%2005%20%C2%B7%20WebGLRenderer%20%E5%85%A8%E5%8F%82%E6%95%B0)
- [API 06 · 几何体全参考](/06-API速查手册/API%2006%20%C2%B7%20%E5%87%A0%E4%BD%95%E4%BD%93%E5%85%A8%E5%8F%82%E8%80%83)
- [API 08 · PBR 与特殊材质](/06-API速查手册/API%2008%20%C2%B7%20PBR%20%E4%B8%8E%E7%89%B9%E6%AE%8A%E6%9D%90%E8%B4%A8)

常见搭配：
- 渲染闭环就是 `renderer.render(scene, camera)`：渲染器、场景、相机三者缺一不可。
- `MeshStandardMaterial` 是受光材质，至少要有一盏灯或环境贴图；只有环境光时配合方向光才有明暗层次。

**依据与校验**：Three.js r187 ｜ 官方示例：[官方文档](https://threejs.org/examples/) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->

:::

<!-- kb-backlinks -->

::: info 被这些文档引用
这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [Vue3-05 · 点击拾取联动 UI](</08-Vue3集成案例/Vue3-05 · 点击拾取联动 UI>)
- [Vue3-10 · 完整实战 3D 产品配置器](</08-Vue3集成案例/Vue3-10 · 完整实战 3D 产品配置器>)
- [07 · Vue3 数字工厂完整实战](</10-数字孪生与数字工厂/07 · Vue3 数字工厂完整实战>)

:::
<!-- /kb-backlinks -->
