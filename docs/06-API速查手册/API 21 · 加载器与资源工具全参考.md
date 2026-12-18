---
type: reference
description: 专用加载器、Uniform、PMREMGenerator 与渲染目标家族的参数用法速查。
template: manual
---

# API 21 · 加载器与资源工具全参考

> **查什么**：专用加载器、Uniform、PMREMGenerator 与渲染目标家族的参数用法速查。 官方 API 可对照：[Loader](https://threejs.org/docs/pages/Loader.html) · [LoaderUtils](https://threejs.org/docs/pages/LoaderUtils.html) · [LoadingManager](https://threejs.org/docs/pages/LoadingManager.html) · [Cache](https://threejs.org/docs/pages/Cache.html) · [ObjectLoader](https://threejs.org/docs/pages/ObjectLoader.html) · [MaterialLoader](https://threejs.org/docs/pages/MaterialLoader.html) · [AnimationLoader](https://threejs.org/docs/pages/AnimationLoader.html) · [BufferGeometryLoader](https://threejs.org/docs/pages/BufferGeometryLoader.html) · [ImageBitmapLoader](https://threejs.org/docs/pages/ImageBitmapLoader.html) · [CubeTextureLoader](https://threejs.org/docs/pages/CubeTextureLoader.html) · [CompressedTextureLoader](https://threejs.org/docs/pages/CompressedTextureLoader.html) · [DataTextureLoader](https://threejs.org/docs/pages/DataTextureLoader.html) · [PMREMGenerator](https://threejs.org/docs/pages/PMREMGenerator.html) · [Uniform](https://threejs.org/docs/pages/Uniform.html) · [UniformsGroup](https://threejs.org/docs/pages/UniformsGroup.html) · [Source](https://threejs.org/docs/pages/Source.html) · [DataUtils](https://threejs.org/docs/pages/DataUtils.html) · [ImageUtils](https://threejs.org/docs/pages/ImageUtils.html) · [TextureUtils](https://threejs.org/docs/pages/TextureUtils.html) · [RenderTarget](https://threejs.org/docs/pages/RenderTarget.html) · [RenderTarget3D](https://threejs.org/docs/pages/RenderTarget3D.html) · [WebGL3DRenderTarget](https://threejs.org/docs/pages/WebGL3DRenderTarget.html) · [WebGLArrayRenderTarget](https://threejs.org/docs/pages/WebGLArrayRenderTarget.html) · [CubeDepthTexture](https://threejs.org/docs/pages/CubeDepthTexture.html) · [Data3DTexture](https://threejs.org/docs/pages/Data3DTexture.html) · [DataArrayTexture](https://threejs.org/docs/pages/DataArrayTexture.html) · [CompressedArrayTexture](https://threejs.org/docs/pages/CompressedArrayTexture.html) · [CompressedCubeTexture](https://threejs.org/docs/pages/CompressedCubeTexture.html)（便于后续版本升级比对）。
>
> **什么时候看**：用专用加载器（Cube/ImageBitmap/Compressed）或 PMREM 环境预处理时 ｜ **什么时候跳过**：只加载常规贴图或 GLTF——看 [API 10 · 纹理与加载器](</06-API速查手册/API 10 · 纹理与加载器全参考>)
> **知识链路**：[12 · 加载外部模型](</04-进阶特性/12 · 加载外部模型>) → **本篇 API 21 · 加载器与资源工具全参考** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 已理解「资源从哪来」：模型、贴图、字体都靠加载器
- 会 TextureLoader 基本用法

## 常见误区
- DRACO / KTX2 / Meshopt 解码器忘配路径——模型加载直接卡死或报错
- 加载完成前就渲染——要用 `onLoad` 回调或 LoadingManager 统一门控

## 读后自检
- 能按资源类型选 GLTFLoader / OBJLoader / FontLoader 等加载器
- 知道 `LoadingManager` 的 onProgress / onError 统一处理入口

## 下一站
- [加载外部模型](</04-进阶特性/12 · 加载外部模型>)——glTF 全链路实战
- [模型与资源专题](</15-核心专题/04 · 模型与资源专题>)——资产链横向汇总
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 加载天空盒六面图 | `CubeTextureLoader().load([px,nx,py,ny,pz,nz])` | 别用六张 `TextureLoader` 自己拼——顺序、翻转、颜色空间都要手工处理 |
| 大量图片解码卡顿，想用后台线程 | `ImageBitmapLoader`（配合 `createImageBitmap`） | 别换 `TextureLoader`——它在主线程解码，图多时卡界面 |
| 显存吃紧、纹理太多 | KTX2/Basis 压缩纹理 + `CompressedTextureLoader`（通常配 `KTX2Loader`） | 别用 PNG/JPG——它们上传 GPU 前要解压成 RGBA，显存占用高好几倍 |
| 加载 `.json` 格式的场景/物体 | `ObjectLoader` | 别自己 `fetch` + 手写解析——ObjectLoader 认识 Three.js 的序列化格式 |
| 只加载材质定义或动画剪辑 | `MaterialLoader` / `AnimationLoader` | 别用 `ObjectLoader` 全量加载——它期望完整场景结构 |
| 用自定义几何体 JSON | `BufferGeometryLoader` | 别用 GLTFLoader——格式不同 |
| 纹理要动态改 UV 变换、多个物体共用同一套 uniform | `Uniform` / `UniformsGroup` | 别在每个 material 里各写一份——改一处改不到全部 |
| 把 HDR/全景图变成可用的环境反射 | `PMREMGenerator.fromEquirectangular()` | 别直接把 equirect 贴图塞给 `envMap`——粗糙度的多级反射会不对 |
| 渲染到 3D 纹理或纹理数组（体渲染、 layered 效果） | `WebGL3DRenderTarget` / `WebGLArrayRenderTarget` | 别用普通 `WebGLRenderTarget`——它只有单层 2D |
| 体数据（医疗、科学可视化） | `Data3DTexture(data, w, h, d)` | 别用 `DataTexture`——它是 2D 的，放不下深度维度 |
| 缓存请求，避免重复下载同一 URL | `THREE.Cache.enabled = true` | 别默认开着——缓存会占内存，且调试时容易拿到旧资源 |

::: warning 一个高频误区
`Cache.enabled = true` 是**全局开关**，打开后所有 Loader 都缓存，重复 URL 直接返回旧数据——调试改了图片却看不到变化时，先看这里。另一个坑是 `CubeTextureLoader` 的六张图顺序必须是 **+X, -X, +Y, -Y, +Z, -Z**（right, left, top, bottom, front, back），顺序错了天空盒会接缝错乱。`PMREMGenerator` 用完要 `dispose()`，但它生成的纹理**不能**跟着 dispose，否则场景里的反射会变黑。
:::

## 一、Loader 基类与工具

所有加载器都继承 `Loader`，共享 `crossOrigin`、`path`、`resourcePath`、`requestHeader`、`withCredentials`、`setURLModifier` 等配置。

```js
loader.setPath('/assets/')                  // 统一前缀
loader.setResourcePath('/assets/textures/') // 模型内部引用的资源前缀（GLTFLoader 常用）
loader.setRequestHeader({ Authorization: 'Bearer ...' })
loader.setCrossOrigin('anonymous')
```

| 类/方法 | 说明 |
|---|---|
| `Loader.load(url, onLoad, onProgress, onError)` | 基类签名，子类基本都遵循 |
| `LoaderUtils.extractUrlBase(url)` | 取 URL 的目录部分 |
| `LoaderUtils.resolveURL(url, path)` | 拼接路径（处理绝对路径、父目录） |
| `LoadingManager` | 统一跟踪多个加载器的进度（`onStart/onLoad/onProgress/onError`），见 API 10 |

### Cache（请求缓存）

```js
THREE.Cache.enabled = true
THREE.Cache.add(url, data)
THREE.Cache.get(url)
THREE.Cache.remove(url)
THREE.Cache.clear()
```

默认是关闭的。适合静态资源重复引用的场景，动态资源调试时建议关掉。

## 二、专用加载器

### ObjectLoader / MaterialLoader / AnimationLoader / BufferGeometryLoader

| 加载器 | 用途 | 典型写法 |
|---|---|---|
| `ObjectLoader` | 加载 Three.js 自己序列化的 `.json` 场景 | `new ObjectLoader().load(url, obj => scene.add(obj))` |
| `MaterialLoader` | 只加载材质 JSON | `new MaterialLoader().load(url, mat => mesh.material = mat)` |
| `AnimationLoader` | 只加载动画剪辑 JSON | `new AnimationLoader().load(url, clips => mixer.clipAction(clips[0]))` |
| `BufferGeometryLoader` | 加载几何体 JSON | `new BufferGeometryLoader().load(url, geo => mesh.geometry = geo)` |

这几个是 JSON 格式的细粒度加载器。现代项目主流用 GLTF，但在"只存材质配置""动态换动画"的场景还是会用到。

### ImageBitmapLoader

在后台线程解码图片，适合一次加载大量贴图。

```js
const loader = new THREE.ImageBitmapLoader()
loader.setOptions({ imageOrientation: 'flipY' })
loader.load('texture.jpg', bitmap => {
  const tex = new THREE.CanvasTexture(bitmap)
  scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex })))
})
```

注意它返回的是 `ImageBitmap`，要包成 `CanvasTexture` 才能当贴图用。

### CubeTextureLoader

```js
const loader = new THREE.CubeTextureLoader()
loader.setPath('/textures/skybox/')
const env = loader.load(['px.jpg', 'nx.jpg', 'py.jpg', 'ny.jpg', 'pz.jpg', 'nz.jpg'])
scene.background = env
scene.environment = env
```

六张图顺序固定：右、左、上、下、前、后。

### CompressedTextureLoader / DataTextureLoader

| 加载器 | 用途 |
|---|---|
| `CompressedTextureLoader` | 加载 GPU 压缩格式（DDS、KTX、PVR 等），常由 `KTX2Loader` 封装使用 |
| `DataTextureLoader` | 二进制纹理数据的基类，具体格式（DDS/PVR/EXR/TGA）由子类实现 |

### Source / DataUtils / ImageUtils / TextureUtils

| 类 | 说明 |
|---|---|
| `Source(data, mimeType)` | 纹理数据源，多个 Texture 可共享一个 Source（`texture.source`） |
| `DataUtils.toHalfFloat(v)` / `fromHalfFloat(h)` | 半精度浮点转换，写浮点纹理时用 |
| `ImageUtils.getDataURL(image)` | 把图片转成 data URL（配合截图、序列化） |
| `TextureUtils` | 纹理相关的内部工具（如 `getBlockSizeForFormat`），一般不用直接调用 |

## 三、Uniform / UniformsGroup

写 `ShaderMaterial` 时每个 uniform 是 `{ value }` 结构；多个材质共享一组 uniform 时用 `UniformsGroup`。

```js
const time = new THREE.Uniform(0)
const material = new THREE.ShaderMaterial({
  uniforms: { uTime: time },
  vertexShader, fragmentShader,
})
// 每帧只改一处，所有用这个 Uniform 的材质都更新
time.value = clock.getElapsedTime()
```

| 类 | 说明 |
|---|---|
| `Uniform(value)` | 单个统一变量，`clone()` |
| `UniformsGroup` | uniform 集合：`add(uniform)` / `remove(uniform)` / `name` / `uniforms` 数组 |

## 四、PMREMGenerator（环境反射预处理）

把全景图或立方体贴图预处理成"带多级粗糙度的环境贴图"，PBR 材质的真实反射靠它。

```js
const pmrem = new THREE.PMREMGenerator(renderer)
pmrem.compileEquirectangularShader()          // 预编译，首次使用时更快
const envMap = pmrem.fromEquirectangular(hdrTexture).texture
scene.environment = envMap
pmrem.dispose()                               // 只释放生成器，别 dispose envMap
```

| 方法 | 说明 |
|---|---|
| `fromEquirectangular(texture, renderTarget?)` | 从全景图生成 |
| `fromCubemap(cubemap, renderTarget?)` | 从立方体贴图生成 |
| `fromScene(scene, sigma?, near?, far?)` | 从一个场景生成环境（RoomEnvironment 常用） |
| `compileEquirectangularShader()` / `compileCubemapShader()` | 预编译着色器 |
| `dispose()` | 释放生成器资源（生成的纹理仍可用） |

## 五、渲染目标家族

API 18 讲了 `WebGLRenderTarget` 和 `WebGLCubeRenderTarget`，这里补上 r187 新增的 3D / 数组版本和类型化纹理。

| 类 | 用途 |
|---|---|
| `RenderTarget` | WebGPU 时代的通用渲染目标基类（r187 新方向） |
| `RenderTarget3D` | 3D 渲染目标（WebGPU） |
| `WebGL3DRenderTarget(w,h,d)` | WebGL 的 3D 渲染目标，渲染到体积纹理 |
| `WebGLArrayRenderTarget(w,h,depth)` | 渲染到纹理数组，一次处理多层 |
| `Data3DTexture(data,w,h,d)` | 3D 数据纹理，体渲染基础 |
| `DataArrayTexture(data,w,h,d)` | 2D 纹理数组，避免频繁切换贴图 |
| `CubeDepthTexture(w,h,type)` | 立方体深度纹理，点光源阴影用 |
| `CompressedArrayTexture` / `CompressedCubeTexture` | 压缩格式的纹理数组/立方体纹理 |

```js
// 体渲染：渲染到 3D 纹理的某一层
const rt = new THREE.WebGL3DRenderTarget(64, 64, 64)
for (let layer = 0; layer < 64; layer++) {
  renderer.setRenderTarget(rt, layer)  // 第二个参数指定层
  renderer.render(scene, camera)
}
renderer.setRenderTarget(null)
const volumeTex = rt.texture  // 可传给体渲染 ShaderMaterial
```

::: tip 什么时候才用这些
90% 的项目只需要普通 `WebGLRenderTarget`。3D/数组渲染目标主要服务于体渲染、GPU 计算、延迟渲染这类高级主题——知道它们存在、需要时能查到即可，不必一开始钻研。
:::

## 六、加载器选择速查

| 资源类型 | 加载器 |
|---|---|
| 单张图片 | `TextureLoader` |
| 多张图拼天空盒 | `CubeTextureLoader` |
| 后台线程解码 | `ImageBitmapLoader` |
| glTF / GLB 模型 | `GLTFLoader`（见 API 10） |
| FBX / OBJ / DAE 等 | 对应 addons 加载器（`three/addons/loaders/`） |
| Three.js 序列化场景 | `ObjectLoader` |
| 材质 / 动画 / 几何体 JSON | `MaterialLoader` / `AnimationLoader` / `BufferGeometryLoader` |
| GPU 压缩纹理 | `KTX2Loader`（推荐）或 `CompressedTextureLoader` |
| HDR 环境图 | `HDRLoader` / `EXRLoader`（addons）→ `PMREMGenerator`（`RGBELoader` 已弃用） |
| 音频 | `AudioLoader`（见 API 17） |
| 字体 | `FontLoader`（addons，配合 TextGeometry；字体文件来源见 [3D 文字与字体](</04-进阶特性/17 · 3D 文字与字体>)） |

::: details 附录：大白话、设计意图与关联

**大白话理解**

`TextureLoader` 是"加载图片"，`GLTFLoader` 是"加载模型"，而这一篇讲的是剩下的专用搬运工：`CubeTextureLoader` 一次搬六张图拼天空盒，`ImageBitmapLoader` 在后台线程解码图片（更快），`CompressedTextureLoader` 搬 GPU 专用压缩纹理（显存更省）。`Cache` 是临时仓库——默认关着，开了之后同样的 URL 不会重复下载。`PMREMGenerator` 是"把环境图预处理成能照出真实反射的格式"，`WebGLRenderTarget` 是离屏画布，而 `WebGL3DRenderTarget`/`WebGLArrayRenderTarget` 是它的 3D 和数组版本。

**为什么这么设计**

TextureLoader 和 GLTFLoader 覆盖了 80% 的场景，但天空盒、压缩纹理、JSON 场景、HDR 环境这些要靠专用加载器。PMREMGenerator 和渲染目标家族则是 PBR 反射和高级渲染的基础设施——不知道它们存在，遇到需求就会卡住。

**怎么用这篇**

先按「加载器选择速查」表找到对应工具，天空盒用 CubeTextureLoader（六图顺序别错），HDR 环境用 HDRLoader + PMREMGenerator（RGBELoader 自 r180 弃用）。Cache 默认关着，调试时别随便开。3D/数组渲染目标知道用途即可，用到时再查。

**常见搭配**

- `GLTFLoader` 拿到 `gltf.animations` → `AnimationMixer` 播放，模型里的动画片段才动得起来。
- `HDRLoader` 读 HDR → `PMREMGenerator` 预处理成环境贴图 → 赋给 `scene.environment`，标准材质才有柔和 IBL（老代码里的 `RGBELoader` 自 r180 弃用）。

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)
- [12 · 加载外部模型](</04-进阶特性/12 · 加载外部模型>)
- [17 · 3D 文字与字体](</04-进阶特性/17 · 3D 文字与字体>)

**依据与校验**：Three.js r187 ｜ Loader 文档：[官方文档](https://threejs.org/docs/pages/Loader.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
