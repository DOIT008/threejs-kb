// 生成「核心专题」矢量插图（00–06，共 7 张）。
// 复用 GLSL 插图的度量感知排版内核，保证文字不越界、不压图形、卡片等高。
import fs from 'node:fs';
import path from 'node:path';
import {
  INK, GRAD, text, lines, wrap, tw, chip, edge, panelSpec, noteSpec, shell,
} from './glsl-svg-kit.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'docs/public/topics/figures');
const W = 1000;
const X0 = 44;
const TOP = 118;
const INNER = W - X0 * 2;
const GAP = 20;
const FOOT = 'Three.js 核心专题 · 图解';

const fig = (name, title, sub, build) => ({ name, title, sub, build });

/** 一行等高卡片 + 卡片间箭头 */
function row(specs, y, { gap = GAP, arrows = true, x0 = X0 } = {}) {
  const maxH = Math.max(...specs.map((s) => s.h));
  specs.forEach((s) => s.setHeight(maxH));
  let svg = '';
  let x = x0;
  specs.forEach((s, i) => {
    svg += s.render(x, y);
    if (arrows && i < specs.length - 1) {
      svg += edge(x + s.w + 4, y + maxH / 2, x + s.w + gap - 4, y + maxH / 2, { color: INK.sub });
    }
    x += s.w + gap;
  });
  return { svg, h: maxH };
}

/** 单列卡片堆叠，返回总高 */
function stack(specs, x, y, gap = 12) {
  let svg = '';
  let cy = y;
  for (const s of specs) {
    svg += s.render(x, cy);
    cy += s.h + gap;
  }
  return { svg, h: cy - gap - y };
}

// ---------------------------------------------------------------- 00 六张地图总览
const overview = fig('00-topics-overview.svg', '核心专题：六张地图，把散落的知识接回来', '主线按依赖顺序拆开讲；专题按问题横向串起来。每张地图都指回原文，不替代循序渐进的主线。', () => {
  // 顶部：主线 → 专题 → GLSL
  const topW = Math.floor((INNER - 2 * 20) / 3);
  const topSpecs = [
    panelSpec({
      w: topW, tag: '起点', title: '主线 01–19 章', sub: '先跑通：三件套 → 光与材质 → 交互 → 模型 → 后期与优化',
      accent: INK.teal, fill: GRAD.teal, titleSize: 15.5, subSize: 11.8, pad: 14,
    }),
    panelSpec({
      w: topW, tag: '横向串讲', title: '核心专题 · 六张地图', sub: '同一主题跨文章汇总：知识地图 + 决策表 + 模板 + 排错',
      accent: INK.indigo, fill: GRAD.blue, titleSize: 15.5, subSize: 11.8, pad: 14,
    }),
    panelSpec({
      w: topW, tag: '继续深入', title: 'GLSL 系统教程', sub: '要自己写 Shader、做程序化材质与特效时再进入',
      accent: INK.violet, fill: GRAD.violet, titleSize: 15.5, subSize: 11.8, pad: 14,
    }),
  ];
  const topRow = row(topSpecs, TOP, { gap: 20 });
  let body = topRow.svg;
  let y = TOP + topRow.h + 30;

  // 六张地图 3×2
  const items = [
    ['TOPIC 01', '渲染与后期', '一帧怎么到屏幕：直接渲染 vs Pass 链、OutputPass、色彩链路', INK.blue, GRAD.blue],
    ['TOPIC 02', '光照与材质', '选材质、布灯、阴影、环境贴图与色调映射', INK.amber, GRAD.amber],
    ['TOPIC 03', '交互与拾取', 'Raycaster、悬停/点击、拖拽与相机控制', INK.teal, GRAD.teal],
    ['TOPIC 04', '模型与资源', 'glTF 加载 → 解码 → 归一化 → 动画 → 释放', INK.indigo, GRAD.violet],
    ['TOPIC 05', '动画与时间', 'delta / 缓动 / AnimationMixer / 数据驱动平滑', INK.violet, GRAD.violet],
    ['TOPIC 06', '性能与工程', '测量 → 分类瓶颈 → 对症优化 → 复测；上线与释放', INK.rose, GRAD.rose],
  ];
  const cw = Math.floor((INNER - 2 * GAP) / 3);
  const specs = items.map(([tag, title, sub, accent, fill]) =>
    panelSpec({ w: cw, tag, title, sub, accent, fill, titleSize: 17, subSize: 12.2, pad: 16 }));
  const r1 = row(specs.slice(0, 3), y);
  y += r1.h + 20;
  const r2 = row(specs.slice(3), y);
  body += r1.svg + r2.svg;
  y += r2.h + 26;

  const note = noteSpec({
    w: INNER, title: '怎么用这六张地图', tone: 'blue', pad: 18, titleSize: 15, bodySize: 12.8,
    body: '每张专题页固定结构：知识地图 → 核心模型 / 决策表 → 最小可运行模板 → 常见坑与排错 → 原文入口。先按主线顺序学；做成项目时遇到「这个主题到底还有哪些没看」，再翻对应专题把散落的章节一次补齐。',
  });
  body += note.render(X0, y);
  return { body, bottom: y + note.h };
});

