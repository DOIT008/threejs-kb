---
type: tutorial
title: 后处理、WebGPU 与进阶专题
description: 进阶附录：后处理链（RenderTarget + 全屏三角形 + EffectComposer）、WebGPU/WGSL 语法对照、阴影与屏幕空间、GPU 底层与并行计算、现代 Web 图形技术地图。
level: 进阶
template: manual
pageClass: glsl-page
knowledgeIds:
  - glsl
  - shader
  - postfx
  - shader-material
  - perf
---

# 后处理、WebGPU 与进阶专题

> **这篇做出什么**：三个进阶专题的完整内容 —— 后处理链、WebGPU/WGSL 对照、GPU 底层与并行计算，外加阴影与屏幕空间、现代 Web 图形技术两张能力地图。
>
> **什么时候看**：学完 [10 · 着色器专题](</14-GLSL教程/10 · 着色器专题>) 的 PBR/IBL 之后，想做全屏特效、考虑迁 WebGPU、或要深挖性能底层时 ｜ <strong>什么时候跳过</strong>：还在学基础 GLSL，先把 01～09 章走完
> **一句话心智模型**：后处理是"整帧画面的二次加工"（先画到纹理、再全屏 Shader 加工）；WebGPU 换的是语法外壳和显式资源绑定，概念不变；GPU 底层要理解的是"一批线程捆在一起执行"带来的分支发散与占用率成本。 <!-- kb-oneliner -->
>
> **知识链路**：[10 · 着色器专题](</14-GLSL教程/10 · 着色器专题>) → <strong>本篇 进阶专题</strong> → [练习与自测](</14-GLSL教程/11 · 练习与自测>)（练习 15/16 直接考本篇内容） ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [10 · 着色器专题](</14-GLSL教程/10 · 着色器专题>) —— 6 个可复制模板与 PBR/IBL 专题，本篇是它的进阶延伸
- [08 · 调试、性能与速查](</14-GLSL教程/08 · 调试、性能与速查>) —— 性能对照实验方法，本篇 GPU 底层专题的分析工具
- [04 · 渲染管线：从顶点到像素](</14-GLSL教程/04 · 渲染管线：从顶点到像素>) —— 帧缓冲与渲染目标概念，后处理链的地基

<a id="topic-postfx"></a>
## 进阶专题 A · 后处理链：一帧画面的二次加工

前面的 Shader 都是"物体怎么画"。后处理（Post-Processing）换了个思路：**先把整个场景画到一张纹理上，再用一个全屏 Shader 对这张纹理做二次加工**。模糊、辉光、色调映射、景深、边缘检测，全都属于这类。

![后处理链：RenderPass 到 BloomPass 到自定义 Pass 再到 OutputPass](/glsl/figures/19-postfx-pipeline.svg)

**图解 ·** 场景先渲染到离屏纹理，一关关加工后由 OutputPass 收尾——顺序错了效果就没了。

### 1. 基本原理：RenderTarget + 全屏三角形

```js
// 第 1 步：把场景渲染到离屏纹理，而不是直接上屏
const rt = new THREE.WebGLRenderTarget(w, h, {
  type: THREE.HalfFloatType,  // 需要超过 1.0 的亮度做泛光时用半浮点
});
renderer.setRenderTarget(rt);
renderer.render(scene, camera);
renderer.setRenderTarget(null);

// 第 2 步：用这张纹理当 uniform，画一个铺满屏幕的三角形
postMaterial.uniforms.tDiffuse.value = rt.texture;
renderer.render(postScene, postCamera); // 正交相机 + 全屏三角形
```

::: tip 为什么用全屏三角形而不是两个三角形的平面
一个覆盖屏幕的大三角形（顶点在 `-1,-1 / 3,-1 / -1,3`）比 PlaneGeometry 少一次三角形边界上的重复光栅化，通常略有性能优势（第 9 章项目四）。注意它的 UV 要跟着顶点算出来，超出 0~1 的部分在插值后正好覆盖屏幕。
:::

对应的后处理片元着色器骨架：

```glsl
precision highp float;
uniform sampler2D tDiffuse;  // 上一步渲染出的场景纹理
varying vec2 vUv;
void main() {
  vec3 col = texture2D(tDiffuse, vUv).rgb; // 先取出原画面
  // 在这里加工 col：模糊、调色、叠加……
  gl_FragColor = vec4(col, 1.0);
}
```

### 2. 两个最常见的后处理效果

