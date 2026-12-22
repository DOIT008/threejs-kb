---
type: tutorial
title: Three.js Shader 工程
description: 把 GLSL 装进 Three.js 材质做动画，再拆成可复用的 .glsl 文件，避开 Vite + Vue 工程里的高频坑。
level: 进阶
template: manual
pageClass: glsl-page
knowledgeIds:
  - glsl
  - shader
  - postfx
---

# Three.js Shader 工程

> **这篇做出什么**：把 GLSL 装进 Three.js 材质，理解 ShaderMaterial 与 RawShaderMaterial 的边界，并用 uTime 驱动动画。
>
> **什么时候看**：已能写基础 Shader，想做复杂效果与工程落地时 ｜ <strong>什么时候跳过</strong>：只想查某个 API 参数，请看 [API 速查手册](</06-API速查手册/API 01 · 全局约定与常量>)
> **一句话心智模型**：ShaderMaterial 帮你注入内置 attribute 和矩阵声明，但光照、雾等默认不启用；RawShaderMaterial 全部自己声明；日常项目优先用 ShaderMaterial。 <!-- kb-oneliner -->
>
> **知识链路**：[数据通道、UV 与纹理](</14-GLSL教程/05 · 数据通道、UV 与纹理>) → <strong>本篇 Three.js Shader 工程</strong> → [噪声、SDF 与光照模型](</14-GLSL教程/07 · 噪声、SDF 与光照模型>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [数据通道、UV 与纹理](</14-GLSL教程/05 · 数据通道、UV 与纹理>)
- [材质与着色器分工](</13-原理解释/02 · 材质与着色器怎么分工>)

## 本模块地图

![ShaderMaterial 的两半：JS 配置 uniforms 与两段 GLSL，GPU 编译后逐顶点/逐片元执行](/glsl/figures/02-shader-program-structure.jpg)

**图 7-0 ·** ShaderMaterial 的两半：JS 配置 uniforms 与两段 GLSL，GPU 编译后逐顶点/逐片元执行

### 先确认：一个 demo 能跑 ≠ 一个工程功能可用

真实项目还要回答这些问题——工程章节要解决的正是它们：

- 它能否正确作用于普通 Mesh、GLTF、蒙皮模型、实例化对象？
- 参数能否从业务状态稳定驱动？多个对象能否共享程序和材质？
- 组件卸载时资源是否释放？Three.js 升级后是否仍兼容？
- 它属于 WebGL GLSL 方案，还是 WebGPU/TSL 方案？

**写码前先确认渲染路线与版本**：①当前 Renderer 是 WebGLRenderer 还是 WebGPURenderer；②当前 Three.js 具体版本（以项目锁文件为准）；③用 GLSL ShaderMaterial/RawShaderMaterial 还是 TSL/NodeMaterial；④是否依赖内置灯光、雾、阴影、裁剪、蒙皮、Morph、实例化。

> WebGL GLSL ShaderMaterial 代码不能直接当作 WebGPU TSL 代码用。TSL 是 Three.js 的节点式着色语言，可面向不同后端生成着色器；它的节点 API、材质输出和渲染流程应按当前版本官方文档验证，不是 GLSL 的简单语法别名。

ShaderMaterial 与 RawShaderMaterial 的选择不是"谁更高级"：前者提供 Three.js 自动注入的内置属性/Uniform 与 Shader 前缀宏，后者更接近自行管理声明、控制更直接但责任更多。看你是否要自动注入能力、是否愿意承担底层声明责任。

<a id="ch06-s1"></a>

## 第 1 节 · ShaderMaterial 与完整可运行示例

终于把 GLSL 接进 Three.js 了——ShaderMaterial 是你自定义着色器的载体。
::: info 学习目标
会用 ShaderMaterial 配置顶点/片元着色器和 Uniform，能跑通一个完整可运行的示例。
:::

### 1. 完整可运行示例（Vite + Three.js）

只看材质对象是不够的——初学者应该能复制完整代码直接运行。下面是一个完整示例：

```html
<!-- index.html -->
<div id="app"></div>
<script type="module" src="/src/main.js"></script>
```

```js
// src/main.js
import * as THREE from 'three';

// 1. 场景与相机
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
    60, window.innerWidth / window.innerHeight, 0.1, 100
);
camera.position.z = 3;

// 2. 渲染器
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.getElementById('app').appendChild(renderer.domElement);

// 3. 材质
const material = new THREE.ShaderMaterial({
  uniforms: {
    uTime:  { value: 0 },
    uColor: { value: new THREE.Color('#33aaff') }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    varying vec2 vUv;
    void main() {
      gl_FragColor = vec4(uColor * vUv.y, 1.0);
    }
  `
});

