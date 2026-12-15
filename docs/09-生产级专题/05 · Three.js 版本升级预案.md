---
type: guide
description: Three.js 版本升级的三层管理、校验清单与防漂移方法。
level: 进阶
template: manual
---

# Three.js 版本升级预案

> **解决什么问题**：Three.js 版本升级的三层管理、校验清单与防漂移方法。
>
> **什么时候看**：要把项目从旧版 Three.js 升到 r187 或之后版本，想知道怎么不把项目升崩时 ｜ **什么时候跳过**：新项目直接用 r187 起步——先看 [01 · 7 天学习路线图](</00-学习路径/01 · 7 天学习路线图>)

## 一、版本管理的三层结构

| 层 | 文件 | 作用 |
|---|---|---|
| 唯一版本源 | `scripts/version.mjs` | 定义 `REVISION`（r187）、`NPM_VERSION`（0.187.0）、`RELEASE_DATE`，并派生出 `RAW`/`UNPKG`/`JSDELIVR` 三个 URL。所有脚本从这里导入，不再各自写死。 |
| 升级执行 | `scripts/bump-version.mjs` | 一条命令完成迁移，详见第二节。 |
| 漂移守卫 | `scripts/verify-version.mjs` | 检查是否又出现了硬编码版本串、依赖是否一致、缓存和案例的 CDN 版本是否匹配。可进 CI。 |

**为什么要有唯一版本源**：以前 `verify-api.mjs`、`verify-cases.mjs`、`gen-index.mjs`、`audit-deprecated.mjs` 各自写了一份 `r187` / `0.187.0`。升级时漏改一个，就会出现「文档说 r188、校验还在抓 r187」这种最隐蔽的错误。现在它们统一从 `version.mjs` 读。

## 二、一条命令升级

```bash
# 1. 先预览（不写任何文件，看会改哪些地方 + 人工待办预览）
node scripts/bump-version.mjs r188 --dry-run

# 2. 确认无误后真正执行（要求工作区干净，会先检查 git status）
node scripts/bump-version.mjs r188

# 3. 按生成的 UPGRADE-TODO.md 逐条处理 + 跑校验清单
```

目标版本也接受 `188` 或 `0.188.0` 两种写法。

### 2.1 脚本自动改什么

| 改动项 | 例子 | 为什么安全 |
|---|---|---|
| 版本源常量 | `REVISION = 'r187'` → `'r188'` | 集中定义，一处改全部生效 |
| npm 依赖 | `three` 的版本号 `0.187.0` → `0.188.0`（两者都带 `^` 前缀） | 纯版本号 |
| CDN / npm URL | `three@0.187.0` → `three@0.188.0`（32 个案例 + 文档） | 纯 URL 里的版本串，不涉及语义 |
| 官方链接标记 | `官方文档（r187）` → `官方文档（r188）`、`blob/r187/` → `blob/r188/` | 随版本走的指针；不改会让 `add-official-links.mjs` 重复插入 |
| API 缓存 | 删除 `api-methods-cache-r187.json` | 缓存按版本隔离，删掉才能强制重新抓新版本源码核对 |
| 生成脚本 | 重跑 `gen-config` / `gen-index` / `add-official-links` | 让侧边栏描述、目录索引、官方链接块同步到新版本 |

::: warning 缓存为什么必须删
`api-methods-cache-rNNN.json` 存的是「从该版本源码抽取的每个类的真实方法清单」，`verify-api.mjs` 拿它比对文档里写的 API 是否真实存在。如果升级到 r188 却沿用 r187 的缓存，校验通过的其实是旧版 API——新版删掉的方法不会被发现，等于校验失效。文件名带版本号就是为了强制这件事发生。
:::

### 2.2 脚本不改什么（人工待办）

脚本会生成 `UPGRADE-TODO.md`，列出正文里所有 `r187` 命中（约 99 处），按上下文分类：

| 类型 | 判断 | 例子 |
|---|---|---|
| **当前版本状态** | **要改** | 「本知识库基于 r187」「r187 里 `PCFSoftShadowMap` 已移除，直接用 `PCFShadowMap`」 |
| **历史版本事实** | **不改** | 「`Clock` 在 r183 已废弃」「r186 移除了 `PCFSoftShadowMap`」「r169+ 必须 `getHelper()`」 |
| **章节名/链接** | **不改** | 像 `08 · 动画循环（r187 新写法）` 这个章节名及其所有站内链接——改文件名会导致链接全部断裂 |
| **r187 起 / 新增 / 已移除** | **通常不改** | 说的是「r187 这个时间点发生的事」，升到 r188 依然成立；除非新版本又变了 |

