# Three.js 知识库（r187）

通俗易懂的 Three.js 学习手册，111 篇内容，从零基础到实战，每章都有「大白话」解释和可运行代码。含可交互的 3D 演示、数字孪生/数字工厂实战、生产级优化专题。

教程按**由浅入深**编排：每章内部结构统一为「是什么 → 怎么用 → 深一层（为什么）→ 踩坑与生产」；跨章节的四级阅读顺序见 [7 天学习路线图](</00-学习路径/01 · 7 天学习路线图>) 的「由浅入深」一节。

## 两种使用方式

### 1. 本地预览（Vue 官网同款样式）⭐ 推荐

内容用 VitePress 渲染——这正是 Vue 官网的文档框架，绿色主题、侧边栏、搜索、彩色提示块全都有，还能在文档里直接玩 3D 演示。

```bash
npm install
npm run docs:dev      # 打开 http://localhost:5173
```

> 前提：`npm config get omit` 不能是 `dev`。本项目已把 vitepress 放进 `dependencies` 规避该问题。3D 文字全部走 Three.js 原生方案（TextGeometry + FontLoader + CSS2DRenderer），无额外依赖。

### 2. 纯 Markdown 文件

`docs/` 下是 111 个内容篇（外加首页与目录索引 2 个 `.md`，共 113 个 `.md`），按 14 个分组目录组织，可直接用任何 Markdown 编辑器打开。`docs/README.md` 是目录索引。

### 3. 线上访问（GitHub Pages）

本仓库已配置 GitHub Actions：推送到 `main` 分支后会自动构建 VitePress，并部署到 GitHub Pages。

部署完成后访问：

```txt
https://DOIT008.github.io/threejs-kb/
```

如果仓库改名，URL 中的 `threejs-kb` 也要跟着改。构建时会自动把仓库名注入为 VitePress 的 `base`，无需手改配置。

> **关于访问密码**：线上站点有一层前端访问密码门（SHA-256 校验，仅阻挡普通访客，不是服务端鉴权）。密码请向知识库作者索取；输入正确后本次会话内不再要求。**本地预览（`npm run docs:dev`）不设密码门**，可直接阅读全部内容——想在本地完整阅读无需密码。

首次启用步骤：

1. 把仓库推送到 GitHub。
2. 打开仓库 `Settings → Pages`。
3. `Build and deployment → Source` 选择 **GitHub Actions**。
4. 等待 `.github/workflows/deploy.yml` 运行成功后，打开上面的网址。

## 目录结构

| 目录 | 内容 | 篇数 |
|---|---|---|
| `docs/` | Markdown 源文件（VitePress 用） | 113（含 README、首页与知识关系图） |
| `docs/.vitepress/theme/components/` | 14 个组件源码（材质/几何体/变换/Playground/案例Playground/光照/相机/拾取/缓动/粒子/辉光/字体/主题切换/站内搜索） | 14 |
| `scripts/` | 维护脚本（配置生成/索引生成/链接扫描/反向引用/关系图/症状映射/知识链路/权威落款/覆盖矩阵/链接校验/官链补全/精读专题/API 搭配/API 真实性校验/弃用审计/案例抽取/案例Playground 数据与注入/结构校验/搜索索引拆分/浏览器校验等） | 38 |
| `docs/.vitepress/theme/composables/` | 通用舞台 composable（WebGL 初始化/循环/清理） | 1 |
| `examples/` | 从文档抽取的可运行案例 HTML（供浏览器批量校验） | 32 |

## 内容分组

学习路径(6，含知识关系图与官网 API 全索引) · 基础入门(4) · 核心概念(3) · 动画与交互(3) · 进阶特性(8) · 实战与排错(3) · API 速查手册(25，含 ColorManagement) · 实战案例集(14) · Vue3 集成案例(11) · 生产级专题(5) · 数字孪生与数字工厂(8) · 交互实验室(8，含 11 个实时演示) · 更多实战案例(10) · 原理解释(4)

## 交互组件怎么加

`docs/.vitepress/theme/components/` 下的 Vue 组件已在主题里全局注册，在任意 `.md` 里直接写标签即可嵌入：

