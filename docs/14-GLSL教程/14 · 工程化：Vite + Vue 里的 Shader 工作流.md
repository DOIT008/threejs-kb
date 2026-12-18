---
type: tutorial
title: 工程化：Vite + Vue 里的 Shader 工作流
description: 把散落的 .glsl 文件变成工程资产：vite-plugin-glsl 与 glslify 的选型、VSCode 插件配置，以及 Vite + Vue 工程中六个高频坑与可运行组件骨架。
level: 进阶
template: manual
pageClass: glsl-page
aside: false
knowledgeIds:
  - glsl
  - shader
  - vite
  - vue
  - threejs
---

# 工程化：Vite + Vue 里的 Shader 工作流

> **这篇做出什么**：把前面手写在一个字符串里的 Shader，改造成工程里可拆分、可复用、热更新的 `.glsl` 文件，并安全装进 Vue 组件。
>
> **什么时候看**：准备把 Shader 从"练习文件"搬进正式 Vite + Vue（或 VitePress）项目时 ｜ <strong>什么时候跳过</strong>：还在用单文件 HTML、Shader 直接写在 `script` 里时，先不用管工程化
> **一句话心智模型**：工程化只做一件事——把散落的 `.glsl` 文件在构建时拼成一个字符串，再 import 进 Vue 组件；坑都出在"拼接规则"和"运行环境"上。 <!-- kb-oneliner -->
>
> **知识链路**：[ShaderMaterial 接入](</14-GLSL教程/07 · 在 Three.js 中写 ShaderMaterial>) → 本篇工程化 → [练习与自测](</14-GLSL教程/13 · 练习与自测>) ｜ 概念回到 [教程总览](/14-GLSL教程/) <!-- kb-path -->

## 前置知识

- [在 Three.js 中写 ShaderMaterial](</14-GLSL教程/07 · 在 Three.js 中写 ShaderMaterial>) —— 知道 `vertexShader` / `fragmentShader` / `uniforms` 三个字段
- 一个能跑的 Vite + Vue 项目（会 `npm run dev`、认识 `vite.config.js`）
- 了解 ESM（`import` / `export`）与 `package.json` 的作用

## 为什么需要工程化

前面章节都把 GLSL 写在 JS 模板字符串里。那样做入门最快，但项目一大就会遇到三个麻烦：

- **没法复用**：noise、光照、色彩变换这些片段在多个 Shader 里重复粘贴，改一处要改好几遍。
- **没有工具支持**：字符串里的 GLSL 多数编辑器只当普通文本，没有语法高亮、补全和报错。
- **难以维护**：几百行 Shader 挤在 JS 里，文件大小、语法提示、热更新都难受。

工程化就是把 Shader 拆成独立的 `.glsl`/`.vert`/`.frag` 文件，用构建插件在打包时拼回字符串，再交给 Three.js。心智模型很简单：**浏览器只认字符串，插件在构建期把文件拼成字符串**——理解这一点，后面所有"坑"都能自己推理出来。

![工程化链路：从 .glsl 文件到屏幕](/glsl/figures/21-vite-glsl-toolchain.svg)

## 一、两个构建插件，二选一

![两个插件对比](/glsl/figures/22-glsl-plugin-choice.svg)

### 1. vite-plugin-glsl（首选）

它做的事很朴素：把 `.glsl/.vert/.frag/.wgsl` 文件当字符串导入，并把 `#include` 指向的片段**递归内联**进来。版本 1.6.4，兼容 Three.js / Babylon.js / lygia，GLSL、WGSL 都支持。

```bash
npm i -D vite-plugin-glsl
```

```js
// vite.config.js
import { defineConfig } from 'vite';
import glsl from 'vite-plugin-glsl';

export default defineConfig({
  plugins: [glsl({
    include: ['**/*.glsl', '**/*.vert', '**/*.frag', '**/*.wgsl'],
    removeDuplicatedImports: true,  // 自动去重，避免函数重复定义
    minify: true,                   // 生产压缩；调试期设 false 便于看报错行号
    watch: true                     // 改 shader 热更新
  })]
});
```

TypeScript 项目要在 `tsconfig.json` 加类型声明，否则 `import frag from './a.frag'` 会报 TS2307：