**高斯模糊**：在片元里对周围像素采样求加权平均，横向、纵向分两遍做（可分离卷积），复杂度从 O(n²) 降到 O(2n)。

```glsl
vec3 blur(vec2 uv, vec2 dir) {
  vec3 sum = vec3(0.0);
  float weightSum = 0.0;
  for (int i = -4; i <= 4; i++) {
    float fi = float(i);
    float weight = exp(-(fi * fi) / 8.0); // 高斯权重：σ² = 4
    sum += texture2D(tDiffuse, uv + dir * fi * uTexel).rgb * weight;
    weightSum += weight;                  // 权重和必须和实际采样核一致
  }
  return sum / weightSum;                 // 归一化，保证常量画面模糊后亮度不变
}
```

::: warning 分母不能写死
`exp(-i²/8)` 在 `i = -4…4` 这 9 个采样点上的权重和约为 **4.8980**，不是 `5.4366`。写错分母会让模糊结果整体变暗或变亮。更稳妥的做法是像上面这样**边累加边归一化**；生产环境可以把归一化后的权重预计算成常量数组，避免在片元里反复算 `exp`。Three.js 的 `UnrealBloomPass` 用的就是预计算高斯核。
:::

**Bloom（辉光）**：把"亮到超过阈值"的部分提取出来、模糊、再叠回原图。关键一步是阈值提取：

```glsl
vec3 c = texture2D(tDiffuse, vUv).rgb;
float brightness = dot(c, vec3(0.2126, 0.7152, 0.0722)); // 感知亮度
vec3 bright = c * step(uThreshold, brightness);          // 只留亮部
```

::: tip 为什么 Bloom 需要 HDR
普通 8bit 颜色缓冲最大就是 1.0，超过的亮度全被截断，阈值提取分不出"多亮"。所以 Bloom 管线用 `HalfFloatType` 渲染目标 + `ACESFilmicToneMapping`，保留超过 1.0 的值，最后一步才压回显示范围（第 9 章项目六）。
:::

### 3. 在 Three.js 里用 EffectComposer

手写 RenderTarget 适合学习，工程里直接用 `EffectComposer`：

```js
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));                  // 画场景
composer.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.8, 0.4, 0.85)); // 辉光
composer.addPass(new OutputPass());                               // 色调映射 + 色彩空间

renderer.setAnimationLoop(() => composer.render());
```

::: warning Pass 顺序有讲究
`OutputPass`（负责色调映射和 sRGB 转换）必须放最后。放在 Bloom 之前会让超过 1.0 的亮度被提前压掉，辉光就出不来。这是后处理最常见的"参数都对但效果不对"陷阱。
:::

<iframe src="../glsl/playground/ch12-postfx.html" width="100%" height="460" style="border:1px solid #30363d;border-radius:8px;background:#0d1117" title="postfx-chain"></iframe>

::: tip 交互演示说明
三种模式对照：**Bloom**（自发光球里亮度超过 1.0 的部分被提取、模糊、叠回原图）、**高斯模糊**（正文写法：9 点采样、σ²=4 权重、分母按实际权重和归一化）、**无后处理**（只有 OutputPass 收尾）。拖「辉光阈值」到 1.5——没有任何像素亮过阈值，辉光消失，这就是阈值提取在做什么；拖「模糊半径」看高斯核展宽的效果。
:::

<a id="topic-webgpu"></a>
## 进阶专题 B · WebGPU 与 WGSL：下一代会变什么

WebGL 的继任者是 WebGPU。Three.js 从 r167 起提供 `WebGPURenderer`，它用一门新语言 **WGSL（WebGPU Shading Language）** 写 Shader。这里不讲完整迁移（那是另一本书），只讲**你已有的 GLSL 知识哪些能直接搬、哪些要改**。

![WebGL GLSL 与 WebGPU WGSL 的关键语法对照](/glsl/figures/20-webgl-vs-webgpu.svg)

**图解 ·** 概念不变，变的只是语法外壳和资源绑定方式——学透 GLSL 转 WGSL 很快。

### 1. 语法对照：换皮不换脑

