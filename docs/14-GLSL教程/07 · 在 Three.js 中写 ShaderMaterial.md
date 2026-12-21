---
type: tutorial
title: 在 Three.js 中写 ShaderMaterial
description: 把 GLSL 装进 Three.js 材质，理解 ShaderMaterial 与 RawShaderMaterial 的边界，并用 uTime 驱动动画。
level: 进阶
template: manual
pageClass: glsl-page
aside: false
knowledgeIds:
  - glsl
  - shader
  - postfx
---

# 在 Three.js 中写 ShaderMaterial

> **这篇做出什么**：把 GLSL 装进 Three.js 材质，理解 ShaderMaterial 与 RawShaderMaterial 的边界，并用 uTime 驱动动画。
>
> **什么时候看**：已能写基础 Shader，想做复杂效果与工程落地时 ｜ <strong>什么时候跳过</strong>：只想查某个 API 参数，请看 [API 速查手册](</06-API速查手册/API 01 · 全局约定与常量>)
> **一句话心智模型**：ShaderMaterial 帮你注入内置 attribute 和矩阵声明，但光照、雾等默认不启用；RawShaderMaterial 全部自己声明；日常项目优先用 ShaderMaterial。 <!-- kb-oneliner -->
>
> **知识链路**：[UV、纹理与程序化图形](</14-GLSL教程/06 · UV、纹理与程序化图形>) → <strong>本篇 在 Three.js 中写 ShaderMaterial</strong> → [噪声、SDF 与光照模型](</14-GLSL教程/08 · 噪声、SDF 与光照模型>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [UV、纹理与程序化图形](</14-GLSL教程/06 · UV、纹理与程序化图形>)
- [材质与着色器分工](</13-原理解释/02 · 材质与着色器怎么分工>)

## 本模块地图

![ShaderMaterial 的两半：JS 配置 uniforms 与两段 GLSL，GPU 编译后逐顶点/逐片元执行](/glsl/figures/02-shader-program-structure.jpg)

**图 7-0 ·** ShaderMaterial 的两半：JS 配置 uniforms 与两段 GLSL，GPU 编译后逐顶点/逐片元执行

<a id="ch07-s1"></a>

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

::: tip 动手练习
把上面完整示例贴进一个 Vite + Three.js 项目运行，改 uColor 和 `vUv.y` 的系数看效果。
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

<a id="ch07-s2"></a>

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

<a id="ch07-s3"></a>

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

::: tip 动手练习
做一个颜色随时间在红绿蓝之间循环变化的效果（提示：`0.5 + 0.5*sin(uTime + 相位)` 分别给 RGB 三个通道不同的相位）。
:::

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
时间动画后面会一直用：第 8 章噪声流动、第 10 章六个综合项目。
:::

<a id="ch07-s4"></a>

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

## 下一站

- 继续学习：[噪声、SDF 与光照模型](</14-GLSL教程/08 · 噪声、SDF 与光照模型>)
- 回看地图：[GLSL 教程总览](/14-GLSL教程/)

**依据与校验**：Three.js r187 ｜ GLSL ES 1.00 / 3.00 规范要点 ｜ [Three.js ShaderMaterial 文档](https://threejs.org/docs/pages/ShaderMaterial.html) ｜ 校验 2026-12-17 ｜ 复现：按正文最小着色器在 r187 场景运行 <!-- authority -->