```md
<MaterialLab />      <!-- 材质 PBR -->
<GeometryGallery />  <!-- 几何体画廊 -->
<TransformLab />     <!-- 变换 -->
<CodePlayground />   <!-- 代码即改即跑 -->
<LightLab />         <!-- 光照与阴影 -->
<CameraLab />        <!-- 透视/正交 -->
<RaycastLab />       <!-- 射线拾取 -->
<EasingLab />        <!-- 动画缓动 -->
<ParticleLab />      <!-- 粒子系统 -->
<BloomLab />         <!-- 后期辉光 -->
<FontLab />          <!-- 3D 文字与字体 -->
```

新组件需在 `docs/.vitepress/theme/index.mjs` 里 `app.component()` 注册一次。组件内部统一用 `useThreeStage` composable 处理 WebGL 初始化、渲染循环和资源清理。

## 代码真实性

「数字孪生与数字工厂」第 07 篇的 12 个文件已实际建 Vite 项目跑过 `npm run build`（41 模块编译通过）并用浏览器验证首屏渲染（canvas、看板、报警数据均正常）。过程中发现并补进了文档遗漏的 `index.html` 和 `vite.config.js`——缺后者会导致 `.vue` 文件无法解析。

此外，`examples/` 保存了从文档抽取的 32 个完整 HTML 案例。其中 31 个自包含案例已用 Playwright + 系统 Chrome 实际打开验证（r187 模块从 CDN 加载、等待 2.2 秒动画循环），**31/31 控制台零错误**，结果见 `examples/verify-report.json`。唯一跳过的是 Vue3 数字工厂项目的 `index.html` 骨架——它依赖 `/src/main.js`，需用完整 Vite 项目运行（已单独构建验证过）。

文档改动后重跑 `extract-cases.mjs` + `verify-cases.mjs` 即可重新校验案例可执行性。

## 维护脚本

改了内容后按需运行（在 `threejs-kb/` 目录下）：

```bash
node scripts/gen-config.mjs          # 重新生成 VitePress 侧边栏配置（新增分组/章节后）
node scripts/gen-index.mjs           # 重新生成 docs/README.md 目录索引
node scripts/add-official-links.mjs  # 给 API 手册补官方出处链接（幂等，升级版本时可改映射表重跑）
node scripts/when-why-how.mjs        # 历史脚本：给未标 type 的旧页补三维度（现已全部跳过，页面统一走手写模板）
node scripts/add-case-api-links.mjs   # 给案例集加「常用 API」链接（幂等，只标重点 API）
node scripts/add-api-pairings.mjs    # 重点 API 手册加「常见搭配」，案例块升级为「相关 API · 常见搭配」（幂等，数据在 api-pairings.mjs）
node scripts/deep-dives.mjs          # 为 15 篇精读专题注入路线标识与验收区块（幂等）
node scripts/add-study-path.mjs      # 给 15 篇精读专题页首注入「精读路线 第N/15站」前后导航（幂等；依赖 deep-dive-guide 编号）
node scripts/scan-links.mjs          # 公共模块：扫描全站 Markdown 内链，构建正反向引用图（供下面两个脚本复用）
node scripts/add-backlinks.mjs       # 给被引用文档文末注入「被这些文档引用」（幂等，先删旧块再重建；跳过手写模板页）
node scripts/inject-backlinks-weak.mjs # 给「无回指」的模板页补标准反链块（幂等；用 kb-backlinks 标记，与 add-backlinks 互不干扰）
node scripts/gen-relation-map.mjs    # 生成 05 · 知识关系图：高频节点/API 反查/常用搭配/主题链/症状索引/覆盖矩阵
node scripts/inject-knowledge-path.mjs # 给每篇注入「上游 → 本篇 → 下游」知识链路（幂等；下游优先取精读路线下一站，入门段不直跳原理篇）
node scripts/inject-authority.mjs    # 给每篇注入「依据与校验」落款：版本 + 官方源 + 校验日期 + 复现方式（幂等）
node scripts/symptom-map.mjs         # 数据源：错误症状词 + 任务型问法与对应篇（被关系图与搜索索引共用）
node scripts/inject-symptom-links.mjs # 给常见错误速查表补「相关篇」列（幂等）
node scripts/inject-oneliner.mjs     # 给开篇注入「一句话心智模型」（幂等；文案集中在 oneliner-data.mjs，新篇在此补一句）
node scripts/verify-coverage.mjs     # 完整性门禁：每篇必须有权威落款/知识链路/学习闭环（可进 CI）
npm run refresh:relations            # 一键重跑：知识链路 → 权威落款 → 症状链接 → 关系图
node scripts/verify.mjs              # 校验容器/代码块闭合、组件标签
node scripts/check-links.mjs         # 检查站内链接是否死链
node scripts/verify-api.mjs          # API 真实性校验：从当前版本源码抽方法清单，扫描手册里声称的 API（报告在 api-verify-report.json；缓存 api-methods-cache-rNNN.json 按版本隔离，在线运行可重建）
node scripts/verify-api.mjs --offline # CI 门禁模式：只用仓库内按版本提交的缓存，发现可疑 API 即失败退出
node scripts/audit-deprecated.mjs    # 弃用 API 审计：扫描文档涉及的核心类与 addons，列出当前版本的 @deprecated 标记（报告在 deprecated-audit.json；临时审计其他版本设 THREE_TAG=r188）
node scripts/extract-cases.mjs       # 从 Markdown 抽取完整 HTML 案例到 examples/
node scripts/verify-cases.mjs        # 用 playwright-core + 系统 Chrome 批量打开案例，检查控制台报错；自动用本地 node_modules/three 拦截 CDN，避免网络抖动（本机需装 Chrome/Edge）
node scripts/gen-case-playground-data.mjs  # 从案例 md 提取 html 代码块，生成 CasePlayground 数据源 JSON（案例源码变动后重跑）
node scripts/inject-case-playground.mjs    # 给案例页顶部注入 <CasePlayground case-id="..." />（幂等；新增案例后重跑）
node scripts/verify-playground.mjs   # 浏览器实测案例 Playground：iframe 真实渲染 + 源码编辑/实时刷新/记忆/恢复（先起 serve-dist.mjs）
node scripts/verify-version.mjs      # 版本漂移守卫：检查脚本硬编码、依赖一致性、缓存隔离、案例 CDN 版本（可进 CI）
node scripts/validate-structure.mjs  # 单篇模板结构校验：容器闭合、开篇引用、常见误区/读后自检、前置知识/下一站顺序（CI 门禁，issues>0 退出码 1）
node scripts/build-search-index.mjs  # 构建后生成按分组拆分的搜索索引 + 页面类型/难度元数据（docs:build 已串联，dev 搜索回退到内置索引）
```