```json
{ "compilerOptions": { "types": ["vite-plugin-glsl/ext"] } }
```

用法：

```js
import vertex from './shaders/main.vert';
import fragment from './shaders/main.frag';
```

```glsl
// main.frag
#version 300 es
precision highp float;
out vec4 fragColor;

#include utils/noise.glsl;   // 相对路径，后缀可省，支持 ../
#include ../common/palette.glsl;

void main() {
  fragColor = vec4(noise(gl_FragCoord.xy), 0.0, 0.0, 1.0);
}
```

::: warning 最常踩的三个坑
- **重名 chunk**：同一个片段被 `#include` 两次，函数会重复定义。开 `removeDuplicatedImports: true` 自动去重。
- **和 Three.js 内置 chunk 混淆**：插件的 `#include noise.glsl`（无尖括号）由插件拼接；Three.js 的 `#include <common>`（带尖括号）插件会**主动跳过**，交给 ShaderMaterial 自己解析。两种写法可以共存，别写反。
- **纯 ESM**：从 v0.3 起它是 ESM-only，`package.json` 要有 `"type": "module"`，配置文件用 `vite.config.js`（ESM）或 `vite.config.mts`。
:::

### 2. vite-plugin-glslify（按需）

glslify 是另一套生态：用 `#pragma glslify: name = require('包名')` 从 npm 直接引入现成的 Shader 模块（如 `glsl-noise`、`glsl-easings`）。`vite-plugin-glslify` 让 Vite 能编译这种语法。

```js
// vite.config.js —— 注意是具名导出
import { glslify } from 'vite-plugin-glslify';
export default { plugins: [glslify()] };
```

```js
const frag = glsl`
  #pragma glslify: ease = require('glsl-easings/sine-in')
  precision mediump float;
  void main() { gl_FragColor = vec4(ease(0.5), 1.0); }
`;
```

它还能转译带 `glsl` 标签的模板字符串和 `.glsl/.vert/.frag` 文件。价值在社区模块复用，但版本停在 2.3.0、更新低频。**新项目、配合 Three.js，直接用 vite-plugin-glsl 就够了**；只有你确实依赖那批 `glsl-*` 包时才引入它。两个插件都会拦截 `.glsl` 文件，**不要同时装**。

## 二、VSCode 插件：让写 Shader 像写 JS

语法高亮、补全、实时报错靠编辑器插件，分三层配：

| 插件 | 作用 | 建议 |
|---|---|---|
| `slevesque.shader`（Shader Languages Support） | HLSL / GLSL / Cg 语法高亮 | 必装，装量 130 万+ |
| `glsl_analyzer`（nolanderc） | LSP：补全、跳转、格式化、实时报错 | 必装，比老牌 GLSL Lint 强 |
| `glsl-literal`（boyswan） | 让 JS 模板字符串里的 GLSL 也高亮 | 写内联 Shader 时装 |
| `glsl-canvas` / `Shader Toy` | 编辑器内实时预览 | 想边写边看时装 |

再加文件关联，让 `.vert/.frag` 也走 GLSL 高亮（写进 `.vscode/settings.json`）：

```json
{ "files.associations": { "*.glsl": "glsl", "*.vert": "glsl", "*.frag": "glsl" } }
```

::: tip LSP 报错以浏览器为准
`glsl_analyzer` 不知道 Three.js 在编译前注入的 `uniform` / `varying`（如 `projectionMatrix`），可能对内置变量误报。最终以浏览器实际编译结果为准——GLSL 的真相永远在运行时。
:::

## 三、Vite + Vue 六大坑

![Vite + Vue 的六个高频坑](/glsl/figures/23-vue-shader-pitfalls.svg)

### 配置期

1. **TS 类型声明**：`tsconfig.json` 的 `types` 加 `"vite-plugin-glsl/ext"`（见上），否则导入 `.frag` 报 TS2307。
2. **必须 ESM**：`package.json` 加 `"type": "module"`，否则导入纯 ESM 的插件直接报错。

### 编码期

