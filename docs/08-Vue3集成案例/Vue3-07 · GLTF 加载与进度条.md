---
type: tutorial
description: GLTFLoader 加载模型并接入加载进度条。
level: 进阶
template: manual
---

# Vue3-07：GLTF 模型加载 + 进度条

> **这篇做出什么**：GLTFLoader 加载模型并接入加载进度条。
>
> **什么时候看**：要在 Vue 组件里加载 GLB / glTF 模型，并把加载进度显示到进度条上时 ｜ **什么时候跳过**：还没加载过外部模型——先看 [12 · 加载外部模型](</04-进阶特性/12 · 加载外部模型>)
> **一句话心智模型**：进度条来自 GLTFLoader 的 onProgress 回调——加载器边下载边报百分比，你把它绑定到 Vue 的 ref 就会自动更新。 <!-- kb-oneliner -->
>
> **知识链路**：[12 · 加载外部模型](</04-进阶特性/12 · 加载外部模型>) → **本篇 Vue3-07 · GLTF 加载与进度条** → [Vue3-08 · 路由切换与资源清理](</08-Vue3集成案例/Vue3-08 · 路由切换与资源清理>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [加载外部模型](</04-进阶特性/12 · 加载外部模型>)
- [Vue3-01 · 组件里的第一个 3D 场景](</08-Vue3集成案例/Vue3-01 · 组件里的第一个 3D 场景>)

## 准备模型文件

把 `.glb` 模型放到 `public/models/` 下（比如 `public/models/robot.glb`），就能用 `/models/robot.glb` 访问。没有模型的话，可以从 Three.js 官方仓库下载示例模型，或者用在线转换工具把 `.obj` 转成 `.glb`。

::: tip GLB vs GLTF
`.gltf` 常配一个 `.bin` 和贴图文件夹，是多个文件；`.glb` 是把它们**打包成单个二进制文件**，更适合 Web。优先用 `.glb`。
:::

## 完整代码（`src/components/ModelViewer.vue`）

```vue
<template>
  <div class="wrap">
    <div v-if="loading" class="loading">
      <p>加载中... {{ progress }}%</p>
      <div class="bar"><div class="fill" :style="{ width: progress + '%' }"></div></div>
    </div>
    <div v-if="error" class="error">加载失败：{{ error }}</div>
    <div ref="container" class="canvas-box"></div>
  </div>
</template>

<script setup>
import { ref, shallowRef, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const container = ref(null)
const loading = ref(true)
const progress = ref(0)
const error = ref('')

const renderer = shallowRef(null)
let scene, camera, model, angle = 0, lastTime = 0

onMounted(() => {
  const w = container.value.clientWidth, h = container.value.clientHeight
  scene = new THREE.Scene()
  scene.background = new THREE.Color(0x1a1a2e)
  camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 100)
  camera.position.set(0, 1, 4)

  scene.add(new THREE.AmbientLight(0xffffff, 1))
  const light = new THREE.DirectionalLight(0xffffff, 2)
  light.position.set(3, 5, 4)
  scene.add(light)

  renderer.value = new THREE.WebGLRenderer({ antialias: true })
  renderer.value.setSize(w, h)
  renderer.value.toneMapping = THREE.ACESFilmicToneMapping
  container.value.appendChild(renderer.value.domElement)

  renderer.value.setAnimationLoop((time) => {
    const dt = Math.min((time - lastTime) / 1000, 0.05)
    lastTime = time
    angle += dt * 0.5
    if (model) model.rotation.y = angle
    renderer.value.render(scene, camera)
  })

  loadModel()
  window.addEventListener('resize', onResize)
})

function loadModel() {
  const loader = new GLTFLoader()
  loader.load(
    '/models/robot.glb',
    (gltf) => {                          // 成功
      model = gltf.scene
      // 自动缩放：把模型归一化到大约 2 个单位高
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const scale = 2 / (size.y || 1)
      model.scale.setScalar(scale)
      // 居中：让模型底部落在 y=0
      box.setFromObject(model)
      model.position.y -= box.min.y
      scene.add(model)
      loading.value = false              // ← Vue 状态更新，进度条消失
    },
    (xhr) => {                           // 进度
      if (xhr.total) progress.value = Math.round(xhr.loaded / xhr.total * 100)
    },
    (err) => {                           // 失败
      error.value = err.message || '未知错误'
      loading.value = false
    }
  )
}

function onResize() {
  const w = container.value.clientWidth, h = container.value.clientHeight
  camera.aspect = w / h
  camera.updateProjectionMatrix()
  renderer.value.setSize(w, h)
}

onUnmounted(() => {
  renderer.value.setAnimationLoop(null)
  window.removeEventListener('resize', onResize)
  scene.traverse(o => {
    o.geometry?.dispose()
    if (Array.isArray(o.material)) o.material.forEach(m => m.dispose())
    else o.material?.dispose()
  })
  renderer.value.dispose()
  renderer.value.domElement.remove()
})
</script>

<style scoped>
.wrap { max-width: 700px; }
.canvas-box { width: 100%; height: 400px; }
.canvas-box :deep(canvas) { display: block; }
.loading { font: 14px sans-serif; margin-bottom: 8px; }
.bar { height: 8px; background: #eee; border-radius: 4px; overflow: hidden; }
.fill { height: 100%; background: #42b883; transition: width 0.2s; }
.error { color: #e33; font: 14px sans-serif; }
</style>
```

## 关键点拆解

::: tip 三个回调对应三种状态
`GLTFLoader.load(url, onLoad, onProgress, onError)` 的第三、四个参数常被忽略，但它们正好是驱动 Vue UI 的关键：`onProgress` 里的 `xhr.loaded / xhr.total` 算百分比，`onError` 设置错误信息。把回调里改 Vue 的 `ref`，界面就自动更新了——**Three.js 负责加载，Vue 负责展示进度**。
:::

::: tip 大白话时间
loader.load 后面那三个回调别嫌多：头一个"货到了"，把模型塞进场景、收起进度条；第二个"走到哪了"，算个百分比喂给进度条；第三个"货丢了"，弹出错误。它们干的其实是同一件事——把 3D 世界的进度翻译成 Vue 能显示的字。
:::

::: tip 模型自动居中与缩放
不同来源的模型大小、原点位置千差万别：有的高 0.01，有的高 1000；有的原点在脚底，有的在中心。用 `Box3.setFromObject(model)` 拿到包围盒，算出高度统一缩放到 2 个单位，再把底部对齐到 y=0。这样不管什么模型都能稳稳站在画面中央。
:::

::: tip 大白话时间
网上的模型跟网购衣服一个理，尺寸完全没谱：有的巴掌大（高 0.01），有的两层楼高（高 1000），原点还乱放。用 Box3 先量它到底多大、脚底在哪，统一缩到 2 个单位高、底部贴地——不管什么来路的模型，都能稳稳站在画面正中间。
:::

::: tip 别忘了模型的材质也要 dispose
`scene.traverse()` 会遍历到模型内部的所有 Mesh，所以它们的几何体和材质都会被释放。但如果模型用了贴图，`material.map` 等纹理还需要单独 `texture.dispose()`。严谨的清理函数会遍历材质上的 `map`、`normalMap`、`roughnessMap` 等一一释放。
:::

::: tip 用 useGLTF 风格的 composable 封装
如果项目里多处加载模型，可以把上面的逻辑抽成 `useGLTF(url)` composable，返回 `{ scene, progress, error }`。调用方 `const { scene, progress } = useGLTF('/models/robot.glb')` 即可，加载状态直接绑到模板。
:::

## 常见误区

- **gltf 和 glb 在 Web 上一样方便**：glb 是单文件二进制包，加载更省心，优先选 glb。
- **加载完成前组件先渲染就行**：模型是异步加载的，要考虑加载中、失败、卸载时仍在请求的情况。
- **进度条数字可以自己猜**：进度应来自加载管理器或加载器的 onProgress 回调。

## 读后自检

- 能在 Vue 组件里异步加载 GLTF 并显示进度
- 能处理加载失败与组件提前卸载的情况
- 知道 glb 与 gltf 在文件组成上的差别

## 下一站

- [Vue3-08 · 路由切换与资源清理](</08-Vue3集成案例/Vue3-08 · 路由切换与资源清理>)

::: details 附录：相关 API 与延伸阅读

**相关 API · 常见搭配**

本篇用到的重点 API，详见对应的手册：
- [API 03 · Scene - Group - Layers](/06-API速查手册/API%2003%20%C2%B7%20Scene%20-%20Group%20-%20Layers)
- [API 04 · 相机全参考](/06-API速查手册/API%2004%20%C2%B7%20%E7%9B%B8%E6%9C%BA%E5%85%A8%E5%8F%82%E8%80%83)
- [API 05 · WebGLRenderer 全参数](/06-API速查手册/API%2005%20%C2%B7%20WebGLRenderer%20%E5%85%A8%E5%8F%82%E6%95%B0)
- [API 09 · 光照与阴影全参考](/06-API速查手册/API%2009%20%C2%B7%20%E5%85%89%E7%85%A7%E4%B8%8E%E9%98%B4%E5%BD%B1%E5%85%A8%E5%8F%82%E8%80%83)
- [API 10 · 纹理与加载器全参考](/06-API速查手册/API%2010%20%C2%B7%20%E7%BA%B9%E7%90%86%E4%B8%8E%E5%8A%A0%E8%BD%BD%E5%99%A8%E5%85%A8%E5%8F%82%E8%80%83)

常见搭配：
- 渲染闭环就是 `renderer.render(scene, camera)`：渲染器、场景、相机三者缺一不可。

**依据与校验**：Three.js r187 ｜ 官方示例：[官方文档](https://threejs.org/examples/) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->

:::

<!-- kb-backlinks -->

::: info 被这些文档引用
这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [Vue3-06 · Pinia 管理场景状态](</08-Vue3集成案例/Vue3-06 · Pinia 管理场景状态>)

:::
<!-- /kb-backlinks -->
