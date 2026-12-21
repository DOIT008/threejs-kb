---
type: tutorial
title: 数据通道：Attribute、Uniform 与 Varying
description: 搞清楚数据怎么从 JavaScript 进入 Shader，又怎么从顶点传到片元，这是读懂任何 Shader 的钥匙。
level: 入门
template: manual
pageClass: glsl-page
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
> **一句话心智模型**：Attribute 每个顶点一份，Uniform 在一次绘制调用内共享，Varying 由顶点写出并在三角形内部插值后给片元读入。 <!-- kb-oneliner -->
>
> **知识链路**：[渲染管线：从顶点到像素](</14-GLSL教程/04 · 渲染管线：从顶点到像素>) → <strong>本篇 数据通道：Attribute、Uniform 与 Varying</strong> → [UV、纹理与程序化图形](</14-GLSL教程/06 · UV、纹理与程序化图形>) ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识

- [渲染管线](</14-GLSL教程/04 · 渲染管线：从顶点到像素>)

## 本模块地图

![三种数据通道的生命周期：每顶点、一次绘制共享、插值传递](/glsl/figures/08-three-channels-advanced.svg)

**图 5-0 ·** 三种数据通道的生命周期：每顶点、一次绘制共享、插值传递

<a id="ch05-s1"></a>

## 第 1 节 · Attribute

Attribute 是每个顶点各自不同的数据，从几何体传入 Vertex Shader。
::: info 学习目标
理解顶点属性的概念，认识 BufferGeometry 与 Attribute 的关系，会用 JavaScript 创建并传递自定义顶点属性。
:::

### 1. 什么是 Attribute

Attribute（顶点属性）是<strong>绑定在每个顶点上的数据</strong>——每个顶点都有一份，彼此不同。Three.js 的几何体自带三个常用属性：

- `position`：顶点位置（通常是 `vec3`）
- `normal`：顶点法线（光照用，通常是 `vec3`）
- `uv`：纹理坐标（第 6 章《UV、纹理与程序化图形》，通常是 `vec2`）

在 ShaderMaterial 里，这些属性由 Three.js 自动声明，你直接使用即可；在 RawShaderMaterial 里需要自己声明（第 7 章《在 Three.js 中写 ShaderMaterial》讲两者的差别）。

### 2. BufferGeometry 与 Attribute：aHeight 从哪里来

只看 Shader 代码会问一个关键问题：**`aHeight` 这个数据是谁准备的？** 答案是 JavaScript——数据先躺在 `Float32Array` 里，再由 `BufferGeometry.setAttribute()` 绑定到几何体上，最后 Vertex Shader 才能读到它。

**JavaScript：**

```js
const geometry = new THREE.SphereGeometry(1, 32, 32);

const count = geometry.attributes.position.count;
const heights = new Float32Array(count);

for (let i = 0; i < count; i++) {
    heights[i] = Math.random() * 0.2;
}

geometry.setAttribute(
    'aHeight',
    new THREE.BufferAttribute(heights, 1)
);
```

**Vertex Shader：**

```glsl
attribute float aHeight;

void main() {
    vec3 p = position;
    p.y += aHeight;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
```

这里有几个必须理解的细节：

- **数据数量必须与几何体顶点数量对应**：`heights` 的长度等于 `position.count`，多一个少一个都会出问题。
- **`itemSize` 表示每个顶点的数据分量数量**：`new THREE.BufferAttribute(heights, 1)` 中的 `1` 表示每个顶点一个 `float`；如果传顶点颜色，就是 `3`（对应 `vec3`）。
- **`position` 通常是 `vec3`，`uv` 通常是 `vec2`**：这就是它们在 GLSL 里声明的类型。
- **自定义 Attribute 的名字必须与 GLSL 声明完全一致**：JS 端写 `'aHeight'`，Shader 里必须写 `attribute float aHeight;`。
- **索引几何体的共享规则**：如果几何体使用索引（`geometry.index` 存在），同一批顶点会被多个三角形重复引用——`setAttribute` 按顶点存数据，索引决定哪些顶点参与绘制，所以一份属性服务多个三角形。

::: warning 常见错误
自定义 Attribute 忘记 `setAttribute`，或 JS 端名字与 Shader 声明拼写不一致，Shader 会读到未定义值或直接编译报错。
:::

### 3. 三种数据通道对比（核心插图）

![图 15-1　Attribute / Uniform / Varying 数据通道：CPU 准备数据，Attribute 逐顶点输入，Uniform 全局共享，Varying 经光栅化插值后传给片元着色器。](/glsl/figures/fig-data-channels.jpg)

**图 15-1　Attribute / Uniform / Varying 数据通道：CPU 准备数据，Attribute 逐顶点输入，Uniform 全局共享，Varying 经光栅化插值后传给片元着色器。**

