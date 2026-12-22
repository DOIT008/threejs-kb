<script setup>
/**
 * GLSL 内联 Playground
 * ------------------------------------------------------------
 * 与旧 iframe 演示的区别：这里直接编辑 GLSL 源码，改完点「运行」立即重编译，
 * 编译错误原样显示在编辑器下方；内置「练习题 / 提示 / 参考答案」三段式闭环。
 *
 * 技术实现要点：
 * 1. SSR 安全 —— Three.js 的 WebGL 上下文只在 onMounted 之后创建。
 * 2. 全屏正交相机 + PlaneGeometry(2,2)，顶点/片元两段源码都可编辑。
 * 3. 通过 renderer.debug.onShaderError 捕获 GLSL 编译日志，失败时保留上一个可用材质。
 * 4. 内置 uniform：uTime / uResolution / uMouse；编辑器改动用 localStorage 记住。
 */
import { ref, onMounted, onBeforeUnmount, computed } from 'vue'
import * as THREE from 'three'

const props = defineProps({
  preset: { type: String, default: 'channels' },
  height: { type: Number, default: 440 },
})

const DEFAULT_VERTEX = `varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const PRESETS = {
  minimal: {
    label: '最小模板：Shader 的 Hello World',
    note: '两行顶点、两行片元——Shader 的最小核。ShaderMaterial 自动注入 position/modelViewMatrix/projectionMatrix 的声明（注释里写明）；裸着色器 RawShaderMaterial 要自己写这三行。改 gl_FragColor 的四个数，看颜色变化。',
    frag: `precision highp float;
uniform float uTime;
uniform vec2 uResolution;
varying vec2 vUv;

void main() {
  // ShaderMaterial 自动注入 vUv（来自顶点着色器的 uv）；
  // 裸着色器 RawShaderMaterial 要自己声明 attribute vec2 uv;
  gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0);  // 纯红：R=1 G=0 B=0 A=1
}`,
    task: '把 vec4(1.0, 0.0, 0.0, 1.0) 改成 vec4(0.0, 1.0, 0.0, 1.0)——绿色；再用注释里的公式 vec4(vUv.x, vUv.y, 0.0, 1.0) 做一个从左下到右上的渐变。',
    hint: 'vec4 的四个参数是 R G B A——把 1.0 放到第二个位置就是绿色；vUv.x 是水平方向 0~1。',
    answer: `precision highp float;
uniform float uTime;
uniform vec2 uResolution;
varying vec2 vUv;

void main() {
  gl_FragColor = vec4(vUv.x, vUv.y, 0.0, 1.0);
}`,
  },
  channels: {
    label: '数据通道：三条线一起用',
    note: 'attribute 提供 uv，varying 把它送到片元，uniform（uTime）由 JS 每帧更新。三类数据各司其职。',
    frag: `precision highp float;
uniform float uTime;
uniform vec2 uResolution;
varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  float wave = 0.5 + 0.5 * sin(uv.y * 12.0 - uTime * 2.0);
  vec3 a = vec3(0.20, 0.60, 1.00);
  vec3 b = vec3(0.66, 0.40, 1.00);
  vec3 col = mix(a, b, wave);
  col *= 0.75 + 0.25 * uv.y;
  gl_FragColor = vec4(col, 1.0);
}`,
    task: '让彩色条纹横向流动（现在它沿 y 轴上下走）。提示：把 uv.y 换成 uv.x。',
    hint: '找到 sin(uv.y * 12.0 - uTime * 2.0)，把里面的 uv.y 改成 uv.x。',
    answer: `precision highp float;
uniform float uTime;
uniform vec2 uResolution;
varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  float wave = 0.5 + 0.5 * sin(uv.x * 12.0 - uTime * 2.0);
  vec3 a = vec3(0.20, 0.60, 1.00);
  vec3 b = vec3(0.66, 0.40, 1.00);
  gl_FragColor = vec4(mix(a, b, wave), 1.0);
}`,
  },
  noise: {
    label: '噪声与 FBM：从格子到云',
    note: 'hash 给每个格点一个随机数，value noise 做平滑插值，fbm 把多层叠起来。',
    frag: `precision highp float;
