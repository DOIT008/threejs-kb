---
type: tutorial
title: 认识 GLSL 与第一个 Shader
description: 从渲染工厂的比喻出发，理解 GLSL 的定位、程序结构与最简顶点/片元着色器。
level: 入门
template: manual
pageClass: glsl-page
aside: false
knowledgeIds:
  - glsl
  - shaderpipe
  - glsl-vertex
  - glsl-fragment
---

# 认识 GLSL 与第一个 Shader

> **这篇做出什么**：从渲染工厂的比喻出发，理解 GLSL 的定位、程序结构与最简顶点/片元着色器。
>
> **什么时候看**：刚开始系统学 GLSL，或想补齐底层直觉时 ｜ <strong>什么时候跳过</strong>：只想查某个 API 参数，请看 [API 速查手册](</06-API速查手册/API 01 · 全局约定与常量>)
> **一句话心智模型**：GLSL 是写给 GPU 的语言；Shader 是用它写的程序；Vertex Shader 决定画在哪，Fragment Shader 决定什么颜色。 <!-- kb-oneliner -->
>
> **知识链路**：[教程总览](/14-GLSL教程/index) → <strong>本篇 认识 GLSL 与第一个 Shader</strong> → [基础语法](</14-GLSL教程/02 · 基础语法：变量、运算、条件、循环与函数>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [Three.js 基础场景](</01-基础入门/03 · 第一个 3D 场景>)
- [材质与几何体](</02-核心概念/05 · 几何体与材质>)

## 本模块地图

![最小 Shader 程序结构：两个入口、一个传值通道](/glsl/figures/02-shader-program-structure.svg)

**图 1-0 ·** 最小 Shader 程序结构：两个入口、一个传值通道

<a id="ch1"></a>

## 第 1 章 · GLSL 是什么？
本章只解决一个问题：为什么我们需要 GLSL？先不写复杂代码，也不讲公式，先建立认知。

::: info 学习目标
知道 GLSL 是什么，理解它在 Three.js 渲染流程中扮演的角色，能说清 CPU、GPU、Three.js、GLSL 四者的分工。
:::

### 1. 生活化解释：把渲染想象成一家工厂
把电脑绘制一个 3D 场景，理解成一家生产画面的工厂：
- <strong>CPU</strong> 是厂长——负责组织、调度、下任务，但人手不多。
- <strong>GPU</strong> 是车间里成千上万的工人——每个人干的活很简单，但胜在人多，能同时干。
- <strong>Three.js</strong> 是生产主管——帮你组织场景、相机、材质，把绘制任务整理好交给车间。
- <strong>GLSL</strong> 是写给工人的作业指导书——告诉 GPU 每一个顶点该怎么摆放、每一个像素该是什么颜色。

![图 1-1　CPU 擅长串行调度，GPU 擅长并行计算；Shader 是运行在 GPU 上的小程序，天然面对"海量像素同时计算"。](/glsl/figures/fig-ch1-1.svg)

**图 1-1　CPU 擅长串行调度，GPU 擅长并行计算；Shader 是运行在 GPU 上的小程序，天然面对"海量像素同时计算"。**

### 2. GLSL 的全称与它和 JavaScript 的区别
GLSL 全称是 <strong>OpenGL Shading Language</strong>（OpenGL 着色语言）。它是一门<strong>专门用来编写着色器（Shader）的编程语言</strong>，语法长得有点像 C，但和 JavaScript 有本质区别：
| 对比 | JavaScript | GLSL |
| --- | --- | --- |
| 运行在 | CPU（主线程） | GPU（成百上千核心同时跑） |
| 执行方式 | 基本串行 | 高度并行，同一段代码对每个顶点/像素各跑一遍 |
| 典型用途 | 业务逻辑、交互、调度 | 计算顶点位置、计算像素颜色 |
| 数据类型 | 动态、弱类型 | 强类型，必须写清 float / int / vec3 |
| 谁调用它 | 浏览器 | WebGL / Three.js 提交给 GPU |

### 3. 一个 Shader 从编写到运行的全过程
1. 你在 JavaScript 里用字符串写好 GLSL 源码。
2. Three.js 把源码交给 WebGL，WebGL 调用 GPU 驱动<strong>编译</strong>成 GPU 能执行的程序。
3. 当渲染一个物体时，GPU 对<strong>每个顶点</strong>执行一次 Vertex Shader，算出它该出现在屏幕哪里。
4. 再对覆盖到的<strong>每个像素（片元）</strong>执行一次 Fragment Shader，算出它的颜色。
5. 所有像素颜色组合成最终画面，显示到屏幕。

### 4. 为什么普通材质不够用
用 Three.js 内置材质创建一个红色球体很简单：
```js
const geometry = new THREE.SphereGeometry(1, 32, 32);
const material  = new THREE.MeshBasicMaterial({ color: 'red' });
const sphere    = new THREE.Mesh(geometry, material);
scene.add(sphere);
```
但如果你想要这些效果，内置材质就不够用了：
- 球体表面不断<strong>流动</strong>的纹理；
- 球体边缘产生<strong>蓝色发光</strong>（边缘光 / Fresnel）；
- 球体表面扫过动态的<strong>扫描线</strong>；
- 球体随时间产生<strong>波浪形变</strong>；
- 球体内部类似<strong>能量流动</strong>的效果。
这时就要<strong>自定义 Shader</strong>——而 GLSL 就是你用来编写这些 GPU 图形程序的语言。上面这些特效，在后面的第 21–27 章和 6 个项目里，你会一个个亲手做出来。

::: tip 动手练习
用你自己的话，向一个不懂编程的朋友解释：为什么"给 100 万个像素各算一次颜色"这种活，GPU 比 CPU 合适？（提示：想想工厂工人多的那个比喻。）
:::
::: tip 学习检查
1. <strong>GLSL 和 JavaScript 最根本的区别是什么？</strong> GLSL 运行在 GPU 上、高度并行、面向顶点和像素计算；JavaScript 运行在 CPU 上、基本串行、面向业务逻辑。
2. <strong>Shader 是"一段程序"还是"一个文件"？</strong> 是一段运行在 GPU 上的小程序。通常有两类：Vertex Shader（算顶点位置）和 Fragment Shader（算像素颜色）。
:::
::: tip 知识关联
GLSL → Shader → WebGL → Three.js 是层层递进的关系：GLSL 是语言，Shader 是用它写的程序，WebGL 是运行这些程序的接口，Three.js 是帮你更方便地使用 WebGL 的框架。第 12 章会把这条链讲完整。
:::

<a id="ch2"></a>

## 第 2 章 · 认识 Shader 程序结构
万丈高楼平地起。这一章认识 GLSL 程序最基本的骨架，能读懂最简单的着色器代码。
::: info 学习目标
能读懂一段最简单的 GLSL 程序，理解 main() 入口、语句、代码块、分号和大括号的作用，掌握注释写法。
:::

### 1. 一个最简单的 GLSL 程序
先看一个 Fragment Shader 的最小例子——它把每个像素都涂成红色：
```glsl
// 精度声明：告诉 GPU 用多高的精度算浮点数
precision mediump float;

// 入口函数：GPU 对每个像素都会调用它一次
void main() {
    // 设置这个像素的最终颜色：红=1, 绿=0, 蓝=0, 不透明=1
    gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0);
}
```
别急着记，我们逐行拆开看。

### 2. main() 是什么？为什么需要入口函数
`main()` 是程序的<strong>入口函数</strong>——GPU 运行这段 Shader 时，就是从这个函数的第一行开始执行的。就像工厂的作业指导书第一页写着"从这里开始干活"。
如果没有 `main()`，GPU 就不知道该从哪里执行，编译时就会报错。每个 Shader（无论顶点还是片元）<strong>必须有且只有一个</strong> `main()`。

![图 2-1　精度声明 + 入口函数 + 代码块 + 语句，构成了最简单的 Shader 骨架。语句以分号结尾，代码块用大括号包裹。](/glsl/figures/fig-ch2-2.svg)

**图 2-1　精度声明 + 入口函数 + 代码块 + 语句，构成了最简单的 Shader 骨架。语句以分号结尾，代码块用大括号包裹。**

### 3. 语句、代码块、分号与大括号
- <strong>语句</strong>：一条完整的指令，比如给变量赋值。<strong>每条语句必须以分号 `;` 结尾</strong>——漏掉分号是最常见的编译错误。
- <strong>代码块</strong>：用一对大括号 `{ }` 包起来的一组语句，形成一个执行单元。`main()` 的函数体就是一个代码块。
- <strong>注释</strong>：单行用 `//`，多行用 `/* ... */`。注释不参与执行，是写给人看的说明。

### 4. 逐行解释
| 代码 | 含义 |
| --- | --- |
| `precision mediump float;` | 声明浮点数用中等精度。Fragment Shader 必须声明精度，否则报错。 |
| `void main()` | `void` 表示这个函数不返回值；`main` 是固定的入口名。 |
| `gl_FragColor` | GLSL 内置变量，代表当前像素的最终颜色，你给它赋值就等于决定了像素颜色。 |
| `vec4(1.0, 0.0, 0.0, 1.0)` | 一个四维向量，分别表示红、绿、蓝、透明度，取值 0.0–1.0。这里就是"不透明的红色"。 |

::: warning 常见错误
<strong>漏掉分号</strong>：`gl_FragColor = vec4(1.0)` 后面忘了 `;`，编译报 "syntax error"。
      <strong>Fragment Shader 忘记声明精度</strong>：报 "No precision specified for float"。
      <strong>整数和浮点数混用</strong>：`vec4(1, 0, 0, 1)` 在某些实现会报错，要写成 `1.0`。
:::
::: tip 动手练习
把上面例子里的 `vec4(1.0, 0.0, 0.0, 1.0)` 改成 `vec4(0.0, 0.0, 1.0, 1.0)`，猜猜画面会变成什么颜色？再试试把最后一个 `1.0` 改成 `0.5`。
:::
::: tip 学习检查
1. <strong>为什么每条语句要以分号结尾？</strong> 分号告诉编译器"这条语句结束了"，是语法要求。漏掉会导致编译错误。
2. <strong>注释会影响程序运行吗？</strong> 不会。注释只给人看，编译器会忽略它们。
:::
::: tip 知识关联
`vec4` 是"向量"的一种，第 8 章会系统讲向量；`gl_FragColor` 是 Fragment Shader 的专属内置变量，第 14 章详解两类 Shader 的分工。
:::

## 常见误区

- 把 GLSL 当成 JavaScript 写：忘记强类型与显式转换。
- 以为 Shader 是一个文件：它实际是一对运行在 GPU 上的小程序。
- 只看片元着色器，忽略顶点着色器决定位置的事实。
- <strong>漏掉分号</strong>：`gl_FragColor = vec4(1.0)` 后面忘了 `;`，编译报 "syntax error"。 <strong>Fragment Shader 忘记声明精度</strong>：报 "No precision specified for float"。 <strong>整数和浮点数混用</strong>：`vec4(1, 0, 0, 1)` 在某些实现会报错，要写成 `1.0`。

## 读后自检

- 能说清 CPU、GPU、Three.js、GLSL 四者分工。
- 能逐行解释一个最小片元着色器。
- 能说出 main()、gl_Position、gl_FragColor 各管什么。

## 下一站

- 继续学习：[基础语法](</14-GLSL教程/02 · 基础语法：变量、运算、条件、循环与函数>)
- 回看地图：[GLSL 教程总览](/14-GLSL教程/index)

**依据与校验**：Three.js r187 ｜ GLSL ES 1.00 / 3.00 规范要点 ｜ [Three.js ShaderMaterial 文档](https://threejs.org/docs/pages/ShaderMaterial.html) ｜ 校验 2026-12-17 ｜ 复现：按正文最小着色器在 r187 场景运行 <!-- authority -->
