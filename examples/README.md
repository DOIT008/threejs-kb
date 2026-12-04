# 案例可执行性校验

本目录的 `case-*.html` 由 `scripts/extract-cases.mjs` 从 `docs/**/*.md` 的 `html` 代码块自动抽取，不要手动改——改文档后重跑抽取脚本即可。

## 最近一次校验结果

- 日期：2026-12-04
- 命令：`node scripts/extract-cases.mjs && node scripts/verify-cases.mjs`
- 环境：playwright-core 1.65.2 + 本机 Chrome，headless，SwiftShader WebGL
- 完整 HTML 块：31 个
- 自包含可独立运行：30 个 → **PASS 30 / FAIL 0**（控制台零错误）
- 跳过：1 个（Vue3 数字工厂 `index.html` 骨架，依赖 `/src/main.js`，需用完整 Vite 项目运行，已单独 `npm run build` 验证）

明细见 `verify-report.json`，含每个案例的来源文档、canvas/WebGL 状态与错误列表。

## 校验做了什么

1. 启动本地静态服务器（对 favicon 返回 204，避免噪声）
2. 每个案例开独立浏览器上下文，从 CDN 加载 three.js r187
3. 等待 2.2 秒让动画循环跑起来
4. 收集 `console.error`、`pageerror` 和 three.js CDN 请求失败
5. 记录 canvas 是否存在、WebGL 上下文是否可获取