// 4. Mesh 加入场景
const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), material);
scene.add(mesh);

// 5. 窗口变化
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// 6. 动画循环
function animate(time) {
  material.uniforms.uTime.value = time * 0.001;
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
```

### 2. 与 MeshStandardMaterial 的区别

|  | MeshStandardMaterial | ShaderMaterial |
| --- | --- | --- |
| 光照 | 内置完整 PBR 光照 | 没有，除非你自己写 |
| 可控性 | 调参数 | 完全掌控每一行 |
| 内置变量 | 封装好 | Three.js 注入声明接口 |

::: warning 精确表述：自动注入的只是声明，不是全部功能
ShaderMaterial 会由 Three.js 注入相应的内置 GLSL 声明和支持代码（`position`、`uv`、`modelViewMatrix`、`projectionMatrix` 等），但这不意味着所有内置数据、光照和功能都会自动启用：

| 功能 | 默认情况 |
|---|---|
| `position`、`normal`、`uv` 等几何体属性 | 有对应几何体属性时使用 |
| `modelViewMatrix`、`projectionMatrix` | 提供 |
| 自定义 Uniform | 必须自行声明并传入 |
| 自定义 Attribute | 必须通过 BufferGeometry 提供（第 5 章） |
| 内置光照数据 | **默认不启用** |
| 雾效 | **默认不启用** |
:::

::: warning 关于 lights: true
即使打开 `lights: true`，也不意味着你的 Shader 自动拥有完整的 PBR 光照——你仍然需要正确组织 Uniform、着色器声明和光照计算。Three.js 官方文档明确说明 `lights` 默认为 `false`。
:::

::: warning 常见错误
在 ShaderMaterial 里重复声明 `position`/`uv`/内置矩阵，会报 "redefinition" 错误。要自己声明请用 RawShaderMaterial（下一节）。
:::


### 3. 透明度：transparent 与片元 Alpha 不是一回事

原示例里 `transparent: true` 配合 `gl_FragColor = vec4(uColor * vUv.y, 1.0)`——最后一个分量始终是 `1.0`（完全不透明），实际上没有展示透明效果。要真正演示透明度，方案 B：

```glsl
// 片元着色器
float alpha = vUv.y;
gl_FragColor = vec4(uColor, alpha);
```

```js
const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false, // 某些半透明特效适合关闭深度写入
    // ...
});
```

::: warning 概念区分
`transparent` 控制 Three.js 的透明物体渲染处理（排序、混合）；Shader 输出的 Alpha 控制片元透明程度。两者不是同一个概念。另外 `depthWrite: false` 适合某些半透明特效，但不是所有透明材质都应该关闭深度写入，否则可能出现深度关系错误。透明物体排序和深度写入是后面制作能量罩、光环、全息材质时非常重要的知识。
:::

<a id="ch06-s2"></a>

## 第 2 节 · RawShaderMaterial

如果你想要"纯净"的 GLSL、自己掌控每一个声明，就用 RawShaderMaterial。
::: info 学习目标
理解它与 ShaderMaterial 的底层区别，能独立声明 attribute/uniform 写完整着色器。
:::

### 1. 两者的核心区别

ShaderMaterial 会自动注入一堆内置声明，方便但"看不见"；RawShaderMaterial <strong>什么都不帮你加</strong>，所有 `attribute`、`uniform`、`precision` 都要你自己写：

```glsl
// 顶点着色器（RawShaderMaterial 必须自己写全）
precision highp float;
attribute vec3 position;
attribute vec2 uv;
uniform mat4 projectionMatrix;
uniform mat4 modelViewMatrix;
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
```

你需要自己声明所使用的：Attribute、Uniform、Varying、精度限定符以及其他需要的 GLSL 接口。

::: warning 注意
RawShaderMaterial 并不意味着可以不管 Three.js 的数据约定——你仍然需要按照 Three.js 的 Geometry、Uniform 和矩阵更新机制组织数据。它只是不帮你写声明。
:::

### 2. 对比实验：同一个效果，两种材质

同一个球体、同一个动画效果，分别用 ShaderMaterial 和 RawShaderMaterial 实现，亲手观察声明差异：ShaderMaterial 版本只需写 `varying vec2 vUv;` 和 `gl_Position = ...`，RawShaderMaterial 版本要把 `precision`、`attribute`、`uniform` 全部补上。效果相同，声明量差一大截——这就是"自动注入"的含义。

### 3. 三种选择原则

- `ShaderMaterial`：日常自定义 Shader 的首选。
- `RawShaderMaterial`：需要自行掌控 GLSL 声明和预处理行为时使用。
- `MeshStandardMaterial + onBeforeCompile`：希望保留 Three.js 原有 PBR、光照、阴影体系，只修改其中一部分 Shader 时用（第 1 章提过这个入口）。

真实项目并不总是需要从零实现整套光照系统——第三种方式值得了解。

<a id="ch06-s3"></a>

## 第 3 节 · Three.js Shader 动画

把 uTime 用起来，让颜色和形状随时间流动——这是所有动态特效的引擎。
::: info 学习目标
掌握时间驱动动画的套路与 Uniform 工程实践，知道顶点变形后法线怎么办。
:::

### 1. 正弦波动画的标准套路

```js
function animate(time) {
  material.uniforms.uTime.value = time * 0.001;
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
```

```glsl
uniform float uTime;
void main() {
    vec3 p = position;
    p.z += sin(p.x * 4.0 + uTime * 2.0) * 0.15;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
```

套路固定：JS 每帧把当前时间写进 `uTime`；Shader 里用 `sin(位置 + uTime)` 生成随位置和时间变化的波。

### 2. 三类动画

- <strong>顶点动画</strong>：在 Vertex Shader 改位置（波浪、膨胀、抖动）。
- <strong>UV 动画</strong>：在 Fragment Shader 变换 `vUv`（纹理滚动、流动）。
- <strong>颜色动画</strong>：随时间改变颜色参数（呼吸、闪烁、渐变循环）。

### 3. 顶点变形与法线更新：位置和法线要一起考虑

上面这个顶点动画有个容易被忽略的问题：<strong>顶点位置发生变化，并不意味着法线也会自动更新。</strong>

如果之后要给变形后的物体添加光照，直接使用原始法线，可能导致光照方向与变形后的表面不匹配。波浪海面、起伏地形、呼吸变形的球体、顶点膨胀效果都属于这种情况。

两种处理思路（光照章节会展开）：

1. **根据变形函数的导数计算新的法线**：对变形函数求导得到切线方向，再叉积求法线。
2. **用相邻位置采样近似**：在 Shader 里采样邻近位置的变形结果，差分近似法线。


### 4. Uniform 动画的工程实践

**为什么修改 `.value` 而不是整个对象**：`uniforms.uTime` 是 Three.js 持有的 Uniform 描述对象，GPU 里引用的是它内部 `value` 指向的东西。直接把整个 `uniforms.uTime` 换成新对象，Three.js 的绑定关系就断了——所以只改 `value`。

**如何传递向量**：

```js
uniforms.uMouse.value.set(mouseX, mouseY);
```

**多个 Mesh 共用材质时怎么办**：多个 Mesh 共用同一个 Material，就共享该材质的 Uniform——想给每个物体不同的动画参数，需要独立材质、材质克隆，或按对象更新 Uniform。这对数字孪生项目尤其重要：同一个设备模型的多个部件，需要不同的颜色、状态和动画参数。

::: tip 学习检查
1. <strong>为什么 ShaderMaterial 里不要重复声明 position？</strong> Three.js 会自动注入 position/uv/矩阵等声明，重复声明会 redefinition 报错。想自己声明就用 RawShaderMaterial。
2. <strong>驱动 Shader 动画的三步是什么？</strong> JS 声明 uTime Uniform → 每帧 requestAnimationFrame 里更新 value → Shader 里用 sin/cos(uTime) 做周期变化。
:::

::: tip 知识关联
时间动画后面会一直用：第 7 章噪声流动、第 9 章六个综合项目。
:::

<a id="ch06-s4"></a>

## 第 4 节 · Shader 文件工程化

初学阶段把 GLSL 写进 JS 字符串没问题，但 Shader 代码越来越复杂后，就不适合继续这样组织。推荐的项目结构：

```text
src/shaders/
├── basic.vert      # 顶点着色器
├── basic.frag      # 片元着色器
├── uniforms.js     # 参数管理
└── material.js     # 材质创建
```

Vite 项目可以通过资源导入方式加载 GLSL 文件：

```js
import vertexShader from './shaders/basic.vert?raw';
import fragmentShader from './shaders/basic.frag?raw';

const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader
});
```

`?raw` 后缀让 Vite 把文件内容作为字符串导入，Shader 代码就能单独维护、单独调试、享受编辑器的高亮和检查。


<!-- merged-from:14-工程化 -->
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
<!-- /merged-from:14-工程化 -->

## 五、onBeforeCompile 与 Shader Chunk：扩展内置材质

自己写 `ShaderMaterial` 要从零处理光照、阴影、雾，工作量大。更多时候你只是想在 Three.js 自带材质（`MeshStandardMaterial` 等）上**加一点自定义逻辑**——比如给顶点加个波浪、在片元里叠一层扫描线。这就是 `onBeforeCompile` 的用武之地。

**Shader Chunk 是什么**：Three.js 把内置材质的 GLSL 拆成许多可复用的片段（chunk），用 `#include <name>` 拼起来。比如 `#include <common>` 放公共函数、`#include <begin_vertex>` 定义 `transformed`、`#include <worldpos_vertex>` 算世界坐标。这些 chunk 的源码在 `THREE.ShaderChunk` 里可以查到。