::: tip 动手练习
思考：如果想让球体的每个顶点有随机的高低起伏，这个"随机高度"该用 Attribute、Uniform 还是 Varying？（提示：想想"每个顶点不同"这个特征，答案在本节第 2 小节已经给出。）
:::

<a id="ch05-s2"></a>

## 第 2 节 · Uniform

Uniform 是从 JavaScript 传进 Shader 的一次绘制共享参数，适合传递时间、颜色、矩阵、鼠标位置这类"整体参数"。
::: info 学习目标
掌握 Uniform 的声明与 JS 端传值，特别是时间 uTime 驱动动画，知道 Uniform 能传哪些类型的数据。
:::

### 1. 什么是 Uniform

Uniform 是<strong>一次绘制调用中对该次绘制的顶点着色器和片元着色器调用保持一致</strong>的数据。它适合传递时间、颜色、矩阵、鼠标位置这类"整体参数"。和 Attribute 的关键区别：<strong>Attribute 每顶点不同，Uniform 在一次绘制中全体相同</strong>（回看图 15-1）。

::: warning 精确表述：Uniform 不是"全局变量"
Uniform 的共享范围是<strong>一次 Draw Call</strong>，不是整个 GPU 的全局变量，也不是所有物体共享同一份值。两次绘制调用可以使用不同的 Uniform 值——例如两个 Mesh 使用不同材质参数，就可以拥有不同的 `uColor`。第 4 章《渲染管线》讲过 Draw Call：CPU 提交一次绘制命令，Uniform 只在这一次绘制内恒定。
:::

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
function animate(time) {
  uniforms.uTime.value = time * 0.001;
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
```

Shader 里 `uniform float uTime;` 声明，JS 里 `uniforms.uTime.value` 赋值，每帧更新 `value` 就能驱动动画。命名习惯加 `u` 前缀，一眼认出是 Uniform。注意动画循环里 `requestAnimationFrame(animate)` 的自我调用——时间数据就是这样持续传进 GPU 的。

### 3. Uniform 能传什么：JS/GLSL 类型映射表

Uniform 不只是传简单数值，矩阵、纹理都能传。记住这张表，后面学纹理、矩阵、光照时就不会突然遇到一堆新概念：

| GLSL 类型 | JavaScript 常见对应值 |
|---|---|
| `float` | Number |
| `int` | 整数 Number |
| `bool` | Boolean |
| `vec2` | `THREE.Vector2` |
| `vec3` | `THREE.Vector3` 或 `THREE.Color` |
| `vec4` | `THREE.Vector4` |
| `mat3` | `THREE.Matrix3` |
| `mat4` | `THREE.Matrix4` |
| `sampler2D` | `THREE.Texture` |

::: warning 常见错误
在 Shader 里声明了 Uniform 但 JS 端没传值，或名字拼错，Uniform 会是默认值，动画"不动"。检查两端名字是否完全一致。
:::

::: tip 动手练习
传一个 `uColor` 进去，在 Fragment Shader 里用它替换固定颜色，然后用 JS 做个按钮切换颜色。
:::

<a id="ch05-s3"></a>

## 第 3 节 · Varying

Varying 是 Vertex Shader 传给 Fragment Shader 的桥梁，中间会做插值。
::: info 学习目标
理解 Varying 的"顶点写出、片元读入、中间插值"机制，理解透视校正插值，会用 UV 生成渐变。
:::

### 1. 什么是 Varying 与插值

Vertex Shader 在每个顶点上写 Varying 值，Fragment Shader 在每个片元上读它。<strong>关键在于：两个顶点之间的片元，读到的是这两个顶点值的插值（平滑过渡）</strong>。这正是渐变、纹理映射能工作的原因。

![图 5-1　为什么 Varying 不能直接复制顶点值：片元需要三角形内部的连续插值，而不是最近顶点的离散颜色。](/glsl/figures/fig-varying-not-copy.jpg)

**图 5-1　为什么 Varying 不能直接复制顶点值：GPU 的透视校正插值为每个片元算出独立值，纹理与颜色才能连续。**

先看一个完整案例：一个三角形的三个顶点分别拥有红、绿、蓝三种颜色。

**Vertex Shader：**

```glsl
varying vec3 vColor;

void main() {
    vColor = color;  // color 是几何体自带的顶点颜色属性
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
```

**Fragment Shader：**

```glsl
varying vec3 vColor;

void main() {
    gl_FragColor = vec4(vColor, 1.0);
}
```

**JavaScript（三角形几何体 + 材质）：**

```js
const geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.7, -0.7, 0,   0.7, -0.7, 0,   0, 0.7, 0
], 3));
geometry.setAttribute('color', new THREE.Float32BufferAttribute([
    1, 0, 0,   0, 1, 0,   0, 0, 1
], 3));