### Three.js 版本升级

版本串集中在 `scripts/version.mjs`，升级一条命令搞定，无需手工全局替换：

```bash
node scripts/bump-version.mjs r188 --dry-run   # 预览改动 + 需人工判断的正文位置
node scripts/bump-version.mjs r188             # 执行（要求工作区干净），生成 UPGRADE-TODO.md
```

脚本自动改 URL / 依赖 / CDN / 官方链接标记并删旧缓存；正文里的版本号叙述（如「r183 废弃 Clock」这类历史事实、章节名「动画循环（r187 新写法）」）**不自动改**，逐条列在 `UPGRADE-TODO.md` 供人工判断。完整流程见 [09 · Three.js 版本升级预案](</09-生产级专题/05 · Three.js 版本升级预案>)。

## 统一单篇结构

每篇正文页（`template: manual`）统一为：开篇引用块（这篇做出什么 / 路线定位 + 什么时候看 ｜ 什么时候跳过 + **一句话心智模型**：先用一句话抓住本质 + **知识链路**：上游 → 本篇 → 下游 ｜ 出问题看错误速查）→ `## 前置知识`（放正文前，读者开局先判断是否需要先修）→ 正文主线 → `## 常见误区` → `## 读后自检` → `## 下一站` → 页尾单个 `::: details 附录`（精读定位、大白话、设计意图、验收、延伸阅读、被引用、**依据与校验**：版本 + 官方源 + 校验日期 + 复现方式）。开篇的引用行与前置知识用小标题/加粗而非 `##`，不会混入右侧目录；搜索索引构建时剥离整个附录块。结构顺序由 `scripts/validate-structure.mjs` 校验，知识链路与权威落款的完整性由 `scripts/verify-coverage.mjs` 校验，两者都在 CI 中执行。

搜索除了标题与正文，还索引「现象 / 问题 → 知识」的症状词、别名与任务型问法：直接搜「旋转中心」「截图导出」「让线变粗」「点击设备聚焦」也会命中对应篇，结果下方显示该篇的顺读链路。映射维护在 `scripts/symptom-map.mjs`，关系图页的「按症状 / 问题找知识」与错误速查表的「相关篇」列都从它生成（任务型问法只参与搜索与关系图，不占错误速查表的行号）。