// ---------------------------------------------------------------- 01 渲染与后期链路
const renderChain = fig('01-render-chain.svg', '渲染与后期：一帧从场景到屏幕的两条路', '不用后期时 renderer.render 直接出画面；用后期时 EffectComposer 把场景画进离屏缓冲，逐道 Pass 加工后由 OutputPass 输出。', () => {
  const w4 = Math.floor((INNER - 3 * 18) / 4);
  const w5 = Math.floor((INNER - 4 * 16) / 5);
  let y = TOP;
  let body = '';

  body += text(X0, y + 7, '路线 A · 直接渲染（画面不需要滤镜）', { size: 13, weight: 750, fill: INK.blue });
  y += 20;
  const laneA = row([
    panelSpec({ w: w4, tag: '01', title: '场景 + 相机', sub: '物体、灯光、材质都挂在 scene 上', accent: INK.blue, fill: GRAD.blue, titleSize: 15, subSize: 11.5, pad: 14 }),
    panelSpec({ w: w4, tag: '02', title: 'renderer.render()', sub: 'WebGLRenderer 把场景画进默认帧缓冲', accent: INK.blue, fill: GRAD.blue, titleSize: 15, subSize: 11.5, pad: 14 }),
    panelSpec({ w: w4, tag: '03', title: '色调映射 + sRGB', sub: 'outputColorSpace / toneMapping 在输出端生效', accent: INK.blue, fill: GRAD.blue, titleSize: 15, subSize: 11.5, pad: 14 }),
    panelSpec({ w: w4, tag: '04', title: '屏幕', sub: '浏览器合成并显示 canvas', accent: INK.blue, fill: GRAD.blue, titleSize: 15, subSize: 11.5, pad: 14 }),
  ], y, { gap: 18 });
  body += laneA.svg;
  y += laneA.h + 28;

  body += text(X0, y + 7, '路线 B · 使用 EffectComposer（需要泛光 / 描边 / 景深 / 自定义后期）', { size: 13, weight: 750, fill: INK.teal });
  y += 20;
  const laneB = row([
    panelSpec({ w: w5, tag: '01', title: 'RenderPass', sub: '场景 → 离屏缓冲', accent: INK.teal, fill: GRAD.teal, titleSize: 14.5, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w5, tag: '02', title: 'SMAA（可选）', sub: '线性空间抗锯齿，放效果前', accent: INK.teal, fill: GRAD.teal, titleSize: 14.5, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w5, tag: '03', title: '效果 Pass', sub: 'Bloom / Bokeh / Outline / 自定义 ShaderPass', accent: INK.teal, fill: GRAD.teal, titleSize: 14.5, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w5, tag: '04', title: 'OutputPass', sub: '色调映射 + 转回 sRGB，必须收尾', accent: INK.teal, fill: GRAD.teal, titleSize: 14.5, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w5, tag: '05', title: 'FXAA → 屏幕', sub: '需 sRGB 输入，放 OutputPass 后', accent: INK.teal, fill: GRAD.teal, titleSize: 14.5, subSize: 11.2, pad: 13 }),
  ], y, { gap: 16 });
  body += laneB.svg;
  y += laneB.h + 28;

  body += text(X0, y + 7, '常用 Pass 怎么选（性能成本是相对值，叠加越多越贵）', { size: 13, weight: 750, fill: INK.ink });
  y += 20;
  const w4b = Math.floor((INNER - 3 * 16) / 4);
  const passRow = row([
    panelSpec({ w: w4b, title: 'UnrealBloomPass', sub: '发光 / 霓虹 / UI 高亮；看 threshold、strength、radius；成本中高', accent: INK.amber, fill: GRAD.amber, titleSize: 14.5, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4b, title: 'BokehPass', sub: '景深虚化；对焦距离与光圈要配相机；成本高', accent: INK.violet, fill: GRAD.violet, titleSize: 14.5, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4b, title: 'OutlinePass', sub: '选中物体描边 / 高亮；selectedObjects 要更新；成本中', accent: INK.teal, fill: GRAD.teal, titleSize: 14.5, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4b, title: 'ShaderPass / 自定义', sub: '扫描线、故障、色散等；先写 Shader 再看 GLSL 专题；成本看写法', accent: INK.indigo, fill: GRAD.blue, titleSize: 14.5, subSize: 11.2, pad: 13 }),
  ], y, { gap: 16 });
  body += passRow.svg;
  y += passRow.h + 24;

  const note = noteSpec({
    w: INNER, title: '两条铁律', tone: 'amber', pad: 18, titleSize: 15, bodySize: 12.8,
    body: '① 用了 EffectComposer 就调 composer.render()，不要再调 renderer.render()；② OutputPass 放最后负责色调映射和 sRGB（只有 FXAA 这类需要 sRGB 输入的 Pass 才跟在它后面）。少了它画面通常发暗、发灰或亮部一片死白。',
  });
  body += note.render(X0, y);
  return { body, bottom: y + note.h };
});