| 概念 | GLSL（WebGL） | WGSL（WebGPU） | 说明 |
|---|---|---|---|
| 顶点输入 | `attribute vec3 position` | `@location(0) position: vec3f` | 改用 location 显式绑定 |
| 顶点→片元 | `varying vec2 vUv` | `@location(0) vUv: vec2f`（两段同名） | 顶点 `out` / 片元 `in` |
| Uniform | `uniform float uTime` | `@group(0) @binding(0) var<uniform> u: U;` | 打包进 uniform block |
| 内置坐标 | `gl_Position` | `@builtin(position) vec4f` | 名字不同 |
| 片元输出 | `gl_FragColor` | `@location(0) vec4f`（函数返回值） | 通过返回结构体 |
| 纹理采样 | `texture2D(tex, uv)` | `textureSample(tex, samp, uv)` | 采样器显式分开 |
| 向量类型 | `vec3` | `vec3f`（或 `vec3<f32>`） | 类型更明确 |
| 入口函数 | `void main()` | `@vertex fn vs(...) / @fragment fn fs(...)` | 用注解声明阶段 |

一个最小的 WGSL 片元着色器长这样：

```wgsl
struct VOut {
  @builtin(position) position: vec4f,
  @location(0) vUv: vec2f,
}

@vertex
fn vs(@location(0) position: vec3f, @location(1) uv: vec2f) -> VOut {
  var out: VOut;
  out.position = vec4f(position, 1.0);
  out.vUv = uv;
  return out;
}

@fragment
fn fs(in: VOut) -> @location(0) vec4f {
  return vec4f(in.vUv, 0.5, 1.0);
}
```

::: tip 心智模型不变
坐标变换、UV、插值、噪声、SDF、光照公式——这些**概念在 WGSL 里完全一样**。变的只是语法外壳和显式绑定。所以学透 GLSL 的人转 WGSL 通常一两天就能上手。
:::

### 2. WebGPU 带来的真正新东西

不只是换语言，计算模型也变了：

- **Compute Shader（计算着色器）**：GLSL 时代做 GPU 计算要伪装成渲染（把数据画到纹理），WebGPU 有真正的 `@compute` 阶段，适合粒子、物理、图像处理的并行计算。
- **显式管线**：渲染管线对象要预先创建（描述混合、深度、布局），状态更明确，驱动开销更低。
- **更好的多线程**：WebGL 的命令提交集中在主线程，WebGPU 支持多线程编码命令。
- **没有"隐式全局状态"**：纹理、采样器、uniform 都要通过 bind group 显式传入，调试时更容易追踪依赖。

### 3. 选型建议

::: info 现在该用哪个
- **入门 / 兼容老设备 / 快速出效果**：继续用 WebGL + GLSL（`WebGLRenderer`）。生态最成熟，本教程全部基于它。
- **需要大量 GPU 计算 / 目标设备较新 / 追求性能上限**：考虑 WebGPU + WGSL（`WebGPURenderer`）。
- **Three.js 里两种渲染器 API 基本一致**：材质、几何体、场景图不用改，主要是自定义 Shader 部分要换成 WGSL 或 TSL。
:::

::: tip TSL：不写 WGSL 也能用 WebGPU
Three.js 提供了 **TSL（Three.js Shading Language）**——用 JavaScript 链式调用生成 Shader，能同时编译到 GLSL 和 WGSL。如果你想写一次、两种后端都跑，TSL 是官方推荐路线（本教程暂不展开，属于进阶中的进阶）。
:::

<a id="advanced-topics"></a>

## 专家级拓展：三个继续深入的方向

::: info 这一节的定位
下面三个专题是**专家级拓展，不是本教程的基础缺陷**——前面 11 篇已经构成完整、可用的 GLSL 知识体系。这些方向是当你要做更专业的效果（阴影、极致性能、下一代 API）时才需要深入的。这里给的是**能力地图和入口**，不展开完整实现，避免把基础教程变成专题大全。
:::

<a id="advanced-shadow"></a>

### 进阶专题 C · 阴影与屏幕空间渲染

想让场景从"能看"变成"可信"，阴影和屏幕空间效果是绕不开的一关。这条线按依赖顺序排：

| 技术 | 解决什么 | 前置 |
|---|---|---|
| **Shadow Mapping** | 从光源视角渲染深度图，判断当前片元是否在阴影里 | 深度缓冲、坐标空间（第 4 章） |
| **PCF / VSM** | 硬阴影锯齿 → PCF 多次采样软化；VSM 用方差做更软的阴影 | Shadow Mapping |
| **SSAO** | 屏幕空间环境光遮蔽，让角落、接缝变暗，增加体积感 | 法线 + 深度缓冲、后处理（专题 A） |
| **SSR** | 屏幕空间反射，用已渲染画面做实时反射 | 深度 + 法线、光线步进 |
| **屏幕空间抗锯齿** | FXAA / SMAA 在屏幕空间平滑边缘，不依赖多重采样 | 后处理链 |

