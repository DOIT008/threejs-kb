// 为 06-API速查手册 的每篇文档插入当前版本官方 API 出处链接。
// 幂等：已插入过的文档会跳过，可重复运行。
// 用法：node scripts/add-official-links.mjs
// 版本来自 scripts/version.mjs；升级时 bump-version.mjs 会先替换旧 MARK 再调本脚本。
import fs from 'node:fs'
import path from 'node:path'
import { REVISION } from './version.mjs'

const ROOT = path.resolve(import.meta.dirname, '..')
const DOC_DIR = path.join(ROOT, 'docs', '06-API速查手册')
const BASE = 'https://threejs.org/docs/pages/'
import { isTypedPage } from './typed-page.mjs'
const MARK = `官方文档（${REVISION}）`

const map = {
  'API 01 · 全局约定与常量.md': [
    ['MathUtils', 'MathUtils'],
    ['Color', 'Color'],
    ['Object3D', 'Object3D'],
    [`常量源码 constants.js（${REVISION}）`, `https://github.com/mrdoob/three.js/blob/${REVISION}/src/constants.js`],
  ],
  'API 02 · Object3D 全参考.md': [
    ['Object3D', 'Object3D'],
    ['Group', 'Group'],
    ['Scene', 'Scene'],
    ['Layers', 'Layers'],
  ],
  'API 03 · Scene - Group - Layers.md': [
    ['Scene', 'Scene'],
    ['Group', 'Group'],
    ['Layers', 'Layers'],
    ['Object3D', 'Object3D'],
  ],
  'API 04 · 相机全参考.md': [
    ['Camera', 'Camera'],
    ['PerspectiveCamera', 'PerspectiveCamera'],
    ['OrthographicCamera', 'OrthographicCamera'],
    ['ArrayCamera', 'ArrayCamera'],
    ['CubeCamera', 'CubeCamera'],
  ],
  'API 05 · WebGLRenderer 全参数.md': [
    ['WebGLRenderer', 'WebGLRenderer'],
    ['WebGLRenderTarget', 'WebGLRenderTarget'],
    ['Scene', 'Scene'],
    ['Camera', 'Camera'],
  ],
  'API 06 · 几何体全参考.md': [
    ['BufferGeometry', 'BufferGeometry'],
    ['BufferAttribute', 'BufferAttribute'],
    ['BoxGeometry', 'BoxGeometry'],
    ['SphereGeometry', 'SphereGeometry'],
    ['PlaneGeometry', 'PlaneGeometry'],
    ['CylinderGeometry', 'CylinderGeometry'],
    ['TorusGeometry', 'TorusGeometry'],
    ['ExtrudeGeometry', 'ExtrudeGeometry'],
    ['LatheGeometry', 'LatheGeometry'],
    ['TubeGeometry', 'TubeGeometry'],
  ],
  'API 07 · Material 基类与基础材质.md': [
    ['Material', 'Material'],
    ['MeshBasicMaterial', 'MeshBasicMaterial'],
    ['MeshLambertMaterial', 'MeshLambertMaterial'],
    ['MeshPhongMaterial', 'MeshPhongMaterial'],
    ['MeshNormalMaterial', 'MeshNormalMaterial'],
    ['MeshDepthMaterial', 'MeshDepthMaterial'],
  ],
  'API 08 · PBR 与特殊材质.md': [
    ['MeshStandardMaterial', 'MeshStandardMaterial'],
    ['MeshPhysicalMaterial', 'MeshPhysicalMaterial'],
    ['MeshToonMaterial', 'MeshToonMaterial'],
    ['MeshMatcapMaterial', 'MeshMatcapMaterial'],
    ['ShaderMaterial', 'ShaderMaterial'],
    ['RawShaderMaterial', 'RawShaderMaterial'],
    ['SpriteMaterial', 'SpriteMaterial'],
    ['PointsMaterial', 'PointsMaterial'],
    ['LineBasicMaterial', 'LineBasicMaterial'],
    ['LineDashedMaterial', 'LineDashedMaterial'],
  ],
  'API 09 · 光照与阴影全参考.md': [
    ['Light', 'Light'],
    ['AmbientLight', 'AmbientLight'],
    ['DirectionalLight', 'DirectionalLight'],
    ['PointLight', 'PointLight'],
    ['SpotLight', 'SpotLight'],
    ['HemisphereLight', 'HemisphereLight'],
    ['RectAreaLight', 'RectAreaLight'],
    ['LightShadow', 'LightShadow'],
    ['DirectionalLightShadow', 'DirectionalLightShadow'],
    ['PointLightShadow', 'PointLightShadow'],
    ['SpotLightShadow', 'SpotLightShadow'],
  ],
  'API 10 · 纹理与加载器全参考.md': [
    ['Texture', 'Texture'],
    ['CanvasTexture', 'CanvasTexture'],
    ['DataTexture', 'DataTexture'],
    ['DepthTexture', 'DepthTexture'],
    ['VideoTexture', 'VideoTexture'],
    ['CompressedTexture', 'CompressedTexture'],
    ['TextureLoader', 'TextureLoader'],
    ['ImageLoader', 'ImageLoader'],
    ['FileLoader', 'FileLoader'],
    ['LoadingManager', 'LoadingManager'],
  ],
  'API 11 · 数学工具类全参考.md': [
    ['Vector2', 'Vector2'],
    ['Vector3', 'Vector3'],
    ['Vector4', 'Vector4'],
    ['Matrix3', 'Matrix3'],
    ['Matrix4', 'Matrix4'],
    ['Quaternion', 'Quaternion'],
    ['Euler', 'Euler'],
    ['Color', 'Color'],
    ['Box3', 'Box3'],
    ['Box2', 'Box2'],
    ['Sphere', 'Sphere'],
    ['Plane', 'Plane'],
    ['Ray', 'Ray'],
    ['Frustum', 'Frustum'],
    ['MathUtils', 'MathUtils'],
  ],
  'API 12 · Raycaster 与交互.md': [
    ['Raycaster', 'Raycaster'],
    ['Vector2', 'Vector2'],
    ['Object3D', 'Object3D'],
    ['Mesh', 'Mesh'],
  ],
  'API 13 · 动画系统全参考.md': [
    ['AnimationMixer', 'AnimationMixer'],
    ['AnimationClip', 'AnimationClip'],
    ['AnimationAction', 'AnimationAction'],
    ['KeyframeTrack', 'KeyframeTrack'],
    ['NumberKeyframeTrack', 'NumberKeyframeTrack'],
    ['QuaternionKeyframeTrack', 'QuaternionKeyframeTrack'],
    ['BooleanKeyframeTrack', 'BooleanKeyframeTrack'],
    ['StringKeyframeTrack', 'StringKeyframeTrack'],
    ['PropertyBinding', 'PropertyBinding'],
  ],
  'API 14 · 控制器全参考.md': [
    ['OrbitControls', 'OrbitControls'],
    ['MapControls', 'MapControls'],
    ['TrackballControls', 'TrackballControls'],
    ['FlyControls', 'FlyControls'],
    ['PointerLockControls', 'PointerLockControls'],
    ['TransformControls', 'TransformControls'],
    ['DragControls', 'DragControls'],
  ],
  'API 15 · 物体类型全参考.md': [
    ['Mesh', 'Mesh'],
    ['Points', 'Points'],
    ['Line', 'Line'],
    ['LineSegments', 'LineSegments'],
    ['LineLoop', 'LineLoop'],
    ['Sprite', 'Sprite'],
    ['InstancedMesh', 'InstancedMesh'],
    ['SkinnedMesh', 'SkinnedMesh'],
    ['BatchedMesh', 'BatchedMesh'],
    ['Bone', 'Bone'],
    ['LOD', 'LOD'],
  ],
  'API 16 · 后期处理全参考.md': [
    ['EffectComposer', 'EffectComposer'],
    ['RenderPass', 'RenderPass'],
    ['ShaderPass', 'ShaderPass'],
    ['UnrealBloomPass', 'UnrealBloomPass'],
    ['OutputPass', 'OutputPass'],
    ['SMAAPass', 'SMAAPass'],
    ['FilmPass', 'FilmPass'],
    ['GlitchPass', 'GlitchPass'],
    ['AfterimagePass', 'AfterimagePass'],
    ['StereoEffect', 'StereoEffect'],
    ['StereoCamera', 'StereoCamera'],
    ['AnaglyphEffect', 'AnaglyphEffect'],
  ],
  'API 17 · 音频系统全参考.md': [
    ['Audio', 'Audio'],
    ['AudioListener', 'AudioListener'],
    ['AudioLoader', 'AudioLoader'],
    ['PositionalAudio', 'PositionalAudio'],
    ['AudioAnalyser', 'AudioAnalyser'],
  ],
  'API 18 · 渲染目标与调试.md': [
    ['WebGLRenderTarget', 'WebGLRenderTarget'],
    ['WebGLCubeRenderTarget', 'WebGLCubeRenderTarget'],
    ['DataTexture', 'DataTexture'],
    ['DepthTexture', 'DepthTexture'],
    ['WebGLRenderer', 'WebGLRenderer'],
  ],
  'API 19 · 曲线与事件系统.md': [
    ['Curve', 'Curve'],
    ['CatmullRomCurve3', 'CatmullRomCurve3'],
    ['CubicBezierCurve3', 'CubicBezierCurve3'],
    ['QuadraticBezierCurve3', 'QuadraticBezierCurve3'],
    ['EllipseCurve', 'EllipseCurve'],
    ['LineCurve3', 'LineCurve3'],
    ['ArcCurve', 'ArcCurve'],
    ['EventDispatcher', 'EventDispatcher'],
  ],
  'API 20 · 数学与几何工具全参考.md': [
    ['Line3', 'Line3'],
    ['Triangle', 'Triangle'],
    ['Spherical', 'Spherical'],
    ['Cylindrical', 'Cylindrical'],
    ['Matrix2', 'Matrix2'],
    ['SphericalHarmonics3', 'SphericalHarmonics3'],
    ['Interpolant', 'Interpolant'],
    ['LinearInterpolant', 'LinearInterpolant'],
    ['CubicInterpolant', 'CubicInterpolant'],
    ['DiscreteInterpolant', 'DiscreteInterpolant'],
    ['BezierInterpolant', 'BezierInterpolant'],
    ['QuaternionLinearInterpolant', 'QuaternionLinearInterpolant'],
    ['Path', 'Path'],
    ['ShapePath', 'ShapePath'],
    ['ShapeUtils', 'ShapeUtils'],
    ['CurvePath', 'CurvePath'],
  ],
  'API 21 · 加载器与资源工具全参考.md': [
    ['Loader', 'Loader'],
    ['LoaderUtils', 'LoaderUtils'],
    ['LoadingManager', 'LoadingManager'],
    ['Cache', 'Cache'],
    ['ObjectLoader', 'ObjectLoader'],
    ['MaterialLoader', 'MaterialLoader'],
    ['AnimationLoader', 'AnimationLoader'],
    ['BufferGeometryLoader', 'BufferGeometryLoader'],
    ['ImageBitmapLoader', 'ImageBitmapLoader'],
    ['CubeTextureLoader', 'CubeTextureLoader'],
    ['CompressedTextureLoader', 'CompressedTextureLoader'],
    ['DataTextureLoader', 'DataTextureLoader'],
    ['PMREMGenerator', 'PMREMGenerator'],
    ['Uniform', 'Uniform'],
    ['UniformsGroup', 'UniformsGroup'],
    ['Source', 'Source'],
    ['DataUtils', 'DataUtils'],
    ['ImageUtils', 'ImageUtils'],
    ['TextureUtils', 'TextureUtils'],
    ['RenderTarget', 'RenderTarget'],
    ['RenderTarget3D', 'RenderTarget3D'],
    ['WebGL3DRenderTarget', 'WebGL3DRenderTarget'],
    ['WebGLArrayRenderTarget', 'WebGLArrayRenderTarget'],
    ['CubeDepthTexture', 'CubeDepthTexture'],
    ['Data3DTexture', 'Data3DTexture'],
    ['DataArrayTexture', 'DataArrayTexture'],
    ['CompressedArrayTexture', 'CompressedArrayTexture'],
    ['CompressedCubeTexture', 'CompressedCubeTexture'],
  ],
}