**onBeforeCompile 怎么用**：Three.js 在编译材质前给你一个钩子，让你在 `shader.vertexShader` / `shader.fragmentShader` 字符串上做文本替换——把某个 `#include` 换成你改写过的版本：

```js
material.onBeforeCompile = (shader) => {
  shader.uniforms.uTime = { value: 0 };              // 注入自定义 uniform
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uTime;')
    .replace('#include <begin_vertex>', `
      #include <begin_vertex>
      transformed.y += sin(position.x * 3.0 + uTime) * 0.1;  // 顶点波浪
    `);
};
```

这样既保留了标准材质的 PBR / 阴影 / 雾，又加上了你的效果。几个关键点：

| 要点 | 说明 |
| --- | --- |
| 先声明再使用 | 新 uniform 要 `#include <common>` 后补声明，还要挂到 `shader.uniforms` |
| 锚点要选对 | 用稳定的 `#include` 作为替换点，别匹配可能被改动的代码行 |
| 版本敏感 | chunk 名称和内容随 Three.js 版本变化，升级后要重新核对 `THREE.ShaderChunk` |
| 缓存键 | 多个材质用不同改写时，设置 `material.customProgramCacheKey` 避免复用错程序 |

::: warning 与 ShaderMaterial 怎么选
**改一点点**内置材质 → `onBeforeCompile`；**完全自定义**渲染逻辑、不在乎自带光照 → `ShaderMaterial`。前者省事但依赖内部实现、升级有风险；后者自由但什么都得自己写。别为了一个小波浪就从头撸 PBR。
:::

