# legacy · 已完成使命的一次性脚本

这些脚本在知识库建设早期批量注入过内容（回链、API 关联、学习路径、图谱节点、案例抽取等），
注入结果已提交进仓库正文，脚本本身不再被 package.json 或 CI 引用。

保留而不删除的原因：正文若被大规模重写，这些脚本是「当初怎么生成的」唯一记录；
需要重跑时把文件移回 scripts/ 即可。

| 脚本 | 当初做什么 |
|---|---|
| add-api-pairings.mjs | 给案例页批量关联 API 对照 |
| add-case-api-links.mjs | 案例 ↔ API 速查页互链 |
| add-study-path.mjs | 注入学习路径导航块 |
| add-glsl-kg.mjs | 向知识图谱注入 GLSL 节点与关系 |
| inject-backlinks-weak.mjs | 给入链不足的页面补反向链接 |
| deep-dives.mjs | 早期深度专题批量生成 |
| extract-cases.mjs | 从源 HTML 抽取案例骨架 |