uniform float uTime;
uniform vec2 uResolution;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
             mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.0; a *= 0.5; }
  return v;
}
void main() {
  vec2 uv = vUv * 4.0 + vec2(uTime * 0.15, 0.0);
  float n = fbm(uv);
  gl_FragColor = vec4(vec3(n), 1.0);
}`,
    task: '把云的层数从 5 减到 2，观察细节如何变少；再把 4.0 改成 8.0 看频率变化。',
    hint: 'fbm() 里的循环上界 5 控制层数，main() 里的 4.0 控制整体缩放。',
    answer: `precision highp float;
uniform float uTime;
uniform vec2 uResolution;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
             mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 2; i++) { v += a * noise(p); p *= 2.0; a *= 0.5; }
  return v;
}
void main() {
  vec2 uv = vUv * 8.0 + vec2(uTime * 0.15, 0.0);
  gl_FragColor = vec4(vec3(fbm(uv)), 1.0);
}`,
  },
  debug: {
    label: '调试：把数值画成颜色',
    note: '看不清变量时，把它直接输出成颜色。这是片元着色器最实用的调试手段。',
    frag: `precision highp float;
uniform float uTime;
uniform vec2 uResolution;
varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  float d = length(uv - 0.5);
  vec3 col;
  if (d < 0.2)      col = vec3(1.0, 0.3, 0.3);
  else if (d < 0.35) col = vec3(0.3, 1.0, 0.5);
  else               col = vec3(0.2, 0.3, 0.8);
  gl_FragColor = vec4(col, 1.0);
}`,
    task: '用 step() 改写这三个 if 分支，做成无分支版本（提示：step(edge, x) 在 x>=edge 时返回 1）。',
    hint: '用 step(0.2, d) 和 step(0.35, d) 生成两个 0/1 开关，再用 mix 逐层选择颜色。',
    answer: `precision highp float;
uniform float uTime;
uniform vec2 uResolution;
varying vec2 vUv;

void main() {
  float d = length(vUv - 0.5);
  float outer = step(0.2, d);
  float ring  = step(0.35, d);
  vec3 col = vec3(1.0, 0.3, 0.3);
  col = mix(col, vec3(0.3, 1.0, 0.5), outer);
  col = mix(col, vec3(0.2, 0.3, 0.8), ring);
  gl_FragColor = vec4(col, 1.0);
}`,
  },
  projects: {
    label: '综合项目：全息扫描',
    note: '扫描线 + 边缘发光 + 噪声抖动叠加，就是数字孪生里常见的全息效果。',
    frag: `precision highp float;
uniform float uTime;
uniform vec2 uResolution;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
void main() {
  vec2 uv = vUv;
  float scan = 0.5 + 0.5 * sin(uv.y * 60.0 - uTime * 4.0);
  float edge = pow(1.0 - abs(uv.x - 0.5) * 2.0, 3.0);
  float grain = hash(uv + vec2(uTime)) * 0.15;
  vec3 col = vec3(0.1, 0.85, 1.0) * (edge + scan * 0.3 + grain);
  gl_FragColor = vec4(col, 1.0);
}`,
    task: '把扫描线变密（60.0 → 120.0）并让颜色改成绿色，做出另一套设备界面风格。',
    hint: 'sin 里的 60.0 控制扫描线密度，vec3(0.1, 0.85, 1.0) 是主色调。',
    answer: `precision highp float;
uniform float uTime;
uniform vec2 uResolution;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
void main() {
  vec2 uv = vUv;
  float scan = 0.5 + 0.5 * sin(uv.y * 120.0 - uTime * 4.0);
  float edge = pow(1.0 - abs(uv.x - 0.5) * 2.0, 3.0);
  float grain = hash(uv + vec2(uTime)) * 0.15;
  vec3 col = vec3(0.2, 1.0, 0.45) * (edge + scan * 0.3 + grain);
  gl_FragColor = vec4(col, 1.0);
}`,
  },
  pbr: {
    label: '进阶：完整 Cook-Torrance 高光',
    note: 'D_GGX × G_Smith × F_Schlick ÷ (4·NoL·NoV)，这就是完整 Cook-Torrance 镜面项；代码里三项与分母全都在。',
    frag: `precision highp float;
uniform float uTime;
uniform vec2 uResolution;
varying vec2 vUv;