早先按篇注入的 `**什么时候用 / 为什么用 / 怎么用**` 三维度块已从正文与附录移除——开篇的「什么时候看 / 跳过」与附录的「精读定位 / 读完验收」已覆盖同样的信息，不再重复。旧脚本 `when-why-how.mjs` / `notes.mjs` 保留但会跳过已加 `type` 的手写模板页；参考页（API 速查手册、00-学习路径 02–06）保持速查形态，不套此结构。

## 15 篇精读专题

从 104 篇内容中精选 15 篇“真正讲透”的专题：渲染闭环、三件套职责、几何体与材质、坐标变换、光照阴影、动画循环、射线拾取、纹理贴图、模型加载、后期处理、着色器、内存管理、glTF 优化、性能剖析、Vue3 响应式边界。每篇顶部有「精读专题 N / 15」路线标识，末尾有定制的「精读验收」区块：一句话本质、心智模型、最小验证实验、错误定位表、生产检查清单、不该这么做、串联阅读。

内容维护在 `scripts/deep-dives.mjs`，调整文案后重跑该脚本即可幂等更新，不会重复插入。

## API 常见搭配

15 篇重点 API 手册末尾有「常见搭配」区块，回答「这个 API 一般和谁一起用、为什么搭配、典型场景是什么」；36 篇案例文档的「相关 API」也同步升级为「相关 API · 常见搭配」，只补一句搭配原因，不新增独立页面。搭配数据维护在 `scripts/api-pairings.mjs`，增删组合后重跑 `add-api-pairings.mjs` 即可幂等更新，不会重复插入。

## 版本与弃用 API

本库锁定 r187。`00-学习路径/02 · API 速查总表` 和 `05-实战与排错/18 · 常见问题排错` 里都有「已废弃写法」对照表，当前确认并已修正的弃用项：

| 弃用 | 替代 | 版本 |
|---|---|---|
| `RGBELoader` | `HDRLoader` | r180 |
| `Clock` | `Timer` 或 `performance.now()` | r183 |
| `SVGLoader.createShapes()` | `shapePath.toShapes()` | r185 |
| `PCFSoftShadowMap` | `PCFShadowMap` | r182 弃用 / r186 移除 |
| `outputEncoding` / `encoding` | `outputColorSpace` / `colorSpace` | r152 |
| `MeshPhysicalMaterial.iridescenceThicknessRange` | `iridescenceThicknessMinimum` / `Maximum` | r187 |
| `Matrix3.scale/rotate/translate` | `makeScale/makeRotation/makeTranslation` | r185 |
| `KTX2Loader.detectSupportAsync()` | `detectSupport()` | — |
| `DRACOLoader.setDecoderConfig()` | 新版解码器配置 | r194 将移除 |
| `Source` / `isSource` | `TextureSource` / `isTextureSource` | r186 |

升级版本时跑 `node scripts/audit-deprecated.mjs`（可用 `THREE_TAG` 指定目标版本）重新审计，对照文档确认是否需要更新写法。

## 知识关系图（双向串联）

`00-学习路径/05 · 知识关系图` 把全站引用关系汇总成一页：高频引用节点、每篇 API 手册「被谁引用」、常用搭配速查、按主题的知识链。配合每篇文末的「被这些文档引用」块，实现 API ↔ 知识双向可达。

关系来自 `scripts/scan-links.mjs` 全站扫描（自动排除首页、总索引、关系页这类链接汇总页，避免每篇都显示「被索引引用」），反向块由 `add-backlinks.mjs` 注入，关系页由 `gen-relation-map.mjs` 生成。**新增/改名文档后依次重跑这两个脚本**，不要手工改生成区块。解析时剥离三类「非正文」链接块，避免污染引用权重：反向引用块自身（防止自我繁殖）、案例页脚的「常用 API / 常见搭配」模板注入块（否则每个案例都给 API 05/06/03/08 投一票，排名会变成脚本覆盖率而非真实知识权重）。因此关系图里的「被引用」只统计正文里的真实引用。

所有内容都直接编辑 `docs/` 下对应的 `.md` 文件即可。