::: tip 知识关联
`onBeforeCompile` 是很多 Three.js 特效库（如自定义水面、溶解、扫描）的底层手法。理解它需要先熟悉第 3 节的坐标变换和本章的 uniform 管理。 <!-- kb-path -->
:::

## 工程清单：从 demo 到可维护模块

### GLTF 集成检查清单

给 GLTF 模型加 Shader 前，不要遍历后全部替换材质。先检查：是否有多个 Mesh / 多材质组；是否用蒙皮、Morph Targets、实例化或批处理；原材质是否含贴图、透明、AlphaTest、双面、深度写入、雾、灯光等行为；几何体是否有 UV、法线、切线及所需自定义属性；目标效果是完全替换材质，还是在原 PBR 材质上叠加。

若要保留原有 PBR 外观，完全替换为自定义 ShaderMaterial 往往丢失原材质功能，应评估 `onBeforeCompile` 扩展或节点材质。`onBeforeCompile` 是对内置 Shader 的定制入口，升级时要核对 Shader chunk 变化，并合理提供 `customProgramCacheKey()`，避免不同定制变体错误复用程序。

### 材质复用与资源生命周期

- 相同参数与渲染状态的对象可共享材质；但普通 Uniform 按材质共享，不能让共享材质上的每个 Mesh 独立写同一个 Uniform——每个设备仅需不同颜色/强度时，优先用实例属性、Uniform 分组或合理材质变体。
- 组件卸载或场景移除时，按资源所有权释放自建材质、纹理、几何体和渲染目标；不要随意 dispose 从 GLTF 缓存或其他组件共享的资源。
- 用 `renderer.info` 观察 programs、render.calls、triangles，排查材质变体与 Draw Call 增长。