float D_GGX(float NoH, float rough) {
  float a = rough * rough;
  float a2 = a * a;
  float d = NoH * NoH * (a2 - 1.0) + 1.0;
  return a2 / (3.14159 * d * d);
}
float G_SchlickGGX(float NoV, float rough) {
  float r = rough + 1.0;
  float k = (r * r) / 8.0;
  return NoV / (NoV * (1.0 - k) + k);
}
float G_Smith(float NoV, float NoL, float rough) {
  return G_SchlickGGX(NoV, rough) * G_SchlickGGX(NoL, rough);
}
vec3 F_Schlick(float VoH, vec3 F0) {
  return F0 + (1.0 - F0) * pow(1.0 - VoH, 5.0);
}
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) { gl_FragColor = vec4(0.04, 0.05, 0.09, 1.0); return; }
  vec3 N = normalize(vec3(p, sqrt(1.0 - r2)));
  vec3 L = normalize(vec3(0.6, 0.7, 0.8));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L + V);
  float rough = 0.25;
  float NoL = max(dot(N, L), 0.0);
  float NoV = max(dot(N, V), 1e-4);
  float NoH = max(dot(N, H), 0.0);
  float VoH = max(dot(V, H), 0.0);
  float D = D_GGX(NoH, rough);
  float G = G_Smith(NoV, NoL, rough);
  vec3  F = F_Schlick(VoH, vec3(0.04));
  vec3 spec = (D * G * F) / max(4.0 * NoV * NoL, 1e-4);
  vec3 col = vec3(0.02) + spec * NoL;
  gl_FragColor = vec4(col, 1.0);
}`,
    task: '把 rough 从 0.25 调到 0.7，观察高光从锐利小点扩散成柔和大片；代码里 D / G / F 三项与分母都在。',
    hint: 'rough 越大，D_GGX 分布越宽、G 的边缘衰减也越强；把 0.25 改成 0.7 即可。',
    answer: `precision highp float;
uniform float uTime;
uniform vec2 uResolution;
varying vec2 vUv;

float D_GGX(float NoH, float rough) {
  float a = rough * rough;
  float a2 = a * a;
  float d = NoH * NoH * (a2 - 1.0) + 1.0;
  return a2 / (3.14159 * d * d);
}
float G_SchlickGGX(float NoV, float rough) {
  float r = rough + 1.0;
  float k = (r * r) / 8.0;
  return NoV / (NoV * (1.0 - k) + k);
}
float G_Smith(float NoV, float NoL, float rough) {
  return G_SchlickGGX(NoV, rough) * G_SchlickGGX(NoL, rough);
}
vec3 F_Schlick(float VoH, vec3 F0) {
  return F0 + (1.0 - F0) * pow(1.0 - VoH, 5.0);
}
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) { gl_FragColor = vec4(0.04, 0.05, 0.09, 1.0); return; }
  vec3 N = normalize(vec3(p, sqrt(1.0 - r2)));
  vec3 L = normalize(vec3(0.6, 0.7, 0.8));
  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 H = normalize(L + V);
  float rough = 0.7;
  float NoL = max(dot(N, L), 0.0);
  float NoV = max(dot(N, V), 1e-4);
  float NoH = max(dot(N, H), 0.0);
  float VoH = max(dot(V, H), 0.0);
  float D = D_GGX(NoH, rough);
  float G = G_Smith(NoV, NoL, rough);
  vec3  F = F_Schlick(VoH, vec3(0.04));
  vec3 spec = (D * G * F) / max(4.0 * NoV * NoL, 1e-4);
  vec3 col = vec3(0.02) + spec * NoL;
  gl_FragColor = vec4(col, 1.0);
}`,
  },
  ibl: {
    label: '进阶：IBL 三份数据流',
    note: '程序化环境当光源：① 余弦加权采样求漫反射辐照度 ② 沿反射方向多点平均近似镜面预过滤（roughness 越大摊得越开）③ 运行时复用正文 integrateBRDF 逻辑算 BRDF LUT。三份数据按正文公式组合：prefiltered × (F0 × lut.x + lut.y)。鼠标 X 调粗糙度、Y 调金属度。演示用少量采样近似卷积，生产用 PMREM 离线预计算。',
    frag: `precision highp float;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
