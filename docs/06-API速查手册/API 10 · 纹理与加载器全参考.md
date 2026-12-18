---
type: reference
description: Texture 基类、纹理子类、Loader 基类与常用加载器的参数用法速查。
template: manual
---

# API 10 · 纹理与加载器全参考

> **查什么**：Texture 基类、纹理子类、Loader 基类与常用加载器的参数用法速查。 官方 API 可对照：[Texture](https://threejs.org/docs/pages/Texture.html) · [CanvasTexture](https://threejs.org/docs/pages/CanvasTexture.html) · [DataTexture](https://threejs.org/docs/pages/DataTexture.html) · [DepthTexture](https://threejs.org/docs/pages/DepthTexture.html) · [VideoTexture](https://threejs.org/docs/pages/VideoTexture.html) · [CompressedTexture](https://threejs.org/docs/pages/CompressedTexture.html) · [TextureLoader](https://threejs.org/docs/pages/TextureLoader.html) · [ImageLoader](https://threejs.org/docs/pages/ImageLoader.html) · [FileLoader](https://threejs.org/docs/pages/FileLoader.html) · [LoadingManager](https://threejs.org/docs/pages/LoadingManager.html)（便于后续版本升级比对）。
>
> **什么时候看**：加载贴图、调纹理参数或挑选 Loader 时 ｜ **什么时候跳过**：还没贴过一张图——先看 [11 · 纹理贴图](</04-进阶特性/11 · 纹理贴图>)
> **知识链路**：[17 · 3D 文字与字体](</04-进阶特性/17 · 3D 文字与字体>) → **本篇 API 10 · 纹理与加载器全参考** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 已理解材质需要贴图才好看
- 会 `new THREE.TextureLoader().load(url)`

## 常见误区
- 贴图色彩空间没声明——颜色贴图要 `texture.colorSpace = SRGBColorSpace`，否则偏色
- CORS 报错没处理——跨域图必须服务端带 CORS 头或走代理

## 读后自检
- 能说出 Texture 的 wrapS/wrapT / magFilter / anisotropy 各自解决什么
- 知道 KTX2 / DRACO / Meshopt 三种压缩分别压什么、怎么接解码器

## 下一站
- [加载外部模型](</04-进阶特性/12 · 加载外部模型>)——glTF 资产链实战
- [PBR 与特殊材质](</06-API速查手册/API 08 · PBR 与特殊材质>)——贴图是 PBR 的输入
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 给模型贴一张 png/jpg 图片 | `TextureLoader.load(url)` 得到 `Texture`，赋给 `material.map` | 别用 `DataTexture`——它吃的是原始像素数组，不认识图片 URL |
| 动态文字标签、程序化棋盘格 | `CanvasTexture(canvas)`，改完 canvas 后设 `texture.needsUpdate = true` | 别用普通 `Texture`——它不会帮你同步 canvas 的更新 |
| 加载 HDR 环境贴图做 PBR 反射 | `HDRLoader` / `EXRLoader`，并设 `texture.mapping = THREE.EquirectangularReflectionMapping` | 别用 `TextureLoader`——8 位 LDR 装不下 HDR 的高动态范围，反射会灰；也别用已弃用的 `RGBELoader` |
| 加载带动画的 glTF/GLB 模型 | `GLTFLoader.load`，返回的 `gltf.animations` 交给 `AnimationMixer` | 别用 `OBJLoader`——OBJ 不含动画、PBR 材质和场景层级 |
| 显示整体加载进度条 | 把同一个 `manager` 传给各 loader：`new THREE.TextureLoader(manager)`，监听 `manager.onProgress(url, loaded, total)` | 别在每个 loader 自己的 `onProgress` 里各算各的——多资源进度无法汇总 |
| 斜视地面/墙面时纹理发糊 | 设 `texture.anisotropy = renderer.capabilities.getMaxAnisotropy()` | 别只调 `magFilter`——各向异性过滤才是解决斜视模糊的关键 |

::: warning 一个高频误区
颜色贴图（`material.map`、`emissiveMap`）必须设 `texture.colorSpace = THREE.SRGBColorSpace`；而法线贴图、粗糙度贴图这类**数据贴图**必须保持默认的 `NoColorSpace`。把 sRGB 错设到法线贴图上会让光照算错、出现塑料般的明暗错误；反过来颜色贴图漏设 sRGB，整体会偏暗发灰。
:::

## 一、Texture（纹理基类）

### 构造

```js
new THREE.Texture(image, mapping, wrapS, wrapT, magFilter, minFilter, format, type, anisotropy, colorSpace)
```

### 核心属性

| 属性 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `image` | `Image \| Canvas \| Video` | `null` | 图像源 |
| `mapping` | `constant` | `UVMapping` | 映射方式 |
| `wrapS` | `constant` | `ClampToEdgeWrapping` | 水平包裹 |
| `wrapT` | `constant` | `ClampToEdgeWrapping` | 垂直包裹 |
| `magFilter` | `constant` | `LinearFilter` | 放大过滤 |
| `minFilter` | `constant` | `LinearMipmapLinearFilter` | 缩小过滤 |
| `generateMipmaps` | `boolean` | `true` | 是否生成 mipmap |
| `flipY` | `boolean` | `true` | 是否垂直翻转（GLTF 模型贴图常设 false） |
| `premultiplyAlpha` | `boolean` | `false` | 预乘 alpha |
| `unpackAlignment` | `number` | `4` | 内存对齐 |
| `colorSpace` | `string` | `NoColorSpace` | 颜色空间（颜色贴图设 SRGBColorSpace） |
| `repeat` | `Vector2` | `(1,1)` | 重复次数 |
| `offset` | `Vector2` | `(0,0)` | 偏移 |
| `center` | `Vector2` | `(0,0)` | 旋转中心 |
| `rotation` | `number` | `0` | 旋转弧度 |
| `matrixAutoUpdate` | `boolean` | `true` | 自动更新 UV 变换矩阵 |
| `matrix` | `Matrix3` | — | UV 变换矩阵 |
| `anisotropy` | `number` | `1` | 各向异性过滤级别（斜视更清晰） |
| `format` | `constant` | `RGBAFormat` | 像素格式 |
| `type` | `constant` | `UnsignedByteType` | 数据类型 |
| `mipmaps` | `Array` | `[]` | mipmap 数组 |
| `mipmapsAutoUpdate` | `boolean` | `true` | r187 新增，自动更新 mipmap |
| `userData` | `object` | `{}` | 自定义数据（GLTF 用） |
| `version` | `number` | 0 | 只读，needsUpdate 后 +1 |

### 方法

| 方法 | 说明 |
|---|---|
| `needsUpdate = true` | 上传/更新纹理到 GPU |
| `clone()` | 克隆（共享 image） |
| `copy(source)` | 复制 |
| `dispose()` | 释放 GPU 资源 |
| `toJSON(meta)` | 序列化 |
| `updateMatrix()` | 手动更新 UV 矩阵 |

::: tip 这几个什么时候用
- **`needsUpdate = true`**：最高频。凡是**运行时改了纹理内容**——给 `DataTexture` 填了新数组、用 canvas 画了新图案、`VideoTexture` 之外的动态更新——都必须置 `true`，否则改了不生效。初始化时也要置一次。
- **`clone()`**：一张图想用出不同效果（比如同一个贴图一个平铺、一个拉伸）时克隆它，**共享 image 数据但参数独立**——比重新加载省显存。改克隆体的 `repeat`/`offset` 不影响原图。
- **`dispose()`**：纹理不用时释放显存，切场景、换贴图时记得调。
- **`offset` / `repeat` / `rotation`**（属性，非方法）+ `updateMatrix()`：做 UV 平铺、滚动（如流动的岩浆、传送带）时调这些参数。设了 `wrapS/wrapT = RepeatWrapping` 后改 `repeat` 就能平铺；一般 Three.js 会自动更新矩阵，只有手动接管时才调 `updateMatrix()`。
:::

### 像素格式 format

`AlphaFormat`、`RGBFormat`、`RGBAFormat`（默认）、`LuminanceFormat`、`RedFormat`、`RGFormat`、`RedIntegerFormat`、`DepthFormat`、`DepthStencilFormat`

## 二、纹理子类

| 类 | 用途 |
|---|---|
| `CanvasTexture(canvas)` | 从 canvas 生成（动态文字、程序化图案） |
| `VideoTexture(video)` | 视频帧作为纹理 |
| `DataTexture(data, w, h)` | 从原始数组数据创建 |
| `DataArrayTexture` | 2D 纹理数组 |
| `Data3DTexture` | 3D 纹理 |
| `CompressedTexture` | 压缩纹理（ASTC/ETC 等） |
| `CubeTexture(images)` | 6 面立方体贴图 |
| `WebGLCubeRenderTarget.texture` | 动态立方体贴图 |
| `DepthTexture` | 深度纹理 |
| `ExternalTexture` | 视频外部纹理（WebGPU） |

## 三、Loader 加载器基类

```js
const loader = new THREE.Loader();
```

| 方法 | 说明 |
|---|---|
| `load(url, onLoad, onProgress, onError)` | 加载资源 |
| `loadAsync(url, onProgress)` | Promise 版本 |
| `setCrossOrigin(value)` | 设置跨域（`'anonymous'` / `'use-credentials'`） |
| `setPath(path)` | 设置基础路径 |
| `setResourcePath(path)` | 设置资源路径（优先级高于 path） |
| `setRequestHeader(name, value)` | 设置请求头 |
| `setWithCredentials(value)` | 是否携带凭证 |

## 四、LoadingManager（加载管理器）

```js
const manager = new THREE.LoadingManager(onLoad, onProgress, onError, itemStart, itemEnd, itemError)
```

| 回调 | 参数 | 说明 |
|---|---|---|
| `onLoad` | — | 所有项加载完成 |
| `onProgress` | `(url, itemsLoaded, itemsTotal)` | 每项完成 |
| `onError` | `(url)` | 加载失败 |
| `onItemStart` | `(url)` | 开始加载某项 |
| `onItemEnd` | `(url)` | 某项结束 |

| 方法 | 说明 |
|---|---|
| `itemStart(url)` / `itemEnd(url)` / `itemError(url)` | 手动报告状态 |
| `resolveURL(url)` | 自定义 URL 解析（可重写） |
| `addHandler(regex, loader)` | 为特定文件类型指定加载器 |
| `removeHandler(regex)` | 移除处理器 |
| `setURLModifier(fn)` | 修改 URL |

```js
const manager = new THREE.LoadingManager();
manager.onProgress = (url, loaded, total) => {
  console.log(`${loaded}/${total}`);
  updateProgressBar(loaded / total);
};
const texLoader = new THREE.TextureLoader(manager);
```

## 五、TextureLoader

最常用的加载器——加载 png/jpg/webp 图片成 `Texture`，用于 `material.map`、`normalMap`、`envMap` 等一切贴图。

```js
const loader = new THREE.TextureLoader(manager); // manager 可选，用于统一进度
loader.load(url, onLoad, onProgress, onError);
```

### 三种加载方式

| 方式 | 用法 | 适用 |
|---|---|---|
| 回调 | `loader.load(url, tex => {...})` | 传统写法，兼容性最好 |
| Promise | `await loader.loadAsync(url)` | async/await 流程，推荐 |
| Manager | `new THREE.TextureLoader(manager)` | 多资源统一进度（`manager.onProgress`） |

```js
// 推荐：loadAsync + await
const tex = await new THREE.TextureLoader().loadAsync('/textures/wall.jpg');
tex.colorSpace = THREE.SRGBColorSpace; // 颜色贴图必须设，否则偏暗/偏亮
material.map = tex;
material.needsUpdate = true;
```

### 加载后的常用设置

| 属性 | 说明 |
|---|---|
| `colorSpace` | 颜色贴图设 `SRGBColorSpace`；法线/AO/粗糙度等数据贴图保持 `NoColorSpace`（默认） |
| `wrapS` / `wrapT` | `ClampToEdgeWrapping`（默认）/ `RepeatWrapping`（平铺） |
| `repeat` / `offset` | `Vector2`，平铺次数与偏移 |
| `minFilter` / `magFilter` | 缩小/放大过滤，默认 `LinearMipmapLinearFilter` / `LinearFilter` |
| `anisotropy` | 各向异性过滤，斜视角更清晰（设为 `renderer.capabilities.getMaxAnisotropy()`） |
| `flipY` | 是否翻转 Y（默认 `true`，与图片坐标系有关） |

::: warning 三个高频坑
1. **颜色贴图忘了 `colorSpace = SRGBColorSpace`**：画面发暗或过亮——这是最常踩的坑。
2. **平铺要设 `RepeatWrapping`**：只设 `repeat.set(2,2)` 不设 wrapping，边缘会拉伸而不是重复。
3. **数据贴图别设 SRGB**：法线贴图、roughnessMap、aoMap 是数据不是颜色，设了 SRGB 会算错。
:::

**参考**：[API 01 · 颜色空间](</06-API速查手册/API 01 · 全局约定与常量>)、[API 10 · 纹理子类](#二、纹理子类)

## 六、其他常用加载器

| 加载器 | 导入路径 | 用途 |
|---|---|---|
| `CubeTextureLoader` | `three` | 加载 6 面立方体贴图 |
| `ImageBitmapLoader` | `three` | 用 ImageBitmap 异步解码（更快） |
| `FileLoader` | `three` | 通用二进制/文本 |
| `FontLoader` | `three/addons/loaders/FontLoader.js` | 字体（配合 TextGeometry） |
| `HDRLoader` | `three/addons/loaders/HDRLoader.js` | HDR 环境贴图（.hdr），r180 起取代 `RGBELoader` |
| `EXRLoader` | `three/addons/loaders/EXRLoader.js` | EXR 环境贴图 |
| `GLTFLoader` | `three/addons/loaders/GLTFLoader.js` | GLTF/GLB 模型 |
| `DRACOLoader` | `three/addons/loaders/DRACOLoader.js` | DRACO 压缩解码 |
| `KTX2Loader` | `three/addons/loaders/KTX2Loader.js` | KTX2 压缩纹理 |
| `OBJLoader` / `MTLLoader` | `three/addons/loaders/...` | OBJ 模型 |
| `FBXLoader` | `three/addons/loaders/FBXLoader.js` | FBX 模型 |
| `STLLoader` | `three/addons/loaders/STLLoader.js` | STL 模型 |
| `SVGLoader` | `three/addons/loaders/SVGLoader.js` | SVG 转几何体 |

::: tip FontLoader 的坑
字体文件**不在 npm 包里**，`three/addons/fonts/` 路径是 404。加载方式、中文方案与完整示例见 [3D 文字与字体](</04-进阶特性/17 · 3D 文字与字体>)。
:::

## 七、GLTFLoader 详解

```js
const loader = new THREE.GLTFLoader(manager);
loader.setDRACOLoader(dracoLoader);
loader.setKTX2Loader(ktx2Loader);
loader.setMeshoptDecoder(MeshoptDecoder);

loader.load(url, (gltf) => {
  // gltf 结构见下表
});
```

### gltf 返回对象

| 属性 | 说明 |
|---|---|
| `scene` | `Group`，场景根节点 |
| `scenes` | 所有场景数组 |
| `animations` | `AnimationClip[]` 动画片段 |
| `cameras` | 相机数组 |
| `asset` | 元数据（版本、生成器等） |
| `parser` | 解析器对象 |
| `userData` | 自定义数据 |

### 可重写方法

| 方法 | 说明 |
|---|---|
| `setDRACOLoader(loader)` | DRACO 压缩支持 |
| `setKTX2Loader(loader)` | KTX2 纹理支持 |
| `setMeshoptDecoder(decoder)` | Meshopt 压缩支持 |
| `setCrossOrigin(value)` | 跨域设置 |
| `parse(data, path, onLoad, onError)` | 手动解析 ArrayBuffer |

::: details 附录：大白话、设计意图与关联

**大白话理解**

把 3D 物体想成一间空房子：`Texture` 是贴上去的墙纸；`CanvasTexture` 是当场用记号笔在透明胶片上画好再贴（随时能改字）；`DataTexture` 是按像素表一格格填色印出来的贴纸。各种 `Loader` 则是去不同仓库取货的快递——图片走 `TextureLoader`，模型走 `GLTFLoader`，HDR 环境走 `HDRLoader`（老教程里的 `RGBELoader` 已弃用）。

**为什么这么设计**

纹理的细节（重复、过滤、色彩空间）和加载器的用法，决定了贴图能不能正确显示。这类问题报错不明显，往往是「贴上去颜色不对」或「加载了但看不见」。

**怎么用这篇**

先用 TextureLoader 加载一张图跑通，再按属性表调 wrapS/wrapT、colorSpace 等。加载多个资源时用 LoadingManager 统一管进度。

**常见搭配**

- `TextureLoader` 拿到纹理 → `MeshStandardMaterial.map` 贴到物体上；颜色贴图记着设 `colorSpace = SRGBColorSpace`。
- `HDRLoader` 读 HDR → `PMREMGenerator` 预处理成环境贴图 → 赋给 `scene.environment`，标准材质才有柔和 IBL（老代码里的 `RGBELoader` 自 r180 弃用）。

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [01 · 7 天学习路线图](</00-学习路径/01 · 7 天学习路线图>)
- [02 · API 速查总表](</00-学习路径/02 · API 速查总表>)
- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)
- [17 · 3D 文字与字体](</04-进阶特性/17 · 3D 文字与字体>)
- [08 · 字体实验室](</11-交互实验室/08 · 字体实验室>)
- [案例 14 · 加载 GLTF 模型并播放动画](</12-更多实战案例/案例 14 · 加载 GLTF 模型并播放动画>)

**依据与校验**：Three.js r187 ｜ Texture 文档：[官方文档](https://threejs.org/docs/pages/Texture.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