::: tip 为什么不全自动改
「r187 里 X 已移除」这类句子，升级到 r188 后其实**仍然正确**（移除是不可逆的）。机器无法可靠区分「当前状态」和「历史事实」，硬改会把大量正确叙述改错。所以策略是：URL 和依赖这种纯机器可判定的自动改，正文叙述一律列清单给人判断。
:::

## 三、升级后校验清单

`UPGRADE-TODO.md` 末尾附有完整清单，核心是这几步：

```bash
npm install                            # 更新 package-lock.json 到新版本
node scripts/verify-api.mjs            # 重新抓新版本源码，重建 API 缓存（可能要几分钟）
node scripts/audit-deprecated.mjs      # 检查新版本新增了哪些弃用 API
node scripts/check-links.mjs           # 确认章节名相关的链接没断
node scripts/verify-cases.mjs          # 32 个案例用新版本 CDN 跑一遍
node scripts/verify-version.mjs        # 版本漂移守卫，必须 PASS
npm run docs:build                     # 构建验证
```

::: warning 升级最容易漏的两件事
1. **`npm install` 别忘了**：`package.json` 改了但 lock 文件没更新，本地校验用的还是旧版本 three。
2. **弃用审计要重跑**：新版本会新增弃用 API（就像 r180 弃用 `RGBELoader`、r187 弃用 `iridescenceThicknessRange`）。不重跑就不知道文档里哪些写法在新版本变成 deprecated 了。
:::

## 四、日常防漂移

即使不升级，也建议定期跑漂移守卫：

```bash
node scripts/verify-version.mjs
```

它检查四件事：

1. 脚本层有没有重新出现硬编码的版本指针（URL / `three@0.xxx.0`）
2. `package.json` 的 `three` 依赖是否与版本源一致
3. 是否存在无版本标记的旧缓存文件
4. 所有案例 HTML 的 CDN 版本是否与版本源一致

::: tip 建议接入 CI
把 `verify-version.mjs` 加进 GitHub Actions 的构建步骤，这样谁不小心把某个脚本的版本写死，PR 阶段就会被拦下，不会等到下次升级才发现。
:::

## 五、版本语义速查

Three.js 没有传统意义的「大版本」，每次发布叫一个 **revision（修订版）**：

| 场景 | 写法 | 例子 |
|---|---|---|
| GitHub tag / 文档标注 | `rNNN` | `r187` |
| npm 包 / CDN | `0.NNN.0` | `three@0.187.0` |
| 代码里读当前版本 | `THREE.REVISION` | 返回字符串 `"187"` |
| 发布频率 | 约每 1~3 个月一次 | 偶尔有破坏性改动 |

升级时 `r187` 和 `0.187.0` 要一起改——前者用于源码链接和文档标注，后者用于 npm 和 CDN。

## 前置知识

- 正在维护线上项目，了解 package.json 与锁定版本
- [常见问题排错](</05-实战与排错/18 · 常见问题排错>) —— 升级后遇到画面异常先按症状查

## 下一站

- [常见问题排错](</05-实战与排错/18 · 常见问题排错>)
- [官网 API 全索引](</00-学习路径/06 · 官网 API 全索引>) —— 对照新版 API 查改动

::: details 附录：大白话、设计意图与验收

**什么时候用**：Three.js 发布了新 revision（如 r187 → r188），需要把整个知识库锁定到新版本时；或者发现文档里版本串混乱、怀疑升级漏改了地方时。

**为什么用**：这份知识库有 104 篇内容文档、32 个案例 HTML、23 个维护脚本，版本号散落在近百个文件里。手工全局替换一定会误伤——比如 `r183 用 Timer 取代 Clock` 是历史事实、`动画循环（r187 新写法）` 是章节名，这些都不能跟着改。所以需要一套「机器改该改的、人判断该判断的」流程。

**怎么用**：绝大多数情况只需跑一条 `node scripts/bump-version.mjs r188`，脚本会自动改 URL 和依赖、列出需人工确认的正文位置。改完后用 `node scripts/verify-version.mjs` 确认没有版本漂移。

**大白话**

把知识库想象成一本书，版本号是书里反复出现的「第 X 版」。再版时，凡是说「本书基于第 X 版」的地方都要改；但「第 3 版曾做过某改动」这种历史叙述要保留——因为那说的是过去。升级脚本就是干这个区分的：前者机器改，后者列出来给人看。

:::