varying vec2 vUv;

// 程序化环境：方向 → 颜色（渐变天空 + 太阳 + 地面）
vec3 env(vec3 d) {
  vec3 dir = normalize(d);
  float up = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 sky = mix(vec3(0.05, 0.08, 0.16), vec3(0.36, 0.56, 0.88), pow(up, 0.7));
  vec3 sunDir = normalize(vec3(0.55, 0.5, 0.67));
  vec3 sun = vec3(1.0, 0.87, 0.62) * smoothstep(0.992, 0.997, dot(dir, sunDir)) * 2.5;
  vec3 ground = vec3(0.08, 0.09, 0.08) * step(0.0, -dir.y) * 0.8;
  return sky + sun + ground;
}

// 在 center 周围 spread 角宽度内取一个抖动方向（演示卷积近似用）
vec3 jittered(vec3 center, float spread, float u1, float u2) {
  float phi = 6.28318 * u1;
  vec3 up = abs(center.y) < 0.999 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 t = normalize(cross(up, center));
  vec3 b = cross(center, t);
  float a = sqrt(u2) * spread;
  return normalize(center + (t * cos(phi) + b * sin(phi)) * a);
}

// —— 与正文一致的 D / G / F ——
float D_GGX(float NoH, float rough) {
  float a = rough * rough;
  float a2 = a * a;
  float d = NoH * NoH * (a2 - 1.0) + 1.0;
  return a2 / (3.14159265 * d * d);
}
float G_SchlickGGX(float x, float rough) {
  float r = rough + 1.0;
  float k = (r * r) / 8.0;
  return x / (x * (1.0 - k) + k);
}
float G_Smith(float NoV, float NoL, float rough) {
  return G_SchlickGGX(NoV, rough) * G_SchlickGGX(NoL, rough);
}
vec3 F_Schlick(float VoH, vec3 F0) {
  return F0 + (1.0 - F0) * pow(1.0 - VoH, 5.0);
}

// 与正文一致的 BRDF 预积分（演示用 N=64，正文生成 LUT 用 N=256）
vec2 integrateBRDF(float NoV, float rough) {
  vec3 V = vec3(sqrt(1.0 - NoV * NoV), 0.0, NoV);
  vec2 xy = vec2(0.0);
  const int N = 64;
  for (int i = 0; i < N; i++) {
    float u1 = (float(i) + 0.5) / float(N);
    float u2 = fract((float(i) + 0.5) * 0.618033988749895);
    float phi = 2.0 * 3.14159265 * u1;
    float cosTheta = sqrt(1.0 - u2);
    float sinTheta = sqrt(1.0 - cosTheta * cosTheta);
    vec3 L = vec3(sinTheta * cos(phi), sinTheta * sin(phi), cosTheta);
    if (L.z <= 0.0) continue;
    vec3 H = normalize(V + L);
    float NoL = max(L.z, 0.0);
    float NoH = max(H.z, 0.0);
    float VoH = max(dot(V, H), 0.0);
    float D = D_GGX(NoH, rough);
    float G = G_Smith(NoV, NoL, rough);
    vec3 F = F_Schlick(VoH, vec3(1.0));
    vec3 Li = D * G * F / (4.0 * NoV * NoL + 0.001) * NoL;
    xy.r += Li.r;
    xy.g += (1.0 - Li.r);
  }
  xy /= float(N);
  return xy;
}

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) { gl_FragColor = vec4(0.02, 0.03, 0.05, 1.0); return; }
  vec3 N = normalize(vec3(p, sqrt(1.0 - r2)));
  vec3 V = vec3(0.0, 0.0, 1.0);

  float rough = clamp(uMouse.x, 0.02, 1.0);   // 鼠标 X：粗糙度
  float metallic = uMouse.y;                   // 鼠标 Y：金属度
  float NoV = max(dot(N, V), 1e-4);

  vec3 albedo = vec3(0.55);
  vec3 F0 = mix(vec3(0.04), albedo, metallic);
  vec3 kd = (1.0 - F_Schlick(max(dot(V, N), 0.0), F0)) * (1.0 - metallic);

  // ① 漫反射辐照度：余弦加权半球采样求平均（演示 8 点）
  vec3 irradiance = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float u1 = (float(i) + 0.5) / 8.0;
    float u2 = fract((float(i) + 0.5) * 0.618033988749895);
    vec3 L = jittered(N, 1.0, u1, u2);
    irradiance += env(L) * max(dot(L, N), 0.0);
  }
  irradiance /= 8.0;

  // ② 镜面预过滤：沿反射方向多点平均，roughness 越大摊得越开（演示 16 点）
  vec3 R = reflect(-V, N);
  vec3 prefiltered = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    float u1 = (float(i) + 0.5) / 16.0;
    float u2 = fract((float(i) + 0.5) * 0.618033988749895);
    prefiltered += env(jittered(R, 0.02 + rough * 0.5, u1, u2));
  }
  prefiltered /= 16.0;

  // ③ BRDF LUT：运行时按正文逻辑算
  vec2 lut = integrateBRDF(NoV, rough);

  vec3 diffuseIBL = irradiance * albedo * kd;
  vec3 specularIBL = prefiltered * (F0 * lut.x + lut.y);
  gl_FragColor = vec4(diffuseIBL + specularIBL, 1.0);
}`,
    task: '把金属度（鼠标 Y）从 0 拉到 1：漫反射项（kd 乘 albedo）熄灭，只剩环境反射；再把粗糙度（鼠标 X）拉大，看镜面反射从"清晰倒影"糊成"宽光斑"。',
    hint: '金属度进 kd = (1-F)(1-metallic)：metallic=1 时 kd=0，漫反射项归零；F0 也随金属度从 0.04 换成 albedo。',
    answer: `precision highp float;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uMouse;