### 业务状态驱动 Shader：状态归一化

业务层把设备状态映射成有限明确的视觉参数，不要让 Shader 直接理解 WebSocket 消息、Pinia Store 或业务枚举：

```js
const visualByStatus = {
  normal:  { color: "#32c982", intensity: 0.35, pulse: 0.0 },
  warning: { color: "#ffb547", intensity: 0.9,  pulse: 0.35 },
  alarm:   { color: "#ff4058", intensity: 1.6,  pulse: 1.0 }
};
function applyDeviceStatus(material, status) {
  const v = visualByStatus[status] ?? visualByStatus.normal;
  material.uniforms.uColor.value.set(v.color);
  material.uniforms.uIntensity.value = v.intensity;
  material.uniforms.uPulse.value = v.pulse;
}
```

业务层负责状态归一化，渲染层只接收稳定的视觉参数。

| 常见工程故障 | 可能原因 | 检查方向 |
| --- | --- | --- |
| GLTF 变纯色/丢贴图 | 替换材质丢失原功能 | 确认是否应扩展原材质 |
| 动画模型变形异常 | 自定义顶点代码未考虑 skinning/morph | 检查顶点输入和变换顺序 |
| 多设备颜色一起变化 | 共享材质却写同一个 Uniform | 调整材质实例或数据传递策略 |
| GPU 程序数量持续增长 | 动态拼接 shader、材质变体失控 | 检查 defines、cache key、材质创建 |
| 卸载后显存不降 | GPU 资源未释放或仍被引用 | 检查资源所有权与 dispose |
| 升级 Three.js 后失效 | 内部 chunk/API 变化 | 对照当前版本源码和官方文档验证 |

::: tip 本篇能力验收
把"设备状态材质"做成可复用模块：支持 normal / warning / alarm 三态；多个设备可独立呈现状态；时间动画不重建材质；组件销毁时只释放自己拥有的资源；能说明 GLTF 原材质功能是否被保留。通过标准：从 demo 走向可维护工程模块，并能解释方案边界。
:::


## 本章练习


按难度递进排列——先熟悉基本运算，再练综合应用。


### 练习 1（进阶）
把上面完整示例贴进一个 Vite + Three.js 项目运行，改 uColor 和 `vUv.y` 的系数看效果。


### 练习 2（综合）
做一个颜色随时间在红绿蓝之间循环变化的效果（提示：`0.5 + 0.5*sin(uTime + 相位)` 分别给 RGB 三个通道不同的相位）。

## 常见误区

- 在 ShaderMaterial 中重复声明 position / uv / 内置矩阵。
- 以为 ShaderMaterial 自动注入声明就等于光照、雾也自动启用——它们默认关闭。
- 以为顶点变形后法线会自动更新。
- 把 `transparent: true` 和片元 Alpha 当成同一个概念。
- 把 uniform.value 当成普通数字直接赋值对象类型。

## 读后自检

- 能创建并运行一个带 uTime / uColor 的完整 ShaderMaterial 示例。
- 能说出 ShaderMaterial 自动注入的范围，以及 lights/fog 默认不启用。
- 能独立写出 RawShaderMaterial 版本的完整声明。
- 知道顶点变形后法线不会自动更新，以及两种近似思路。
- 知道 Shader 文件如何用 `?raw` 导入工程化管理。
- 能说明 WebGL GLSL 与 WebGPU/TSL 的边界，写代码前会先确认 Renderer、Three.js 版本和材质路线。
- 给 GLTF 加 Shader 前能按清单检查，知道何时该扩展原材质而非整体替换；能按资源所有权正确释放。

## 下一站

- 继续学习：[噪声、SDF 与光照模型](</14-GLSL教程/07 · 噪声、SDF 与光照模型>)
- 回看地图：[GLSL 教程总览](/14-GLSL教程/)

**依据与校验**：Three.js r187 ｜ GLSL ES 1.00 / 3.00 规范要点 ｜ [Three.js ShaderMaterial 文档](https://threejs.org/docs/pages/ShaderMaterial.html) ｜ 校验 2026-12-17 ｜ 复现：按正文最小着色器在 r187 场景运行 <!-- authority -->
