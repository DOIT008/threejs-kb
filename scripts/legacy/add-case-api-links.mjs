// 给案例集/交互实验室的文档加「常用 API 参考」小节。
// 只标案例里反复出现的重点 API，不是每个用到的都标。
// 幂等：已插入的跳过。用法：node scripts/add-case-api-links.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { isTypedPage } from './typed-page.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DOC_ROOT = path.join(ROOT, 'docs')
const MARK = '<!-- case-api-links -->'

// 重点 API 映射：类名 → API 手册章节名（按使用频率排序，只留高频的）
const KEY_APIS = {
  // 渲染器与场景
  WebGLRenderer: 'API 05 · WebGLRenderer 全参数',
  Scene: 'API 03 · Scene - Group - Layers',
  Group: 'API 03 · Scene - Group - Layers',
  // 相机
  PerspectiveCamera: 'API 04 · 相机全参考',
  OrthographicCamera: 'API 04 · 相机全参考',
  // 网格与物体
  Mesh: 'API 15 · 物体类型全参考',
  Points: 'API 15 · 物体类型全参考',
  Sprite: 'API 15 · 物体类型全参考',
  Line: 'API 15 · 物体类型全参考',
  LineSegments: 'API 15 · 物体类型全参考',
  InstancedMesh: 'API 15 · 物体类型全参考',
  SkinnedMesh: 'API 15 · 物体类型全参考',
  // 几何体
  BufferGeometry: 'API 06 · 几何体全参考',
  BoxGeometry: 'API 06 · 几何体全参考',
  SphereGeometry: 'API 06 · 几何体全参考',
  PlaneGeometry: 'API 06 · 几何体全参考',
  CylinderGeometry: 'API 06 · 几何体全参考',
  ConeGeometry: 'API 06 · 几何体全参考',
  TorusGeometry: 'API 06 · 几何体全参考',
  TorusKnotGeometry: 'API 06 · 几何体全参考',
  LatheGeometry: 'API 06 · 几何体全参考',
  ExtrudeGeometry: 'API 06 · 几何体全参考',
  TubeGeometry: 'API 06 · 几何体全参考',
  // 材质
  MeshBasicMaterial: 'API 07 · Material 基类与基础材质',
  MeshLambertMaterial: 'API 07 · Material 基类与基础材质',
  MeshPhongMaterial: 'API 07 · Material 基类与基础材质',
  MeshStandardMaterial: 'API 08 · PBR 与特殊材质',
  MeshPhysicalMaterial: 'API 08 · PBR 与特殊材质',
  MeshNormalMaterial: 'API 08 · PBR 与特殊材质',
  MeshDepthMaterial: 'API 08 · PBR 与特殊材质',
  ShaderMaterial: 'API 08 · PBR 与特殊材质',
  PointsMaterial: 'API 08 · PBR 与特殊材质',
  SpriteMaterial: 'API 08 · PBR 与特殊材质',
  LineBasicMaterial: 'API 08 · PBR 与特殊材质',
  // 光照
  AmbientLight: 'API 09 · 光照与阴影全参考',
  DirectionalLight: 'API 09 · 光照与阴影全参考',
  PointLight: 'API 09 · 光照与阴影全参考',
  SpotLight: 'API 09 · 光照与阴影全参考',
  HemisphereLight: 'API 09 · 光照与阴影全参考',
  // 纹理与加载
  Texture: 'API 10 · 纹理与加载器全参考',
  TextureLoader: 'API 10 · 纹理与加载器全参考',
  GLTFLoader: 'API 10 · 纹理与加载器全参考',
  // 数学
  Vector2: 'API 11 · 数学工具类全参考',
  Vector3: 'API 11 · 数学工具类全参考',
  Color: 'API 11 · 数学工具类全参考',
  Quaternion: 'API 11 · 数学工具类全参考',
  Matrix4: 'API 11 · 数学工具类全参考',
  Euler: 'API 11 · 数学工具类全参考',
  Box3: 'API 11 · 数学工具类全参考',
  // 交互
  Raycaster: 'API 12 · Raycaster 与交互',
  OrbitControls: 'API 14 · 控制器全参考',
  TransformControls: 'API 14 · 控制器全参考',
  // 动画
  AnimationMixer: 'API 13 · 动画系统全参考',
  AnimationClip: 'API 13 · 动画系统全参考',
  Timer: 'API 13 · 动画系统全参考',
  // 音频
  Audio: 'API 17 · 音频系统全参考',
  PositionalAudio: 'API 17 · 音频系统全参考',
  AudioAnalyser: 'API 17 · 音频系统全参考',
  // 后期处理
  EffectComposer: 'API 16 · 后期处理全参考',
  RenderPass: 'API 16 · 后期处理全参考',
  ShaderPass: 'API 16 · 后期处理全参考',
  UnrealBloomPass: 'API 16 · 后期处理全参考',
  OutputPass: 'API 16 · 后期处理全参考',
  // 曲线
  Curve: 'API 19 · 曲线与事件系统',
  CatmullRomCurve3: 'API 19 · 曲线与事件系统',
  CubicBezierCurve3: 'API 19 · 曲线与事件系统',
  // 渲染目标
  WebGLRenderTarget: 'API 18 · 渲染目标与调试',
  // 雾
  Fog: 'API 03 · Scene - Group - Layers',
  FogExp2: 'API 03 · Scene - Group - Layers',
}

