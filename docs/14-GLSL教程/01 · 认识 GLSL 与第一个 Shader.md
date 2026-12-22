---
type: tutorial
title: 认识 GLSL 与第一个 Shader
description: 从渲染工厂的比喻出发，理解 GLSL 的定位、程序结构与最简顶点/片元着色器。
level: 入门
template: manual
pageClass: glsl-page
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
> **知识链路**：[教程总览](/14-GLSL教程/) → <strong>本篇 认识 GLSL 与第一个 Shader</strong> → [基础语法：变量、运算、条件、循环与函数](</14-GLSL教程/02 · 基础语法：变量、运算、条件、循环与函数>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [Three.js 基础场景](</01-基础入门/03 · 第一个 3D 场景>)
- [材质与几何体](</02-核心概念/05 · 几何体与材质>)

## 本模块地图

![最小 Shader 程序结构：两个入口、一个传值通道](/glsl/figures/02-shader-program-structure.jpg)

**图 1-0 ·** 最小 Shader 程序结构：两个入口、一个传值通道

<a id="ch01-s1"></a>

## 第 1 节 · GLSL 是什么？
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

![图 1-1　CPU 负责串行调度与复杂逻辑，GPU 负责海量并行计算；GLSL 的性能目标就是让 GPU 保持忙碌。](/glsl/figures/fig-cpu-gpu.jpg)

**图 1-1　CPU 负责串行调度与复杂逻辑，GPU 负责海量并行计算；GLSL 的性能目标就是让 GPU 保持忙碌。**

比喻之外，还要建立更准确的执行模型：

- <strong>CPU</strong> 负责场景组织、业务逻辑、数据准备和提交绘制任务。
- <strong>GPU</strong> 负责执行图形流水线中的大量并行计算。
- <strong>Vertex Shader</strong> 针对顶点执行计算；<strong>Fragment Shader</strong> 针对光栅化生成的片元执行计算。
- GPU 的优势不只是工人数量多，还在于它的硬件结构专门针对大规模并行数据处理设计：同一类 Shader 程序可以同时作用于大量顶点或片元，但实际执行方式由 GPU 硬件和驱动调度。
- GPU 也不只有 Shader 核心——光栅化、纹理采样、深度测试等都是专用硬件阶段，第 4 章会展开。

### 2. GLSL 的全称与它和 JavaScript 的区别
GLSL 全称是 <strong>OpenGL Shading Language</strong>（OpenGL 着色语言）。它是一门<strong>专门用来编写着色器（Shader）的编程语言</strong>，语法长得有点像 C，但和 JavaScript 有本质区别：

| 对比 | JavaScript | GLSL |
| --- | --- | --- |
| 主要职责 | 场景管理、交互、数据准备 | 图形流水线中的计算 |
| 执行环境 | 浏览器 JavaScript 引擎 | GPU 图形执行环境 |
| 数据处理 | 业务逻辑与各种数据结构 | 大量顶点、片元等图形数据 |
| 类型系统 | 动态类型 | 强类型 |
| 典型任务 | 更新设备状态、控制动画 | 顶点变形、颜色计算、纹理采样 |

注意：JavaScript 也可以通过 Web Worker 等机制做并行任务，GPU 的 Shader 执行也不是"每个核心各干各的活"——上表对比的是<strong>主要用途</strong>，不是绝对化的执行方式。作为第一印象可以接受，但不要让"串行 vs 并行"变成绝对认知。

### 3. 一个 Shader 从编写到运行的全过程
1. 你在 JavaScript 里用字符串写好 GLSL 源码。
2. Three.js 把源码交给 <strong>WebGL</strong>——WebGL 提供 JavaScript 与 GPU 图形功能交互的接口；Three.js 是建立在 WebGL 之上的 3D 引擎。
3. WebGL 实现和驱动把 Shader 源码<strong>编译、链接</strong>成 GPU 能执行程序。
4. 当渲染一个物体时，GPU 对<strong>每个顶点</strong>执行一次 Vertex Shader，算出它的裁剪空间位置。
5. <strong>光栅化</strong>阶段根据三角形覆盖情况生成<strong>片元（Fragment）</strong>；GPU 对这些片元执行 Fragment Shader，计算颜色等输出。
6. 片元经过深度测试、模板测试、混合等后续处理后，才可能影响最终屏幕像素。

::: warning 关键概念：片元 ≠ 像素
<strong>片元（Fragment）不等于最终屏幕像素（Pixel）</strong>。一个像素位置可能对应多个候选片元；片元可能因为深度或模板测试而无法写入最终帧缓冲；多重采样还会让片元和样本的关系更复杂。所以更准确的说法是：GPU 对光栅化产生的<strong>片元</strong>执行 Fragment Shader，而不是"对每个像素执行一次"。这句话是后面理解渲染管线的基础，第 4 章会完整展开。
:::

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
这时就要<strong>自定义 Shader</strong>——而 GLSL 就是你用来编写这些 GPU 图形程序的语言。上面这些特效，在第 9 章的 6 个综合项目里，你会一个个亲手做出来。

::: tip 重要补充：自定义 Shader ≠ 一切从零写
Three.js 内置材质本身就有大量能力。对于需要保留 PBR、贴图和现有光照系统、只修改局部效果的场景，还可以使用 `onBeforeCompile` 修改内置材质的 Shader。实际项目中，既可以用 ShaderMaterial 完全控制着色器，也可以在内置材质基础上修改部分逻辑——具体选择取决于你需要控制的范围（详见第 6 章）。
:::

::: tip 学习检查
1. <strong>GLSL 和 JavaScript 最根本的区别是什么？</strong> 在 Three.js 常见的 WebGL 工作流中，JavaScript 主要负责场景组织、交互、业务逻辑、数据准备和提交绘制任务；GLSL 着色器程序由 GPU 图形流水线执行，负责顶点、片元等图形数据的计算。这里比较的是主要职责与执行环境，不是对两种语言所有运行方式的绝对判断——不要把"JS 一定串行、GLSL 一定并行"当成铁律。
2. <strong>Shader 是"一段程序"还是"一个文件"？</strong> Shader 是运行在图形流水线某个可编程阶段的程序；文件只是保存源码的一种方式。在本教程的 WebGL 自定义材质主线中，重点学习 Vertex Shader（处理顶点数据并输出裁剪空间位置）和 Fragment Shader（处理光栅化生成的片元并输出颜色），但不要把 Shader 的全部种类等同于这两个阶段。
:::
::: tip 知识关联
GLSL → Shader → WebGL → Three.js 是层层递进的关系：GLSL 是语言，Shader 是用它写的程序，WebGL 是运行这些程序的接口，Three.js 是帮你更方便地使用 WebGL 的框架。第 4 章《渲染管线》会把这条链讲完整。
:::

<a id="ch01-s2"></a>

## 第 2 节 · 认识 Shader 程序结构
万丈高楼平地起。这一章认识 GLSL 程序最基本的骨架，能读懂最简单的着色器代码。
::: info 学习目标
能读懂一段最简单的 GLSL 程序，理解 main() 入口、语句、代码块、分号和大括号的作用，掌握注释写法。
:::

::: info 运行环境说明
本篇代码基于 <strong>Three.js r187</strong>（WebGLRenderer 自 r163 起只使用 WebGL 2）。示例采用 <strong>GLSL ES 1.00 风格语法</strong>——Three.js 的 ShaderMaterial 默认处理传统 GLSL 风格源码；何时需要显式启用 GLSL 3.00，本篇末尾会交代。
:::

::: warning 先划清一条技术边界
这套教程走的是 <strong>WebGL + GLSL</strong> 路线。Three.js r167 起另有 <strong>WebGPU + WGSL/TSL</strong> 路线，那是另一套渲染体系——两者概念相通，但代码不能混用。入门阶段先专心学好 WebGL/GLSL，本教程第 12 章会专门讲两者边界与迁移，不要现在就把两套语法搅在一起。
:::

### 1. 第一个 Vertex Shader：决定顶点画在哪
先看顶点着色器的最小例子——它把模型的每个顶点转换到裁剪空间：

```glsl
// Vertex Shader（GLSL ES 1.00 风格）
void main() {
    gl_Position =
        projectionMatrix *
        modelViewMatrix *
        vec4(position, 1.0);
}
```

三个概念先混个脸熟（矩阵乘法原理第 3 章再讲）：

- `position`：当前顶点的位置（模型局部空间坐标）。
- `modelViewMatrix`：模型视图矩阵，把局部坐标变换到相机空间。
- `projectionMatrix`：投影矩阵，把相机空间坐标变换到裁剪空间。

暂时不需要理解矩阵乘法的细节，只需要知道：这段代码负责把模型顶点转换到裁剪空间。**注意 `gl_Position` 得到的是裁剪空间坐标，不是最终屏幕坐标**——透视除法和视口变换还在后续阶段发生（第 4 章详解）。

::: tip 裸着色器对照：内置变量要自己声明
上面的例子用的是 **ShaderMaterial**——Three.js 会自动注入 `position`、`modelViewMatrix`、`projectionMatrix` 三行的声明，所以代码里看不到它们。如果用 **RawShaderMaterial**（裸着色器），这三行必须自己写，否则编译报 `undeclared identifier`：

```glsl
// 裸顶点着色器（RawShaderMaterial）——内置变量全部自己声明
attribute vec3 position;              // 每个顶点的局部空间坐标（ShaderMaterial 自动注入）
uniform mat4 modelViewMatrix;         // 模型视图矩阵：把局部坐标变换到相机空间
uniform mat4 projectionMatrix;        // 投影矩阵：把相机空间坐标变换到裁剪空间

void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
```

裸片元着色器同理，`precision` 声明也必须自己写（ShaderMaterial 会代劳）：

```glsl
// 裸片元着色器（RawShaderMaterial）
precision mediump float;               // 精度声明：裸着色器必须自己写

void main() {
    gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0);  // 红色
}
```

**教学建议**：先用裸着色器把"Shader 到底是什么"看清楚（三行声明一目了然），再用 ShaderMaterial 享受自动注入的便利。第 6 章《Three.js Shader 工程》会讲两者的取舍。
:::

<ShaderPlayground preset="minimal" :height="380" />

::: tip 交互演示说明
上面的 Playground 就是最小模板的可运行版——ShaderMaterial 自动注入 `position`/`modelViewMatrix`/`projectionMatrix` 的声明（代码注释里写明），你只需要写 `gl_Position` 一行。改 `gl_FragColor` 的四个数（R G B A），看画面颜色变化——这就是"Shader 决定每个片元颜色"的最直接体验。
:::

### 2. 第一个 Fragment Shader：决定像素什么颜色
再看片元着色器的最小例子——它把每个片元涂成红色：

```glsl
// Fragment Shader（GLSL ES 1.00 风格）
// 精度声明：告诉 GPU 用多高的精度算浮点数
precision mediump float;

// 入口函数：GPU 对每个片元都会调用它一次
void main() {
    // 设置这个片元的最终颜色：红=1, 绿=0, 蓝=0, 不透明=1
    gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0);
}
```

别急着记，我们逐行拆开看。

### 3. main() 是什么？为什么需要入口函数
`main()` 是程序的<strong>入口函数</strong>——GPU 运行这段 Shader 时，就是从这个函数的第一行开始执行的。就像工厂的作业指导书第一页写着"从这里开始干活"。
如果没有 `main()`，GPU 就不知道该从哪里执行，编译时就会报错。每个 Shader（无论顶点还是片元）<strong>必须有且只有一个</strong> `main()`。

![图 2-1　精度声明 + 入口函数 + 代码块 + 语句，构成了最简单的 Shader 骨架。语句以分号结尾，代码块用大括号包裹。](/glsl/figures/fig-ch2-1.svg)

**图 2-1　精度声明 + 入口函数 + 代码块 + 语句，构成了最简单的 Shader 骨架。语句以分号结尾，代码块用大括号包裹。**

### 4. 语句、代码块、分号与大括号
- <strong>语句</strong>：一条完整的指令，比如给变量赋值。<strong>每条语句必须以分号 `;` 结尾</strong>——漏掉分号是最常见的编译错误。
- <strong>代码块</strong>：用一对大括号 `{ }` 包起来的一组语句，形成一个执行单元。`main()` 的函数体就是一个代码块。
- <strong>注释</strong>：单行用 `//`，多行用 `/* ... */`。注释不参与执行，是写给人看的说明。

### 5. 逐行解释
| 代码 | 含义 |
| --- | --- |
| `precision mediump float;` | 声明浮点数默认精度。GLSL ES 的片元着色器没有默认浮点精度，需要明确指定，否则可能编译失败。 |
| `void main()` | `void` 表示这个函数不返回值；`main` 是固定的入口名。 |
| `gl_FragColor` | GLSL ES 1.00 的内置片元颜色输出变量。注意：GLSL ES 3.00 已移除它，需要自定义输出变量（见下表）。 |
| `vec4(1.0, 0.0, 0.0, 1.0)` | 一个四维向量，分别表示红、绿、蓝、透明度，取值 0.0–1.0。这里就是"不透明的红色"。 |

::: tip 关于精度声明的适用条件
GLSL ES 的片元着色器需要明确浮点数的默认精度，否则可能编译失败。但在 Three.js 中，`ShaderMaterial` 会提供相关前置代码（包括精度声明），所以实际写 Three.js Shader 时不是每条都必须手动写这一行——本篇为了理解 GLSL 本身，仍然显式写出。第 2 章会系统讲精度限定符。
:::

### 6. 两个内置变量的职责（分属不同阶段）
| 变量 | 所属阶段 | 作用 |
| --- | --- | --- |
| `gl_Position` | Vertex Shader | 输出顶点的<strong>裁剪空间</strong>位置（齐次坐标），不是屏幕坐标 |
| `gl_FragColor` | GLSL ES 1.00 Fragment Shader | 输出片元颜色 |
| `fragColor`（自定义） | GLSL ES 3.00 Fragment Shader | 用户声明的片元颜色输出变量：`out vec4 fragColor;` |

### 7. GLSL ES 1.00 与 3.00：只认接口差异，不展开语法
在当前 WebGL 2 的 Three.js 学习中，我们主要接触 Vertex Shader 和 Fragment Shader——它们分别参与顶点处理和片元处理，是自定义实时图形效果的基础。Shader 并非只有这两类，但入门阶段先掌握这两种即可。

两者的片元输出写法不同（GLSL ES 3.00 用显式输出变量）：

```glsl
// GLSL ES 3.00 风格（Three.js 中需设置 glslVersion: THREE.GLSL3）
precision mediump float;

out vec4 fragColor;

void main() {
    fragColor = vec4(1.0, 0.0, 0.0, 1.0);
}
```

本篇先只教 GLSL ES 1.00 风格，但代码旁已标注版本；第 8 章会系统讲 GLSL 3.00 与 `glslVersion` 配置。

::: warning 常见错误
<strong>漏掉分号</strong>：`gl_FragColor = vec4(1.0)` 后面忘了 `;`，编译报 "syntax error"。
<strong>整数和浮点数混用</strong>：`vec4(1, 0, 0, 1)` 在某些实现会报错，要写成 `1.0`。
:::

### 8. 三个动手实验
- <strong>实验 A：修改片元颜色</strong>——把红色改成蓝色、绿色和黄色，观察结果。
- <strong>实验 B：修改顶点位置</strong>——在 Vertex Shader 里给 `position` 加一个偏移（如 `vec4(position.x + 0.5, position.y, position.z, 1.0)`），观察物体位置/形状的变化。
- <strong>实验 C：比较两个 Shader</strong>——分别只改 Vertex Shader 和只改 Fragment Shader，理解它们各自影响画面的哪个方面：顶点位置 vs 片元颜色。

这三个实验会让你第一次建立"顶点位置"和"片元颜色"之间的直观联系。

### 9. 从视觉目标判断先改哪一个 Shader

第一次做效果时，不要先问"我要用哪个 GLSL 函数"，先问"画面中究竟要发生什么变化"。

| 视觉目标 | 优先考虑 | 判断依据 |
| --- | --- | --- |
| 物体整体或局部鼓起、波浪起伏、顶点摆动 | Vertex Shader | 需要改变顶点最终位置 |
| 表面渐变、扫描线、流光颜色、边缘发光 | Fragment Shader | 几何位置不变，主要改变片元颜色 |
| 形状变化，同时颜色跟着位置或高度变化 | Vertex + Fragment | 顶点阶段产生/传递数据，片元阶段据此着色 |
| 只想改变设备运行状态、动画速度或颜色参数 | JavaScript + Uniform | 业务状态由 JS 管理，Shader 负责把参数表现出来 |

这只是第一步判断，不是绝对规则。例如，几何体轮廓变化可能需要增加细分；屏幕空间效果可能需要后期处理；透明效果还会受到深度测试和混合状态影响。

::: tip 学习检查
1. <strong>为什么每条语句要以分号结尾？</strong> 分号告诉编译器"这条语句结束了"，是语法要求。漏掉会导致编译错误。
2. <strong>注释会影响程序运行吗？</strong> 不会。注释只给人看，编译器会忽略它们。
3. <strong>`gl_Position` 和 `gl_FragColor` 分别属于哪个阶段、输出什么？</strong> 前者是 Vertex Shader 的裁剪空间位置输出，后者是 GLSL ES 1.00 Fragment Shader 的颜色输出。
:::

::: tip 第一次真正动手：让一个球体"呼吸"
目标不是背出代码，而是把一个视觉目标拆成可验证的步骤：
1. 先只用 `MeshBasicMaterial` 创建一个球体，确认场景、相机和模型正常。
2. 使用 `ShaderMaterial` 输出固定颜色，确认自定义材质正常。
3. 在 Vertex Shader 中沿法线方向增加一个很小的偏移，让球体随时间轻微膨胀、收缩——这是"几何鼓起"。
4. 再在 Fragment Shader 中让颜色亮度随时间变化——这是"表面明暗"。
5. 分别关闭顶点偏移和颜色变化，观察两者对画面的不同影响。

完成标准不是背出代码，而是能解释：哪一部分改变了几何形状，哪一部分只改变了表面颜色。这一步建立的能力，后面所有效果都复用。
:::
::: tip 知识关联
`vec4` 是"向量"的一种，第 3 章《向量与矩阵》会系统讲向量；两类 Shader 的分工由第 4 章《渲染管线》详解。
:::


## 本章练习


按难度递进排列——先熟悉基本运算，再练综合应用。


### 练习 1（综合）
用你自己的话，向一个不懂编程的朋友解释：为什么"给 100 万个像素各算一次颜色"这种活，GPU 比 CPU 合适？（提示：想想工厂工人多的那个比喻。）

## 常见误区

- 把 GLSL 当成 JavaScript 写：忘记强类型与显式转换。
- 以为 Shader 是一个文件：它实际是运行在 GPU 某个可编程阶段上的小程序；WebGL 里我们最常写的是顶点与片元这一对。
- 只看片元着色器，忽略顶点着色器决定位置的事实。

## 读后自检

- 能说清 CPU、GPU、Three.js、GLSL 四者分工。
- 能逐行解释一个最小片元着色器。
- 能分别说出 `gl_Position`（Vertex Shader，裁剪空间位置）和 `gl_FragColor`（GLSL ES 1.00 Fragment Shader，片元颜色）各管什么。
- 能说出片元与最终屏幕像素的区别。
- 面对"形状变化、颜色变化、业务参数变化"三类需求，能初步判断应从 Vertex Shader、Fragment Shader 还是 JavaScript/Uniform 入手。
- 能说明为什么一个完整效果有时需要 Vertex 与 Fragment 两个阶段配合，而不是把所有逻辑都塞进片元着色器。

## 下一站

- 继续学习：[基础语法：变量、运算、条件、循环与函数](</14-GLSL教程/02 · 基础语法：变量、运算、条件、循环与函数>)
- 回看地图：[GLSL 教程总览](/14-GLSL教程/)

**依据与校验**：Three.js r187 ｜ GLSL ES 1.00 / 3.00 规范要点 ｜ [Three.js ShaderMaterial 文档](https://threejs.org/docs/pages/ShaderMaterial.html) ｜ 校验 2026-12-17 ｜ 复现：按正文最小着色器在 r187 场景运行 <!-- authority -->
