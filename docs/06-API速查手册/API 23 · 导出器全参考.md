---
type: reference
description: GLTF、OBJ、STL、PLY、USDZ、DRACO 等导出器的用法与参数速查。
template: manual
---

# API 23 · 导出器全参考

> **查什么**：GLTF、OBJ、STL、PLY、USDZ、DRACO 等导出器的用法与参数速查。 官方 API 可对照：[GLTFExporter](https://threejs.org/docs/pages/GLTFExporter.html) · [OBJExporter](https://threejs.org/docs/pages/OBJExporter.html) · [STLExporter](https://threejs.org/docs/pages/STLExporter.html) · [PLYExporter](https://threejs.org/docs/pages/PLYExporter.html) · [USDZExporter](https://threejs.org/docs/pages/USDZExporter.html) · [DRACOExporter](https://threejs.org/docs/pages/DRACOExporter.html) · [EXRExporter](https://threejs.org/docs/pages/EXRExporter.html) · [KTX2Exporter](https://threejs.org/docs/pages/KTX2Exporter.html)（便于后续版本升级比对）。
>
> **什么时候看**：把场景导出成 GLTF / OBJ / STL 等文件时 ｜ **什么时候跳过**：不需要把场景导出下载——直接跳过
> **知识链路**：[02 · glTF 优化管线](</09-生产级专题/02 · glTF 优化管线>) → **本篇 API 23 · 导出器全参考** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 已会加载模型进场景
- 想把场景导出为 glTF / OBJ / PLY 给别的软件用

## 常见误区
- 导出器忘 `parse` 异步——GLTFExporter 导出大模型要用 Promise 链
- 导出后忘 dispose——导出过程会编译材质，不清理会泄漏显存

## 读后自检
- 能按目标软件选 GLTFExporter / OBJExporter /PLYExporter
- 知道导出前要 `scene.updateMatrixWorld` 否则变换丢失

## 下一站
- [加载外部模型](</04-进阶特性/12 · 加载外部模型>)——导出的逆过程
- [模型与资源专题](</15-核心专题/04 · 模型与资源专题>)——资产进出两端
## 选型速查查

| 你的需求 | 用哪个 | 产出 |
|---|---|---|
| 要带走完整场景（材质/贴图/动画/灯光/相机） | `GLTFExporter` | `.gltf`（JSON）或 `.glb`（二进制，**首选**） |
| 给 Blender/Maya 继续编辑，最简单通用的格式 | `OBJExporter` | `.obj` 文本（**不带头信息，材质另说**） |
| 3D 打印、CAD | `STLExporter` | `.stl`（ASCII 或 binary） |
| 点云、扫描数据（含顶点色） | `PLYExporter` | `.ply` |
| iOS AR（Quick Look 看模型） | `USDZExporter` | `.usdz` |
| 想进一步压缩 glTF 几何体 | `DRACOExporter` | Draco 编码字节（需外挂 encoder） |
| HDR 环境贴图 | `EXRExporter` | `.exr` |
| 压缩纹理 | `KTX2Exporter` | `.ktx2`（需外挂 encoder） |

## 一、GLTFExporter（最常用，导出完整场景）

glTF 是「3D 界的 JPEG」，`.glb` 是把 JSON + 二进制 + 贴图打包在一起的单一文件。它能保留材质、贴图、动画、骨骼、灯光、相机——**带走场景选它准没错**。

```js
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

const exporter = new GLTFExporter();

// 推荐：parseAsync（r187 已支持，Promise 写法最省心）
const glb = await exporter.parseAsync(scene, {
  binary: true,            // true=返回 ArrayBuffer(.glb)；false=返回 JSON 对象(.gltf)
  onlyVisible: true,       // 只导出 visible 的物体（默认 true）
  maxTextureSize: 2048,    // 限制贴图最大边，避免导出巨大图片
  animations: [clip],      // 要一起导出的 AnimationClip 数组
  includeCustomExtensions: false,
  copyright: '© 2026'
});

download(glb, 'scene.glb'); // 见文末 download() 实现
```

### 参数详解（r187 源码默认值）

| 选项 | 默认 | 作用 |
|---|---|---|
| `binary` | `false` | `true` 导出 `.glb`（返回 `ArrayBuffer`）；`false` 导出 `.gltf`（返回普通对象，贴图可能外链） |
| `trs` | `false` | 用 position/rotation/scale 而非 matrix 存节点。**导出动画时会被自动设为 true** |
| `onlyVisible` | `true` | 只导出可见物体。想连隐藏物体一起导出要设 `false` |
| `maxTextureSize` | `Infinity` | 限制贴图最大尺寸，超了会缩小，防止导出几百 MB |
| `animations` | `[]` | 要导出的 `AnimationClip` 数组；非空时自动开启 `trs` |
| `includeCustomExtensions` | `false` | 是否导出物体 `userData.gltfExtensions` 里的自定义扩展 |
| `copyright` | `null` | 写进 `asset.copyright` 的版权信息 |

::: warning 两个必踩的坑
1. **回调函数写法还在，但 Promise 更稳**：老写法 `exporter.parse(scene, onDone, onError, options)` 仍可用；不过 `onError` 只接回调式，用 `parseAsync` 时错误直接走 `catch`。新代码建议统一用 `parseAsync`。
2. **贴图必须是「可被 canvas 读取」的**：跨域图片没设 `crossOrigin`、或贴图来自 `ImageBitmap`/视频帧，导出时可能拿不到像素。贴图来源不干净时，优先考虑先把纹理画到 canvas 再 `CanvasTexture`。
:::

### 二进制 vs JSON

```js
// .glb：单一二进制文件，贴图内嵌，最省事（推荐）
const glb = await exporter.parseAsync(scene, { binary: true });
download(glb, 'model.glb'); // ArrayBuffer 直接存

// .gltf：JSON 文本，贴图可能被拆成外部文件，需要一并处理
const gltf = await exporter.parseAsync(scene, { binary: false });
download(JSON.stringify(gltf, null, 2), 'model.gltf');
```

**选 `.glb`**：单文件、加载快、不会出现「模型有了但贴图丢了」的尴尬。`.gltf` 只在你需要人肉读 JSON、或要单独替换贴图时才用。

## 二、OBJExporter（纯几何，最通用）

OBJ 是一种很老的纯文本格式，只存顶点/面/法线/UV，**不存材质贴图动画**。胜在几乎所有 3D 软件都认。

```js
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js';

const exporter = new OBJExporter();
const objText = exporter.parse(scene);   // 同步返回字符串
download(objText, 'model.obj');
```

::: warning 坑
- **同步返回字符串**，没有 Promise，大场景会卡一下主线程。
- **材质不跟着走**：OBJ 用的是配套的 `.mtl` 文件，而 `OBJExporter` 不生成 `.mtl`。导出后到 Blender 里通常是白模。要完整材质请改用 `GLTFExporter`。
- 只接受一个 `Object3D` 参数，没有 options。
:::

## 三、STLExporter（3D 打印 / CAD）

STL 只有三角面几何，没有颜色材质（二进制 STL 也不带），是 3D 打印的标准输入。

```js
import { STLExporter } from 'three/addons/exporters/STLExporter.js';

const exporter = new STLExporter();

const ascii = exporter.parse(mesh);                        // ASCII，文本，体积大
const binary = exporter.parse(mesh, { binary: true });     // 二进制，体积小（推荐）
download(binary, 'print.stl');
```

- `parse(scene, options)`，`options.binary` 默认 `false`。
- `binary: true` 返回 `DataView`，直接丢给 `Blob` 即可。
- 打印前记得在切片软件里检查法线方向和模型是否封闭（Three.js 里的单面 Plane 导出去不是「实体」，打印不出来）。

## 四、PLYExporter（点云 / 扫描数据）

PLY 常用于点云，能带顶点色，Stanford 格式。

```js
import { PLYExporter } from 'three/addons/exporters/PLYExporter.js';

const exporter = new PLYExporter();
exporter.parse(points, result => {
  download(result, 'cloud.ply');
}, {
  binary: true,           // 默认 false（ascii）
  excludeAttributes: [],  // 想排除某属性，如 ['normal']
  littleEndian: true      // binary 时的字节序
});
```

::: warning 注意
`PLYExporter.parse(object, onDone, options)` 是**回调式**（第 2 个参数是回调），没有 `parseAsync`。别照搬 GLTFExporter 的 `await` 写法。
:::

## 五、USDZExporter（iOS AR）

导出苹果 Quick Look 能直接打开的 `.usdz`，用在 iOS 上「扫码看 3D」。

```js
import { USDZExporter } from 'three/addons/exporters/USDZExporter.js';

const exporter = new USDZExporter();
const usdz = await exporter.parseAsync(scene);  // 返回 Uint8Array
download(usdz, 'model.usdz');
```

- `parse(scene, onDone, onError, options)` 与 `parseAsync(scene, options)` 都有。
- 遇到压缩纹理时，需要先用 `exporter.setTextureUtils(utils)` 挂一个 `WebGLTextureUtils` / `WebGPUTextureUtils`，否则压缩贴图导不出去。

## 六、DRACOExporter（进一步压缩几何）

Draco 能把几何体压得很小，常和 glTF 搭配。它是 GLTFExporter 之外的「额外压缩」手段。

```js
// 必须先加载 draco encoder（全局脚本），这是源码明确要求
// <script src="https://cdn.jsdelivr.net/gh/google/draco@1.5.7/javascript/draco_encoder.js"></script>
import { DRACOExporter } from 'three/addons/exporters/DRACOExporter.js';

const exporter = new DRACOExporter();
const draco = await exporter.parse(mesh, {
  encodeSpeed: 5,
  decodeSpeed: 5
});  // Promise<Int8Array>
```

::: warning 国内网络注意
DRACOExporter 需要**额外**加载 encoder 脚本（jsdelivr CDN），国内可能打不开——和你之前遇到的 unpkg/字体问题一样。生产环境把 `draco_encoder.js` 下载到本地、用本站路径加载。解码侧的 `DRACOLoader` 同理，解码器文件也要本地化。详见 [glTF 优化管线](</09-生产级专题/02 · glTF 优化管线>)。
:::

## 七、EXRExporter / KTX2Exporter（小众）

| 导出器 | 用途 | 前提 |
|---|---|---|
| `EXRExporter` | 把场景/HDR 数据导出成 OpenEXR 图像 | 输出的是像素数据，不是模型 |
| `KTX2Exporter` | 把纹理压成 KTX2（GPU 友好格式） | 需要外部 encoder（basis/ktx 工具链） |

这两个用得少，且都依赖外部编码库。真实项目里通常用离线工具（toktx / basisu）在构建阶段压缩，而不是运行时导出。用到时查官网即可。

## 下载文件：把导出结果存成文件

所有导出器都只给你数据，**存文件要自己写**。这段是通用模板，前面示例里的 `download()` 就是它：

```js
function download(data, filename) {
  // ArrayBuffer / Uint8Array / DataView / 字符串都能处理
  const blob = data instanceof Blob
    ? data
    : new Blob([data], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);   // 记得释放，否则内存泄漏
}
```

## 常见坑速查

| 现象 | 原因 | 解法 |
|---|---|---|
| 导出的 glb 打开发现贴图丢了 | 贴图跨域 / 非 canvas 可读 | 图片设 `crossOrigin='anonymous'`，或改用 CanvasTexture |
| `.gltf` 一堆配套文件，拷走就坏 | JSON 模式贴图外链 | 改用 `binary: true` 导出单文件 `.glb` |
| OBJ 到 Blender 是白模 | OBJ 不存材质且不生成 `.mtl` | 换 `GLTFExporter` |
| 导出动画没生效 | matrix 模式不支持动画目标 | 传 `animations`，让它自动切 `trs` |
| 隐藏的物体也被导出了 | `onlyVisible` 默认是 true 但你改过 | 检查 `onlyVisible: true` |
| DRACO/KTX2 导出报「encoder not found」 | 外部编码库没加载 | 本地化 encoder 脚本，别指望 CDN |
| 大场景导出卡住页面 | OBJ/PLY 是同步导出 | 放 Web Worker，或换异步的 GLTFExporter |

::: details 附录：大白话、设计意图与关联

**大白话理解**

加载器是「把外部模型读进网页」，导出器反过来——**把你在 Three.js 里搭好的场景/模型写出去存成文件**。最常见的用途：用户在线配一个产品，配完点「下载模型」拿走 `.glb`；或者把调好的场景存成 `.obj/.stl` 给 3D 打印、给 Blender 继续编辑。

**为什么这么设计**

导出器全部放在 `three/addons/exporters/`，不在核心包里——因为「导出」不是渲染必需能力，按需引入不增加主包体积。它们的共同套路是：`new XxxExporter()` → `parse(...)` 得到数据 → 你自己决定怎么存成文件（通常是 `Blob` + `URL.createObjectURL` + `<a download>`）。Three.js **不替你写文件**，这是刻意的分工。

**怎么用这篇**

先按上表选对导出器。**90% 的场景就是 GLTFExporter 导出 `.glb`**，重点看第一节和最后一节「下载文件」的完整示例；其他格式按格式特性扫对应小节即可。

## 精读验收

学完这篇你应该能回答：

1. 为什么带走完整场景首选 `.glb` 而不是 `.gltf` 或 `.obj`？
2. `GLTFExporter` 的 `binary`、`onlyVisible`、`animations` 三个选项各管什么？
3. 为什么 OBJ 导出到 Blender 是白模？怎么解决？
4. 导出器为什么不直接帮你把文件存下来？（提示：职责分工 + 运行环境差异）
5. 三款物理/压缩相关导出器里，哪些依赖外部 CDN encoder，国内要注意什么？

**被这些文档引用**
这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [04 · 术语表](</00-学习路径/04 · 术语表>)
- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)

**依据与校验**：Three.js r187 ｜ GLTFExporter 文档：[官方文档](https://threejs.org/docs/pages/GLTFExporter.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->








:::
