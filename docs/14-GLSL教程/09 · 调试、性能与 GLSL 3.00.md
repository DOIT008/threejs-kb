---
type: tutorial
title: 调试、性能与 GLSL 3.00
description: 从"能写"到"能修、能跑得快"：编译错误、变量可视化、性能开销与 GLSL ES 3.00 的选用边界。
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

> **这篇做出什么**：从"能写"到"能修、能跑得快"：编译错误、变量可视化、性能开销与 GLSL ES 3.00 的选用边界。
>
> **什么时候看**：已能写基础 Shader，想做复杂效果与工程落地时 ｜ <strong>什么时候跳过</strong>：只想查某个 API 参数，请看 [API 速查手册](</06-API速查手册/API 01 · 全局约定与常量>)
> **一句话心智模型**：Shader 调试第一招是把可疑量输出成颜色；性能优化先测量、定位瓶颈，再决定怎么改——不要凭感觉优化。 <!-- kb-oneliner -->
>
> **知识链路**：[噪声、SDF 与光照模型](</14-GLSL教程/08 · 噪声、SDF 与光照模型>) → <strong>本篇 调试、性能与 GLSL 3.00</strong> → [六个综合项目](</14-GLSL教程/10 · 六个综合项目>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [噪声、SDF 与光照模型](</14-GLSL教程/08 · 噪声、SDF 与光照模型>)

## 本模块地图

![Shader 调试闭环：读日志、最小复现、可视化变量、逐段恢复](/glsl/figures/14-debug-loop.jpg)

**图 9-0 ·** Shader 调试闭环：读日志、最小复现、可视化变量、逐段恢复

<a id="ch09-s1"></a>

## 第 1 节 · Shader 调试

Shader 看不到 console.log，调试有它独特的方法。这一章帮你建立系统的排错能力。
::: info 学习目标
区分编译、链接与逻辑三类错误，会用可视化调试表逐个检查中间结果。
:::

### 1. 三类错误：先分清是哪种错

- **编译错误**：语法错误、变量未声明、类型不匹配。Shader 根本无法运行。
- **链接错误**：Vertex Shader 和 Fragment Shader 的接口不匹配，例如 Varying 类型或名称不一致（第 5 章）。
- **运行时逻辑错误**：Shader 编译成功，但画面全黑、位置异常、Uniform 不生效。

Shader 编译失败时，Three.js 会在浏览器控制台打印 `THREE.WebGLProgram: Shader Error`，通常带行号。看报错行号和提示（如 `'x' : undeclared identifier` = 变量没声明），检查分号、括号、精度声明、类型匹配。

::: warning 关键区别
**Shader 编译成功，不代表 Shader 逻辑正确。** 法线方向错了、坐标空间混用了，通常不会产生任何编译错误——这类问题只能靠可视化调试发现。
:::

### 2. 可视化调试表：把变量输出成颜色

"把想看的量输出成颜色"是 Shader 调试第一招，系统化成表：

| 想检查的内容 | 可视化方式 | 能发现什么 |
|---|---|---|
| UV | `vec4(vUv, 0, 1)` | UV 是否正确传递 |
| 法线 | `normal * 0.5 + 0.5` | 法线方向是否正确 |
| 顶点位置 | 映射位置到颜色 | 坐标空间错误 |
| 深度 | 深度值映射灰度 | 深度异常 |
| SDF | 距离值映射灰度 | 距离函数是否正确 |
| 噪声 | 噪声值映射灰度 | 噪声分布是否合理 |
| 光照 | 漫反射值映射灰度 | 光照方向是否正确 |

::: warning 注意映射区间
位置和距离值通常不在 0～1 范围内，需要先设计合适的映射区间（如 `* 0.5 + 0.5`），不能直接输出后就认为显示结果代表真实数值。
:::

### 3. 可视化调试实战：把 UV 和法线输出成颜色

一个完整的调试示例——用 Uniform 切换"看什么"，把调试表里的方法落成可运行代码：

**Vertex Shader：**

```glsl
uniform float uDebugMode; // 0=UV 视图, 1=法线视图, 2=位置视图
varying vec3 vDebugColor;

void main() {
    vUv = uv;

    if (uDebugMode < 0.5) {
        // UV 视图：x→红, y→绿，蓝色通道固定 0.5 便于区分
        vDebugColor = vec4(vUv, 0.5, 1.0);
    } else if (uDebugMode < 1.5) {
        // 法线视图：-1～1 映射到 0～1
        vDebugColor = vec4(normal * 0.5 + 0.5, 1.0);
    } else {
        // 位置视图：把局部坐标 x/y 映射到颜色，检查顶点分布
        vDebugColor = vec4(position.xy * 0.5 + 0.5, 0.5, 1.0);
    }

    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
```

**Fragment Shader：**

```glsl
precision mediump float;
varying vec3 vDebugColor;

void main() {
    gl_FragColor = vec4(vDebugColor, 1.0);
}
```

**JavaScript 切换调试模式：**

```js
const material = new THREE.ShaderMaterial({
    uniforms: { uDebugMode: { value: 0 } }, // 初始看 UV
    vertexShader,
    fragmentShader
});

// 调试时按 1/2/3 切换视图
addEventListener('keydown', (e) => {
    if (e.key === '1') material.uniforms.uDebugMode.value = 0; // UV
    if (e.key === '2') material.uniforms.uDebugMode.value = 1; // 法线
    if (e.key === '3') material.uniforms.uDebugMode.value = 2; // 位置
});
```

**怎么读画面**：UV 视图应该看到从黑到红的水平渐变 + 从黑到绿的垂直渐变；如果渐变方向不对，说明 UV 传递链路有问题。法线视图应该看到平滑过渡的色块，色块突变说明法线方向异常。位置视图能看到顶点在模型空间里的分布。

::: tip 动手练习
在这个调试 Shader 里故意制造两个错误：① Fragment Shader 里把 `vUv` 写进 `vDebugColor` 但 Vertex 里没赋值；② UV 视图里把 `vUv` 换成 `position`。观察控制台报什么错、画面变成什么样——把"错误现象"和"错误原因"对应起来。
:::

### 3. Shader 调试闭环：六步流程

1. **检查浏览器控制台**：找到编译错误、链接错误和 WebGL 警告。
2. **缩小问题范围**：暂时移除复杂逻辑，保留最小可运行 Shader。
3. **逐个可视化变量**：UV、法线、位置、距离、噪声逐个检查。
4. **检查数据来源**：确认 Attribute、Uniform、Varying 的值是否正确。
5. **逐段恢复代码**：每次只恢复一部分，确定问题出现的位置。
6. **验证最终结果**：检查不同相机角度、缩放、设备和分辨率下的表现。

这个流程比单纯记住几条报错信息更有价值。

<a id="ch09-s2"></a>

## 第 2 节 · Shader 性能优化

Shader 对每一像素都运行，一点点浪费会被放大数百万倍。但优化要先测量、再定位、后修改。
::: info 学习目标
理解主要性能开销来源与测量工具，修正"绝对化"的优化口诀。
:::

### 1. 分支优化：step/mix 不是万能替代

GPU 确实存在分支发散成本：同一批一起算的线程走的路不同，GPU 就得把多条路都走一遍再挑结果。但这不代表 `if` 一定比 `step` 或 `mix` 慢——`mix` 的两个输入表达式可能都得算，而某些条件分支反而可以跳过大量工作。

正确的心法：

- 避免大量线程执行不同路径的复杂分支。
- 对简单数值选择，可以尝试 `step`、`mix`。
- 对计算量很大的分支，不要盲目消除。
- 最终以实际 GPU 性能测试为准。

### 2. 精度：mediump 不是越低越好

| 场景 | 建议 |
|---|---|
| 简单颜色计算 | 可以尝试 mediump |
| UV 计算 | 视纹理尺寸和精度需求决定 |
| 大范围世界坐标 | 通常需要更高精度 |
| 深度相关计算 | 必须验证精度 |
| 高频噪声 | 需要检查数值稳定性 |
| 法线和光照 | 根据误差表现选择 |

精度降低可能导致精度损失、抖动、条纹和计算结果不稳定。对比实验：分别用 `mediump` 和 `highp` 计算高频噪声，观察移动端和桌面端的差异。

### 3. 纹理采样：成本来源不止一次函数调用

一次纹理采样的开销可能来自好几处：读纹理数据、缓存有没有命中（命中就快得很）、纹理本身多大、过滤方式、要不要用 Mipmap、相邻片元的采样地址是不是挨在一起（挨着读缓存才容易命中）。

所以别迷信"采样一定比计算慢"——简单的一次采样可能比一堆三角函数还便宜，得实测说话。

### 4. Overdraw 与像素填充率

大量半透明粒子叠在一起时，同一个屏幕区域可能被重复绘制很多次，每次都要执行 Fragment Shader。粒子重叠越严重，重复片元计算越多；全屏后期处理也带来很大的像素计算成本。

像素数量公式：

```text
像素数量 = 画布宽 W × 画布高 H × DPR²
```

同样是 1920×1080 的 CSS 画布：

- DPR = 1：约 207 万物理像素。
- DPR = 2：约 829 万物理像素——像素工作量约为 4 倍，而不是 2 倍。

（实际 GPU 耗时还取决于渲染内容、覆盖情况和硬件。）

### 5. 性能分析工具：先测量再优化

#### renderer.info：数渲染调用，不是 GPU 秒表

`renderer.info` 能告诉你"这一帧提交了多少次绘制、用了多少几何体和纹理"——但不能直接告诉你某个 Shader 执行了多少毫秒。实测代码：

```js
renderer.render(scene, camera);

const info = renderer.info;
console.log('Draw Calls:', info.render.calls);      // 绘制调用次数
console.log('Triangles:', info.render.triangles);   // 三角形总数
console.log('Geometries:', info.memory.geometries);  // 几何体数量
console.log('Textures:', info.memory.textures);     // 纹理数量
```

**怎么用**：Draw Calls 突然翻倍，通常意味着某个材质没共享、阴影贴图多了一套、或透明排序把一个物体拆成了多次绘制——先查调用次数，再怀疑 Shader 本身。三角形数量过大时，瓶颈更可能在顶点处理而不是片元计算。

#### 帧率对比实验：改一个参数，看一次帧率

```js
let lastTime = performance.now();
let frames = 0;

renderer.setAnimationLoop(() => {
    renderer.render(scene, camera);
    frames++;
    const now = performance.now();
    if (now - lastTime >= 1000) {
        console.log(`FPS: ${frames}`);
        frames = 0;
        lastTime = now;
    }
});
```

把 Shader 里的循环从 3 层改成 5 层、纹理采样从 1 次改成 4 次，分别记录 FPS 变化——**只有看到数字变了，优化才算成立**。没有测量数据的"优化"，很可能是在给一个不是瓶颈的地方花力气。

- Chrome DevTools：检查主线程、帧率和页面性能。
- Spector.js：捕获 WebGL 帧，检查 Draw Call、Shader 和 GPU 状态。
- GPU Timer Query：在支持的环境下测量 GPU 执行耗时。

::: tip 动手练习
把一段含 `if` 的颜色判断改写成 `step` 或 `mix` 实现，用 Spector.js 或帧率对比验证性能是否真的变化——而不是想当然地认为一定更快。
:::

<a id="ch09-s3"></a>

## 第 3 节 · GLSL ES 3.00

现代语法更清晰、能力更强。这一章补齐两套语法的差异，并修正一个过时的版本认知。
::: info 学习目标
掌握 1.00 → 3.00 的关键变化，能在 Three.js 里正确配置 GLSL3，区分语言版本与 WebGL 版本。
:::

### 1. 关键差异对照

| 项目 | GLSL ES 1.00 | GLSL ES 3.00 |
| --- | --- | --- |
| 顶点输入 | `attribute` | `in` |
| 顶点输出 | `varying` | `out` |
| 片元输入 | `varying` | `in` |
| 片元输出 | `gl_FragColor` | 自定义 `out vec4 fragColor;` |
| 纹理采样 | `texture2D()` | `texture()` |

GLSL 3.00 的重要新特性（概念先行，专题页深入）：

| 新特性 | 用途 |
|---|---|
| `texelFetch()` | 按整数纹理坐标获取指定纹素 |
| `textureSize()` | 获取纹理尺寸 |
| `sampler2DArray` | 二维纹理数组 |
| `uint` / `uvec` | 无符号整数类型 |
| 位运算 | 按位与、或、异或等 |
| `layout(location=...)` | 显式指定输入输出位置 |
| Multiple Render Targets | 多渲染目标输出 |
| Uniform Buffer Object | 统一管理一组 Uniform |

### 2. 版本认知修正：GLSL 1.00 ≠ WebGL 1

::: warning 必须修正的过时认知
"GLSL ES 1.00 兼容 WebGL1，GLSL ES 3.00 用于 WebGL2"——作为历史技术关系没有问题，但放在 Three.js r187 的教程里会产生误导：**Three.js 的 WebGLRenderer 从 r163 开始就不再支持 WebGL 1，只使用 WebGL 2。**

| 概念 | 实际含义 |
|---|---|
| GLSL ES 1.00 | 旧版 GLSL 语言语法 |
| GLSL ES 3.00 | 现代 GLSL 语言语法 |
| WebGL 1 | 旧版 Web 图形 API |
| WebGL 2 | 当前 Three.js WebGLRenderer 使用的 API |

在当前 Three.js 中，默认 `ShaderMaterial` 仍可以使用传统 GLSL 1.00 风格的 Shader 语法（Three.js 会处理相应的兼容转换），但这不意味着它正在使用 WebGL 1。
:::

选用建议改为：

- 学习基础 Shader 时，可以先使用 GLSL 1.00 风格语法。
- 掌握基础后，学习 GLSL ES 3.00 的现代接口。
- Three.js r187 使用 WebGL 2，不要再把 GLSL 1.00 教学语法理解为 WebGL 1 兼容保证。
- 使用 `glslVersion: THREE.GLSL3` 明确启用 GLSL 3.00 语法。

### 3. 在 Three.js 中启用：不要手动加 #version

```js
const material = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  vertexShader,
  fragmentShader
});
```

::: warning 常见错误
设置 `glslVersion: THREE.GLSL3` 后，**Three.js 会负责添加 GLSL 版本声明——在 Three.js 管理的 Shader 源码中，不应该再手动添加 `#version 300 es`**。手动加会导致版本声明重复或位置错误。Shader 里从精度声明开始写即可：

```glsl
precision highp float;

in vec2 vUv;
out vec4 fragColor;

void main() {
    fragColor = vec4(vUv, 0.0, 1.0);
}
```
:::

::: tip 学习检查
1. <strong>Shader 调试第一招是什么？</strong> 把想观察的变量输出成颜色（如 `vec4(vUv,0,1)`），用可视化代替看不见的数值。
2. <strong>GLSL ES 3.00 里 gl_FragColor 被什么取代？</strong> 自己声明的 out vec4 变量，如 `out vec4 fragColor;`。
3. <strong>Three.js r187 的 WebGLRenderer 支持 WebGL 1 吗？</strong> 不支持——r163 起只使用 WebGL 2。
:::

<a id="ch09-s4"></a>

## 第 4 节 · 综合调试实战

一个故意包含五种错误的动态 Shader 项目，自己排查修复。每种错误附"应该看到的报错现象"：

**错误 1 · UV 传递错误**（Fragment 里读 `vUv`，Vertex 里忘了写）：

```glsl
// Vertex Shader
void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    // 忘了写 vUv = uv;
}
```

现象：链接错误 `varying 'vUv' not found`——Vertex 没有写出，片元读不到。

**错误 2 · Uniform 名称不匹配**（JS 传 `uTime`，Shader 声明 `uTime2`）：

```js
uniforms: { uTime: { value: 0 } }   // JS 端
```
```glsl
uniform float uTime2;  // Shader 端拼错
```

现象：编译通过、画面静止——Uniform 没报错但永远是默认值 0，动画"不动"。这是最阴险的一类：编译器不管 JS 端拼写。

**错误 3 · 法线没有归一化**（`dot(N, L)` 直接用插值法线）：

现象：编译成功，但光照出现奇怪的亮斑/暗带——插值会破坏归一化，`dot` 值超出预期范围。

**错误 4 · 坐标空间混用**（法线传的是世界空间，光源方向是观察空间）：

现象：编译成功，光照方向随相机旋转而"转"——两个向量在不同空间，点积结果没有物理意义。

**错误 5 · GLSL 版本配置错误**（`glslVersion: THREE.GLSL3` 但 Shader 里手动写了 `#version`）：

现象：编译报错 `version声明重复`——Three.js 已经加过一次，再手动加就冲突。

**要求完成**：从控制台定位编译错误 → 用颜色输出检查 UV → 可视化法线 → 检查 Uniform 数据 → 修复 GLSL 版本 → 恢复最终 Shader 效果。

这个练习能把第 2～9 章的知识串联起来。

::: tip 知识关联
恭喜走完理论部分。接下来第 10 章的 6 个综合项目，会把分散的知识串成完整作品——那才是真正"能用"的证据。
:::

## 动手试试 · 可视化调试交互演示

先在编辑器里**自己把 `if` 分支改写成 `step()` 无分支版**：这是正文讲的性能优化手段，参考答案在下方「看参考答案」里。改完点运行，画面应该保持一致——这就是无分支重写的意义。

<ShaderPlayground preset="debug" :height="400" />

再看完整演示：四个调试视图一键切换——UV 视图看渐变方向、法线视图看方向突变、位置视图看顶点分布，正是正文"把变量输出成颜色"的方法落成可运行代码。

<iframe src="../glsl/playground/ch09-debug.html" width="100%" height="480" style="border:1px solid #30363d;border-radius:8px;background:#0d1117" title="ch09-debug"></iframe>

::: tip 提示
iframe 内的场景用 Three.js r187（CDN 加载），支持鼠标旋转视角。移动端高度可能偏小，建议横屏或电脑端体验。
:::

## 常见误区

- 只看"画面黑了"却不看浏览器控制台的编译日志。
- 以为编译成功就等于逻辑正确，法线、坐标空间错误无声无息。
- 把"能用 step/mix 就不用 if"当成通用优化规则，盲目消除分支。
- 一刀切建议移动端用 mediump，不分场景降精度。
- 在 Three.js 的 GLSL3 Shader 里手动加 `#version 300 es`。
- 把 GLSL 1.00 语法当成 WebGL 1 的代名词，忽视 r163 起只用 WebGL 2。
- 把性能优化等同于减少代码行数，不做测量就凭感觉改。

## 读后自检

- 能区分编译、链接、逻辑三类错误，并复述六步调试闭环。
- 能用可视化调试表检查 UV、法线、距离等中间结果，注意映射区间。
- 能说出 step/mix 替代分支的正确边界，以及 mediump 的分场景建议。
- 能解释 Overdraw、DPR² 公式和纹理采样的成本来源。
- 知道 `renderer.info` 的能力边界，会用 Spector.js 捕获帧。
- 能说出 GLSL ES 1.00 与 3.00 的主要差异，知道 Three.js 里不要手动加 `#version`。

## 下一站

- 继续学习：[六个综合项目](</14-GLSL教程/10 · 六个综合项目>)
- 回看地图：[GLSL 教程总览](/14-GLSL教程/)

**依据与校验**：Three.js r187 ｜ GLSL ES 1.00 / 3.00 规范要点 ｜ [Three.js ShaderMaterial 文档](https://threejs.org/docs/pages/ShaderMaterial.html) ｜ 校验 2026-12-17 ｜ 复现：按正文最小着色器在 r187 场景运行 <!-- authority -->