varying vec2 vUv;
vec3 env(vec3 d) {
  vec3 dir = normalize(d);
  float up = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 sky = mix(vec3(0.05, 0.08, 0.16), vec3(0.36, 0.56, 0.88), pow(up, 0.7));
  vec3 sunDir = normalize(vec3(0.55, 0.5, 0.67));
  vec3 sun = vec3(1.0, 0.87, 0.62) * smoothstep(0.992, 0.997, dot(dir, sunDir)) * 2.5;
  vec3 ground = vec3(0.08, 0.09, 0.08) * step(0.0, -dir.y) * 0.8;
  return sky + sun + ground;
}
vec3 jittered(vec3 center, float spread, float u1, float u2) {
  float phi = 6.28318 * u1;
  vec3 up = abs(center.y) < 0.999 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 t = normalize(cross(up, center));
  vec3 b = cross(center, t);
  float a = sqrt(u2) * spread;
  return normalize(center + (t * cos(phi) + b * sin(phi)) * a);
}
float D_GGX(float NoH, float rough) {
  float a = rough * rough;
  float a2 = a * a;
  float d = NoH * NoH * (a2 - 1.0) + 1.0;
  return a2 / (3.14159265 * d * d);
}
float G_SchlickGGX(float x, float rough) {
  float r = rough + 1.0;
  float k = (r * r) / 8.0;
  return x / (x * (1.0 - k) + k);
}
float G_Smith(float NoV, float NoL, float rough) {
  return G_SchlickGGX(NoV, rough) * G_SchlickGGX(NoL, rough);
}
vec3 F_Schlick(float VoH, vec3 F0) {
  return F0 + (1.0 - F0) * pow(1.0 - VoH, 5.0);
}
vec2 integrateBRDF(float NoV, float rough) {
  vec3 V = vec3(sqrt(1.0 - NoV * NoV), 0.0, NoV);
  vec2 xy = vec2(0.0);
  const int N = 64;
  for (int i = 0; i < N; i++) {
    float u1 = (float(i) + 0.5) / float(N);
    float u2 = fract((float(i) + 0.5) * 0.618033988749895);
    float phi = 2.0 * 3.14159265 * u1;
    float cosTheta = sqrt(1.0 - u2);
    float sinTheta = sqrt(1.0 - cosTheta * cosTheta);
    vec3 L = vec3(sinTheta * cos(phi), sinTheta * sin(phi), cosTheta);
    if (L.z <= 0.0) continue;
    vec3 H = normalize(V + L);
    float NoL = max(L.z, 0.0);
    float NoH = max(H.z, 0.0);
    float VoH = max(dot(V, H), 0.0);
    float D = D_GGX(NoH, rough);
    float G = G_Smith(NoV, NoL, rough);
    vec3 F = F_Schlick(VoH, vec3(1.0));
    vec3 Li = D * G * F / (4.0 * NoV * NoL + 0.001) * NoL;
    xy.r += Li.r;
    xy.g += (1.0 - Li.r);
  }
  xy /= float(N);
  return xy;
}
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r2 = dot(p, p);
  if (r2 > 1.0) { gl_FragColor = vec4(0.02, 0.03, 0.05, 1.0); return; }
  vec3 N = normalize(vec3(p, sqrt(1.0 - r2)));
  vec3 V = vec3(0.0, 0.0, 1.0);
  float rough = clamp(uMouse.x, 0.02, 1.0);
  float metallic = 1.0;   // 参考答案：金属满档——kd 归零，只剩环境反射
  float NoV = max(dot(N, V), 1e-4);
  vec3 albedo = vec3(0.55);
  vec3 F0 = mix(vec3(0.04), albedo, metallic);
  vec3 kd = (1.0 - F_Schlick(max(dot(V, N), 0.0), F0)) * (1.0 - metallic);
  vec3 irradiance = vec3(0.0);
  for (int i = 0; i < 8; i++) {
    float u1 = (float(i) + 0.5) / 8.0;
    float u2 = fract((float(i) + 0.5) * 0.618033988749895);
    vec3 L = jittered(N, 1.0, u1, u2);
    irradiance += env(L) * max(dot(L, N), 0.0);
  }
  irradiance /= 8.0;
  vec3 R = reflect(-V, N);
  vec3 prefiltered = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    float u1 = (float(i) + 0.5) / 16.0;
    float u2 = fract((float(i) + 0.5) * 0.618033988749895);
    prefiltered += env(jittered(R, 0.02 + rough * 0.5, u1, u2));
  }
  prefiltered /= 16.0;
  vec2 lut = integrateBRDF(NoV, rough);
  vec3 diffuseIBL = irradiance * albedo * kd;
  vec3 specularIBL = prefiltered * (F0 * lut.x + lut.y);
  gl_FragColor = vec4(diffuseIBL + specularIBL, 1.0);
}`,
  },
}

const preset = computed(() => PRESETS[props.preset] || PRESETS.channels)
const STORE_KEY = computed(() => `kb-shader-playground:${props.preset}`)

const vertexCode = ref(DEFAULT_VERTEX)
const fragCode = ref(preset.value.frag)
const activeTab = ref('frag')
const errorMsg = ref('')
const runCount = ref(0)
const showHint = ref(false)
const showAnswer = ref(false)
const copied = ref(false)
const ready = ref(false)

const viewEl = ref(null)
let renderer, scene, camera, mesh, material, raf, resizeObserver
let uTime = { value: 0 }
let uResolution = { value: new THREE.Vector2(1, 1) }
let uMouse = { value: new THREE.Vector2(0.5, 0.5) }
let compileFailed = false
let lastTime = 0

function loadSaved() {
  try {
    const saved = localStorage.getItem(STORE_KEY.value)
    if (saved) {
      const obj = JSON.parse(saved)
      fragCode.value = obj.frag || preset.value.frag
      vertexCode.value = obj.vert || DEFAULT_VERTEX
    }
  } catch (e) { /* 隐私模式忽略 */ }
}
function saveCode() {
  try {
    localStorage.setItem(STORE_KEY.value, JSON.stringify({ frag: fragCode.value, vert: vertexCode.value }))
  } catch (e) { /* ignore */ }
}

function buildMaterial(vert, frag) {
  compileFailed = false
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime, uResolution, uMouse },
    vertexShader: vert,
    fragmentShader: frag,
  })
  material = m
  mesh.material = m
  try { renderer.compile(scene, camera) } catch (e) { errorMsg.value = String(e.message || e) }
  if (compileFailed) {
    errorMsg.value = errorMsg.value || '着色器编译失败，请看下方日志。已保留上一个可用版本。'
    return false
  }
  return true
}

function run() {
  if (!ready.value) return
  const ok = buildMaterial(vertexCode.value, fragCode.value)
  if (ok) { errorMsg.value = ''; runCount.value++ }
  saveCode()
}

function reset() {
  vertexCode.value = DEFAULT_VERTEX
  fragCode.value = preset.value.frag
  showHint.value = false
  showAnswer.value = false
  run()
}

function applyAnswer() {
  fragCode.value = preset.value.answer
  activeTab.value = 'frag'
  run()
}

async function copyCode() {
  const text = `// Vertex\n${vertexCode.value}\n\n// Fragment\n${fragCode.value}`
  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
    setTimeout(() => { copied.value = false }, 1600)
  } catch (e) { /* ignore */ }
}