入口：Three.js 的阴影用 `renderer.shadowMap.enabled` + `DirectionalLight.castShadow`；想自己实现，就从这个流程往里拆。SSAO / SSR 属于后处理专题 A 的进阶应用。

**原理速览**（知道它在算什么就够，实现留给专项深入）：

- **VSM 阴影**：普通 Shadow Map 存深度，VSM 存深度和深度平方，用切比雪夫不等式估算"当前点被遮蔽的概率"，能直接得到软阴影且可模糊。代价是漏光（light bleeding）——深度分布差异大时会误判。
- **SSAO**：对每个屏幕像素，用它周围的深度/法线采样一圈，看邻居是不是更靠近相机——是的话说明这个像素处在角落/缝隙，把它压暗。核心是"半球采样 + 深度比较"，噪声采样要配去噪模糊才好看。
- **SSR**：从当前像素沿反射方向在屏幕空间做光线步进（ray marching），撞到深度缓冲里已有的物体就把那个像素颜色当反射结果。优点是反射内容实时、无需环境贴图；缺点是屏幕外的东西反射不到，边缘会突然消失。
- **FXAA / SMAA**：FXAA 看最终图像的亮度边缘做模糊，便宜但会糊细节；SMAA 先找边缘模式再针对性混合，质量更好。它们都在后处理阶段做，和多采样抗锯齿（MSAA）是不同路子。
- **TAA（时间抗锯齿）**：把多帧结果按抖动偏移累积，用历史帧换稳定性。质量高但要处理鬼影（ghosting）——运动物体拖尾。

::: info 这些是专家级入口，不是基础缺陷
上面每一项单独拿出来都能写一章。这里只给你"它解决什么、核心思路是什么、坑在哪"，让你遇到需求时知道该查哪个词。要落地就找对应的专项资料或 Three.js 的官方 example，别指望在这几段里学会完整实现。
:::

<a id="advanced-gpu"></a>

### 进阶专题 D · GPU 底层与并行计算

性能调优到深处，要理解 GPU 怎么执行 Shader（对应第 8 章的实测方法）：

| 技术 | 解决什么 |
|---|---|
| **GPU 执行模型** | 理解 SIMD / SIMT：为什么一批线程要走同一条路径、分支发散的成本从哪来 |
| **Wavefront / Warp** | NVIDIA 的 Warp、AMD 的 Wavefront 是 GPU 调度的最小批次，决定了"分支发散"影响的粒度 |
| **纹理带宽与缓存** | 纹理采样为什么慢、缓存命中怎么影响帧时间——对应第 8 章的带宽瓶颈 |
| **Shader 分支与寄存器压力** | 寄存器占用高会降低并发（occupancy），分支和临时变量都吃寄存器 |
| **GPU Profiling** | 用 GPU Timer Query、Spector.js 等工具拿真实 GPU 时间，而不是猜 |

**分支发散为什么贵——一个具体例子**：GPU 把 32 个像素（一个 Warp）捆在一起执行同一条指令。如果这 32 个像素里有些走 `if`、有些走 `else`，GPU 不能真的分开跑——它会**把两条分支都执行一遍**，每个像素只保留自己那条的结果。所以一条 `if/else` 的代价不是"选一边"，而是接近"两边之和"：

```glsl
// 发散：同一 Warp 内像素可能各走一边 → 两条都算
if (vUv.x > 0.5) col = expensiveA(); else col = expensiveB();

// 无发散：所有像素走同一条路径，用 step/mix 算双分支再插值
float t = step(0.5, vUv.x);
col = mix(expensiveB(), expensiveA(), t);  // 注意：这里两个函数仍都会算
```

::: warning `step/mix` 不是万能更快的
第二个写法消除了**控制流发散**，但 `expensiveA()` 和 `expensiveB()` 依然都被求值了——只是省掉了分支跳转，没省掉计算。真正省计算要用"已知单调条件 + 提前判断统一路径"，或把分支挪到 CPU/顶点阶段。所以别迷信"if 一定慢、step 一定快"，要用第 8 章的对照实验实测。
:::

**占用率（occupancy）由什么决定**：一个 Shader 能同时跑多少 Warp，取决于它每线程用多少寄存器、多少共享内存。寄存器占用高（大量临时变量、深循环展开、数组索引）→ 每个 SM 能容纳的线程变少 → 隐藏显存延迟的能力下降 → 表现为"算得不多但就是慢"。所以优化 ALU 瓶颈时，减少活跃变量数、避免大数组，有时比减少指令数更有效。

