---
type: tutorial
title: 噪声、SDF 与光照模型
description: 进入高级 Shader 的核心工具箱：噪声、距离场、光滑融合、Lambert / Blinn-Phong / Fresnel 与常见特效思路。
level: 进阶
template: manual
pageClass: glsl-page
aside: false
knowledgeIds:
  - glsl
  - noise
  - sdf
  - glsl-fresnel
  - light
---

# 噪声、SDF 与光照模型

> **这篇做出什么**：进入高级 Shader 的核心工具箱：噪声、距离场、光滑融合、Lambert / Blinn-Phong / Fresnel 与常见特效思路。
>
> **什么时候看**：已能写基础 Shader，想做复杂效果与工程落地时 ｜ <strong>什么时候跳过</strong>：只想查某个 API 参数，请看 [API 速查手册](</06-API速查手册/API 01 · 全局约定与常量>)
> **一句话心智模型**：噪声提供自然变化，SDF 提供形状与边缘，光照模型提供立体感；高级特效大多只是这三者的组合。 <!-- kb-oneliner -->
>
> **知识链路**：[在 Three.js 中写 ShaderMaterial](</14-GLSL教程/07 · 在 Three.js 中写 ShaderMaterial>) → <strong>本篇 噪声、SDF 与光照模型</strong> → [调试、性能与 GLSL 3.00](</14-GLSL教程/09 · 调试、性能与 GLSL 3.00>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [Three.js 自定义 Shader](</14-GLSL教程/07 · 在 Three.js 中写 ShaderMaterial>)
- [光照与阴影](</02-核心概念/07 · 光照与阴影>)

## 本模块地图

![从 Hash 到 FBM：多层噪声叠加出自然细节](/glsl/figures/10-noise-fbm.svg)

**图 8-0 ·** 从 Hash 到 FBM：多层噪声叠加出自然细节

![SDF：用距离画形状与平滑融合](/glsl/figures/11-sdf-smooth.svg)

**图 8-1 ·** SDF：用距离画形状与平滑融合

![光照模型拆解：环境、漫反射、高光与边缘光](/glsl/figures/12-lighting-decomposition.svg)

**图 8-2 ·** 光照模型拆解：环境、漫反射、高光与边缘光

<a id="ch24"></a>

## 第 24 章 · 噪声函数 Noise
噪声是程序化生成云雾、地形、流体的核心。它让随机变得"连续自然"。
::: info 学习目标
理解随机数与噪声的区别，认识 Hash / Value Noise / Perlin / Simplex / FBM。
:::

### 1. 随机 vs 噪声
纯随机数是散乱的噪点，相邻像素毫无关系；<strong>噪声则是"平滑的随机"</strong>——相邻位置的值接近，远处才不同。这种连续性正是自然界的纹理（云、石头、水波）的特征。

### 2. Hash 函数：伪随机基础
```glsl
float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
```
输入一个坐标，输出一个 0–1 的"看起来随机"的数。同样的输入永远得到同样的输出——这是关键，保证画面稳定不闪烁。

### 3. 从 Value Noise 到 FBM
- <strong>Value Noise</strong>：把空间分成格子，每个格点一个哈希值，中间用 smoothstep 插值，得到平滑噪声。
- <strong>Gradient / Perlin Noise</strong>：用梯度代替点值，方向性更自然，是经典噪声。
- <strong>Simplex Noise</strong>：Perlin 的改进，计算量更小、无明显方向性。
- <strong>FBM（分形布朗运动）</strong>：把多层不同频率、不同振幅的噪声叠加，得到细节丰富的自然纹理。
```glsl
float fbm(vec2 p) {
    float value = 0.0, amp = 0.5, freq = 1.0;
    for (int i = 0; i < 5; i++) {
        value += amp * noise(p * freq);
        freq *= 2.0;   // 频率翻倍
        amp  *= 0.5;   // 振幅减半
    }
    return value;
}
```
这就是著名的"octave 叠加"：每层频率更高、振幅更小，叠出来既有大形状又有细节。云雾、地形、流光都靠它。
::: tip 动手练习
用 `fbm(uv * 3.0 + uTime * 0.1)` 做一片缓慢流动的云雾；把叠加层数从 3 改到 6，观察细节变化。
:::
::: tip 知识关联
噪声广泛用于第 27 章高级效果（流光、熔岩、水面）和项目 4（星空）、项目 6（全息）。
:::

<a id="ch25"></a>

## 第 25 章 · SDF 有符号距离场
SDF 用"到形状边界的距离"来描述图形，能轻松做圆角、融合、布尔运算和动画。
::: info 学习目标
理解距离场原理，掌握圆/矩形 SDF、平滑融合（smin）与图形组合。
:::

### 1. 什么是 SDF
对空间中每个点，SDF 返回它到某个形状边界的<strong>最短距离</strong>：形状内部为负、外部为正、边界上为 0。有了这个距离，画图形就变成"`距离 < 0` 的地方上色"，而做圆角、描边、融合都变成对距离值的数学操作。
```glsl
float sdCircle(vec2 p, float r) {
    return length(p) - r;              // 到圆周的距离
}
float sdBox(vec2 p, vec2 b) {
    vec2 d = abs(p) - b;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
```

![图 25-1　SDF 让图形组合变成简单的数学：min 是并集、max 是交集、smin 是带圆角的融合。这是程序化建模的基础。](/glsl/figures/fig-ch25-10.svg)

**图 25-1　SDF 让图形组合变成简单的数学：min 是并集、max 是交集、smin 是带圆角的融合。这是程序化建模的基础。**

### 2. 平滑融合 smin
```glsl
float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}
```
`k` 控制融合的柔和程度。用它把两个 SDF 距离"平滑地取最小"，两个形状靠近时就会像水滴一样融合在一起。
::: tip 动手练习
用两个随时间相向运动的圆 SDF + `smin`，做一个"水滴融合又分离"的动画。
:::

<a id="ch26"></a>

## 第 26 章 · 光照与材质
自己在 Shader 里实现光照模型——理解 PBR 材质背后到底在算什么。
::: info 学习目标
掌握 Lambert / Phong / Blinn-Phong / Fresnel，理解金属度与粗糙度。
:::

### 1. Lambert 漫反射
最基础的光照：`diffuse = max(dot(N, L), 0.0)`，表面正对光最亮，背对光为 0。第 9 章已经见过。

### 2. Phong 与 Blinn-Phong 高光
```glsl
vec3 N = normalize(normal);       // 法线
vec3 L = normalize(lightDir);    // 指向光
vec3 V = normalize(viewDir);     // 指向相机
vec3 H = normalize(L + V);       // 半角向量
float spec = pow(max(dot(N, H), 0.0), 64.0); // 高光
```

### 3. Fresnel 边缘光（重点）
Fresnel 描述"视线越接近掠射角，反射越强"——物体边缘会发亮。它是全息、能量护盾、边缘发光效果的灵魂。
![图 26-1　Fresnel 用 `pow(1.0 - dot(N, V), power)` 让边缘发光，是项目 3、6 的核心技术。](/glsl/figures/fig-ch26-11.svg)

**图 26-1　Fresnel 用 `pow(1.0 - dot(N, V), power)` 让边缘发光，是项目 3、6 的核心技术。**

### 4. PBR 简述
现代 PBR（基于物理的渲染）用<strong>金属度(metalness)</strong>和<strong>粗糙度(roughness)</strong>两个参数描述材质：金属度决定像金属还是非金属，粗糙度决定表面光滑程度（高光是锐利还是弥散）。Three.js 的 `MeshStandardMaterial` 就是完整 PBR 实现；自己写 Shader 时可以按需简化。
::: tip 动手练习
用 Fresnel 公式给一个球加边缘光，把 `power` 从 2 调到 5，观察光带是变宽还是变窄。
:::

<a id="ch27"></a>

## 第 27 章 · 高级渲染效果
把前面的技术组合起来，做一组可直接复用的特效。
::: info 学习目标
认识扫描线、边缘发光、全息、流光、水面、星空、能量护盾、科技 HUD 的实现思路。
:::

### 特效实现思路速查
| 特效 | 关键技术 |
| --- | --- |
| 扫描线 | `fract(uv.y * N - uTime)` + 窄带高亮 |
| 边缘发光 | Fresnel（第 26 章） |
| 全息效果 | Fresnel + 扫描线 + 半透明 + 颜色抖动 |
| 流光 | 沿 UV 方向移动的高亮带 + `smoothstep` |
| 水面 | 多层 sin 波纹 + 法线扰动 + Fresnel |
| 熔岩 | FBM 噪声 + 阈值分色（暗岩石/亮岩浆） |
| 星空 | Hash 随机点 + 噪声 + 闪烁 |
| 能量护盾 | Fresnel + 噪声 + 六边形网格 + 碰撞涟漪 |
| 科技 HUD | SDF 线条 + 网格 + 扫描 + 发光叠加 |
```glsl
float flow = fract(vUv.y - uTime * 0.3);
float band = smoothstep(0.0, 0.1, flow) * (1.0 - smoothstep(0.1, 0.2, flow));
vec3 color = baseColor + band * glowColor;
```

::: tip 动手练习
选一个特效（推荐流光），结合 FBM 噪声给它加上"粗细不均"的变化，让它更自然。
:::
::: tip 知识关联
这些特效会在第十阶段的 6 个项目里完整落地。到这里你已经具备"看懂任何 Shader 特效代码"的能力了。
:::

## 常见误区

- 把 Hash 随机当连续噪声，画面出现硬噪点。
- FBM 层数越多越好，忽略移动端性能。
- Fresnel 指数调得越大却期待边缘更宽。

## 读后自检

- 能解释 Hash、Value Noise、FBM 的关系。
- 能用 smin 融合两个 SDF 图形。
- 能分别说出 Lambert、Blinn-Phong、Fresnel 解决的视觉问题。

## 下一站

- 继续学习：[调试、性能与 GLSL 3.00](</14-GLSL教程/09 · 调试、性能与 GLSL 3.00>)
- 回看地图：[GLSL 教程总览](/14-GLSL教程/index)

**依据与校验**：Three.js r187 ｜ GLSL ES 1.00 / 3.00 规范要点 ｜ [Three.js ShaderMaterial 文档](https://threejs.org/docs/pages/ShaderMaterial.html) ｜ 校验 2026-12-17 ｜ 复现：按正文最小着色器在 r187 场景运行 <!-- authority -->