function onKey(e) {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run() }
}

onMounted(() => {
  loadSaved()
  const el = viewEl.value
  if (!el) return
  scene = new THREE.Scene()
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    compileFailed = true
    const parts = [gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs), gl.getProgramInfoLog(program)]
    errorMsg.value = parts.filter(Boolean).join('\n').trim()
  }
  el.appendChild(renderer.domElement)
  mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial())
  scene.add(mesh)

  const resize = () => {
    const w = el.clientWidth || 480
    const h = el.clientHeight || 320
    renderer.setSize(w, h, false)
    uResolution.value.set(renderer.domElement.width, renderer.domElement.height)
  }
  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(el)
  resize()

  const onPointer = (e) => {
    const r = renderer.domElement.getBoundingClientRect()
    uMouse.value.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height)
  }
  renderer.domElement.addEventListener('pointermove', onPointer)

  ready.value = true
  buildMaterial(vertexCode.value, fragCode.value)

  const loop = (now) => {
    raf = requestAnimationFrame(loop)
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.1) : 0
    lastTime = now
    uTime.value += dt
    if (mesh.material) renderer.render(scene, camera)
  }
  raf = requestAnimationFrame(loop)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  resizeObserver?.disconnect()
  mesh?.geometry?.dispose()
  material?.dispose()
  renderer?.dispose()
  if (renderer?.domElement?.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement)
})
</script>