3. **响应式陷阱**：Three.js 对象**不要**放进 `ref` / `reactive`。Vue 的 Proxy 代理会破坏 `Mesh` / `Material` 内部 `this` 指向和矩阵运算。用 `shallowRef` 包容器 DOM，或用普通变量持有 Three 对象；只有需要模板响应的状态（FPS、开关）才用 `ref`。
4. **Uniform 更新**：每帧只改 `material.uniforms.uTime.value`，别整体替换 `uniforms` 对象——换对象会断开 Three.js 的绑定。

### 运行与部署期

5. **资源释放**：SPA 路由切走组件时，`onBeforeUnmount` 里 `cancelAnimationFrame` + `geometry.dispose()` + `material.dispose()` + `renderer.dispose()`，否则显存泄漏。
6. **子路径部署**：部署到子路径（如 GitHub Pages 的 `/threejs-kb/`）时，Shader 用 `import` 走打包最安全；HTML 里引用的其他资源若写死绝对路径 `/xxx`，会被解析到域名根目录而 404，要按 base 回退相对层级。

## 四、一个可运行的最小组件

把上面所有点合起来，就是一个安全的 Vue 单文件组件骨架：

```vue
<script setup>
import { onMounted, onBeforeUnmount, shallowRef } from 'vue';
import * as THREE from 'three';
import vert from './shaders/main.vert';   // 构建插件转成字符串
import frag from './shaders/main.frag';

const host = shallowRef();          // 只包 DOM，不包 Three 对象
let renderer, material, geometry, mesh, raf;

onMounted(() => {
  renderer = new THREE.WebGLRenderer();   // 必须在 onMounted：SSR 期没有 WebGL
  host.value.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 2, 0.1, 100);
  camera.position.z = 3;

  geometry = new THREE.PlaneGeometry(2, 2);
  material = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: { uTime: { value: 0 } }
  });
  mesh = new THREE.Mesh(geometry, material);
  scene.add(mesh);

  const tick = () => {
    material.uniforms.uTime.value = performance.now() / 1000;  // 只改 .value
    renderer.render(scene, camera);
    raf = requestAnimationFrame(tick);
  };
  tick();
});

onBeforeUnmount(() => {
  cancelAnimationFrame(raf);        // 停循环、释放显存
  geometry?.dispose();
  material?.dispose();
  renderer?.dispose();
});
</script>

<template><div ref="host"></div></template>
```

::: tip 调试顺序
Shader 编译报错时，先把 `minify` 设成 `false` 再看浏览器控制台的行号；确认功能后再打开压缩。构建期报错和运行期编译错误是两回事——前者看终端，后者看浏览器。
:::

## 常见误区

- 把两个 glsl 插件一起装：都拦截 `.glsl`，冲突难查；二选一即可。
- 在 `<script setup>` 顶层 `new THREE.WebGLRenderer()`：构建 / SSR 期没有 GL 上下文，直接报错。
- 把 Mesh / Material 放进 `reactive()`：Vue 的 Proxy 破坏 Three.js 内部引用，画面异常且难定位。
- 以为编辑器 LSP 报错就是真错：Three.js 注入的内置变量它不认识，以浏览器编译为准。
- 忘记 `onBeforeUnmount` 清理：单页应用切路由后 rAF 还在跑、显存没释放，越用越卡。

## 读后自检

- 能说出 `vite-plugin-glsl` 和 `vite-plugin-glslify` 各自适合什么场景，以及为什么不能同时装。
- 能独立配好 `vite.config.js` 与 `tsconfig.json`，让 `.frag` 文件顺利 `import` 成字符串。
- 能说清"渲染器必须放 `onMounted`""Three 对象不能进 `reactive`""只改 uniform 的 `.value`"三条的原因。
- 能写出带 `onBeforeUnmount` 清理的完整 Vue Shader 组件。

## 下一站

- 动手检验：[练习与自测](</14-GLSL教程/13 · 练习与自测>)
- 回到概念：[在 Three.js 中写 ShaderMaterial](</14-GLSL教程/07 · 在 Three.js 中写 ShaderMaterial>)
- 查漏补缺：[速查与排错](</14-GLSL教程/11 · 速查与排错>)

**依据与校验**：vite-plugin-glsl 1.6.4 ｜ vite-plugin-glslify 2.3.0 ｜ Three.js r187 ｜ Vue 3 `<script setup>` 约定 ｜ 校验 2026-12-18 <!-- authority -->
