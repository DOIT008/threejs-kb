---
type: tutorial
title: 调试、性能与 GLSL 3.00
description: 从“能写”到“能修、能跑得快”：编译错误、变量可视化、性能开销与 GLSL ES 3.00 的选用边界。
level: 进阶
template: manual
pageClass: glsl-page
aside: false
knowledgeIds:
  - glsl
  - glsl-debug
  - perf
---

# 调试、性能与 GLSL 3.00

> **这篇做出什么**：从“能写”到“能修、能跑得快”：编译错误、变量可视化、性能开销与 GLSL ES 3.00 的选用边界。
>
> **什么时候看**：已能写基础 Shader，想做复杂效果与工程落地时 ｜ <strong>什么时候跳过</strong>：只想查某个 API 参数，请看 [API 速查手册](</06-API速查手册/API 01 · 全局约定与常量>)
> **一句话心智模型**：Shader 调试第一招是把可疑量输出成颜色；性能优化先减少分支、采样和 overdraw，再考虑语言版本升级。 <!-- kb-oneliner -->
>
> **知识链路**：[噪声、SDF 与光照模型](</14-GLSL教程/08 · 噪声、SDF 与光照模型>) → <strong>本篇 调试、性能与 GLSL 3.00</strong> → [六个综合项目](</14-GLSL教程/10 · 六个综合项目>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [噪声、SDF 与光照模型](</14-GLSL教程/08 · 噪声、SDF 与光照模型>)

## 本模块地图

![Shader 调试闭环：读日志、最小复现、可视化变量、逐段恢复](/glsl/figures/14-debug-loop.svg)

**图 9-0 ·** Shader 调试闭环：读日志、最小复现、可视化变量、逐段恢复

<a id="ch28"></a>

## 第 28 章 · Shader 调试
Shader 看不到 console.log，调试有它独特的方法。这一章帮你快速定位问题。
::: info 学习目标
会读编译错误，能排查类型错误、Uniform 不生效、坐标空间错误与颜色异常。
:::

### 1. 编译错误怎么看
Shader 编译失败时，Three.js 会在浏览器控制台打印 `THREE.WebGLProgram: Shader Error`，通常带行号。定位方法：
- 看报错行号和提示（如 `'x' : undeclared identifier` = 变量没声明）。
- 检查分号、括号、精度声明、类型匹配。
- 把出错变量临时输出成颜色（如 `gl_FragColor = vec4(vUv, 0, 1)`），可视化它到底是多少。

### 2. 常见问题速查
| 现象 | 可能原因 |
| --- | --- |
| 物体全黑/消失 | gl_Position 没赋值；矩阵顺序错了；面被剔除 |
| Uniform 一直是默认值 | JS 端名字拼错或没传 value |
| 颜色不对 | 坐标空间用错；值域不是 0–1；忘了归一化 |
| 画面闪烁/噪点 | Hash 用了非确定输入；精度不足 |
::: tip 调试技巧
"把想看的量输出成颜色"是 Shader 调试第一招：想看 UV 就输出 `vec4(vUv,0,1)`，想看法线就输出 `vec4(normal*0.5+0.5,1)`（加 0.5 映射到 0–1）。
:::

<a id="ch29"></a>

## 第 29 章 · Shader 性能优化
Shader 对每一像素都运行，一点点浪费会被放大 millions 倍。
::: info 学习目标
理解主要性能开销来源：分支、纹理采样、精度、overdraw、移动设备兼容性。
:::

### 优化要点
- <strong>减少分支</strong>：能用 `step`/`mix` 就不用 `if`（第 11 章）。
- <strong>控制循环</strong>：固定且尽量小的次数，避免嵌套。
- <strong>纹理采样昂贵</strong>：减少采样次数，能算出来的就别采样。
- <strong>精度够用就好</strong>：移动端用 `mediump` 而非 `highp`。
- <strong>减少 Varying 数量</strong>：每个插值都有成本。
- <strong>注意 Overdraw</strong>：半透明物体叠越多层，像素被重复绘制越多。
- <strong>移动端兼容</strong>：避免过高复杂度、注意最大纹理尺寸和循环上限。
::: tip 动手练习
把一段含 `if` 的颜色判断改写成 `step` 或 `mix` 实现，对比效果是否一致。
:::

<a id="ch30"></a>

## 第 30 章 · GLSL ES 3.00
当 WebGL2 可用时，现代语法更清晰、能力更强。这一章补齐两套语法的差异。
::: info 学习目标
掌握 1.00 → 3.00 的关键变化，能在 Three.js 里配置 GLSL3。
:::

### 1. 关键差异对照
| 项目 | GLSL ES 1.00 | GLSL ES 3.00 |
| --- | --- | --- |
| 版本声明 | 无（默认） | `#version 300 es`（必须第一行） |
| 顶点输入 | `attribute` | `in` |
| 顶点输出 | `varying` | `out` |
| 片元输入 | `varying` | `in` |
| 片元输出 | `gl_FragColor` | 自定义 `out vec4 fragColor;` |
| 纹理采样 | `texture2D()` | `texture()` |
```glsl
#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
void main() {
    fragColor = vec4(vUv, 0.0, 1.0);
}
```

### 2. 在 Three.js 中启用
```js
const material = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  // vertexShader / fragmentShader 用 3.00 语法写
});
```
::: tip 选用建议
入门和大多数项目用 GLSL ES 1.00 就够（兼容 WebGL1，教程主线）。需要 WebGL2 特性（如整数纹理、更灵活的语法）时再切 3.00。两者概念相通，切换只是语法差异。
:::
::: tip 学习检查
1. <strong>Shader 调试第一招是什么？</strong> 把想观察的变量输出成颜色（如 vec4(vUv,0,1)），用可视化代替看不见的数值。
2. <strong>GLSL ES 3.00 里 gl_FragColor 被什么取代？</strong> 自己声明的 out vec4 变量，如 out vec4 fragColor;
:::
::: tip 知识关联
恭喜走完 30 章理论。接下来第十阶段的 6 个项目，会把分散的知识串成完整作品——那才是真正"能用"的证据。
:::

## 常见误区

- 只看“画面黑了”却不看浏览器控制台的编译日志。
- 为了新语法盲目切 GLSL 3.00，牺牲 WebGL1 兼容性。
- 把性能优化等同于减少代码行数。

## 读后自检

- 能把 UV、法线、距离值输出成颜色检查。
- 能列出至少三类 Shader 性能开销。
- 能说出 GLSL ES 1.00 与 3.00 的主要差异。

## 下一站

- 继续学习：[六个综合项目](</14-GLSL教程/10 · 六个综合项目>)
- 回看地图：[GLSL 教程总览](/14-GLSL教程/index)

**依据与校验**：Three.js r187 ｜ GLSL ES 1.00 / 3.00 规范要点 ｜ [Three.js ShaderMaterial 文档](https://threejs.org/docs/pages/ShaderMaterial.html) ｜ 校验 2026-12-17 ｜ 复现：按正文最小着色器在 r187 场景运行 <!-- authority -->