const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    vertexColors: true   // 关键：开启后 Three.js 才注入 attribute vec3 color 声明
});
```

::: warning 常见错误：忘开 vertexColors
`ShaderMaterial` 默认只注入 `position`、`normal`、`uv` 的声明；读取几何体的顶点颜色属性 `color` 时，必须在材质选项里写 `vertexColors: true`，否则 Shader 里 `color` 未声明，直接编译报错。
:::

三个顶点的颜色不同，GPU 会在三角形内部生成插值后的颜色——你看到的不是三块纯色，而是连续渐变。

![图 17-1　Varying 插值：顶点输出的值在光栅化阶段自动做透视校正插值，三角形内部每个片元拿到独立值。](/glsl/figures/fig-varying-interpolation.jpg)

**图 17-1　Varying 插值：顶点输出的值在光栅化阶段自动做透视校正插值，三角形内部每个片元拿到独立值。**

### 2. 透视校正插值：为什么纹理在斜视角下不变形

这里有一个容易被忽略的重要概念：

::: tip 关键概念：默认插值是透视校正插值
Varying 的默认插值是<strong>透视校正插值</strong>，而不是简单地在屏幕空间做线性插值。打个比方：如果不做校正，斜着看一张贴图，UV 会"近处密、远处疏"地扭曲（就像铁轨向远方汇聚）。GPU 会拿顶点深度（1/w 值）做加权，让插值结果在透视投影下保持正确——所以斜视角下纹理依然规整，不会变形。
:::

GLSL 提供了几种插值限定符，初学时先认识前两个：

- `smooth`（默认）：平滑、透视校正插值。
- `flat`：不插值，使用图元的单一顶点值（哪个顶点由实现决定）。
- `noperspective`：非透视校正插值，在屏幕空间线性插值（很少用，了解即可）。

GLSL ES 1.00 的传统 `varying` 默认采用平滑插值；GLSL ES 3.00 才有更明确的 `in/out` 接口及插值限定符写法。另外，整数类型的接口还需要特别处理，不能简单套用普通浮点 varying 的规则。

### 3. 两端写法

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
用 Varying 传顶点法线到片元，配合第 8 章《噪声、SDF 与光照模型》里的点积做一个简单的明暗渐变。
:::

::: tip 知识关联
三通道对比到此完整：Attribute（每顶点、Vertex 读）、Uniform（一次绘制内共享、两端读）、Varying（Vertex→Fragment 插值）。这是读懂任何 Shader 的钥匙。
:::

<a id="ch05-s4"></a>

## 第 4 节 · ShaderMaterial 与 RawShaderMaterial

::: tip 边界说明
这一节回答的是"<strong>数据通道在 Three.js 材质里怎么落地</strong>"，属于工程衔接。两种材质的完整用法、动画实践和选型，在第 7 章《在 Three.js 中写 ShaderMaterial》系统展开。本节只讲与数据通道声明直接相关的差别，避免重复。
:::

数据通道的声明方式，取决于你用哪种材质。
::: info 学习目标
理解 ShaderMaterial 自动注入与 RawShaderMaterial 全手动声明的差别，避免"以为 Three.js 帮我准备好了一切"的误解。
:::

| 对比 | ShaderMaterial | RawShaderMaterial |
|---|---|---|
| Three.js 内置 GLSL 声明（position、uv、projectionMatrix 等） | 自动注入相关声明 | 需要自行声明 |
| 自定义 Attribute | 需要自己声明 | 需要自己声明 |
| 内置 Uniform（模型视图矩阵等） | Three.js 提供 | 需要自行处理声明和传递 |
| GLSL 代码控制权 | 较高 | 更高 |
| 入门推荐 | <badge color="success">优先学习</badge> | 后续深入 |

::: warning 关键澄清：ShaderMaterial 不会替你创建几何体属性
`ShaderMaterial` 并不是自动替你创建所有几何体属性。它只是提供 Three.js 对应的着色器声明和内置数据接口；几何体是否具有 `position`、`normal`、`uv` 等属性，仍然取决于实际 Geometry。自定义 Attribute（如上一节的 `aHeight`）两种材质都需要自己声明，区别只在内置声明。
:::

<a id="ch05-s5"></a>

## 第 5 节 · GLSL ES 1.00 与 3.00 的数据接口差异

::: tip 边界说明
这一节只讲<strong>数据接口关键字</strong>的版本差异，让你在读老代码和新代码时不至于懵。GLSL ES 3.00 的完整特性、如何在 Three.js 里启用、以及 GLSL 1.00 ≠ WebGL 1 的认知修正，在第 9 章《调试、性能与 GLSL 3.00》系统展开。
:::

前面几节的代码都是 GLSL ES 1.00 风格（`attribute` / `varying`）。如果用 GLSL ES 3.00，数据接口的关键字要换：

| 功能 | GLSL ES 1.00 | GLSL ES 3.00 |
|---|---|---|
| 顶点输入 | `attribute` | `in` |
| 顶点向片元输出 | `varying` | `out` |
| 片元接收数据 | `varying` | `in` |
| Uniform | `uniform` | `uniform`（不变） |

例如 GLSL ES 3.00 风格：

**Vertex Shader：**

```glsl
in vec3 position;
in vec2 uv;