let changed = 0
let skipped = 0
for (const [file, links] of Object.entries(map)) {
  const fp = path.join(DOC_DIR, file)
  if (!fs.existsSync(fp)) {
    console.error('缺少文件：', file)
    process.exitCode = 1
    continue
  }
  const raw = fs.readFileSync(fp, 'utf8')
  if (isTypedPage(raw)) { console.log('跳过（手写模板页）', file); skipped++; continue }
  if (raw.includes(MARK)) {
    console.log('跳过（已插入）', file)
    skipped++
    continue
  }
  const nl = raw.includes('\r\n') ? '\r\n' : '\n'
  const lines = [
    `::: info ${MARK}`,
    '',
    '可对照官方 API 页面核对参数与默认值，便于后续版本升级比对：',
    '',
    ...links.map(([label, target]) => `- [${label}](${target.startsWith('http') ? target : BASE + target + '.html'})`),
    '',
    ':::',
    '',
  ]
  const block = lines.join(nl)

  // 插在标题之后、「什么时候用」之前
  const headingMatch = raw.match(/^# .+?(?:\r?\n)/)
  if (!headingMatch) {
    console.error('找不到标题：', file)
    process.exitCode = 1
    continue
  }
  const insertAt = headingMatch[0].length
  const next = raw.slice(0, insertAt) + nl + block + raw.slice(insertAt)
  fs.writeFileSync(fp, next, 'utf8')
  console.log('已插入', file, `(${links.length} 个链接)`)
  changed++
}
console.log(`完成：新增 ${changed} 篇，跳过 ${skipped} 篇。`)