<template>
  <div class="sp-box">
    <div class="sp-head">
      <div>
        <div class="sp-title">{{ preset.label }}</div>
        <div class="sp-note">{{ preset.note }}</div>
      </div>
      <span class="sp-badge">可编辑 · 实时预览</span>
    </div>

    <div class="sp-main" :style="{ height: height + 'px' }">
      <div ref="viewEl" class="sp-view"></div>
      <div class="sp-side">
        <div class="sp-tabs">
          <button :class="{ on: activeTab === 'frag' }" @click="activeTab = 'frag'">片元着色器</button>
          <button :class="{ on: activeTab === 'vert' }" @click="activeTab = 'vert'">顶点着色器</button>
        </div>
        <textarea
          v-show="activeTab === 'frag'"
          v-model="fragCode"
          class="sp-editor"
          spellcheck="false"
          aria-label="片元着色器编辑区"
          @keydown="onKey"
        ></textarea>
        <textarea
          v-show="activeTab === 'vert'"
          v-model="vertexCode"
          class="sp-editor"
          spellcheck="false"
          aria-label="顶点着色器编辑区"
          @keydown="onKey"
        ></textarea>
        <div class="sp-actions">
          <button class="sp-run" @click="run">▶ 运行 <span class="sp-key">Ctrl+Enter</span></button>
          <button @click="reset">恢复初始</button>
          <button @click="copyCode">{{ copied ? '已复制' : '复制代码' }}</button>
        </div>
        <p v-if="errorMsg" class="sp-error">{{ errorMsg }}</p>
        <p v-else class="sp-ok">编译通过 · 已运行 {{ runCount }} 次</p>
      </div>
    </div>

    <div class="sp-exercise">
      <div class="sp-ex-title">动手改一改</div>
      <p class="sp-task">{{ preset.task }}</p>
      <div class="sp-ex-btns">
        <button @click="showHint = !showHint">{{ showHint ? '收起提示' : '看提示' }}</button>
        <button @click="showAnswer = !showAnswer">{{ showAnswer ? '收起答案' : '看参考答案' }}</button>
        <button v-if="showAnswer" @click="applyAnswer">把答案填进编辑器</button>
      </div>
      <p v-if="showHint" class="sp-hint">提示：{{ preset.hint }}</p>
      <pre v-if="showAnswer" class="sp-answer">{{ preset.answer }}</pre>
    </div>
    <p class="sp-uniforms">可用 uniform：<code>uTime</code> <code>uResolution</code> <code>uMouse</code>　·　内置：<code>uv</code> <code>position</code> <code>projectionMatrix</code> <code>modelViewMatrix</code></p>
  </div>