// ---------------------------------------------------------------- 02 光照与材质
const lightMaterial = fig('02-light-material.svg', '光照与材质：先看表面怎么响应，再决定灯和天空', '左边是光源与环境的职责，右边是材质选择。记住：受光材质要光，金属反射要环境，颜色最终还要过色调映射。', () => {
  const lw = 426;
  const rw = INNER - lw - 24;
  let body = '';
  let y = TOP;

  body += text(X0, y + 7, '一、光从哪来：五种灯 + 环境贴图', { size: 13, weight: 750, fill: INK.amber });
  body += text(X0 + lw + 24, y + 7, '二、材质怎么选：从问题出发', { size: 13, weight: 750, fill: INK.violet });
  y += 22;

  const leftSpecs = [
    panelSpec({ w: lw, title: 'AmbientLight / HemisphereLight', sub: '打底与补暗部：整体抬亮；半球光用天空色 + 地面色区分上下', accent: INK.amber, fill: GRAD.amber, titleSize: 14.5, subSize: 11.5, pad: 13 }),
    panelSpec({ w: lw, title: 'DirectionalLight', sub: '太阳式平行主光：负责立体感与投影；阴影要配 shadow.camera 范围', accent: INK.amber, fill: GRAD.amber, titleSize: 14.5, subSize: 11.5, pad: 13 }),
    panelSpec({ w: lw, title: 'PointLight', sub: '灯泡：向四周衰减；r155+ 物理光照下强度要给大（常见 20~200）', accent: INK.amber, fill: GRAD.amber, titleSize: 14.5, subSize: 11.5, pad: 13 }),
    panelSpec({ w: lw, title: 'SpotLight', sub: '手电筒：angle / penumbra 控制光锥与软边，target 决定照向', accent: INK.amber, fill: GRAD.amber, titleSize: 14.5, subSize: 11.5, pad: 13 }),
    panelSpec({ w: lw, title: 'scene.environment', sub: '环境贴图：给 PBR 间接光与反射；RoomEnvironment / HDR，不是背景本身', accent: INK.amber, fill: GRAD.amber, titleSize: 14.5, subSize: 11.5, pad: 13 }),
  ];
  const left = stack(leftSpecs, X0, y, 10);
  body += left.svg;

  const rx = X0 + lw + 24;
  const first = panelSpec({
    w: rw, tag: '决策', title: '这个表面要不要受光？',
    sub: '不受光 → Basic / Matcap / Toon；受光 → Lambert / Phong / Standard / Physical；要自己算 → ShaderMaterial（去 GLSL 教程）。',
    accent: INK.violet, fill: GRAD.violet, titleSize: 15, subSize: 11.8, pad: 14,
  });
  body += first.render(rx, y);
  let ry = y + first.h + 12;
  const mw = Math.floor((rw - 12) / 2);
  const mRow1 = row([
    panelSpec({ w: mw, title: 'MeshBasicMaterial', sub: '最省、不吃光：UI、纯色、发光底', accent: INK.violet, fill: GRAD.white, titleSize: 13.5, subSize: 11, pad: 12 }),
    panelSpec({ w: mw, title: 'MeshStandardMaterial', sub: 'PBR 主力：roughness + metalness', accent: INK.violet, fill: GRAD.white, titleSize: 13.5, subSize: 11, pad: 12 }),
  ], ry, { gap: 12, arrows: false, x0: rx });
  body += mRow1.svg;
  ry += mRow1.h + 12;
  const mRow2 = row([
    panelSpec({ w: mw, title: 'MeshPhysicalMaterial', sub: '玻璃 / 清漆：transmission / ior / clearcoat', accent: INK.violet, fill: GRAD.white, titleSize: 13.5, subSize: 11, pad: 12 }),
    panelSpec({ w: mw, title: 'ShaderMaterial', sub: '自定义着色器：要写法请看 GLSL 专题', accent: INK.violet, fill: GRAD.white, titleSize: 13.5, subSize: 11, pad: 12 }),
  ], ry, { gap: 12, arrows: false, x0: rx });
  body += mRow2.svg;
  ry += mRow2.h + 12;

  const metalNote = noteSpec({
    w: rw, title: '金属为什么是黑的？', tone: 'amber', pad: 14, titleSize: 13.5, bodySize: 11.8,
    body: 'Standard / Physical 的金属靠环境反射上色。没灯也没 scene.environment 就是一团黑或灰；先给环境贴图，再调 roughness / metalness。',
  });
  body += metalNote.render(rx, ry);
  ry += metalNote.h;

  y = Math.max(y + left.h, ry) + 22;
  const colorNote = noteSpec({
    w: INNER, title: '材质对了颜色还不对？走一遍色彩链路', tone: 'blue', pad: 18, titleSize: 15, bodySize: 12.8,
    body: '颜色贴图 / 十六进制颜色按 sRGB 输入 → 光照在线性空间计算 → 输出端 toneMapping（如 ACESFilmic）压高光 → 转 sRGB 上屏。用 EffectComposer 时，最后由 OutputPass 完成输出端转换。',
  });
  body += colorNote.render(X0, y);
  return { body, bottom: y + colorNote.h };
});