// 案例集目录
const CASE_DIRS = ['07-实战案例集', '08-Vue3集成案例', '11-交互实验室', '12-更多实战案例']

let added = 0
let skipped = 0

for (const dir of CASE_DIRS) {
  const dirPath = path.join(DOC_ROOT, dir)
  if (!fs.existsSync(dirPath)) continue
  const files = fs.readdirSync(dirPath).filter(f => f.endsWith('.md')).sort()
  for (const file of files) {
    const fp = path.join(dirPath, file)
    const text = fs.readFileSync(fp, 'utf8')
    if (isTypedPage(text)) { skipped++; continue }
    if (text.includes(MARK)) { skipped++; continue }

    // 扫描代码块里用到的 API 类名（同时匹配 new THREE.X 和 THREE.X.）
    const used = new Set()
    for (const m of text.matchAll(/THREE\.([A-Z]\w+)/g)) {
      if (KEY_APIS[m[1]]) used.add(m[1])
    }
    // 也抓 import 里的
    for (const m of text.matchAll(/import\s+\{([^}]+)\}/g)) {
      for (const c of m[1].split(',')) {
        const name = c.trim()
        if (KEY_APIS[name]) used.add(name)
      }
    }

    if (used.size === 0) continue

    // 按 API 手册编号排序，最多 5 个
    const chapters = [...new Set([...used].map(c => KEY_APIS[c]))]
      .sort((a, b) => parseInt(a.match(/API (\d+)/)[1], 10) - parseInt(b.match(/API (\d+)/)[1], 10))
      .slice(0, 5)

    if (chapters.length === 0) continue

    const links = chapters.map(c => `- [${c}](/06-API速查手册/${encodeURIComponent(c)})`).join('\n')
    const block = `\n<!-- case-api-links -->\n\n::: tip 常用 API\n本篇用到的重点 API，详见对应的手册：\n${links}\n:::\n`

    // 插在「大白话时间」提示框之后；没有的话插在第一个 ## 章节之后
    const m = text.match(/(::: tip 大白话时间[\s\S]*?:::)/)
    let insertAt
    if (m) {
      insertAt = m.index + m[0].length
    } else {
      const h = text.match(/\n## /)
      insertAt = h ? h.index + 1 : text.indexOf('\n') + 1
    }
    const next = text.slice(0, insertAt) + '\n' + block + text.slice(insertAt)
    fs.writeFileSync(fp, next, 'utf8')
    added++
    console.log('已加', file)
  }
}
console.log(`\n完成：新增 ${added} 篇，跳过 ${skipped} 篇。`)