**带宽怎么估算**：一帧要搬的数据量 ≈ 渲染目标字节数 × 采样次数。例如 1920×1080 的 RGBA8 目标约 8 MB，一个后处理链读 4 次、写 1 次就是 40 MB/帧，60 FPS 下约 2.4 GB/s——这就是为什么要降分辨率、减采样、用 Mipmap。这类估算能帮你判断"瓶颈是不是搬运数据"，再和第 8 章的 B 组（采样次数）实测对上。

**ALU 与纹理单元（Texture Unit）是两条不同的路**：ALU 做算术，纹理单元做采样。一个 Shader 如果全是数学运算但采样少，瓶颈在 ALU；如果采样密集但算术简单，瓶颈在纹理单元/带宽。它们并行工作，所以"减少纹理采样"救不了纯 ALU 瓶颈，"简化公式"也救不了采样瓶颈——这也是第 8 章"带宽 vs ALU 别搞反"的底层原因。

入口：先把第 8 章的性能对照实验做熟，再回头看这些概念，就能把"测出来的现象"和"底层原因"对上。

<a id="advanced-webgpu"></a>

### 进阶专题 E · 现代 Web 图形技术

前面专题 B 是 WebGPU 的入门对照，这一节是它的完整地图：

| 技术 | 定位 |
|---|---|
| **WebGL 2.0 深入** | 仍是当前主流；GLSL ES 3.00、UBO、Transform Feedback、多渲染目标 |
| **WebGPU** | 下一代 API，更贴近现代 GPU，显式控制资源与管线 |
| **WGSL** | WebGPU 的着色语言，和 GLSL 是两种语言（专题 B 有语法对照） |
| **Three.js TSL** | 用 JS 生成 Shader，跨 GLSL / WGSL 后端，官方推荐路线 |
| **Compute Shader** | WebGPU 新增的通用计算能力，可做粒子、物理、后处理加速 |

::: tip 学习顺序建议
不要跳过 WebGL 直接冲 WebGPU——教程主线（WebGL + GLSL）打牢后，再按"专题 B 入门对照 → 本节完整地图 → Compute Shader 实战"推进。TSL 是跨后端的桥，值得在需要同时兼顾两种设备时重点看。
:::

## 常见误区

- 把"贴背景图"当 IBL：`scene.background` 只负责看得见的像素，`scene.environment` 才参与着色计算，两者用途不同（第 10 章）。
- 后处理顺序随手排：`OutputPass` 放早了，超过 1.0 的亮度被提前压掉，辉光就出不来——参数都对但效果不对的头号原因。
- 高斯模糊分母写死：`exp(-i²/8)` 在 9 个采样点的权重和约为 4.8980 而不是 5.4366，应该边累加边归一化。
- 以为 WebGPU 是"必须马上迁移"：目标设备不支持时 WebGL + GLSL 仍是主流，两套体系代码不能混用（第 1 章）。
- 把 `step/mix` 当万能更快：它消除控制流发散但不省计算，别迷信"if 一定慢"（专题 D）。

## 读后自检

- 能说出后处理为什么要 RenderTarget + 全屏三角形，为什么 `OutputPass` 必须放最后。
- 能解释 Bloom 为什么需要 HDR（`HalfFloatType` 渲染目标），以及 `step` 阈值提取在做什么。
- 能把一段简单 GLSL 对照翻译成 WGSL，并说出 Compute Shader 是 WebGPU 新增的什么能力。
- 能解释"分支发散"的代价为什么接近"两边之和"，以及 `step/mix` 写法省了什么、没省什么。
- 能估算一帧后处理链的带宽（渲染目标字节数 × 采样次数），并说出 ALU 瓶颈和纹理瓶颈的区别。

## 下一站

- 检验掌握：[练习与自测](</14-GLSL教程/11 · 练习与自测>)（练习 15/16 直接考本篇内容）
- 回看主线：[10 · 着色器专题](</14-GLSL教程/10 · 着色器专题>)（模板与错误对照表）
- 系统学：[GLSL 教程总览](/14-GLSL教程/)

**依据与校验**：Three.js r187 ｜ GLSL ES 1.00 / 3.00 与 WGSL 规范要点 ｜ [Three.js EffectComposer 文档](https://threejs.org/docs/pages/EffectComposer.html) ｜ 校验 2026-12-22 ｜ 复现：后处理链代码在 r187 场景运行 <!-- authority -->