// ---------------------------------------------------------------- 03 交互与拾取
const interaction = fig('03-interaction-flow.svg', '交互与拾取：从一次点击到命中物体', '鼠标事件换成 NDC 坐标，Raycaster 从相机射出射线；intersectObjects 按距离返回命中列表，hits[0] 就是点中的物体。', () => {
  const w5 = Math.floor((INNER - 4 * 14) / 5);
  let y = TOP;
  let body = '';
  const flow = row([
    panelSpec({ w: w5, tag: '01', title: 'pointer 事件', sub: '用 canvas 的 getBoundingClientRect() 算相对位置', accent: INK.teal, fill: GRAD.teal, titleSize: 14, subSize: 11, pad: 13 }),
    panelSpec({ w: w5, tag: '02', title: 'NDC 坐标', sub: 'x、y 映射到 [-1, 1]；屏幕 Y 向下，所以要取反', accent: INK.teal, fill: GRAD.teal, titleSize: 14, subSize: 11, pad: 13 }),
    panelSpec({ w: w5, tag: '03', title: 'Raycaster', sub: 'setFromCamera() 从相机射出射线', accent: INK.teal, fill: GRAD.teal, titleSize: 14, subSize: 11, pad: 13 }),
    panelSpec({ w: w5, tag: '04', title: 'intersectObjects', sub: '传可交互物体列表；第二个参数 true 才递归子物体', accent: INK.teal, fill: GRAD.teal, titleSize: 14, subSize: 11, pad: 13 }),
    panelSpec({ w: w5, tag: '05', title: 'hits[0] → 业务', sub: 'object / point / face / uv / distance 拿来做高亮、弹窗、拖拽', accent: INK.teal, fill: GRAD.teal, titleSize: 14, subSize: 11, pad: 13 }),
  ], y, { gap: 14 });
  body += flow.svg;
  y += flow.h + 24;

  body += text(X0, y + 7, '三种最常见的交互，各自怎么落地', { size: 13, weight: 750, fill: INK.ink });
  y += 20;
  const w3 = Math.floor((INNER - 2 * 16) / 3);
  const cards = row([
    panelSpec({ w: w3, title: '相机控制 · OrbitControls', sub: '左键旋转、右键平移、滚轮缩放；开阻尼后每帧 controls.update()；多控制器切换记得 enabled = false。', accent: INK.blue, fill: GRAD.blue, titleSize: 14.5, subSize: 11.5, pad: 14 }),
    panelSpec({ w: w3, title: '点击拾取 · userData', sub: 'pointerup 时取 hits[0].object.userData 里的业务 ID；pointerdown 与 pointerup 位移很小才算点击。', accent: INK.teal, fill: GRAD.teal, titleSize: 14.5, subSize: 11.5, pad: 14 }),
    panelSpec({ w: w3, title: '拖拽移动 · 射线 + 平面', sub: 'pointerdown 命中后建拖拽平面并记下偏移 → pointermove 射线与平面求交更新位置 → pointerup 吸附并结束。', accent: INK.indigo, fill: GRAD.violet, titleSize: 14.5, subSize: 11.5, pad: 14 }),
  ], y, { gap: 16, arrows: false });
  body += cards.svg;
  y += cards.h + 24;

  const note = noteSpec({
    w: INNER, title: '最容易错的 3 处', tone: 'rose', pad: 18, titleSize: 15, bodySize: 12.8,
    body: '① NDC 必须按 canvas 的 rect 换算，不要直接用 window.innerWidth / innerHeight；② 递归拾取会打到辅助线、背景与大 Group，最好维护一份可交互物体列表；③ pointermove 里复用同一个 Raycaster / Vector2，别每帧 new。',
  });
  body += note.render(X0, y);
  return { body, bottom: y + note.h };
});

// ---------------------------------------------------------------- 04 模型与资源
const assets = fig('04-asset-pipeline.svg', '模型与资源：从 glTF 文件到能释放的场景对象', '一条完整资产链：导出 → 压缩 → 加载解码 → 归一化入场景 → 动画与业务数据 → 缓存与释放。任何一步跳过，后面都可能白忙。', () => {
  const cw = Math.floor((INNER - 2 * GAP) / 3);
  const specs = [
    ['STEP 01', '导出 glTF / GLB', '优先 .glb 单文件，几何、材质、贴图、动画全内嵌'],
    ['STEP 02', '压缩与转码', '几何用 Draco / Meshopt，贴图用 KTX2 / Basis，CLI 用 gltf-transform'],
    ['STEP 03', '加载与解码', 'GLTFLoader 挂上 DRACOLoader / KTX2Loader / MeshoptDecoder'],
    ['STEP 04', '归一化入场景', 'Box3 算包围盒 → 缩放到目标尺寸 → 底部贴地、开阴影'],
    ['STEP 05', '动画与业务数据', 'AnimationMixer 播 clips；userData 挂业务 ID 便于拾取'],
    ['STEP 06', '缓存与释放', 'dispose 几何体 / 材质 / 贴图；removeFromParent；清空引用'],
  ].map(([tag, title, sub], i) => panelSpec({
    w: cw, tag, title, sub, titleSize: 16, subSize: 11.8, pad: 15,
    accent: [INK.indigo, INK.indigo, INK.blue, INK.teal, INK.violet, INK.rose][i],
    fill: [GRAD.blue, GRAD.blue, GRAD.teal, GRAD.teal, GRAD.violet, GRAD.rose][i],
  }));
  const r1 = row(specs.slice(0, 3), TOP);
  const r2 = row(specs.slice(3), TOP + r1.h + 40);
  let body = r1.svg + r2.svg;
  // 折返箭头：第 3 步底 → 第 4 步顶
  const x3 = X0 + 2 * (cw + GAP) + cw / 2;
  const x1 = X0 + cw / 2;
  const midY = TOP + r1.h + 20;
  body += `<path d="M${x3} ${TOP + r1.h + 4} L${x3} ${midY} L${x1} ${midY} L${x1} ${TOP + r1.h + 35}" fill="none" stroke="${INK.sub}" stroke-width="1.8" marker-end="url(#arrow)"/>`;
  body += text((x1 + x3) / 2, midY - 6, '加载完成后进入场景侧', { size: 11, fill: INK.sub, anchor: 'middle' });
  let y = TOP + r1.h + 40 + r2.h + 26;

  const note = noteSpec({
    w: INNER, title: '排查按这个顺序走', tone: 'amber', pad: 18, titleSize: 15, bodySize: 12.8,
    body: '控制台 404 / 解码器路径 → 模型尺寸与位置 → 白模查贴图与环境贴图 → 动画不播查 mixer.update(delta)。模型体积大先看 glTF 优化管线；加载慢先分清首包、解码与贴图转码。',
  });
  body += note.render(X0, y);
  return { body, bottom: y + note.h };
});

