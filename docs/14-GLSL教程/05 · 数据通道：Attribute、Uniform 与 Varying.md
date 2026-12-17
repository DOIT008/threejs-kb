---
type: tutorial
title: 数据通道：Attribute、Uniform 与 Varying
description: 搞清楚数据怎么从 JavaScript 进入 Shader，又怎么从顶点传到片元，这是读懂任何 Shader 的钥匙。
level: 入门
template: manual
pageClass: glsl-page
aside: false
knowledgeIds:
  - glsl
  - uniform
  - attribute
  - varying
---

# 数据通道：Attribute、Uniform 与 Varying

> **这篇做出什么**：搞清楚数据怎么从 JavaScript 进入 Shader，又怎么从顶点传到片元，这是读懂任何 Shader 的钥匙。
>
> **什么时候看**：刚开始系统学 GLSL，或想补齐底层直觉时 ｜ <strong>什么时候跳过</strong>：只想查某个 API 参数，请看 [API 速查手册](</06-API速查手册/API 01 · 全局约定与常量>)
> **一句话心智模型**：Attribute 每个顶点一份，Uniform 一次绘制共享，Varying 由顶点写出并在三角形内部插值后给片元读入。 <!-- kb-oneliner -->
>
> **知识链路**：[渲染管线：从顶点到像素](</14-GLSL教程/04 · 渲染管线：从顶点到像素>) → <strong>本篇 数据通道：Attribute、Uniform 与 Varying</strong> → [UV、纹理与程序化图形](</14-GLSL教程/06 · UV、纹理与程序化图形>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [渲染管线](</14-GLSL教程/04 · 渲染管线：从顶点到像素>)

## 本模块地图

![三种数据通道的生命周期：每顶点、全局共享、插值传递](/glsl/figures/08-three-channels-advanced.svg)

**图 5-0 ·** 三种数据通道的生命周期：每顶点、全局共享、插值传递

<a id="ch15"></a>

## 第 15 章 · Attribute
Attribute 是每个顶点各自不同的数据，从几何体传入 Vertex Shader。
::: info 学习目标
理解顶点属性的概念，认识 position / normal / uv，会定义自定义顶点属性。
:::

### 1. 什么是 Attribute
Attribute（顶点属性）是<strong>绑定在每个顶点上的数据</strong>——每个顶点都有一份，彼此不同。Three.js 的几何体自带三个常用属性：
- `position`：顶点位置
- `normal`：顶点法线（光照用）
- `uv`：纹理坐标（第 18 章）
在 ShaderMaterial 里，这些属性由 Three.js 自动声明，你直接使用即可；在 RawShaderMaterial 里需要自己声明（第 22 章）。

### 2. 三种数据通道对比（核心插图）
![图 15-1　Attribute 只在 Vertex Shader 可读；Uniform 两个 Shader 都能读；Varying 负责从 Vertex 传到 Fragment。记住这张图，数据传递就再也不会乱。](/glsl/figures/fig-ch15-7.svg)

**图 15-1　Attribute 只在 Vertex Shader 可读；Uniform 两个 Shader 都能读；Varying 负责从 Vertex 传到 Fragment。记住这张图，数据传递就再也不会乱。**

### 3. 自定义顶点属性
```glsl
attribute float aHeight;
void main() {
    vec3 p = position + vec3(0.0, aHeight, 0.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
```
::: tip 动手练习
思考：如果想让球体的每个顶点有随机的高低起伏，这个"随机高度"该用 Attribute、Uniform 还是 Varying？（答案见下一章对比。）
:::

<a id="ch16"></a>

## 第 16 章 · Uniform
Uniform 是从 JavaScript 传进 Shader 的"全局开关"，一次设置，全体顶点/像素共享。
::: info 学习目标
掌握 Uniform 的声明与 JS 端传值，特别是时间 uTime 驱动动画。
:::

### 1. 什么是 Uniform
Uniform 是<strong>一次绘制调用中保持恒定、所有顶点和片元共享</strong>的数据。它适合传递时间、颜色、矩阵、鼠标位置这类"整体参数"。和 Attribute 的关键区别：<strong>Attribute 每顶点不同，Uniform 全体相同</strong>（回看图 15-1）。

### 2. 两端写法
```glsl
uniform float uTime;
uniform vec3  uColor;
uniform mat4  uProjectionMatrix;
```
```js
const uniforms = {
  uTime:  { value: 0 },
  uColor: { value: new THREE.Color('#3399ff') }
};
const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader });

// 每帧更新时间
function animate(t) {
  uniforms.uTime.value = t * 0.001;
  renderer.render(scene, camera);
}
```
Shader 里 `uniform float uTime;` 声明，JS 里 `uniforms.uTime.value` 赋值，每帧更新 `value` 就能驱动动画。命名习惯加 `u` 前缀，一眼认出是 Uniform。

::: warning 常见错误
在 Shader 里声明了 Uniform 但 JS 端没传值，或名字拼错，Uniform 会是默认值，动画"不动"。检查两端名字是否完全一致。
:::
::: tip 动手练习
传一个 `uColor` 进去，在 Fragment Shader 里用它替换固定颜色，然后用 JS 做个按钮切换颜色。
:::

<a id="ch17"></a>

## 第 17 章 · Varying
Varying 是 Vertex Shader 传给 Fragment Shader 的桥梁，中间会做插值。
::: info 学习目标
理解 Varying 的"顶点写出、片元读入、中间插值"机制，会用 UV 生成渐变。
:::

### 1. 什么是 Varying 与插值
Vertex Shader 在每个顶点上写 Varying 值，Fragment Shader 在每个片元上读它。<strong>关键在于：两个顶点之间的片元，读到的是这两个顶点值的插值（平滑过渡）</strong>。这正是渐变、纹理映射能工作的原因。
![图 17-1　Varying 的插值机制：Vertex 只写了两个端点的颜色，GPU 自动在中间片元插值，形成连续渐变。](/glsl/figures/fig-ch17-8.svg)

**图 17-1　Varying 的插值机制：Vertex 只写了两个端点的颜色，GPU 自动在中间片元插值，形成连续渐变。**

### 2. 两端写法
```glsl
varying vec2 vUv;
void main() {
    vUv = uv;  // 把顶点 uv 传给片元
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
```
```glsl
varying vec2 vUv;
void main() {
    gl_FragColor = vec4(vUv.x, vUv.y, 0.5, 1.0);
}
```
注意两端都要声明<strong>同名同类型</strong>的 `varying vec2 vUv;`。习惯用 `v` 前缀表示 Varying。

::: warning 常见错误
两端 Varying 名字或类型不一致会导致链接失败或画面异常；Vertex 里没给它赋值，片元读到的就是未定义值。
:::
::: tip 动手练习
用 Varying 传顶点法线到片元，配合第 9 章的点积做一个简单的明暗渐变。
:::
::: tip 知识关联
三通道对比到此完整：Attribute（每顶点、Vertex 读）、Uniform（全局、两端读）、Varying（Vertex→Fragment 插值）。这是读懂任何 Shader 的钥匙。
:::

## 常见误区

- Shader 与 JS 端 uniform 名字拼写不一致，动画不动。
- Varying 两端类型不一致导致链接失败。
- Vertex 里没给 varying 赋值却期望 Fragment 读到正常值。
- 在 Shader 里声明了 Uniform 但 JS 端没传值，或名字拼错，Uniform 会是默认值，动画"不动"。检查两端名字是否完全一致。
- 两端 Varying 名字或类型不一致会导致链接失败或画面异常；Vertex 里没给它赋值，片元读到的就是未定义值。

## 读后自检

- 能说出三种通道的运行次数与可读位置。
- 能用 uTime 驱动一个简单动画。
- 能用 varying 把 UV 从顶点传给片元。

## 下一站

- 继续学习：[UV、纹理与程序化图形](</14-GLSL教程/06 · UV、纹理与程序化图形>)
- 回看地图：[GLSL 教程总览](/14-GLSL教程/index)

**依据与校验**：Three.js r187 ｜ GLSL ES 1.00 / 3.00 规范要点 ｜ [Three.js ShaderMaterial 文档](https://threejs.org/docs/pages/ShaderMaterial.html) ｜ 校验 2026-12-17 ｜ 复现：按正文最小着色器在 r187 场景运行 <!-- authority -->
