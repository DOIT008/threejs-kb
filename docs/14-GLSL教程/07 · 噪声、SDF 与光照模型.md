---
type: tutorial
title: 噪声、SDF 与光照模型
description: 进入高级 Shader 的核心工具箱：噪声、距离场、光滑融合、Lambert / Blinn-Phong / Fresnel 与常见特效思路。
level: 进阶
template: manual
pageClass: glsl-page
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
> **知识链路**：[Three.js Shader 工程](</14-GLSL教程/06 · Three.js Shader 工程>) → <strong>本篇 噪声、SDF 与光照模型</strong> → [调试、性能与速查](</14-GLSL教程/08 · 调试、性能与速查>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [Three.js 自定义 Shader](</14-GLSL教程/06 · Three.js Shader 工程>)
- [光照与阴影](</02-核心概念/07 · 光照与阴影>)

## 本模块地图

![从 Hash 到 FBM：多层噪声叠加出自然细节](/glsl/figures/10-noise-fbm.jpg)

**图 8-0 ·** 从 Hash 到 FBM：多层噪声叠加出自然细节

![SDF：用距离画形状与平滑融合](/glsl/figures/11-sdf-smooth.jpg)

**图 8-1 ·** SDF：用距离画形状与平滑融合

![光照模型拆解：环境、漫反射、高光与边缘光](/glsl/figures/12-lighting-decomposition.jpg)

**图 8-2 ·** 光照模型拆解：环境、漫反射、高光与边缘光

### 这三种算法是工具，不是要背的公式

不要把噪声、SDF、光照当成一组必须背熟的公式，把它们看成不同类型的工具：

- **噪声**：制造自然、不规则、非机械的变化。
- **SDF**：描述形状边界和到边界的距离，适合程序化形状、遮罩和部分 Ray Marching 场景。
- **光照模型**：把几何、法线、视线和材质参数转化为明暗与反射表现。

一个效果通常需要多个工具配合。按目标选噪声：随机颗粒/抖动用 Hash 或 Value Noise；平滑连续变化用 Value/Gradient/Perlin/Simplex 类；云雾山脉多尺度细节用 FBM；扭曲流动纹理用 Domain Warping。GPU 侧伪随机不等于真随机——需要稳定外观时，随机输入应由位置、UV、实例 ID 或固定种子决定。Ray Marching 也只有当场函数满足距离/保守距离估计条件时，才能把当前值当安全步长，任意噪声不保证安全。

### 本篇内部导航：带着效果来，直接翻到对应一节

这一篇把噪声、SDF、光照三块放在一起，跨度大。别从头顺读——带着你想做的画面变化来查这张表，直接跳过去：

| 你想要的画面变化 | 翻到哪一节 | 核心工具 |
|---|---|---|
| 自然的不规则变化：云雾、山脉、抖动、流动纹理 | 第 1 节 · 噪声 | Hash → Value Noise → FBM → Domain Warping |
| 程序化形状、柔和融合、描边、体积感 | 第 2 节 · SDF | 距离场 + 布尔运算 + smin + Ray Marching |
| 明暗、高光、边缘光、金属质感 | 第 3 节 · 光照 | Lambert → Blinn-Phong → Fresnel → 完整 PBR |
| 以假乱真的金属与环境反射 | 第 3 节第 5–6 小节 | Cook-Torrance + TBN + IBL + Tone Mapping |

三块可以独立用，也能叠加：**噪声负责"变化"，SDF 负责"形状"，光照负责"看起来真实"**。一个全息护盾就是三者叠加——噪声抖动 + SDF 网格 + Fresnel 边缘光。

<a id="ch07-s1"></a>

## 第 1 节 · 噪声函数 Noise

噪声是程序化生成云雾、地形、流体的核心。它让随机变得"连续自然"。
::: info 学习目标
理解随机数与噪声的区别，能自己写出 Value Noise 和 FBM，分清各噪声家族的本质差异。
:::

### 1. 随机 vs 噪声：Hash 不是噪声

纯随机数是散乱的噪点，相邻像素毫无关系；<strong>噪声则是"平滑的随机"</strong>——相邻位置的值接近，走远了才不同。就像真石头表面的纹理：凑近看乱，远看却连续。这种连续性正是自然界纹理（云、石头、水波）的特征。

::: warning 关键概念：Hash 函数本身不是噪声
Hash 只是提供伪随机值的基础函数，<strong>本身并不具有空间连续性</strong>——相邻位置的 Hash 值可能完全不同。直接把 Hash 结果当颜色用，画面就是一片硬噪点。噪声 = Hash + 插值。
:::

```glsl
float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
```

输入一个坐标，输出一个 0–1 的"看起来随机"的数。同样的输入永远得到同样的输出——这是关键，保证画面稳定不闪烁。

### 2. Value Noise 的完整实现

Value Noise 把空间划分成一格一格的棋盘，每个格点存一个随机值，中间靠插值平滑过渡。四个步骤：

1. 用 `floor()` 找到当前网格左下角整数坐标。
2. 用 `fract()` 得到当前点在网格内部的局部坐标。
3. 计算四个网格角点的 Hash 值。
4. 用平滑插值（smoothstep 权重）在四个角点之间混合。

```glsl
float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);

    vec2 u = f * f * (3.0 - 2.0 * f); // smoothstep 权重

    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));

    return mix(
        mix(a, b, u.x),
        mix(c, d, u.x),
        u.y
    );
}
```

最重要的不是记住代码，而是理解这条链：<strong>`floor → fract → hash → interpolation`</strong>。

### 3. 各噪声家族的本质区别

- **Value Noise**：格点上存随机数值，格与格之间插值（上面的例子）。
- **Gradient Noise**：格点上存随机"坡度方向"，靠坡度和位移的点积插值——可以理解为"每个格点对当前点的贡献方向和强度"。
- **Perlin Noise**：Gradient Noise 的经典实现（就是 Ken Perlin 当年发明、后来拿了奥斯卡技术奖的那套）。
- **Simplex Noise**：用更高效的网格划分空间（通常在高维下方向性和效率更好，但实际表现取决于维度、实现和硬件）。

不是"Simplex 一定更快"这么简单——理解它们各自在插值什么，才能真正用对。初学阶段会写 Value Noise + FBM 就够用了。

### 4. FBM：把噪声叠出细节

FBM（分形布朗运动）把多层不同频率、不同振幅的噪声叠加，得到细节丰富的自然纹理：

```glsl
float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;

    for (int i = 0; i < 5; i++) {
        value += amplitude * valueNoise(p * frequency); // 注意：调用上面实现的 valueNoise

        frequency *= 2.0; // 频率翻倍
        amplitude  *= 0.5; // 振幅减半
    }

    return value;
}
```

（FBM 依赖上面的 `valueNoise()`，缺了它代码无法运行。）

五个核心概念（记名字就行，原理都在字面里）：

- **Octave（倍频程）**：叠了多少层噪声。
- **Frequency（频率）**：噪声重复得有多密——频率高就是"花纹细"。
- **Amplitude（振幅）**：每一层的明暗对比有多强。
- **Lacunarity（空隙度）**：层与层之间频率翻几倍（本例 2.0，即每层花纹细一倍）。
- **Persistence（持续度）**：层与层之间振幅衰减几倍（本例 0.5，即每层对比弱一半）。

这就是著名的"octave 叠加"：一层大形状打底，越往上花纹越细、对比越弱，叠出来既有大轮廓又有小细节。云雾、地形、流光都靠它。想象从卫星图一路 zoom 到地表：地貌、山坡、岩石、砂砾，四层噪声就是这么看的。


<a id="ch07-s2"></a>

## 第 2 节 · SDF 有符号距离场

SDF 用"到形状边界的距离"来描述图形，能轻松做圆角、融合、布尔运算和动画。
::: info 学习目标
理解距离场原理，掌握圆/矩形 SDF、平滑融合（smin）与图形组合，区分精确 SDF 与近似距离函数。
:::

### 1. 什么是 SDF：符号才是关键

对空间中每个点，SDF 返回它到某个形状边界的<strong>最短距离</strong>：形状内部为负、外部为正、边界上为 0。符号告诉你点在形状内还是外——有了符号，形状融合、布尔运算才有了数学基础（第 5 章讲过圆形 SDF 的雏形）。

```glsl
float sdCircle(vec2 p, float r) {
    return length(p) - r;              // 到圆周的距离
}
float sdBox(vec2 p, vec2 b) {
    vec2 d = abs(p) - b;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
```

::: warning 精确表述：区分精确 SDF 与近似距离函数
上面的公式在标准欧氏度量下是精确的。但程序化图形中，有些函数只提供近似距离，或只满足符号正确、并不保证数值严格等于最短距离。复合运算（见下）后的结果尤其如此——不能把所有组合结果都当成精确 SDF。这不影响做视觉效果，但影响描边宽度、Ray Marching 步进等依赖真实距离的场景。
:::

![图 25-1　SDF 让图形组合变成简单的数学：min 是并集、max 是交集、smin 是带圆角的融合。这是程序化建模的基础。](/glsl/figures/fig-ch25-1.jpg)

**图 25-1　SDF 让图形组合变成简单的数学：min 是并集、max 是交集、smin 是带圆角的融合。这是程序化建模的基础。**

### 2. 布尔运算：并集、交集、差集

```glsl
// 并集：两个形状"或"
float opUnion(float a, float b) {
    return min(a, b);
}

// 交集：两个形状"且"
float opIntersection(float a, float b) {
    return max(a, b);
}

// 差集：从 a 中减去 b
float opSubtraction(float a, float b) {
    return max(a, -b);
}
```

`min/max` 是常用的组合运算，但复合结果不一定处处保留严格的欧氏距离性质。

### 3. 平滑融合 smin

```glsl
float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}
```

参数 `k` 就像"融合的软度"：

- `k` 越大，两块形状靠近时糊得越宽、越圆润；
- `k` 越小，融合区越窄，最后退化成普通的 `min()`（生硬的并集）；
- `k` 必须为正，避免除零和奇怪的结果。

用它把两个 SDF 距离"平滑地取最小"，两个形状靠近时就会像两滴水一样融成一滴。类似地还有 smooth subtraction 和 smooth intersection，用来制作切割、孔洞和复杂形状。

### 4. SDF 的抗锯齿与描边

```glsl
float d = sdCircle(vUv - 0.5, 0.25);

float aa = fwidth(d); // 第 5 章讲过：导数函数，GLSL ES 1.00 需扩展

float fill = 1.0 - smoothstep(-aa, aa, d); // 抗锯齿填充
```

描边通过距离阈值区间实现：

```glsl
float outline =
    1.0 - smoothstep(
        0.02 - aa,
        0.02 + aa,
        abs(d)
    );
```


### 5. Ray Marching：用距离场渲染三维

前面 SDF 画的是二维图形。把同一套距离函数放到三维，就能**不用三角网格描述几何体**渲染出立体场景——这就是 Ray Marching（光线步进）。注意：它仍然需要一个全屏三角形或全屏四边形来运行片元着色器，只是不再用三角网格描述被渲染的物体。

**核心思路**：从相机发射一条光线，沿方向一小步一小步往前走；每到一个点，问场景"我离最近的表面还有多远"（就是 SDF 的值 `d`）。既然知道最近表面至少在 `d` 之外，就可以放心地前进 `d` 这么远而不穿过任何东西。重复直到 `d` 足够小（撞到表面）或走得足够远（没打中）。

```glsl
// ro = 光线起点(相机)，rd = 单位方向，map(p) = 场景 SDF
float rayMarch(vec3 ro, vec3 rd) {
    float t = 0.0;                    // 已走的距离
    for (int i = 0; i < 64; i++) {     // 最大步数
        vec3 p = ro + rd * t;          // 当前采样点
        float d = map(p);              // 到最近表面的距离
        if (d < 0.001) break;          // 命中：距离足够小
        t += d;                        // 安全前进 d
        if (t > 20.0) break;           // 走太远：没打中
    }
    return t;
}
```

**命中后怎么着色**：拿到命中点 `p`，用有限差分估算法线——分别沿三个轴偏移一点点，看 SDF 值怎么变：

```glsl
vec3 calcNormal(vec3 p) {
    vec2 e = vec2(0.001, 0.0);
    return normalize(vec3(
        map(p + e.xyy) - map(p - e.xyy),
        map(p + e.yxy) - map(p - e.yxy),
        map(p + e.yyx) - map(p - e.yyx)
    ));
}
```

有了法线，后面的 Lambert、Fresnel、阴影就都能用了——和第 3 节的光照模型完全一样，只是"法线"由 SDF 算出来，而不是几何体传进来的。

| 概念 | 作用 | 注意 |
| --- | --- | --- |
| 最大步数 | 控制精度与开销 | 太小会漏掉细节，一般 64–128 |
| 命中阈值 `d < ε` | 判断撞到表面 | 太小会抖动、步数暴涨 |
| 最大距离 | 提前结束无效光线 | 场景外直接返回背景色 |
| 法线估计 | 给光照用 | 偏移量要随场景尺度调整 |

::: warning 安全步进的边界：`map(p)` 返回的不一定是安全距离
上面 `t += d` 只有在 `map(p)` 返回**可靠的距离或保守距离估计**时才是安全的步长。各类函数的安全性：

![Ray Marching 安全步长的四级阶梯：精确 SDF 与保守估计可直接用，近似距离场需验证，普通噪声绝不能当步长](/glsl/figures/25-raymarch-safety.svg)

**图解 ·** 按安全性从高到低排：越往下，`t += d` 越容易穿面——普通噪声函数的值根本不是距离。

| 函数类型 | 能否直接当安全步长 | 说明 |
| --- | --- | --- |
| 精确 SDF（如 `sdSphere`、`sdBox`） | 可以 | 返回值严格等于到表面的最短距离 |
| 保守距离估计 | 可以 | 返回值 ≥ 真实距离，不会穿过表面 |
| 近似距离场（复合运算后） | 需要验证 | 符号正确但数值不一定严格等于距离，步进可能穿面 |
| 普通噪声函数 | **不可以** | 噪声值不是距离，直接当步长会穿面或漏面 |

:::

::: warning 代价
Ray Marching 每个片元都要跑几十次 SDF 求值，开销远高于普通光栅化。它适合做全屏程序化场景（云、流体、分形），不适合替代常规模型渲染。移动端尤其要控制步数和分辨率。
:::

::: tip 知识关联
Ray Marching 把"距离场"从二维推进到三维，是很多体积云、程序化星球、SDF 角色渲染的基础。想动手看真实效果，可到 [交互演示总览](</11-交互实验室/01 · 交互演示总览>) 找相关资料；完整的 SDF 场景落地见第 9 章综合项目。
:::

<a id="ch07-s3"></a>

## 第 3 节 · 光照与材质

自己在 Shader 里实现光照模型——理解 PBR 材质背后到底在算什么。
::: info 学习目标
掌握 Lambert / Phong / Blinn-Phong / Fresnel，理解坐标空间约定与 PBR 的边界。
:::

### 1. 坐标空间约定：光照计算的前提

```glsl
float diffuse = dot(normal, lightDir);
```

这段代码只有在两个向量<strong>处于同一个坐标空间</strong>时才有意义——就像拿北京时间和伦敦时间直接相减，得到的不是时差。本章统一约定五条（每条都对应一个真实翻车现场）：

- 所有参与光照计算的方向向量必须归一化（不归一化的长度会污染点积结果）。
- 法线和光线方向必须处于同一坐标空间——如果 `vNormal` 和 `vPosition` 是相机空间数据，光源位置也必须转换到相机空间，不能把世界空间光源位置直接拿来算。
- 位置向量和方向向量不能混淆（光线方向 = 光源位置 − 表面位置，注意是"减"不是"加"）。
- 非均匀缩放下，法线需要通过 `normalMatrix` 变换，不能直接用 `modelViewMatrix`（第 3 章）。
- 插值后的法线在片元着色器中通常还需要重新归一化（插值会破坏长度）。

这能把第 3 章的 `normalMatrix`、第 5 章的 Varying 和第 6 章的 Shader 工程串起来。

### 2. Lambert 漫反射

最基础的光照：

```glsl
vec3 N = normalize(vNormal);              // 表面法线，指向表面外侧
vec3 L = normalize(uLightPosition - vPosition); // 从表面指向光源

float diffuse = max(dot(N, L), 0.0);

vec3 finalColor = uColor * diffuse;
```

- `N` 与 `L` 必须归一化、同一坐标空间。
- 点积小于 0 时，表示光线位于表面背面，`max(..., 0.0)` 截断为 0，不产生正向漫反射。

### 3. Phong 与 Blinn-Phong：两个模型分开讲

**Phong：反射向量模型**

```glsl
vec3 R = reflect(-L, N);                  // 反射向量
float spec = pow(max(dot(R, V), 0.0), n); // S = max(R·V, 0)^n
```

使用反射向量 `R` 和视线方向 `V` 计算高光。

**Blinn-Phong：半角向量模型**

```glsl
vec3 H = normalize(L + V);                // 半角向量
float spec = pow(max(dot(N, H), 0.0), n); // S = max(N·H, 0)^n
```

使用光线方向和视线方向的半角向量 `H` 计算高光。

::: warning 别混为一谈
很多教程把两者混着写。Blinn-Phong 通常更常用（计算更稳、效果接近），但它们是不同的模型——标题里写 Phong、代码里却是 Blinn-Phong，只会让读者困惑。高光指数 `n` 越大，高光通常越集中、越锐利。
:::

### 4. Fresnel 边缘光：艺术化公式与 Schlick 近似

常见的艺术化边缘光近似公式（注意 `max` 截断）：

```glsl
float fresnel = pow(
    1.0 - max(dot(N, V), 0.0),
    uPower
);
```

其中 `N`、`V` 都必须归一化并处于同一坐标空间。

更接近物理反射行为的 Schlick 近似：

```glsl
// F = F0 + (1 - F0) * pow(1 - max(dot(N, V), 0.0), 5.0)
float F = F0 + (1.0 - F0) * pow(1.0 - max(dot(N, V), 0.0), 5.0);
```

`F0` 表示正视角下的基础反射率。要分清：

- 简单 Fresnel 边缘光主要用于视觉特效（全息、能量护盾）。
- Schlick Fresnel 是更接近物理反射行为的近似模型。
- PBR 材质会把 Fresnel 纳入反射计算，而不是简单叠加一层边缘颜色。

![图 26-1　Fresnel 用 `pow(1.0 - dot(N, V), power)` 让边缘发光，是项目 3、6 的核心技术。](/glsl/figures/fig-ch26-1.jpg)

**图 26-1　Fresnel 用 `pow(1.0 - dot(N, V), power)` 让边缘发光，是项目 3、6 的核心技术。**


### 5. PBR 简述：两个参数不等于完整 PBR

| 概念 | 作用 |
|---|---|
| Base Color | 表面基础颜色 |
| Metallic | 金属属性（金属还是非金属） |
| Roughness | 表面粗糙程度（高光是锐利还是弥散） |
| Normal | 表面朝向 |
| Fresnel | 视角相关的反射变化 |
| Energy Conservation | 能量守恒（反射+透射+吸收总量守恒） |

::: warning 边界
自己实现 Lambert、Blinn-Phong，<strong>并不等于自己实现了 PBR</strong>。PBR 还涉及微表面模型、法线分布函数、几何遮蔽项、菲涅耳项以及能量守恒等内容。别误以为 Metallic 和 Roughness 两个参数就构成了完整 PBR。下一节把这条完整链条逐个拆给你——**你不需要背公式，但要知道每个环节在解决什么问题**。
:::

### 6. 完整 PBR 学习链：从效果倒着推出来

前面 5 小节给了你概念。这一节换个方向：**不从公式出发，从"我想做一个以假乱真的金属球"这个效果出发，一步步问"还差什么"**——每差一样，就逼出 PBR 的一个环节。走完这条链，你就知道 Cook-Torrance 那些名词各自在替你解决什么问题。

::: tip 阅读约定
下面出现的公式只是给你看"它长什么样"，**不用背、不用手推**。真要用时，Three.js 的 `MeshStandardMaterial` 已经帮你算好了；自己写 Shader 时直接套用现成实现即可。你要记住的是每一格的"为什么需要它"。
:::

**第一步：想让高光随粗糙度变——光靠 `shininess` 不够**

Blinn-Phong 用一个手调的 `shininess` 幂次控制高光大小，调大调小全凭手感，和"粗糙度"这个物理量没有对应关系。要让它有物理意义，就得换个模型：把表面看成无数个朝向随机的小镜子（**微表面模型**）。粗糙＝小镜子朝向乱，高光就散得开；光滑＝朝向齐，高光就集中。

描述"这些小镜子朝向怎么分布"的函数，就是**法线分布函数（NDF）**。业界默认用 **GGX**——因为它的高光有一个自然的"长尾"，比老的高斯模型更接近真实材质。这一步逼出：`D_GGX`。

**第二步：不能让高光凭空变亮——归一化分母**

微表面反射的光，不能超过照进来的光。如果只把 D、F、G 三项乘起来，某些角度会算出大于 1 的亮度，画面出现"越调越亮"的假象。所以公式底下要除以 `4 · NdotL · NdotV`，把镜面 BRDF 归一化到合理范围。

::: warning 一个容易说错的地方
这个 `4·NdotL·NdotV` 只是**微表面镜面项的归一化分母**，别把它直接等同于"能量守恒"的全部。能量守恒是一整套约束：反射出去的总能量不能超过入射能量，它体现在**漫反射与镜面反射的能量分配**（Metallic-Roughness 工作流里是 `kd = (1 − F) × (1 − metallic)`，金属不产生漫反射）、Fresnel、以及这个归一化分母等多处。分母只是其中一环。
:::

这一步逼出：那个归一化分母。

**第三步：凹凸表面会互相挡光——几何遮蔽**

微表面不全是平的：凸起会挡住斜射的光，凹陷处反射出去的光会被邻近凸起挡住。掠射角（视线贴着表面）时这个效应特别明显，边缘会不自然地发亮。补一个 **Smith 几何项** `G`，专门按视角和粗糙度把这种遮挡算进去。这一步逼出：`G_Smith`。

**第四步：边缘反射更强——菲涅尔**

你在第 3 节已经学过 Fresnel。在 PBR 里它不是可选的边缘装饰，而是必须进反射计算的一项：视线越接近掠射角，反射率越高，所有材质都如此。用 **Schlick 近似** `F = F0 + (1−F0)(1−cosθ)^5` 就够了。这一步逼出：`F_Schlick`。

**把四步拼起来，就是 Cook-Torrance BRDF**

| 环节 | 公式里的符号 | 它替你解决什么 | 缺了会怎样 |
|---|---|---|---|
| 法线分布 D | `D_GGX` | 高光的形状与大小跟着粗糙度变 | 高光大小只能手调，没有物理意义 |
| 几何遮蔽 G | `G_Smith` | 凹凸表面的自遮挡，边缘衰减 | 边缘不自然发亮 |
| 菲涅尔 F | `F_Schlick` | 掠射角反射增强 | 材质少了"真实感"的关键一维 |
| 归一化分母 | `/ (4·NdotL·NdotV)` | 把镜面 BRDF 归一化到合理范围（能量守恒的一环） | 某些角度过曝、越调越亮 |

```glsl
// Cook-Torrance 镜面反射项——直接用，不必手推
float D_GGX(float NoH, float rough) {
  float a = rough * rough;
  float a2 = a * a;
  float d = NoH * NoH * (a2 - 1.0) + 1.0;
  return a2 / (3.14159 * d * d);
}
float G_Smith(float NoV, float NoL, float rough) {
  float k = (rough + 1.0) * (rough + 1.0) / 8.0;
  float gv = NoV / (NoV * (1.0 - k) + k);
  float gl = NoL / (NoL * (1.0 - k) + k);
  return gv * gl;
}
vec3 F_Schlick(float cosT, vec3 F0) {
  return F0 + (1.0 - F0) * pow(1.0 - cosT, 5.0);
}
vec3 cookTorrance(vec3 N, vec3 V, vec3 L, float rough, vec3 F0) {
  vec3  H   = normalize(V + L);
  float NoV = max(dot(N, V), 0.0);
  float NoL = max(dot(N, L), 0.0);
  float NoH = max(dot(N, H), 0.0);
  float VoH = max(dot(V, H), 0.0);
  float D = D_GGX(NoH, rough);
  float G = G_Smith(NoV, NoL, rough);
  vec3  F = F_Schlick(VoH, F0);
  return (D * G * F) / max(4.0 * NoV * NoL, 1e-4); // 微表面 BRDF 归一化分母（能量守恒的一环）
}
```

**第五步：想让表面有细小凹凸——法线贴图与 TBN**

上面所有计算都依赖法线 `N`。如果模型表面有一道道划痕、毛孔，几何法线是平的，光照就平，看起来像塑料贴纸。办法是用**法线贴图**在每像素给出一个" perturbed 法线"。但贴图里存的法线是**切线空间**的（相对表面局部坐标），要先转到世界/视图空间才能用——负责这个转换的就是 **TBN 矩阵**（Tangent / Bitangent / Normal 三个基向量）。这一步逼出：`TBN`。

::: tip 为什么这一步必须在 PBR 里讲
Lambert / Phong 用的是几何法线，TBN 可有可无；一到 PBR，高光对法线极其敏感，没有法线贴图的高光会"平得发假"。所以报告把 TBN 与法线贴图列为 PBR 必补项。Three.js 的 `MeshStandardMaterial.normalMap` 已内置 TBN；只有自己写 Shader 时才需要手动构造。
:::

**第六步（进阶）：想把环境也反射出来——IBL / HDR / Tone Mapping**

前五步只算了灯光直射。但真实金属会反射周围环境——空旷的房间和热闹的街道，同一块金属看起来完全不同。补上这三样，才到商用品质：

| 环节 | 解决什么 | 在 Three.js 里的位置 |
|---|---|---|
| **IBL**（基于图像的光照） | 用环境贴图提供反射和漫反射环境光 | `scene.environment` + `PMREMGenerator` |
| **HDR 环境光照** | 保留超过 1.0 的亮度（窗、灯），否则反射没有亮点 | `RGBELoader` 加载 `.hdr` |
| **Tone Mapping** | 把 HDR 的高动态范围压回屏幕能显示的范围 | `renderer.toneMapping = THREE.ACESFilmicToneMapping` |

::: warning 一个常见坑
roughness 和 mipmap 级别**不是**简单的一一对应，实际映射受 PMREM 生成方式影响。别在 Shader 里自己硬套 `level = roughness * N`。把环境图交给 `PMREMGenerator`，让 Three.js 算。
:::

**再往里一层：把公式各部分的能量关系对上**

到这里你已经能套用公式了。但如果想真正理解"能量守恒"这四个字，还有四个关系值得知道——不用推导，知道它们各自在管什么就行：

| 关系 | 它在管什么 | 为什么重要 |
|---|---|---|
| **漫反射 / 镜面反射如何分配能量** | `kd = (1 − F) × (1 − metallic)`：反射越强、金属度越高，留给漫反射的能量越少 | 这是能量守恒最核心的体现——两者是此消彼长，金属更是完全没有漫反射 |
| **Metallic 工作流里的 F0** | 非金属 F0 固定约 0.04，金属 F0 用基础色 | 决定了"金属度高时漫反射趋近于零"，Physically Based 的关键约定 |
| **Roughness 与微表面参数 α** | `α = roughness²` 再进入 `D_GGX` | 平方让低粗糙度区的高光变化更平缓，符合 artist 的调参直觉 |
| **BRDF 积分与 IBL 预计算** | IBL 把积分拆成三份：辐照度卷积、按粗糙度预过滤的环境 mip、BRDF LUT | 解释了为什么 Three.js 要 PMREM + LUT 两步——实时算积分太贵 |

::: tip 不用变成数学论文
这四点的目的不是让你手推积分，而是让你看到：`4·NdotL·NdotV` 只是能量守恒链条上的**一环**，真正的守恒还靠 `kd = (1 − F) × (1 − metallic)` 的分配、F0 的约定和 BRDF 归一化共同保证。能说出"能量在漫反射和镜面之间按 Fresnel 分配，金属不产生漫反射"，就已经超过大多数只会背公式的人。
:::

**这条链走完，你得到的能力**

不是"我会背 Cook-Torrance 公式"，而是：**看到一块金属不够真实，你能判断是缺高光形状（D）、缺遮挡（G）、缺边缘反射（F），还是根本没给环境反射（IBL）**——然后针对性地调，不是乱试参数。

<a id="ch07-s4"></a>

## 第 4 节 · 高级渲染效果（预览）

把前面的技术组合起来，先认识一组可直接复用的特效思路（完整落地在第 9 章的六个综合项目里）：

| 特效 | 关键技术 |
| --- | --- |
| 扫描线 | `fract(uv.y * N - uTime)` + 窄带高亮 |
| 边缘发光 | Fresnel（第 3 节） |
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


::: tip 知识关联
到这里，你已经具备阅读常见 GLSL 特效代码、理解核心算法并尝试修改参数的基础能力。第 9 章的 6 个项目会把这些能力落地成完整作品——但体积渲染、复杂阴影、屏幕空间算法、GPU 粒子、深度重建等高级主题仍需后续专题深入。
:::

## 动手试试 · 噪声与 SDF 交互演示

先在编辑器里**自己改 FBM 的层数和频率**：把 `fbm()` 循环里的 `5` 改成 `2`，看细节怎么消失；再把 `4.0` 改成 `8.0`，看频率怎么变。这就是本章的核心手感。

<ShaderPlayground preset="noise" :height="400" />

改完再看完整演示：切换两种模式——FBM 噪声看 Value Noise 多层叠加（拖层数看细节增减）；SDF 融合看两个圆用 smin 平滑融合（拖 k 看融合区宽窄）。所有代码与正文一致。

<iframe src="../glsl/playground/ch08-noise-sdf.html" width="100%" height="480" style="border:1px solid #30363d;border-radius:8px;background:#0d1117" title="ch08-noise-sdf"></iframe>

::: tip 提示
iframe 内的场景用 Three.js r187（CDN 加载），支持鼠标旋转视角。移动端高度可能偏小，建议横屏或电脑端体验。
:::

## 效果组合示例：能量护盾

把需求拆成独立层，每层单独验证再组合：

1. **主体透明感**：透明度、混合方式、深度写入策略。
2. **轮廓增强**：法线与视线夹角形成 Fresnel/Rim 遮罩。
3. **内部流动**：UV 或局部坐标驱动噪声。
4. **扫描环**：距离/坐标函数与时间控制。
5. **局部闪烁**：稳定噪声加时间脉冲。
6. **辉光**：自发光输出配合后期 Bloom——不要误以为仅提高颜色数值就必然产生屏幕外辉光。

透明对象还要检查排序、depthWrite、depthTest、双面渲染和混合模式；不存在适用于所有护盾的唯一设置。这就是本系列的核心方式：**把视觉目标拆成几类变化，每类变化选一个工具**。

::: tip 本篇能力验收
给定"云雾地形""扫描护盾""程序化 HUD"三个需求，分别写出算法选择表：哪些部分用噪声、哪些用 SDF、哪些用光照或后期；说明坐标输入、性能风险和替代方案。通过标准：既能解释为什么选某种算法，也能判断何时不该用它。
:::


## 本章练习


按难度递进排列——先熟悉基本运算，再练综合应用。


### 练习 1（入门）
用 `fbm(uv * 3.0 + uTime * 0.1)` 做一片缓慢流动的云雾；把叠加层数从 3 改到 6 观察细节；再只修改 frequency 和 amplitude，观察云雾、地形的形态变化。


### 练习 2（进阶）
依次完成：圆形、圆环（两个 sdCircle 做差集）、圆角矩形（sdBox + 圆角）、两个圆随时间相向运动 + `smin` 的"水滴融合又分离"动画。


### 练习 3（综合）
用 Fresnel 公式给一个球加边缘光，把 `power` 从 2 调到 5，观察光带是变宽还是变窄。


### 练习 4（综合）
选一个特效（推荐流光），结合 FBM 噪声给它加上"粗细不均"的变化，让它更自然。

## 常见误区

- 把 Hash 随机当连续噪声，画面出现硬噪点。
- FBM 代码里调用没定义的 `noise()`，或忽略移动端性能盲目加层数。
- 把 Phong 和 Blinn-Phong 混为一谈。
- Fresnel 指数调得越大却期待边缘更宽。
- 在不同坐标空间的向量之间直接点积。

## 读后自检

- 能说出 Hash 与噪声的区别，并独立写出 valueNoise 的四步链。
- 能解释 Octave / Frequency / Amplitude / Lacunarity / Persistence。
- 能用 smin 融合两个 SDF 图形，知道 k 的含义。
- 能说出 Phong 与 Blinn-Phong 的区别，以及 Fresnel 艺术化公式与 Schlick 近似的差别。
- 能复述光照计算的坐标空间五条约定。
- 给定一个效果，能拆成几类视觉变化并分别选噪声/SDF/光照工具，说明何时不该用某算法。
- 能说出 Fresnel 边缘光作为艺术近似与物理 Fresnel 的区别。

## 下一站

- 继续学习：[调试、性能与速查](</14-GLSL教程/08 · 调试、性能与速查>)
- 回看地图：[GLSL 教程总览](/14-GLSL教程/)

**依据与校验**：Three.js r187 ｜ GLSL ES 1.00 / 3.00 规范要点 ｜ [Three.js ShaderMaterial 文档](https://threejs.org/docs/pages/ShaderMaterial.html) ｜ 校验 2026-12-17 ｜ 复现：按正文最小着色器在 r187 场景运行 <!-- authority -->