// ---------------------------------------------------------------- 05 动画与时间
const animation = fig('05-animation-time.svg', '动画与时间：一个 delta，驱动四种做法', '所有动画都从主循环的时间源出发：Timer.update() 得到 delta / elapsed，属性、补间、AnimationMixer 与实时数据共用同一个 delta。', () => {
  const w4 = Math.floor((INNER - 3 * 16) / 4);
  let y = TOP;
  let body = '';
  const flow = row([
    panelSpec({ w: w4, tag: '时间源', title: 'Timer.update()', sub: '每帧先更新；取 getDelta() 与 getElapsed()', accent: INK.violet, fill: GRAD.violet, titleSize: 15, subSize: 11.4, pad: 14 }),
    panelSpec({ w: w4, tag: '得到', title: 'delta（秒）', sub: '距上一帧过了多久；切后台回来先 clamp', accent: INK.violet, fill: GRAD.violet, titleSize: 15, subSize: 11.4, pad: 14 }),
    panelSpec({ w: w4, tag: '推进', title: '状态更新', sub: '属性 / 补间 / 模型动画共用同一个 delta', accent: INK.violet, fill: GRAD.violet, titleSize: 15, subSize: 11.4, pad: 14 }),
    panelSpec({ w: w4, tag: '输出', title: 'renderer.render', sub: '更新完再画；用了 composer 则调 composer.render()', accent: INK.violet, fill: GRAD.violet, titleSize: 15, subSize: 11.4, pad: 14 }),
  ], y, { gap: 16 });
  body += flow.svg;
  y += flow.h + 26;

  body += text(X0, y + 7, '四种常见做法，先选路线再写代码', { size: 13, weight: 750, fill: INK.ink });
  y += 20;
  const w3 = Math.floor((INNER - 2 * 16) / 3);
  const cards = row([
    panelSpec({ w: w3, title: '① 属性动画', sub: 'mesh.rotation.y += speed * delta；周期运动用 Math.sin(elapsed * f)。刷新率变了速度也不变。', accent: INK.blue, fill: GRAD.blue, titleSize: 14.5, subSize: 11.5, pad: 14 }),
    panelSpec({ w: w3, title: '② 补间与缓动', sub: 't = clamp(elapsed / duration, 0, 1)；value = lerp(a, b, ease(t))。一次性过渡用缓动，复杂时间线用 Tween / GSAP。', accent: INK.teal, fill: GRAD.teal, titleSize: 14.5, subSize: 11.5, pad: 14 }),
    panelSpec({ w: w3, title: '③ 骨骼 / 关键帧', sub: 'mixer = new AnimationMixer(root)；mixer.clipAction(clip).play()；切换用 crossFadeTo(next, 0.4)。', accent: INK.violet, fill: GRAD.violet, titleSize: 14.5, subSize: 11.5, pad: 14 }),
  ], y, { gap: 16, arrows: false });
  body += cards.svg;
  y += cards.h + 22;

  const smooth = noteSpec({
    w: INNER, title: '④ 数据驱动：别每帧硬赋值目标', tone: 'blue', pad: 18, titleSize: 15, bodySize: 12.8,
    body: '数字孪生里状态来自外部数据，直接赋值会跳变。用帧率无关的平滑：alpha = 1 - Math.exp(-k * delta)；value = lerp(value, target, alpha)。k 越大追得越快，切到 60Hz / 144Hz 结果都稳定。',
  });
  body += smooth.render(X0, y);
  y += smooth.h + 16;

  const pitfalls = noteSpec({
    w: INNER, title: '三个高频坑', tone: 'amber', pad: 18, titleSize: 15, bodySize: 12.8,
    body: '① delta 不 clamp（切后台回来物体瞬移，一般限制到 0.1 秒内）；② mixer.update(delta) 忘了写或写在 render 之后；③ 每帧 new Vector3 / 新数组造成 GC 抖动，临时变量提到循环外复用。',
  });
  body += pitfalls.render(X0, y);
  return { body, bottom: y + pitfalls.h };
});