out vec2 vUv;

void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
```

**Fragment Shader：**

```glsl
in vec2 vUv;

out vec4 fragColor;

void main() {
    fragColor = vec4(vUv, 0.0, 1.0);
}
```

::: warning 注意
Three.js 使用 GLSL ES 3.00 时还需要配置 `glslVersion: THREE.GLSL3`，且内置 Shader 声明与 1.00 不同。不能只把 `varying` 替换成 `in/out` 就认为所有代码都能直接运行——片元输出从 `gl_FragColor` 改为自定义 `out` 变量，全局的精度声明也要调整。第 9 章《调试、性能与 GLSL 3.00》会系统讲版本差异。
:::

## 综合练习：顶点颜色渐变球体

把三种数据通道串起来做一次完整的数据传递：

- [ ] 使用 Attribute 为每个顶点设置颜色（JS 端 `Float32Array` + `setAttribute`，itemSize 为 3）
- [ ] 使用 Uniform 控制整体颜色强度
- [ ] 使用 Varying 将顶点颜色传递到片元
- [ ] 在 Fragment Shader 中计算最终颜色（`vColor * uIntensity`）
- [ ] 修改 Uniform，观察整个球体的颜色变化

**验收目标**：能够独立解释每一份数据从 JavaScript 到 GPU，再到片元输出的全过程。

## 动手试试 · 数据通道交互演示

先在下面的编辑器里**自己改一行 GLSL**——把条纹方向从上下改成左右，立刻看效果；改坏了点「恢复初始」即可。这是本章的动手闭环：读代码 → 改代码 → 看结果 → 对答案。

<ShaderPlayground preset="channels" :height="400" />

改完再看完整演示：它把三种数据通道装进一个可拖滑杆的实时场景——uTime/uColorA/uColorB 是 Uniform（JS 每帧改 `.value`），顶点颜色是 Attribute（几何体一次性提供），两者经 Varying 插值混合成渐变。拖滑杆观察数据如何流动。

<iframe src="../glsl/playground/ch05-channels.html" width="100%" height="480" style="border:1px solid #30363d;border-radius:8px;background:#0d1117" title="ch05-channels"></iframe>

::: tip 提示
iframe 内的场景用 Three.js r187（CDN 加载），支持鼠标旋转视角。移动端高度可能偏小，建议横屏或电脑端体验。
:::

## 常见误区

- Shader 与 JS 端 uniform 名字拼写不一致，动画不动。
- 以为 Uniform 是全局变量——它只在一次 Draw Call 内恒定，不同绘制可以不同值。
- Varying 两端类型不一致导致链接失败。
- Vertex 里没给 varying 赋值却期望 Fragment 读到正常值。
- 以为 ShaderMaterial 会自动创建几何体属性——它只注入声明，属性是否存在取决于 Geometry。
- 读 `color` 顶点颜色属性却忘开 `vertexColors: true`，Shader 里 `color` 未声明直接编译报错。

## 读后自检

- 能说出三种通道的运行次数与可读位置。
- 能说出 Uniform 的共享范围是"一次 Draw Call"而非全局。
- 能用 JS 的 Float32Array + setAttribute 创建自定义 Attribute，并解释 itemSize。
- 能用 uTime 驱动一个简单动画。
- 能用 varying 把 UV 从顶点传给片元。
- 能说出默认 varying 插值是透视校正插值，以及 smooth/flat 的区别。

## 下一站

- 继续学习：[UV、纹理与程序化图形](</14-GLSL教程/06 · UV、纹理与程序化图形>)
- 回看地图：[GLSL 教程总览](/14-GLSL教程/)

**依据与校验**：Three.js r187 ｜ GLSL ES 1.00 / 3.00 规范要点 ｜ [Three.js ShaderMaterial 文档](https://threejs.org/docs/pages/ShaderMaterial.html) ｜ 校验 2026-12-17 ｜ 复现：按正文最小着色器在 r187 场景运行 <!-- authority -->
