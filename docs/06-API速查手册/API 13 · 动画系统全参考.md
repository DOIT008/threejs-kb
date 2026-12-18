---
type: reference
description: Timer、AnimationMixer、AnimationClip、AnimationAction、KeyframeTrack 等动画系统速查。
template: manual
---

# API 13 · 动画系统全参考

> **查什么**：Timer、AnimationMixer、AnimationClip、AnimationAction、KeyframeTrack 等动画系统速查。 官方 API 可对照：[AnimationMixer](https://threejs.org/docs/pages/AnimationMixer.html) · [AnimationClip](https://threejs.org/docs/pages/AnimationClip.html) · [AnimationAction](https://threejs.org/docs/pages/AnimationAction.html) · [KeyframeTrack](https://threejs.org/docs/pages/KeyframeTrack.html) · [NumberKeyframeTrack](https://threejs.org/docs/pages/NumberKeyframeTrack.html) · [QuaternionKeyframeTrack](https://threejs.org/docs/pages/QuaternionKeyframeTrack.html) · [BooleanKeyframeTrack](https://threejs.org/docs/pages/BooleanKeyframeTrack.html) · [StringKeyframeTrack](https://threejs.org/docs/pages/StringKeyframeTrack.html) · [PropertyBinding](https://threejs.org/docs/pages/PropertyBinding.html)（便于后续版本升级比对）。
>
> **什么时候看**：播放骨骼动画、混合动作或做时间线控制时 ｜ **什么时候跳过**：还没跑过动画循环——先看 [08 · 动画循环](</03-动画与交互/08 · 动画循环（r187 新写法）>)
> **知识链路**：[05 · 动画缓动实验室](</11-交互实验室/05 · 动画缓动实验室>) → **本篇 API 13 · 动画系统全参考** ｜ 出问题看 [错误速查](</00-学习路径/03 · 常见错误速查>) <!-- kb-path -->

## 前置知识
- 已理解 `requestAnimationFrame` 主循环
- 会 Clock 计时或属性补间

## 常见误区
- AnimationMixer 与 AnimationClip 搞反——Clip 是数据、Mixer 是播放器，一个模型一个 Mixer
- `crossFade` 忘传时长或对不存在的 clip 调用——静默失败没报错

## 读后自检
- 能说清 AnimationClip / AnimationAction / AnimationMixer 三层分工
- 知道 `play` / `stop` / `crossFadeTo` 的调用时机

## 下一站
- [动画循环（r187 新写法）](</03-动画与交互/08 · 动画循环（r187 新写法）>)——主循环标准写法
- [动画与时间专题](</15-核心专题/05 · 动画与时间专题>)——delta 与 Mixer 横向汇总
## 选型速查查

| 你的需求 | 用哪个 | 别用哪个 & 为什么 |
| --- | --- | --- |
| 播放 GLTF 自带的动画 | `new AnimationMixer(gltf.scene)` + `mixer.clipAction(gltf.animations[0]).play()`，循环里 `mixer.update(dt)` | 别自己逐帧改 `mesh.position`——关键帧里还有骨骼、缩放、材质动画，手写还原不了 |
| 从走路平滑切到跑步 | `walk.fadeOut(0.5)` + `run.reset().setEffectiveWeight(1).fadeIn(0.5).play()` | 别直接 `stop()` 旧的再 `play()` 新的——会瞬间跳变、没有过渡 |
| 播一次就停、停在最后一帧 | `action.setLoop(THREE.LoopOnce, 1)` + `action.clampWhenFinished = true`，监听 `'finished'` | 别用默认 `LoopRepeat`——默认会无限循环 |
| 自己写关键帧（如方块上下弹跳） | `new VectorKeyframeTrack('.position', [0,1,2], [...])` 组成 `AnimationClip` 再交给 mixer | 别用 `Math.sin` 在循环里硬算——关键帧系统自带插值、变速与混合 |
| 动画慢放/倒放 | `mixer.timeScale = 0.5`（慢放）或负数（倒放）；单个动作用 `action.timeScale` | 别改 `Timer` 的 timescale——那会影响所有逻辑，不只是动画 |
| 提供帧率无关的时间增量 | `timer.update(); const dt = Math.min(timer.getDelta(), 0.1)` | 别自己用 `Date.now()` 相减——切后台回来会冒出巨大 delta 导致瞬移 |

::: warning 一个高频误区
`clipAction().play()` 只是把动作"排上队"，真正推进时间靠每帧的 `mixer.update(dt)`——循环里漏了这行，画面会一动不动。另一个高频坑是模板里的 `actions[clip.name]`：`actions` 必须先初始化成 `{}`，若写成 `let actions;` 直接赋值，会抛 `TypeError: Cannot set properties of undefined`。
:::

## 一、Timer（计时器，r183+ 推荐）

```js
const timer = new THREE.Timer();
```

### 属性

| 属性 | 说明 |
|---|---|
| `_delta` | 内部 delta 值（秒） |
| `_elapsed` | 内部累计时间（秒） |

### 方法

| 方法 | 参数 | 说明 |
|---|---|---|
| `update(timestamp)` | `number`（可选） | 每帧调用，更新内部计时；不传参更安全 |
| `getDelta()` | — | 距上一帧的秒数 |
| `getElapsed()` | — | 累计秒数 |
| `getTimescale()` | — | 时间缩放系数 |
| `setTimescale(value)` | `number` | 设置时间缩放（0.5=慢动作，2=快进） |
| `connect(document)` | `Document` | 恢复页面可见性处理（切后台暂停） |
| `disconnect()` | — | 断开 |
| `reset()` | — | 重置 |

```js
const timer = new THREE.Timer();
renderer.setAnimationLoop(() => {
  timer.update();
  const dt = timer.getDelta();
  const t = timer.getElapsed();
  mesh.rotation.y += dt;
  renderer.render(scene, camera);
});
```

::: warning 注意
r186/r187 里，切到后台再回来时，如果给 `update(timestamp)` 传的时间戳早于内部重置时间，可能得到**负的 delta**，导致物体瞬移。解决：调用 `update()` 时**不传参数**，并对 delta 做 clamp：`Math.min(timer.getDelta(), 0.1)`。
:::

## 二、AnimationMixer（动画播放器）

```js
const mixer = new THREE.AnimationMixer(root)
```

| 参数 | 说明 |
|---|---|
| `root` | 动画作用的对象（通常是 GLTF 的 scene） |

### 属性

| 属性 | 默认值 | 说明 |
|---|---|---|
| `time` | `0` | 当前时间（秒） |
| `timeScale` | `1` | 时间缩放（负数=倒放） |
| `root` | — | 根对象 |
| `actions` | `[]` | 所有 AnimationAction |
| `listeners` / `timeBindings` / `propertyBindings` | — | 内部数据 |

### 方法

| 方法 | 参数 | 说明 |
|---|---|---|
| `clipAction(clip, optionalRoot, blendMode)` | `AnimationClip, Object3D, constant` | 获取/创建动作 |
| `existingAction(clip, optionalRoot)` | — | 查找已有动作 |
| `stopAllAction()` | — | 停止所有动作 |
| `update(deltaTime)` | `number` | **每帧调用**，推进动画 |
| `setTime(timeInSeconds)` | `number` | 跳到指定时间 |
| `getRoot()` | — | 返回根对象 |
| `uncacheClip(clip)` / `uncacheRoot(root)` / `uncacheAction(action)` | — | 清除缓存 |
| `addEventListener` 等 | — | 事件：`'finished'` |

```js
mixer.update(delta); // 动画循环里必须有这行
```

## 三、AnimationClip（动画片段）

```js
new THREE.AnimationClip(name, duration, tracks)
```

| 参数 | 说明 |
|---|---|
| `name` | 名字（如 `'walk'`） |
| `duration` | 时长（秒），-1 表示自动计算 |
| `tracks` | `KeyframeTrack[]` 关键帧轨道 |

### 静态/实例方法

| 方法 | 说明 |
|---|---|
| `AnimationClip.parse(json)` | 从 JSON 创建 |
| `AnimationClip.CreateFromMorphTargetSequence(...)` | 从 morph 目标创建 |
| `clip.duration` | 时长 |
| `clip.tracks` | 轨道数组 |
| `clip.name` | 名字 |
| `clip.resetDuration()` | 重算时长 |
| `clip.optimize()` | 优化关键帧 |
| `clip.clone()` | 克隆 |

## 四、AnimationAction（动作实例）

由 `mixer.clipAction()` 返回。

### 属性

| 属性 | 默认值 | 说明 |
|---|---|---|
| `loop` | `LoopRepeat` | 循环模式：`LoopOnce` / `LoopRepeat` / `LoopPingPong` |
| `repetitions` | `Infinity` | 重复次数 |
| `timeScale` | `1` | 播放速度 |
| `weight` | `1` | 混合权重（0~1） |
| `clampWhenFinished` | `false` | 结束后停在最后一帧 |
| `paused` | `false` | 是否暂停 |
| `enabled` | `true` | 是否启用 |
| `time` | `0` | 当前时间 |
| `zeroSlopeAtStart` / `zeroSlopeAtEnd` | `true` | 循环边界平滑 |

### 方法

| 方法 | 说明 |
|---|---|
| `play()` | 播放 |
| `stop()` | 停止并重置时间到起点 |
| `halt()` | 停止但不重置时间（想"暂停在原地"用它） |
| `reset()` | 重置到开始 |
| `setLoop(mode, repetitions)` | 设置循环 |
| `setEffectiveWeight(weight)` | 设置有效权重 |
| `setEffectiveTimeScale(scale)` | 设置有效时间缩放 |
| `fadeIn(duration)` / `fadeOut(duration)` | 淡入/淡出 |
| `crossFadeFrom(action, duration, warp)` | 交叉淡出到另一个动作 |
| `crossFadeTo(action, duration, warp)` | 交叉淡入 |
| `getMixer()` / `getClip()` | 获取 mixer / clip |
| `isRunning()` / `isScheduled()` | 状态查询 |

```js
// 从走路平滑切换到跑步
actions.walk.fadeOut(0.5);
actions.run.reset().setEffectiveWeight(1).fadeIn(0.5).play();
```

## 五、KeyframeTrack（关键帧轨道）

| 子类 | 用途 |
|---|---|
| `VectorKeyframeTrack` | 位置、缩放（Vector3） |
| `QuaternionKeyframeTrack` | 旋转（四元数） |
| `NumberKeyframeTrack` | 数值（如 opacity） |
| `ColorKeyframeTrack` | 颜色 |
| `BooleanKeyframeTrack` | 布尔 |

```js
new THREE.VectorKeyframeTrack('.position', [0, 1, 2], [0,0,0, 1,1,1, 0,0,0]);
```

| 属性 | 说明 |
|---|---|
| `name` | 属性路径，如 `.position`、`.material.opacity`、`.bones[0].position` |
| `times` | 时间点数组 |
| `values` | 值数组 |
| `interpolation` | 插值方式：`InterpolateLinear` / `InterpolateSmooth` / `InterpolateDiscrete` |

| 方法 | 说明 |
|---|---|
| `optimize()` / `trim(startTime, endTime)` | 去掉冗余帧 / 裁剪时间范围 |
| `shift(timeOffset)` / `scale(timeScale, timeScaleTangent)` | 平移 / 缩放时间轴 |
| `clone()` / `toJSON()` / `validate()` | 克隆 / 序列化 / 校验 |

## 六、PropertyBinding（属性绑定）

把动画轨道（KeyframeTrack）的数据**绑定到目标对象的某个属性**——它是 AnimationMixer 和具体属性之间的桥梁。一般不用手动操作，GLTFLoader 加载带动画的模型时会自动生成。

### 路径语法

`对象名.属性名[索引].子属性`，例如：

| 路径 | 绑定到 |
|---|---|
| `'mesh.position'` | mesh 的位置向量 |
| `'mesh.material.color'` | 材质的颜色 |
| `'scene.children[0].material.color'` | 场景中第一个子物体的材质颜色 |
| `'mesh.morphTargetInfluences[0]'` | 第一个 morph 目标权重 |
| `'.rotation[x]'` | 根对象的 x 旋转分量 |

### 常用 API

```js
const binding = new THREE.PropertyBinding(root, 'mesh.position');
binding.getValue(targetArray);   // 读取当前值
binding.setValue(buffer, offset); // 写入值（轨道播放时内部调用）
```

| 方法 | 说明 |
|---|---|
| `parseTrackName(trackName)` | 静态解析轨道名成 `{nodeName, objectName, propertyName, propertyIndex}` |
| `findNode(root, nodeName)` | 在对象树里按名字找节点 |
| `getValue(target)` / `setValue(source, offset)` | 读写绑定属性 |

::: tip 什么时候会碰到它
- 调试 GLTF 动画「为什么没播」时，看轨道名对不对得上对象名。
- 手写 KeyframeTrack 时，轨道名字必须能被 `PropertyBinding.parseTrackName` 解析。
- 做动画重定向、运行时改绑定目标这类进阶需求。

日常用 `AnimationMixer.clipAction()` 就够了，不用直接碰 PropertyBinding。
:::

## 七、AnimationUtils

| 静态方法 | 说明 |
|---|---|
| `AnimationUtils.convertArray(array, toType)` | 数组类型转换（`Float32Array` 等） |
| `AnimationUtils.isTypedArray(array)` | 是否TypedArray |
| `AnimationUtils.getKeyframeOrder(times)` | 按时间排序的索引 |
| `AnimationUtils.sortedArray(values, stride, order)` | 按 order 重排数组 |
| `AnimationUtils.flattenJSON(json)` | 把轨道 JSON 拍平成 times/values |
| `AnimationUtils.subclip(clip, name, startFrame, endFrame, fps)` | 从剪辑截子剪辑 |
| `AnimationUtils.makeClipAdditive(clip, referenceFrame)` | 转成叠加（additive）动画 |

## 八、常见动画流程模板

```js
// 1. 加载带动画的模型
let mixer, actions = {}; // 必须先初始化成对象，否则下面 actions[clip.name] 会抛 TypeError
loader.load('model.glb', gltf => {
  mixer = new THREE.AnimationMixer(gltf.scene);
  gltf.animations.forEach(clip => {
    actions[clip.name] = mixer.clipAction(clip);
  });
  if (gltf.animations.length) actions[gltf.animations[0].name].play();
  scene.add(gltf.scene);
});

// 2. 动画循环
renderer.setAnimationLoop(() => {
  timer.update(); // 必须先 update，再 getDelta——否则首帧 delta 恒为 0
  const dt = Math.min(timer.getDelta(), 0.1);
  if (mixer) mixer.update(dt);
  renderer.render(scene, camera);
});
```

::: details 附录：大白话、设计意图与关联

**大白话理解**

把动画系统想成「拍电影」：`KeyframeTrack` 是记着"第几秒摆什么姿势"的分镜表，`AnimationClip` 是把若干分镜表订成的一集剧本，`AnimationAction` 是某个演员按剧本演的这一遍（能淡入淡出、循环），`AnimationMixer` 是推动时间线的放映机；`Timer` 则是场记的秒表，给每一帧提供统一的时间基准。

`Timer` 取代了老版的 `Clock`（r183 起废弃）。核心区别：Timer 需要你**手动调用 `update()`**，然后才能 `getDelta()`。

`delta` 是「这一帧过了多少秒」——乘上它，动画速度就和设备帧率无关了。

**为什么这么设计**

r183 之后 Timer 成为推荐的计时器，AnimationMixer 负责播放模型自带动画。搞清楚两者分工，才不会把「每帧转一点」和「播放 glTF 动画」混为一谈。

**怎么用这篇**

简单逐帧动画用 Timer + setAnimationLoop，加载的模型自带动画才用 AnimationMixer + AnimationAction。属性绑定那节等你要做复杂关键帧动画时再深究。

**常见搭配**

- `GLTFLoader` 拿到 `gltf.animations` → `AnimationMixer` 播放，模型里的动画片段才动得起来。
- `AnimationMixer.clipAction(clip)` 把动画片段包装成可播放的动作，再 `.play()`。
- `Timer.update(timestamp)` 直接吃 `setAnimationLoop` 给的时间戳，比自己维护 `Clock` 更省心。

这篇内容被以下页面引用，点过去可以看到它在真实场景里怎么用：

- [02 · API 速查总表](</00-学习路径/02 · API 速查总表>)
- [06 · 官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>)
- [05 · 动画缓动实验室](</11-交互实验室/05 · 动画缓动实验室>)
- [案例 14 · 加载 GLTF 模型并播放动画](</12-更多实战案例/案例 14 · 加载 GLTF 模型并播放动画>)

**依据与校验**：Three.js r187 ｜ AnimationMixer 文档：[官方文档](https://threejs.org/docs/pages/AnimationMixer.html) ｜ 校验 2026-12-16 ｜ 复现：按正文最小代码新建场景复现 <!-- authority -->







:::