// ---------------------------------------------------------------- 06 性能与工程
const perf = fig('06-performance-loop.svg', '性能与工程：先测量，再分类，最后对症', '卡顿只是症状。用 renderer.info 与帧时间把瓶颈分到四类：draw call、顶点、填充率、内存 / GC；一次只改一个变量再复测。', () => {
  const w4 = Math.floor((INNER - 3 * 16) / 4);
  let y = TOP;
  let body = '';
  const flow = row([
    panelSpec({ w: w4, tag: 'STEP 01', title: '测量', sub: 'FPS + renderer.info：calls / triangles / geometries / textures', accent: INK.rose, fill: GRAD.rose, titleSize: 15, subSize: 11.2, pad: 14 }),
    panelSpec({ w: w4, tag: 'STEP 02', title: '分类', sub: 'CPU 提交？GPU 顶点？填充率？还是内存 / GC 抖动？', accent: INK.rose, fill: GRAD.rose, titleSize: 15, subSize: 11.2, pad: 14 }),
    panelSpec({ w: w4, tag: 'STEP 03', title: '对症优化', sub: '合批 / 减面 LOD / 降分辨率 / dispose 与对象复用', accent: INK.rose, fill: GRAD.rose, titleSize: 15, subSize: 11.2, pad: 14 }),
    panelSpec({ w: w4, tag: 'STEP 04', title: '复测对比', sub: '一次只改一个变量；看指标下降、画面仍达标', accent: INK.rose, fill: GRAD.rose, titleSize: 15, subSize: 11.2, pad: 14 }),
  ], y, { gap: 16 });
  body += flow.svg;
  const boxBottom = y + flow.h;
  const loopY = boxBottom + 22;
  const x1c = X0 + w4 / 2;
  const x4c = X0 + 3 * (w4 + 16) + w4 / 2;
  body += `<path d="M${x4c} ${boxBottom + 4} L${x4c} ${loopY} L${x1c} ${loopY} L${x1c} ${boxBottom + 4}" fill="none" stroke="${INK.sub}" stroke-width="1.8" marker-end="url(#arrow)"/>`;
  body += text((x1c + x4c) / 2, loopY - 6, '没改善就回到测量，别凭感觉乱调', { size: 11, fill: INK.sub, anchor: 'middle' });
  y = loopY + 28;

  body += text(X0, y + 7, '四类瓶颈，各找各的药', { size: 13, weight: 750, fill: INK.ink });
  y += 20;
  const cards = row([
    panelSpec({ w: w4, title: 'Draw call 太多', sub: 'calls 高、三角形不多 → InstancedMesh / BatchedMesh / 合并静态几何体、减少材质种类', accent: INK.amber, fill: GRAD.amber, titleSize: 14, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, title: '三角形太多', sub: 'triangles 百万级 → 减面、LOD、视锥剔除、按需加载与远近分层', accent: INK.blue, fill: GRAD.blue, titleSize: 14, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, title: '填充率不足', sub: '窗口放大就卡 → pixelRatio 封顶 2、少透明叠加、精简后期 Pass 数量', accent: INK.teal, fill: GRAD.teal, titleSize: 14, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, title: '内存 / GC 抖动', sub: '内存持续涨、周期性卡 → dispose 几何 / 材质 / 贴图、对象池、复用临时向量', accent: INK.violet, fill: GRAD.violet, titleSize: 14, subSize: 11.2, pad: 13 }),
  ], y, { gap: 16, arrows: false });
  body += cards.svg;
  y += cards.h + 24;

  const note = noteSpec({
    w: INNER, title: '工程化底线', tone: 'blue', pad: 18, titleSize: 15, bodySize: 12.8,
    body: '路由或组件卸载时停止循环并 dispose 资源；Vue 里用 shallowRef / markRaw 包住 Three 对象，避免深度响应式；上线前跑 npm run verify:all，并在目标设备实测 FPS 与首屏加载。',
  });
  body += note.render(X0, y);
  return { body, bottom: y + note.h };
});

// ---------------------------------------------------------------- 07 场景结构
const sceneStructure = fig('07-scene-structure.svg', '场景结构：场景里到底有什么', 'Scene 是根容器；物体分三类：可见的 Mesh（几何体 + 材质）、组织用的 Group、灯光与相机。渲染器只画 Mesh。', () => {
  const wFull = INNER;
  let y = TOP;
  let body = '';

  const root = panelSpec({
    w: wFull, tag: '根容器', title: 'THREE.Scene',
    sub: '所有物体的容器；scene.background 定背景，scene.environment 给 PBR 环境光与反射，fog 控制远近雾化',
    accent: INK.blue, fill: GRAD.blue, titleSize: 16, subSize: 12, pad: 16,
  });
  body += root.render(X0, y);
  y += root.h + 26;

  body += text(X0, y + 7, '三类子物体：只有 Mesh 会被画出来', { size: 13, weight: 750, fill: INK.ink });
  y += 20;
  const w3 = Math.floor((INNER - 2 * 16) / 3);
  const cats = row([
    panelSpec({ w: w3, tag: '组织类', title: 'Group / Object3D', sub: '空容器：把相关物体打包，变换（旋转/缩放）会传导给所有子对象', accent: INK.teal, fill: GRAD.teal, titleSize: 15, subSize: 11.6, pad: 14 }),
    panelSpec({ w: w3, tag: '可见类', title: 'Mesh', sub: '几何体 + 材质的组合，渲染器真正画的就是它', accent: INK.violet, fill: GRAD.violet, titleSize: 15, subSize: 11.6, pad: 14 }),
    panelSpec({ w: w3, tag: '支撑类', title: 'Light / Camera', sub: '不可见但必需：灯决定明暗，相机决定视角，两者都进场景', accent: INK.amber, fill: GRAD.amber, titleSize: 15, subSize: 11.6, pad: 14 }),
  ], y, { gap: 16, arrows: false });
  body += cats.svg;
  y += cats.h + 26;

  body += text(X0, y + 7, 'Mesh 的两半：形状归几何体，外观归材质', { size: 13, weight: 750, fill: INK.ink });
  y += 20;
  const w2 = Math.floor((INNER - 60) / 2);
  const halves = row([
    panelSpec({ w: w2, tag: '形状', title: 'BufferGeometry', sub: '顶点 position / 法线 normal / UV / 索引；改顶点后要 position.needsUpdate = true', accent: INK.indigo, fill: GRAD.blue, titleSize: 15.5, subSize: 11.8, pad: 14 }),
    panelSpec({ w: w2, tag: '外观', title: 'Material', sub: 'Basic / Standard / Physical / Shader…；贴图、roughness、metalness 都挂在这里', accent: INK.rose, fill: GRAD.rose, titleSize: 15.5, subSize: 11.8, pad: 14 }),
  ], y, { gap: 60 });
  body += halves.svg;
  y += halves.h + 24;

  const note = noteSpec({
    w: INNER, title: '排查画面问题时先问三个问题', tone: 'amber', pad: 18, titleSize: 15, bodySize: 12.8,
    body: '① Mesh 在不在场景里（忘了 scene.add）；② 相机对着它吗（camera.position / lookAt）；③ 材质和灯光配齐了吗（Basic 不用灯，Standard 没灯就黑）。三个都「是」还没画面，再看渲染器与 canvas。',
  });
  body += note.render(X0, y);
  return { body, bottom: y + note.h };
});

