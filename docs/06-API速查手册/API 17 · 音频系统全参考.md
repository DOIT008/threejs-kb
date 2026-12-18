---
type: reference
description: AudioListener、Audio、PositionalAudio、AudioAnalyser、AudioLoader 的用法速查。
template: manual
---

# API 17 · 音频系统全参考

> **查什么**：AudioListener、Audio、PositionalAudio、AudioAnalyser、AudioLoader 的用法速查。 官方 API 可对照：[Audio](https://threejs.org/docs/pages/Audio.html) · [AudioListener](https://threejs.org/docs/pages/AudioListener.html) · [AudioLoader](https://threejs.org/docs/pages/AudioLoader.html) · [PositionalAudio](https://threejs.org/docs/pages/PositionalAudio.html) · [AudioAnalyser](https://threejs.org/docs/pages/AudioAnalyser.html)（便于后续版本升级比对）。
>
> **什么时候看**：在场景里放 2D/3D 音频或做频谱分析时 ｜ **什么时候跳过**：项目不需要声音——直接跳过
> **知识链路**：[案例 19 · 音频可视化](</12-更多实战案例/案例 19 · 音频可视化>) → **本篇 API 17 · 音频系统全参考** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

Three.js 用 Web Audio API 封装了一套 3D 音频系统。

## 前置知识
- 浏览器里能播放音频（用户手势后才能出声）
- 想让 3D 场景有空间音效

## 常见误区
- 忘了 `AudioListener` 要挂到相机上——没挂则所有声源位置错乱
- 自动播放被浏览器拦截——必须用户点击后才 `audio.play()`

## 读后自检
- 能说清 PositionalAudio 与普通 Audio 的区别（空间化靠 Listener）
- 知道 `PositionalAudio.setOrientation` 依赖 Listener 朝向

## 下一站
- [音频可视化案例](</12-更多实战案例/案例 19 · 音频可视化>)——把声音变成画面
- 回 [API 速查总表](</00-学习路径/02 · API 速查总表>) 五、纹理与加载器类看音频资源加载
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 背景音乐、UI 音效（不辨方向、音量恒定） | `new Audio(listener)` + `setBuffer` + `setLoop(true)` + `play()` | 别用 `PositionalAudio`——BGM 不该随镜头远近忽大忽小 |
| 3D 游戏里敌人的脚步、爆炸声 | `PositionalAudio(listener)`，`mesh.add(sound)`，设 `setRefDistance(5)`、`setRolloffFactor(1.5)` | 别用 `Audio`——它没有位置衰减和左右声像，听不出声源在哪 |
| 音乐可视化（频谱/波形驱动画面） | `new AudioAnalyser(sound, 32)`，循环里 `getFrequencyData()`（0~255） | 别靠 `Audio.isPlaying` 猜节奏——拿不到频率数据 |
| 控制整体音量 / 单个音效音量 | 全局 `listener.setMasterVolume(0.8)`；单个 `sound.setVolume(0.5)` | 别直接改 `AudioContext.destination`——用封装好的 GainNode 更安全 |
| 让声音随距离更自然地衰减 | `sound.setDistanceModel('inverse')`（默认，最自然），必要时 `setMaxDistance` | 别用 `'linear'` 配超大 maxDistance——远处会突然静音，很突兀 |
| 让声音像从前方某个方向传来 | `sound.setDirectionalCone(inner, outer, outerGain)` | 别指望 `PositionalAudio` 默认就有方向——默认 360° 全向 |

::: warning 一个高频误区
浏览器自动播放策略：不经用户交互，`AudioContext` 处于 `suspended`，声音根本不响。必须在首次点击/按键后调用 `listener.context.resume()` 再 `play()`。另一个坑：加载是异步的，一定要在 `AudioLoader.load` 的 `onLoad` 回调里 `setBuffer()` 之后再 `play()`，否则 buffer 还是空的，会报错或没声。
:::

## 一、AudioListener（音频监听器）

相当于「玩家的耳朵」，一个场景只需一个。

```js
const listener = new THREE.AudioListener();
camera.add(listener); // 通常挂在相机上
```

| 属性/方法 | 说明 |
|---|---|
| `context` | AudioContext 对象 |
| `gain` | 主音量 GainNode |
| `timeDelta` | 时间增量 |
| `setMasterVolume(value)` | 设置主音量 0~1 |
| `getMasterVolume()` | 读取主音量 |

::: warning 注意
浏览器要求**用户交互后才能播放音频**。首次播放前需要用户点击页面，否则 AudioContext 处于 suspended 状态。可以调用 `listener.context.resume()`。
:::

## 二、Audio（普通音频）

非空间音频，音量恒定。

```js
const sound = new THREE.Audio(listener);
new THREE.AudioLoader().load('sound.mp3', buffer => {
  sound.setBuffer(buffer);
  sound.play();
});
```

| 属性 | 说明 |
|---|---|
| `buffer` | AudioBuffer |
| `isPlaying` | 是否播放中 |
| `hasPlaybackControl` | `true` |
| `sourceType` | `'audio'` |

| 方法 | 说明 |
|---|---|
| `setBuffer(buffer)` | 设置音频缓冲 |
| `play(delay)` | 播放（延迟秒数） |
| `pause()` / `stop()` | 暂停/停止（暂停后继续播放直接再调 `play()`，没有 resume 方法） |
| `setVolume(value)` / `getVolume()` | 音量 |
| `setLoop(value)` / `getLoop()` | 循环 |
| `setPlaybackRate(value)` / `getPlaybackRate()` | 播放速率 |
| `isPlaying` | 状态查询 |

## 三、PositionalAudio（空间音频）

带 3D 位置感——离得近音量大，有左右声像。

```js
const sound = new THREE.PositionalAudio(listener);
sound.setRefDistance(1);
sound.setDistanceModel('inverse');
mesh.add(sound);
sound.play();
```

在 Audio 基础上增加：

| 方法 | 默认值 | 说明 |
|---|---|---|
| `setRefDistance(value)` | `1` | 参考距离（这个距离内音量不衰减） |
| `getRefDistance()` | — | 读取 |
| `setRolloffFactor(value)` | `1` | 衰减速度 |
| `setDistanceModel(value)` | `'inverse'` | 衰减模型：`'linear'` / `'inverse'` / `'exponential'` |
| `setMaxDistance(value)` | `10000` | 最大距离（linear 模型有效） |
| `setDirectionalCone(inner, outer, outerGain)` | `360,360,0` | 定向声音锥（角度） |
| `getRefDistance()` / `getRolloffFactor()` / `getDistanceModel()` / `getMaxDistance()` | — | 读取各参数 |

衰减模型：

| 模型 | 说明 |
|---|---|
| `linear` | 线性衰减，到 maxDistance 为 0 |
| `inverse` | 反比衰减（默认，最自然）：`refDistance / (refDistance + rolloff*(d-refDistance))` |
| `exponential` | 指数衰减：`pow(d/refDistance, -rolloff)` |

## 四、AudioAnalyser（音频分析）

做音乐可视化（频谱、波形）。

```js
const analyser = new THREE.AudioAnalyser(sound, 32); // 32 = fftSize/2

renderer.setAnimationLoop(() => {
  const data = analyser.getFrequencyData(); // Uint8Array，0~255
  // 用 data 驱动柱状图、缩放等
});
```

| 属性/方法 | 说明 |
|---|---|
| `fftSize` | FFT 大小（2 的幂，32~2048） |
| `analyser` | AnalyserNode |
| `data` | 频域数据数组 |
| `getFrequencyData()` | 频域数据（0~255） |
| `getAverageFrequency()` | 平均频率值 |

## 五、AudioLoader

加载音频文件成 `AudioBuffer`，供 `THREE.Audio`（2D 音效）或 `THREE.PositionalAudio`（3D 空间音效）播放。继承 `Loader`。

```js
new THREE.AudioLoader(manager).load(url, onLoad, onProgress, onError);
```

### 三种加载方式

```js
// 回调
new THREE.AudioLoader().load('/sound/bg.mp3', buffer => {
  const sound = new THREE.Audio(listener);
  sound.setBuffer(buffer);
  sound.play();
});

// Promise（推荐）
const buffer = await new THREE.AudioLoader().loadAsync('/sound/bg.mp3');
```

| 参数 | 说明 |
|---|---|
| `manager` | 可选，`LoadingManager` 统一进度 |
| `onLoad(buffer)` | 成功回调，收到解码好的 `AudioBuffer` |
| `onProgress(event)` | 进度回调（`loaded` / `total`） |
| `onError(error)` | 失败回调 |

### 格式与解码

- 浏览器用 Web Audio API 的 `decodeAudioData` 解码，支持格式取决于浏览器——**mp3 / ogg / wav 通用**，flac/aac 看浏览器。
- 解码是异步的，`loadAsync` 会等解码完成才 resolve。
- 大音频文件建议先用 `LoadingManager` 做预加载，别等到播放时才加载。

::: warning 自动播放限制
浏览器禁止页面无交互时自动播放音频——`sound.play()` 必须放在用户点击等手势里，否则会静音或被拦截。首次播放后通常才能持续播放。
:::

**参考**：[音频播放模板](#六、音频播放模板)、[AudioListener](#一、audiolistener-音频监听器)。

::: tip 完整链路
`AudioListener`（挂在相机上）→ `AudioLoader`（加载 buffer）→ `Audio` 或 `PositionalAudio`（播放）——三件套缺一不可。下面「音频播放模板」一节有可直接复制的完整例子。
:::

## 六、音频播放模板

```js
const listener = new THREE.AudioListener();
camera.add(listener);

// 背景音乐（非空间）
const bgm = new THREE.Audio(listener);
new THREE.AudioLoader().load('bgm.mp3', buffer => {
  bgm.setBuffer(buffer);
  bgm.setLoop(true);
  bgm.setVolume(0.5);
  bgm.play(); // 需在用户交互后
});

// 3D 音效
const sfx = new THREE.PositionalAudio(listener);
new THREE.AudioLoader().load('explosion.mp3', buffer => {
  sfx.setBuffer(buffer);
  sfx.setRefDistance(5);
  sfx.setRolloffFactor(1.5);
  sfx.play();
});
explosionMesh.add(sfx);
```

::: details 附录：大白话、设计意图与关联

**大白话理解**

音频系统像一场「现场广播」：`AudioListener` 是听众的耳朵（挂在相机上，全场只要一个），`Audio` 是喇叭里循环的背景音乐（音量恒定、不分方向），`PositionalAudio` 是场景里某个会发声的物体（离得近声大、能听出左右），`AudioAnalyser` 是频谱仪，把声音变成随节拍跳动的柱子。

**为什么这么设计**

Three.js 基于 Web Audio 封装了 3D 音频，PositionalAudio 能随距离和方位变化音量。做沉浸式场景、游戏、虚拟展厅时这一步能把氛围感拉满。

**怎么用这篇**

先创建 AudioListener 挂到相机上，再用 Audio 播放背景音、PositionalAudio 给具体物体定位声源。注意浏览器要求用户交互后才能启动音频。

**常见搭配**

- 声音要被听见，必须有 `AudioListener` 加入场景（通常挂在相机上），再 `listener.context.resume()`。
- `PositionalAudio` 挂在具体物体上才有空间感，但仍需要 `AudioListener` 提供听觉上下文。

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)
- [案例 19 · 音频可视化](</12-更多实战案例/案例 19 · 音频可视化>)

**依据与校验**：Three.js r187 ｜ Audio 文档：[官方文档](https://threejs.org/docs/pages/Audio.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
