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
> **一句话心智模型**：ShaderMaterial 帮你注入内置 attribute 和矩阵，RawShaderMaterial 全部自己声明；日常项目优先用 ShaderMaterial。 <!-- kb-oneliner -->
>
> **知识链路**：[UV、纹理与程序化图形](</14-GLSL教程/06 · UV、纹理与程序化图形>) → <strong>本篇 在 Three.js 中写 ShaderMaterial</strong> → [噪声、SDF 与光照模型](</14-GLSL教程/08 · 噪声、SDF 与光照模型>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [UV、纹理与程序化图形](</14-GLSL教程/06 · UV、纹理与程序化图形>)
- [材质与着色器分工](</13-原理解释/02 · 材质与着色器怎么分工>)

## 本模块地图

![ShaderMaterial 的两半：JS 配置 uniforms 与两段 GLSL，GPU 编译后逐顶点/逐片元执行](/glsl/figures/02-shader-program-structure.svg)

**图 7-0 ·** ShaderMaterial 的两半：JS 配置 uniforms 与两段 GLSL，GPU 编译后逐顶点/逐片元执行

<a id="ch21"></a>

## 第 21 章 · ShaderMaterial
终于把 GLSL 接进 Three.js 了——ShaderMaterial 是你自定义着色器的载体。
::: info 学习目标
会用 ShaderMaterial 配置顶点/片元着色器和 Uniform，理解它与内置材质的区别。
:::

### 1. 完整用法
```js
const material = new THREE.ShaderMaterial({
  uniforms: {
    uTime: { value: 0 },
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
  `,
  transparent: true
});
const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), material);
```

### 2. 与 MeshStandardMaterial 的区别
|  | MeshStandardMaterial | ShaderMaterial |
| --- | --- | --- |
| 光照 | 内置完整 PBR 光照 | 没有，除非你自己写 |
| 可控性 | 调参数 | 完全掌控每一行 |
| 内置变量 | 封装好 | 自动注入 position/uv/矩阵等 |
| 适合 | 常规真实材质 | 特殊视觉、动画、特效 |
注意：ShaderMaterial 会<strong>自动帮你声明</strong> `position`、`uv`、`projectionMatrix`、`modelViewMatrix` 等常用变量，所以你不用自己写 `attribute vec3 position;`——如果重复声明反而会报错。（这正是 RawShaderMaterial 的区别，下一章。）

::: warning 常见错误
在 ShaderMaterial 里重复声明 `position`/`uv`/内置矩阵，会报 "redefinition" 错误。要用原始写法请看第 22 章。
:::
::: tip 动手练习
把上面代码贴进一个 Vite + Three.js 项目，运行起来，改 uColor 和 `vUv.y` 的系数看效果。
:::

<a id="ch22"></a>

## 第 22 章 · RawShaderMaterial
如果你想要"纯净"的 GLSL、自己掌控每一个声明，就用 RawShaderMaterial。
::: info 学习目标
理解它与 ShaderMaterial 的区别，能独立声明 attribute/uniform 写完整着色器。
:::

### 1. 两者的核心区别
ShaderMaterial 会自动注入一堆内置声明，方便但"看不见"；RawShaderMaterial <strong>什么都不帮你加</strong>，所有 `attribute`、`uniform`、`precision` 都要你自己写。好处是完全透明、可移植到非 Three.js 环境。
```glsl
// 顶点着色器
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

::: tip 怎么选
日常项目用 <strong>ShaderMaterial</strong>（省事、内置光照变量齐全）；想彻底掌控或移植代码时用 <strong>RawShaderMaterial</strong>。初学阶段建议先用 ShaderMaterial。
:::

<a id="ch23"></a>

## 第 23 章 · Three.js Shader 动画
把 uTime 用起来，让颜色和形状随时间流动——这是所有动态特效的引擎。
::: info 学习目标
掌握时间驱动动画的套路：JS 传 uTime，Shader 里用 sin/cos 制造周期运动。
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
套路固定：JS 每帧把当前时间写进 `uTime`；Shader 里用 `sin(位置 + uTime)` 生成随位置和时间变化的波。改系数可调波长、波速、振幅。

### 2. 三类动画
- <strong>顶点动画</strong>：在 Vertex Shader 改位置（波浪、膨胀、抖动）。
- <strong>UV 动画</strong>：在 Fragment Shader 让 `uv + uTime`（纹理滚动、流动）。
- <strong>颜色动画</strong>：随时间改变颜色参数（呼吸、闪烁、渐变循环）。

::: tip 动手练习
做一个颜色随时间在红绿蓝之间循环变化的效果（提示：`0.5 + 0.5*sin(uTime + 相位)` 分别给 RGB 三个通道不同的相位）。
:::
::: tip 学习检查
1. <strong>为什么 ShaderMaterial 里不要重复声明 position？</strong> 因为它会自动注入 position/uv/矩阵等声明，重复声明会 redefinition 报错。想自己声明就用 RawShaderMaterial。
2. <strong>驱动 Shader 动画的三步是什么？</strong> JS 声明 uTime Uniform → 每帧 requestAnimationFrame 里更新 value → Shader 里用 sin/cos(uTime) 做周期变化。
:::
::: tip 知识关联
时间动画后面会一直用：第 24 章噪声流动、第 27 章流光/扫描、以及第 2/3/5/6 个项目。
:::

## 常见误区

- 在 ShaderMaterial 中重复声明 position / uv / 内置矩阵。
- 把 uniform.value 当成普通数字直接赋值对象类型。
- 以为后期处理只是换颜色，忽略 RenderTarget 中间底片。
- 在 ShaderMaterial 里重复声明 `position`/`uv`/内置矩阵，会报 "redefinition" 错误。要用原始写法请看第 22 章。

## 读后自检

- 能创建一个带 uTime / uColor 的 ShaderMaterial。
- 能解释 ShaderMaterial 与 RawShaderMaterial 的区别。
- 能说出 ShaderPass 为什么要读上一关的纹理。

## 下一站

- 继续学习：[噪声、SDF 与光照模型](</14-GLSL教程/08 · 噪声、SDF 与光照模型>)
- 回看地图：[GLSL 教程总览](/14-GLSL教程/)

**依据与校验**：Three.js r187 ｜ GLSL ES 1.00 / 3.00 规范要点 ｜ [Three.js ShaderMaterial 文档](https://threejs.org/docs/pages/ShaderMaterial.html) ｜ 校验 2026-12-17 ｜ 复现：按正文最小着色器在 r187 场景运行 <!-- authority -->