// ---------------------------------------------------------------- 08 坐标系与变换
const coordSystem = fig('08-coordinate-system.svg', '坐标系与变换：点要过四道门才上屏', '模型自己的坐标先经 position / rotation / scale 摆进世界空间，再经相机矩阵进视图空间，最后投影成屏幕坐标。', () => {
  const w4 = Math.floor((INNER - 3 * 16) / 4);
  let y = TOP;
  let body = '';
  const flow = row([
    panelSpec({ w: w4, tag: '① 局部空间', title: '模型自己的坐标', sub: '顶点数据原样存的地方；模型原点在自己的 (0,0,0)', accent: INK.violet, fill: GRAD.violet, titleSize: 14.5, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, tag: '② 世界空间', title: 'position · rotation · scale', sub: '三个变换把局部坐标摆进整个场景；父 Group 的变换会叠加', accent: INK.blue, fill: GRAD.blue, titleSize: 14.5, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, tag: '③ 视图空间', title: '相机矩阵', sub: '以相机为原点、相机朝向为 -Z；lookAt 与 quaternion 决定这一步', accent: INK.teal, fill: GRAD.teal, titleSize: 14.5, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, tag: '④ 屏幕', title: '投影矩阵 + viewport', sub: '透视除法后到 NDC [-1,1]，再按 canvas 尺寸映射到像素', accent: INK.amber, fill: GRAD.amber, titleSize: 14.5, subSize: 11.2, pad: 13 }),
  ], y, { gap: 16 });
  body += flow.svg;
  y += flow.h + 26;

  body += text(X0, y + 7, '高频操作各管哪一道门', { size: 13, weight: 750, fill: INK.ink });
  y += 20;
  const cards = row([
    panelSpec({ w: w4, title: 'position.set(x, y, z)', sub: '直接摆世界坐标；改完若在渲染前手动改，要 updateMatrixWorld()', accent: INK.blue, fill: GRAD.blue, titleSize: 14, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, title: 'rotation vs quaternion', sub: '欧拉角直观好读；连续旋转用四元数避免万向节锁，两者赋值会互相覆盖', accent: INK.teal, fill: GRAD.teal, titleSize: 14, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, title: 'lookAt(target)', sub: '让 -Z 朝向目标；会覆盖 rotation，只对有朝向语义的对象用', accent: INK.violet, fill: GRAD.violet, titleSize: 14, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, title: 'matrixWorld', sub: '最终合成矩阵，渲染时自动算；自己改顶点/矩阵时记得标记 needsUpdate', accent: INK.amber, fill: GRAD.amber, titleSize: 14, subSize: 11.2, pad: 13 }),
  ], y, { gap: 16, arrows: false });
  body += cards.svg;
  y += cards.h + 24;

  const note = noteSpec({
    w: INNER, title: '两个最常见的「位置不对」', tone: 'rose', pad: 18, titleSize: 15, bodySize: 12.8,
    body: '① 物体在世界原点 (0,0,0) 却看不见——相机也在原点且朝向不对，先移相机再看物体；② 缩放后法线没重算——scale 改变后调用 mesh.geometry.computeVertexNormals()，否则光照发闷。',
  });
  body += note.render(X0, y);
  return { body, bottom: y + note.h };
});

// ---------------------------------------------------------------- 09 色彩管理链路
const colorChain = fig('09-color-space-chain.svg', '色彩管理：一条链路，四步都对才不偏色', '颜色贴图按 sRGB 声明 → 线性化后算光照 → toneMapping 压高光 → 输出端转回 sRGB 上屏；任何一步断链都会偏暗偏灰。', () => {
  const w4 = Math.floor((INNER - 3 * 16) / 4);
  let y = TOP;
  let body = '';
  const flow = row([
    panelSpec({ w: w4, tag: 'STEP 01', title: '输入声明', sub: '颜色贴图 texture.colorSpace = SRGBColorSpace；代码里的十六进制颜色默认按 sRGB 解析', accent: INK.blue, fill: GRAD.blue, titleSize: 14.5, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, tag: 'STEP 02', title: '线性化', sub: 'sRGB 输入转成线性值；光照、模糊、混合都必须在线性空间算', accent: INK.teal, fill: GRAD.teal, titleSize: 14.5, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, tag: 'STEP 03', title: '色调映射', sub: 'toneMapping（如 ACESFilmic）压高光、保暗部；NoToneMapping 时别指望过曝被救回来', accent: INK.amber, fill: GRAD.amber, titleSize: 14.5, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, tag: 'STEP 04', title: 'sRGB 输出', sub: 'outputColorSpace = SRGBColorSpace（r152+ 默认）；用后期链时由 OutputPass 收尾', accent: INK.violet, fill: GRAD.violet, titleSize: 14.5, subSize: 11.2, pad: 13 }),
  ], y, { gap: 16 });
  body += flow.svg;
  y += flow.h + 26;

  body += text(X0, y + 7, '三个典型症状，分别断在哪一环', { size: 13, weight: 750, fill: INK.ink });
  y += 20;
  const cards = row([
    panelSpec({ w: w4, title: '整体发灰、偏暗', sub: '输出端没转 sRGB（outputColorSpace 错）或后期链缺 OutputPass；颜色对了但像蒙了层纱', accent: INK.rose, fill: GRAD.rose, titleSize: 14, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, title: '金属发黑', sub: 'STEP 02 缺环境光：metalness=1 的表面靠 scene.environment 反射上色，没给就接近纯黑', accent: INK.violet, fill: GRAD.violet, titleSize: 14, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, title: '颜色过饱和、亮部死白', sub: 'STEP 03 缺失：没开 toneMapping 时高光直接顶到 1；加 ACESFilmic 并调 exposure', accent: INK.amber, fill: GRAD.amber, titleSize: 14, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, title: '贴图颜色「发闷」', sub: 'STEP 01 没声明：颜色贴图忘了 colorSpace，纹理被当线性数据解释，颜色变淡', accent: INK.blue, fill: GRAD.blue, titleSize: 14, subSize: 11.2, pad: 13 }),
  ], y, { gap: 16, arrows: false });
  body += cards.svg;
  y += cards.h + 24;

  const note = noteSpec({
    w: INNER, title: '一条铁律', tone: 'blue', pad: 18, titleSize: 15, bodySize: 12.8,
    body: '转换只能发生两次：输入一次（sRGB → 线性）、输出一次（线性 → sRGB）。中间环节（光照、后期 Pass）全部按线性处理；谁多转一次，谁的画面就灰一度。',
  });
  body += note.render(X0, y);
  return { body, bottom: y + note.h };
});

