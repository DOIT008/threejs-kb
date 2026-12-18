---
type: reference
description: ColorManagement 全局色彩管理器的属性、转换方法与自定义色彩空间速查，r187。
template: manual
---

# API 25 · ColorManagement 全参考

> **查什么**：`THREE.ColorManagement` 全局单例的属性与转换方法——`enabled`、`workingColorSpace`、`convert()`、`define()`，以及它和 `texture.colorSpace`、`renderer.outputColorSpace` 的分工。 官方 API 可对照：[ColorManagement](https://threejs.org/docs/pages/ColorManagement.html) · [源码 ColorManagement.js（r187）](https://github.com/mrdoob/three.js/blob/r187/src/math/ColorManagement.js)（便于后续版本升级比对）。
>
> **什么时候看**：画面发灰、偏暗、过曝，或要搞清楚 sRGB / 线性空间到底在哪一层转换时 ｜ **什么时候跳过**：只想给材质填个颜色——先看 [API 01 · 全局约定与常量](</06-API速查手册/API 01 · 全局约定与常量>)
> **知识链路**：[13-03 · 色彩管理：为什么画面会偏暗偏色](</13-原理解释/03 · 色彩管理：为什么画面会偏暗偏色>) → **本篇 API 25 · ColorManagement 全参考** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 已理解「画面发灰 / 偏色」多半是色彩空间问题
- 想系统搞懂线性工作流

## 常见误区
- 只改 outputColorSpace 不改贴图声明——链路两端不匹配照样偏色
- 把 sRGB 值当线性值喂给材质——中间的 toneMapping / conversion 全错

## 读后自检
- 能说出「纹理声明 → 线性工作 → toneMapping → sRGB 输出」四步链路
- 知道 `ColorManagement.enabled` 与 `THREE.ColorManagement` 的开关语义

## 下一站
- [色彩管理：为什么画面会偏暗偏色](</13-原理解释/03 · 色彩管理：为什么画面会偏暗偏色>)——原理深入
- [WebGLRenderer 全参数](</06-API速查手册/API 05 · WebGLRenderer 全参数>)——渲染器端色彩开关
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 让整条颜色管线正确工作 | 保持 `ColorManagement.enabled = true`（默认） | 别关掉——关掉后 sRGB→线性转换整条链路失效，画面普遍发灰 |
| 颜色贴图（map / emissiveMap）显示偏暗 | `texture.colorSpace = THREE.SRGBColorSpace` | 别用 `NoColorSpace`——少了 sRGB 解码，贴图会偏暗、对比过强 |
| 数据贴图（normalMap / roughnessMap） | 保持 `THREE.NoColorSpace`（默认） | 别设 `SRGBColorSpace`——数据被当颜色转换，法线方向错乱 |
| 想把一个颜色从一个空间转到另一个 | `ColorManagement.convert(color, from, to)`（原地修改并返回 `color`） | 别手动做 `pow(c, 2.2)` 近似——gamma 2.2 不等于真正的 sRGB 传递函数 |
| 注册自定义色彩空间 | `ColorManagement.define({ name: {...} })` | 别直接改 `spaces`——用 `define()` 才会正确 `Object.assign` 合并 |
| 读某个空间的亮度系数 | `getLuminanceCoefficients(target, colorSpace)` | 别写死 `0.2126/0.7152/0.0722`——自定义空间的系数可能不同 |

::: warning 一个高频误区
`ColorManagement` 管的是**全局开关与色彩空间定义**，不是直接设到贴图上的属性。真正决定「这张贴图要不要做 sRGB 解码」的是 `texture.colorSpace`；决定「最终输出到屏幕用什么空间」的是 `renderer.outputColorSpace`。三者分工不同：本页这个单例是底层引擎，贴图/渲染器是你在业务代码里实际接触的开关。想搞清楚三者怎么串起来，看 [13-03 · 色彩管理](</13-原理解释/03 · 色彩管理：为什么画面会偏暗偏色>)。
:::

## 一、它是什么

`THREE.ColorManagement` 是一个**全局单例**（不是需要 `new` 的类）。Three.js 在初始化时创建好它，全站共享一份。它负责两件事：

1. 维护「工作色彩空间」（默认线性 sRGB）与一组已注册色彩空间的定义；
2. 提供在这些空间之间转换颜色的方法。

所有 `Color`、材质颜色、贴图、`renderer.outputColorSpace` 的最终转换，底层都会走到这个单例。

```js
import * as THREE from 'three'

THREE.ColorManagement.enabled          // true —— 全局开关
THREE.ColorManagement.workingColorSpace // 'srgb-linear'（LinearSRGBColorSpace）
THREE.ColorManagement.spaces            // 已注册色彩空间的定义表
```

## 二、属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `enabled` | `boolean` | `true` | 全局开关。设为 `false` 时 `convert()` 直接返回原颜色，不做任何转换 |
| `workingColorSpace` | `ColorSpace` | `LinearSRGBColorSpace` | 工作空间，Three.js 内部线性计算都在这个空间进行 |
| `spaces` | `object` | 含 `srgb-linear` / `srgb` | 色彩空间定义表，每项含 `primaries`、`transfer`、`toXYZ`、`fromXYZ`、`luminanceCoefficients` 等 |

::: warning 不要随便关 `enabled`
关掉 `ColorManagement.enabled` 会让颜色管线退回旧版行为：贴图不做 sRGB 解码、线性计算不成立、光照结果偏灰。除非你在复刻某个遗留项目的画面，否则保持默认 `true`。
:::

## 三、转换方法（公开 API）

r187 源码里，`ColorManagement` 对外暴露的方法如下（均为对象上的函数，调用时 `this` 指向单例）：

| 方法 | 签名 | 作用 |
| --- | --- | --- |
| `convert` | `(color, sourceColorSpace, targetColorSpace) → Color` | 把 `color` 从源空间转到目标空间，**原地修改并返回同一个 `color` 对象** |
| `workingToColorSpace` | `(color, targetColorSpace) → Color` | 从工作空间转到目标空间，等价于 `convert(color, workingColorSpace, target)` |
| `colorSpaceToWorking` | `(color, sourceColorSpace) → Color` | 从某空间转到工作空间，等价于 `convert(color, source, workingColorSpace)` |
| `getPrimaries` | `(colorSpace) → number[]` | 取该空间的色度坐标 `[rx, ry, gx, gy, bx, by]` |
| `getTransfer` | `(colorSpace) → TransferFunction` | 取传递函数（sRGB / Linear）。`NoColorSpace` 返回 `LinearTransfer` |
| `getToneMappingMode` | `(colorSpace) → 'extended' \| 'standard'` | 取该空间推荐的色调映射模式，未定义时返回 `'standard'` |
| `getLuminanceCoefficients` | `(target: Vector3, colorSpace?) → Vector3` | 把该空间的 RGB 亮度系数写进 `target` 并返回，默认取工作空间 |
| `define` | `(colorSpaces: object) → void` | 注册/扩展色彩空间定义，内部是 `Object.assign(this.spaces, colorSpaces)` |

```js
import * as THREE from 'three'
const CM = THREE.ColorManagement

// 把一个 linear-sRGB 颜色转到 sRGB 空间（原地修改）
const c = new THREE.Color(0.5, 0.25, 0.1)
CM.workingToColorSpace(c, THREE.SRGBColorSpace)

// 反向：从 sRGB 转回工作空间
CM.colorSpaceToWorking(c, THREE.SRGBColorSpace)

// 显式指定源与目标
CM.convert(c, THREE.SRGBColorSpace, THREE.LinearSRGBColorSpace)

// 读亮度系数（写进一个 Vector3）
const lum = new THREE.Vector3()
CM.getLuminanceCoefficients(lum) // lum = (0.2126, 0.7152, 0.0722)

// 注册一个自定义空间（需要完整的 primaries / transfer / 矩阵定义）
CM.define({
  mySpace: {
    primaries: [/* rx ry gx gy bx by */],
    transfer: THREE.SRGBTransfer,
    toXYZ: /* Matrix3 */,
    fromXYZ: /* Matrix3 */,
    luminanceCoefficients: [/* ... */],
  },
})
```

::: tip 原地修改要留意
`convert()` / `workingToColorSpace()` / `colorSpaceToWorking()` 都会**直接改传入的 `color`** 并返回它。如果你还要保留原值，先 `color.clone()` 再传进去。
:::

## 四、内部方法（了解即可）

源码里还有三个以 `_` 开头的方法，供 Three.js 内部使用，业务代码不应依赖：

| 方法 | 作用 |
| --- | --- |
| `_getMatrix(target, source, target)` | 取源到目标的转换矩阵 = `fromXYZ(target) × toXYZ(source)` |
| `_getDrawingBufferColorSpace(colorSpace)` | 取输出色空间的 drawing buffer 空间配置 |
| `_getUnpackColorSpace(colorSpace?)` | 取工作空间的贴图解包空间配置 |

::: warning 内部方法不保证稳定
带 `_` 前缀的方法属于实现细节，版本升级时可能改名或移除。需要类似能力时优先用公开的 `convert()` 系列。
:::

## 五、它和 texture.colorSpace / renderer.outputColorSpace 的分工

这是最容易混淆的一处，三者层次不同：

| 层次 | 对象 | 你写的代码 | 负责什么 |
| --- | --- | --- | --- |
| 全局引擎 | `ColorManagement` | `enabled` / `workingColorSpace` | 开关 + 定义 + 底层转换算法 |
| 输入贴图 | `Texture` | `texture.colorSpace = SRGBColorSpace` | 这张图要不要做 sRGB 解码 |
| 输出画面 | `WebGLRenderer` | `renderer.outputColorSpace = SRGBColorSpace` | 最终画到屏幕前要不要编码回 sRGB |

一句话：**贴图管输入、渲染器管输出、ColorManagement 管中间的转换规则**。三者里任何一层设错，都会体现为画面偏暗、发灰或过曝。完整推导见 [13-03 · 色彩管理](</13-原理解释/03 · 色彩管理：为什么画面会偏暗偏色>)。

::: details 附录：相关 API 与延伸阅读

**延伸**

- **原理**：[13-03 · 色彩管理：为什么画面会偏暗偏色](</13-原理解释/03 · 色彩管理：为什么画面会偏暗偏色>)
- **本篇 API**：[API 01 · 全局约定与常量](</06-API速查手册/API 01 · 全局约定与常量>) · [API 11 · 数学工具类全参考](</06-API速查手册/API 11 · 数学工具类全参考>) · [API 10 · 纹理与加载器全参考](</06-API速查手册/API 10 · 纹理与加载器全参考>)
- **常见搭配**：`texture.colorSpace`（输入）+ `renderer.outputColorSpace`（输出）+ 本页单例（转换规则）三者配套；排错见 [00-03 · 常见错误速查](</00-学习路径/03 · 常见错误速查>)

**依据与校验**：Three.js r187 ｜ 官方 API：[ColorManagement 文档](https://threejs.org/docs/pages/ColorManagement.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码在控制台调用 `THREE.ColorManagement.convert()` 验证 <!-- authority -->

:::