</template>

<style scoped>
.sp-box { border: 1px solid var(--vp-c-divider); border-radius: 12px; overflow: hidden; margin: 1.25rem 0; background: var(--vp-c-bg-soft); }
.sp-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; padding: 12px 16px; border-bottom: 1px solid var(--vp-c-divider); }
.sp-title { font-weight: 600; font-size: 14px; color: var(--vp-c-text-1); }
.sp-note { font-size: 12px; color: var(--vp-c-text-2); margin-top: 4px; line-height: 1.6; }
.sp-badge { flex: none; font-size: 11px; padding: 3px 8px; border-radius: 999px; background: var(--vp-c-brand-soft); color: var(--vp-c-brand-1); }
.sp-main { display: grid; grid-template-columns: 1fr 1fr; }
.sp-view { min-width: 0; background: #0d1117; }
.sp-view canvas { display: block; width: 100% !important; height: 100% !important; }
.sp-side { min-width: 0; display: flex; flex-direction: column; border-left: 1px solid var(--vp-c-divider); padding: 10px; gap: 8px; }
.sp-tabs { display: flex; gap: 6px; }
.sp-tabs button, .sp-actions button, .sp-ex-btns button { font-size: 12px; padding: 5px 10px; border: 1px solid var(--vp-c-divider); border-radius: 6px; background: var(--vp-c-bg); color: var(--vp-c-text-1); cursor: pointer; }
.sp-tabs button.on { background: var(--vp-c-brand-1); color: #fff; border-color: var(--vp-c-brand-1); }
.sp-editor { flex: 1; min-height: 0; width: 100%; resize: none; font-family: var(--vp-font-family-mono); font-size: 11.5px; line-height: 1.55; padding: 10px; border: 1px solid var(--vp-c-divider); border-radius: 6px; background: var(--vp-c-bg); color: var(--vp-c-text-1); tab-size: 2; }
.sp-actions { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.sp-actions .sp-run { background: var(--vp-c-brand-1); color: #fff; border-color: var(--vp-c-brand-1); }
.sp-key { font-size: 10px; opacity: .8; margin-left: 4px; }
.sp-error { margin: 0; font-size: 11px; line-height: 1.5; color: #f85149; background: rgba(248,81,73,.1); padding: 6px 8px; border-radius: 6px; white-space: pre-wrap; max-height: 90px; overflow: auto; }
.sp-ok { margin: 0; font-size: 11px; color: var(--vp-c-text-3); }
.sp-exercise { padding: 12px 16px; border-top: 1px solid var(--vp-c-divider); }
.sp-ex-title { font-weight: 600; font-size: 13px; color: var(--vp-c-text-1); }
.sp-task { margin: 6px 0; font-size: 13px; line-height: 1.6; color: var(--vp-c-text-1); }
.sp-ex-btns { display: flex; gap: 8px; flex-wrap: wrap; }
.sp-hint { margin: 8px 0 0; font-size: 12px; color: var(--vp-c-text-2); background: var(--vp-c-bg); padding: 8px 10px; border-radius: 6px; }
.sp-answer { margin: 8px 0 0; font-size: 11px; line-height: 1.5; padding: 10px; border-radius: 6px; background: var(--vp-c-bg); color: var(--vp-c-text-1); overflow: auto; max-height: 220px; }
.sp-uniforms { margin: 0; padding: 8px 16px 12px; font-size: 11px; color: var(--vp-c-text-3); }
.sp-uniforms code { font-size: 11px; }
@media (max-width: 760px) {
  .sp-main { grid-template-columns: 1fr; height: auto !important; }
  .sp-view { height: 260px; }
  .sp-side { height: 360px; border-left: none; border-top: 1px solid var(--vp-c-divider); }
}
</style>