// ---------------------------------------------------------------- 10 报错排查流程
const errorTriage = fig('10-error-triage.svg', '报错排查：先定位再动手，别整页重写', '完整复制报错 → 按关键词查总表 → 归类症状 → 最小改动修复 → 复现验证。多数报错只错一行。', () => {
  const w5 = Math.floor((INNER - 4 * 14) / 5);
  const w4 = Math.floor((INNER - 3 * 16) / 4);
  let y = TOP;
  let body = '';
  const flow = row([
    panelSpec({ w: w5, tag: 'STEP 01', title: '完整复制报错', sub: '含文件名与行号；截图只给一半等于没给', accent: INK.rose, fill: GRAD.rose, titleSize: 13.8, subSize: 10.8, pad: 12 }),
    panelSpec({ w: w5, tag: 'STEP 02', title: '按关键词查总表', sub: '错误速查第一节总表按报错关键词索引，先定位条目', accent: INK.rose, fill: GRAD.rose, titleSize: 13.8, subSize: 10.8, pad: 12 }),
    panelSpec({ w: w5, tag: 'STEP 03', title: '归类症状', sub: '黑屏 / 材质 / 动画 / 交互 / 性能：决定去翻哪篇正文', accent: INK.violet, fill: GRAD.violet, titleSize: 13.8, subSize: 10.8, pad: 12 }),
    panelSpec({ w: w5, tag: 'STEP 04', title: '最小改动修复', sub: '只改定位到的一行；改完先跑再提交', accent: INK.teal, fill: GRAD.teal, titleSize: 13.8, subSize: 10.8, pad: 12 }),
    panelSpec({ w: w5, tag: 'STEP 05', title: '复现验证', sub: '同样操作再走一遍；没修好回到 STEP 01 带新报错', accent: INK.blue, fill: GRAD.blue, titleSize: 13.8, subSize: 10.8, pad: 12 }),
  ], y, { gap: 14 });
  body += flow.svg;
  y += flow.h + 26;

  body += text(X0, y + 7, '高频症状先查哪里', { size: 13, weight: 750, fill: INK.ink });
  y += 20;
  const cards = row([
    panelSpec({ w: w4, title: '黑屏 / 一片空白', sub: 'canvas 尺寸为 0 → 相机没对着物体 → 材质全黑（Basic 无灯也黑、Standard 没灯也黑）', accent: INK.rose, fill: GRAD.rose, titleSize: 14, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, title: '材质发白 / 发灰', sub: '色彩空间链路断在输出端 → 贴图忘声明 colorSpace → toneMapping 缺失', accent: INK.amber, fill: GRAD.amber, titleSize: 14, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, title: '动画不动', sub: '主循环没跑（忘 requestAnimationFrame）→ delta 没传 → mixer.update 没写', accent: INK.teal, fill: GRAD.teal, titleSize: 14, subSize: 11.2, pad: 13 }),
    panelSpec({ w: w4, title: '点不中 / 拖不动', sub: 'NDC 没按 canvas rect 换算 → intersectObjects 忘递归 → 控制器事件被抢注', accent: INK.blue, fill: GRAD.blue, titleSize: 14, subSize: 11.2, pad: 13 }),
  ], y, { gap: 16, arrows: false });
  body += cards.svg;
  y += cards.h + 24;

  const note = noteSpec({
    w: INNER, title: '三条纪律', tone: 'rose', pad: 18, titleSize: 15, bodySize: 12.8,
    body: '① 控制台没报错不代表没问题：WebGL 的很多错误只表现在画面里，要主动用 renderer.info 与像素读回检查；② 一次只改一个变量，否则不知道是哪步生效的；③ 修完把报错关键词记进自己的笔记，下次同类问题直接命中。',
  });
  body += note.render(X0, y);
  return { body, bottom: y + note.h };
});

const figures = [overview, renderChain, lightMaterial, interaction, assets, animation, perf, sceneStructure, coordSystem, colorChain, errorTriage];

export function generateTopicFigures() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of figures) {
    const { body, bottom } = f.build();
    const svg = shell({ W, title: f.title, sub: f.sub, body, bottom: bottom - 36, foot: FOOT });
    fs.writeFileSync(path.join(OUT, f.name), svg, 'utf8');
  }
  return figures.map((f) => f.name);
}

if (process.argv[1] && process.argv[1].endsWith('gen-topic-figures.mjs')) {
  const names = generateTopicFigures();
  console.log(`[topic-figures] 已生成 ${names.length} 张插图 → docs/public/topics/figures`);
}
