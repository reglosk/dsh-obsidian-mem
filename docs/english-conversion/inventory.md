# Translation inventory

Baseline: commit `6b8d52e`, branch `main`. Counts are CJK characters and lines containing CJK characters before conversion.

Sections are quoted in their original language only to identify the exact prose block to translate. Paths, protocol literals and code are preserved.

## Root README

| File | CJK chars | CJK lines | Markdown sections with CJK | Action |
|---|---:|---:|---|---|
| `README.zh.md` | 8470 | 266 | ## 它是什么; ## 和典型记忆方案的区别：六处机制; ## 这些优势是怎么造出来的; ### 1. 先承认"装不下"，再把注入改成可审计的导航; ### 2. 召回：先量词法天花板，再只加"可测增益"的通道; ### 3. 失败记忆：只从"同轮 3 次硬失败 + 后来的成功/解释"里生长; ### 4. 习惯学习：把不可靠的信号测死，把"不学"也当成结论; ### 5. 写安全：事务引擎，而不是直接写文件; ### 6. 工程门禁：让"没做过"无法写成"已完成"; ## 可视化：后台写入的记忆需要一面可审计的镜子; ### 为什么需要; ### 面板现在展示什么; ### 演化：每一轮都由测量驱动; ### 一次被实测否掉的实验：语义地图; … (20 more) | Translate the full document; preserve links, tables, code fences and measurements. |

## Root README

| File | CJK chars | CJK lines | Markdown sections with CJK | Action |
|---|---:|---:|---|---|
| `README.md` | 12 | 4 | — | Replace Chinese path references with `Inbox/`; gloss protocol literals; leave English prose alone. |

## Changelog

| File | CJK chars | CJK lines | Markdown sections with CJK | Action |
|---|---:|---:|---|---|
| `CHANGELOG.md` | 22020 | 1076 | — | Translate Chinese entries; preserve versions, dates, links, identifiers and measurements. |

## Repository configuration

| File | CJK chars | CJK lines | Markdown sections with CJK | Action |
|---|---:|---:|---|---|
| `.gitignore` | 363 | 17 | — | Translate comments. |

## Documentation and guide

| File | CJK chars | CJK lines | Markdown sections with CJK | Action |
|---|---:|---:|---|---|
| `docs/curation-review-panel-validation.md` | 27 | 7 | — | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/guide/01-what-is.md` | 732 | 47 | # 01 项目是什么; ## 一句话; ## 它解决三个问题; ## 三个对象; ## 它不做什么; ## 什么时候适合; ## 三条边界; ## 下一步 | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/guide/02-quickstart.md` | 965 | 71 | # 02 快速开始; ## 前置条件; ## 步骤 1：创建 vault 目录; ## 步骤 2：在一次性 profile（DSH 配置档）中试装; ## 步骤 3：装进日常 profile; ## 步骤 4：写第一条记忆; ## 步骤 5：验证; ## 步骤 6：用 Obsidian 阅读（可选）; ## 安全起步：先看，再放开; ## 三个常见失败; ## 下一步 | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/guide/03-concepts.md` | 1236 | 92 | # 03 核心概念; ## 1. 仓库与 vault; ## 2. 指针 `.obsidian-mem`; ## 3. 项目目录; ## 4. 笔记与路由; ## 5. 简报与逐轮检索; ## 6. 三层记忆; ## 7. 证据与生命周期; ## 下一步 | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/guide/04-architecture.md` | 1070 | 94 | # 04 架构; ## 两层：协议与适配; ## 五个代码带; ## 依赖规则; ## 一次装配; ## 宿主接缝; ## 模块地图; ## 想改什么，先读哪里; ## 设计取舍; ## 下一步 | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/guide/05-session.md` | 1310 | 111 | # 05 一次会话; ## 阶段 1：会话开始; ## 阶段 2：注入简报; ## 阶段 3：用户提问与逐轮检索; ## 阶段 4：工具调用; ## 阶段 5：回合结束; ## 阶段 6：蒸馏; ## 阶段 7：整理与索引; ## 一页总结; ## 下一步 | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/guide/06-storage.md` | 1090 | 107 | # 06 存储布局; ## 三个位置; ## vault 布局; ## 数据根布局; ## 哪些文件可以删; ## 事实来源; ## 备份与迁移; ## 本地磁盘限制; ## 文件所有权; ## 下一步 | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/guide/07-tools.md` | 1484 | 140 | # 07 工具手册; ## 先选工具; ## 失败时怎么处理; ## 三条工作规则; ## 下一步 | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/guide/08-reliability.md` | 1675 | 128 | # 08 可靠性; ## 为什么需要事务; ## 写入路径; ## 锁; ## 崩溃恢复; ## 读取失败; ## 队列; ## 模型输出的两道屏障; ## 整理提案; ## 热层容量; ## 失败时的原则; ## 下一步 | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/guide/09-troubleshooting.md` | 1406 | 108 | # 09 故障排查; ## 第一步：确认工具在不在; ## 第二步：确认项目绑定; ## 第三步：确认简报; ## 第四步：确认检索; ## 第五步：确认写入; ## 第六步：确认蒸馏; ## 第七步：确认整理; ## 第八步：看诊断; ## 常见症状表; ## 下一步 | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/guide/10-development.md` | 971 | 98 | # 10 开发指南; ## 目录地图; ## 常用命令; ## 测试隔离; ## 代码规则; ## 类型检查是棘轮（只收紧，不放松）; ## 发布; ## README 双语规则; ## 修改宿主接缝前; ## 提交前检查; ## 下一步 | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/guide/11-codex.md` | 741 | 69 | # 11 Codex 适配; ## 安装; ## 批准钩子; ## 只装 MCP; ## 行为差异; ## 钩子的细节; ## 排障; ## 下一步 | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/guide/12-glossary.md` | 1297 | 113 | # 12 术语表; ## 核心对象; ## 写入与恢复; ## 检索与整理; ## 工具与宿主; ## 常见问题; ### 1. 必须安装 Obsidian 吗？; ### 2. 可以把 vault 放在 iCloud 或 Dropbox 吗？; ### 3. 多个仓库能共用一个 vault 吗？; ### 4. 换电脑怎么办？; ### 5. 误删笔记能恢复吗？; ### 6. 刚写的内容为什么搜不到？; ### 7. 整理提案会自动应用吗？; ### 8. agent 能代替我批准提案吗？; … (5 more) | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/guide/README.md` | 1147 | 65 | # dsh-obsidian-mem 文档; ## 30 秒了解; ## 先选一条阅读路线; ## 60 分钟理解路线; ## 文档地图; ## 阅读约定; ## 读完自测; ## 文档的边界 | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/guide/check-guide.mjs` | 162 | 23 | — | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/guide/figures/README.md` | 196 | 21 | # 图表源文件; ## 文件; ## 重新生成手绘图; ## 重新生成时序图; # 编辑 src/puppeteer.json，填入本机 Chrome 路径; ## 检查 | Translate visible figure labels, titles, alt text and Mermaid source; preserve layout and element ids. |
| `docs/guide/figures/build.mjs` | 615 | 76 | — | Translate visible figure labels, titles, alt text and Mermaid source; preserve layout and element ids. |
| `docs/guide/figures/fig-job-states.svg` | 82 | 12 | — | Translate visible figure labels, titles, alt text and Mermaid source; preserve layout and element ids. |
| `docs/guide/figures/fig-layers.svg` | 136 | 25 | — | Translate visible figure labels, titles, alt text and Mermaid source; preserve layout and element ids. |
| `docs/guide/figures/fig-overview.svg` | 63 | 8 | — | Translate visible figure labels, titles, alt text and Mermaid source; preserve layout and element ids. |
| `docs/guide/figures/fig-reading-path.svg` | 64 | 8 | — | Translate visible figure labels, titles, alt text and Mermaid source; preserve layout and element ids. |
| `docs/guide/figures/fig-session.svg` | 87 | 1 | — | Translate visible figure labels, titles, alt text and Mermaid source; preserve layout and element ids. |
| `docs/guide/figures/fig-troubleshoot.svg` | 136 | 25 | — | Translate visible figure labels, titles, alt text and Mermaid source; preserve layout and element ids. |
| `docs/guide/figures/fig-write-path.svg` | 143 | 13 | — | Translate visible figure labels, titles, alt text and Mermaid source; preserve layout and element ids. |
| `docs/guide/figures/src/fig-session.mmd` | 87 | 20 | — | Translate visible figure labels, titles, alt text and Mermaid source; preserve layout and element ids. |
| `docs/guide/ste-style.md` | 1374 | 118 | # 写作规范与自检; ## STE 的两个部分; ## 中文换算; ## 12 条规则; ## 评分方法; ## 实测结果; ### 分文件数据; ## 人工审计; ## 已知偏差; ## 复现; ## 验收记录 | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/habit-learning-results.md` | 3465 | 179 | # 用户习惯学习 — Task 0 阈值标定结果（真实数据）; ## 0. 结论（先说结果）; ## 1. 语料规模; ## 2. Pass 1–2：工具频率信号过生成; ### 2.1 普遍性（ubiquity）检查; ## 3. Pass 3：跨项目判别——205/341 是项目属性; ## 4. Pass 5–6：竞争选择假设——最好的情况仍不够; ## 5. Pass 7：决定性的否证——**99% 的工具选择不是用户要求的**; ## 6. Pass 4：衰减无法标定（并更正我自己的一处错误）; ## 7. Pass 8：可救的方向——用户**自己的话**; ### 7.1 交叉验证：现存真实习惯全部命中; ### 7.2 与工具信号的对比; ## 8. 对设计的修正建议; ## 9. Task 0 的局限; … (7 more) | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/superpowers/plans/2026-10-05-memory-retrieval-efficiency.md` | 7675 | 190 | ## 执行约定; ## 文件与责任; ## Task 1: 固定隔离评测材料与旧行为基线; ## Task 2: 最终序列化预算助手; ## Task 3: Markdown 小节与源码范围; ## Task 4: 真正局部与有界批量读取，两个工具入口同步; ## Task 5: 可重建的 SQLite/scan 小节索引与源验证; ## Task 6: compact/context 检索与受限一跳关系; ## Task 7: 稳定查询规划与版本感知召回状态; ## Task 8: focused 配置与精简简报; ## Task 9: 共享 focused 逐轮召回与双宿主投递; ## Task 10: 质量与字符/延迟评测，保留未通过案例; ## Task 11: 真实隔离会话证据与回退核对; ## Task 12: 双语言文档、技能、pack 与交付门禁; … (2 more) | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/superpowers/plans/2026-10-11-user-habit-learning.md` | 4067 | 195 | ## 执行约定; ## 文件与责任; ## Task 0：阈值标定 —— ✅ **已完成，结论是负面的**; ## Task 1：`lib/habit-signals.js` — 用户话语的词表匹配 —— ✅ **已完成**; ## Task 2：`lib/habit-state.js` — 幂等衰减与状态迁移 —— ✅ **已完成**; ## Task 3：`lib/habit-learning.js` — 会话级计数与提升 —— ✅ **已完成**; ## Task 4：隔离 — `provisional` 不进注入 —— ✅ **已完成**; ## Task 5：接线（`capture.js` / `hooks.js` / `config.js`） —— ✅ **已完成**; ## Task 6：噪声写入压力验收 —— ✅ **已完成，结果是 67% 误提升**; ## Task 7：文档与门禁 —— ✅ **已完成**; ## Task 8：衰减的**延后**验收（Task 0 的直接后果）; ## 已知的未验证点（实施时必须先解决或显式记录） | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/superpowers/plans/2026-10-28-memory-panel-modern-implementation.md` | 6 | 1 | ## Task 4 — views: one search status source, then the modern 概览/检索/健康 (implementer `view-dev`) | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/superpowers/plans/2026-11-03-semantic-map-implementation.md` | 229 | 38 | — | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/superpowers/plans/2026-11-07-curation-review-panel-implementation.md` | 42 | 10 | ### Task 3: Panel UI (健康 review card + Markdown sheet) | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/superpowers/specs/2026-10-05-memory-retrieval-efficiency-design.md` | 7356 | 159 | # 记忆检索与上下文消耗优化设计; ## 1. 决策与范围; ### 方案比较; ## 2. 当前证据与问题; ## 3. 全局约束; ## 4. 数据流; ## 5. 工具契约; ### 5.1 `mem_read`：保留旧契约，增加显式摘录模式; ### 5.2 `mem_search`：三种明确视图; ## 6. 预算的真实含义; ## 7. 小节索引与查询规划; ### 7.1 小节与窗口; ### 7.2 SQLite 与 scan; ### 7.3 查询规划; … (11 more) | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/superpowers/specs/2026-10-11-user-habit-learning-design.md` | 5762 | 291 | # 用户习惯的自动提炼、隔离与衰减设计; ## 1. 问题与现状; ### 1.1 现状（源码核对）; ### 1.2 为什么不能简单地"让模型写习惯"; ### 1.3 关键实测：技能信号几乎不存在; ## 2. 设计目标与非目标; ### 2.1 目标; ### 2.2 非目标; ## 3. 核心机制：隔离候选 + 确定性计数 + 幂等衰减; ### 3.1 隔离态（quarantine）：解决"自动提炼会不会污染"; ### 3.2 确定性计数：解决"怎么算一个模式"; ### 3.3 幂等衰减：解决"怎么自动剔除"; ### 3.4 用户陈述的习惯不衰减; ## 4. 信号：只从已提交证据抽取; … (12 more) | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/superpowers/specs/2026-10-27-memory-panel-redesign-design.md` | 12 | 2 | — | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/superpowers/specs/2026-10-28-memory-panel-modern-design.md` | 156 | 28 | ### 概览 (`lib/memory-panel.js`); ### 検索 (the reported bug); ### 健康 | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/superpowers/specs/2026-11-02-hybrid-recall-design.md` | 8 | 2 | — | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/superpowers/specs/2026-11-02-recall-gate-design.md` | 26 | 2 | — | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/superpowers/specs/2026-11-03-semantic-map-design.md` | 420 | 42 | — | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/superpowers/specs/2026-11-07-curation-review-panel-design.md` | 42 | 11 | — | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/superpowers/specs/2026-11-07-plugin-settings-panel-design.md` | 50 | 8 | — | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/validation/panel-charts-2026-10-29.md` | 194 | 23 | — | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/validation/panel-round4-2026-10-31.md` | 3960 | 313 | # 面板第 4 轮 — 固定格子热度图 / 分流柱起点 / 活动时间线 / 实时刷新 / 同源修复（2026-10-31）; ### 2.1 Payload（真实宿主）; ### 2.2 真实 371 天序列（不是 fixture）; ### 2.3 Shipped-reader 探针（371 天窗口能不能被生产读路径接受）; ### 2.4 Shipped-route 探针（真实 371 天 wire size）; ### 2.5 渲染与量测; ### 2.6 时间线的多日 fixture; ## 3. Before（基线：HEAD 101b3b5 + 实时 182 天 payload）; ## 4. After（最终工作树）; ### 4.1 热度图：固定 10px 日历（item 3）; ### 4.2 Tooltip：发现缺陷 → 修复 → 复测（item 3 的 clamp）; ### 4.3 分流柱从左边开始（item 2）; ### 4.4 最近变化 → 活动时间线（item 4）; ### 4.5 实时刷新（item 1）与同源修复（item 5）的验证边界; … (10 more) | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/validation/panel-round5-2026-10-31.md` | 1707 | 147 | # 面板第 5 轮 — 启动竞态 / 每日采样 / 真实动作回执（2026-10-31）; ### 2.1 路由探针（真实路由 + 真实 index，loopback HTTP）; ### 2.2 视图探针（真实视图 + 真实 React）; ## 3. Route probe 结果（17/17 PASS）; ### 3.1 371 天 overview：wire 与 day-diverse recent; ### 3.2 不存在的 sessionId; ### 3.3 同源围栏（mutation 半）; ### 3.4 真实 preview/confirm wire; ## 4. View renders（36/36 PASS）; ### 4.1 最近变化多日时间线（overview 320 / 659，真实 payload）; ### 4.2 单日采样的 aggregate-only 兜底（合成最坏情况）; ### 4.3 整理热层：pre 状态 → preview sheet → inline 回执（health 659）; ### 4.4 发布项目摘要：inline 回执（health 659）; ### 4.5 启动竞态：404 → 提示 → 重试出图（overview 659）; … (1 more) | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/validation/panel-shell-sankey-2026-10-29.md` | 46 | 9 | # Panel shell + 构成 Sankey — independent measurement record (2026-10-29); ## 2. 概览 Sankey (both themes, 320 and 375 px) | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/validation/retrieval-sparse-2026-10-27.md` | 385 | 50 | — | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/validation/semantic-map-2026-11-03.md` | 99 | 8 | — | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/validation/v0.4-acceptance-2026-10-27.md` | 15 | 4 | # Memory v0.4 + 记忆 panel acceptance — 2026-10-27 | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/validation/windows-compat-2026-10-28.md` | 3555 | 241 | # Windows 兼容验证 · 2026-10-28; ## 1. 环境能力实测（本轮所有处置的前提）; ## 2. 失败分类与处置; ### A1 · 文件/目录符号链接 EPERM; ### A2 · POSIX 权限位断言; ### A3 · POSIX 路径字面量; ### A4 · 长耗时 / 挂起（原判「>120s 无输出」）; ### A5 · `ENOTDIR` 被 Windows 合并进 `ENOENT`（**真产品缺陷**）; ## 3. 修好的真实产品缺陷（非测试问题）; ### D1 · `codex/*.mjs` 入口判定恒为 false; ### D2 · `lib/delivery-state.js` 的路径链在 Windows 上退化（**安全缺陷**）; ### D3 · `lib/paths.js` 的 `~/` 在 Windows 不展开; ### D4 · `lib/assets.js` 在 CRLF 检出下 SKILL.md frontmatter 校验必失败; ### D5 · `rename` 覆盖已存在文件在 Windows 上会 EPERM（7 个写入方各自踩一次）; … (18 more) | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |
| `docs/validation/windows-compat-2026-11-01.md` | 2084 | 133 | # Windows 兼容验证 · 第 2 轮（2026-11-01）; ## 1. 门禁（同一工作区）; ## 2. 平台能力实测（本机，`scratch/win-round/env-probe.mjs`）; ## 3. 本轮修复：npm 可用性探针在 Windows 上误判（测试覆盖缺陷）; ## 4. 面板布局：真实 Windows Chrome（`scratch/win-round/`）; ### 4.1 方法与矩阵; ### 4.2 结果：**432 / 432 状态 0 违规**; ## 5. 图谱布局性能（README「>2,000 节点的 Windows 性能未测」的实测）; ## 6. 套件 skip 审计（34 条，修复后）; ## 7. 其余平台的既有处置仍在本机生效（证据）; ## 8. 本轮没有测到的（边界）; ## 9. 复现与产物; # 门禁; # 平台能力 / 图谱性能; … (1 more) | Translate prose, headings, table cells and link labels; preserve code, paths and protocol values. |

## Maintenance review records

| File | CJK chars | CJK lines | Markdown sections with CJK | Action |
|---|---:|---:|---|---|
| `.superpowers/sdd/2026-10-29-memory-panel-charts/review.md` | 258 | 52 | # 记忆面板 v0.4 图表化 — 独立评审（只读）; ### I2. "另有 N 个标签" prints an occurrence count, not a tag count; ### I4. The composition bar's "3 段上限" is not implemented, and the test that guards it is vacuous; ### M4. Heat-map cells violate §6.5's "空格子 `aria-hidden`" | Translate review prose; preserve code and recorded measurements. |
| `.superpowers/sdd/2026-10-29-memory-panel-charts/review2.md` | 80 | 21 | # 记忆面板 v0.4 图表化 — 独立复核（第 2 轮，只读） | Translate review prose; preserve code and recorded measurements. |
| `.superpowers/sdd/2026-10-29-memory-panel-charts/review3.md` | 119 | 16 | # 记忆面板 v0.4 图表化 — 独立复核（第 3 轮，只读）; ### N-1 (Minor, non-blocking). A malformed day string prints `NaN 周` in the flow title | Translate review prose; preserve code and recorded measurements. |

## Portable skill

| File | CJK chars | CJK lines | Markdown sections with CJK | Action |
|---|---:|---:|---|---|
| `skills/obsidian-mem/SKILL.md` | 153 | 26 | ### 3.1 用户习惯 — how this user works | Translate instruction prose; preserve protocol literals and language examples. |

## Antigravity adapter

| File | CJK chars | CJK lines | Markdown sections with CJK | Action |
|---|---:|---:|---|---|
| `antigravity/mcp-app.mjs` | 7 | 3 | — | Translate comments and prose copy; preserve identifiers, protocol values and localized catalogue entries. |
| `antigravity/panel-index.html` | 4 | 2 | — | Translate comments and prose copy; preserve identifiers, protocol values and localized catalogue entries. |
| `antigravity/plugin/rules/AGENTS.md` | 9 | 2 | — | Translate comments and prose copy; preserve identifiers, protocol values and localized catalogue entries. |
| `antigravity/plugin/skills/obsidian-mem/SKILL.md` | 153 | 26 | ### 3.1 用户习惯 — how this user works | Translate comments and prose copy; preserve identifiers, protocol values and localized catalogue entries. |

## Codex adapter

| File | CJK chars | CJK lines | Markdown sections with CJK | Action |
|---|---:|---:|---|---|
| `codex/marketplace/plugins/dsh-obsidian-mem/skills/obsidian-mem/SKILL.md` | 153 | 26 | ### 3.1 用户习惯 — how this user works | Translate comments and prose copy; preserve identifiers, protocol values and localized catalogue entries. |
| `codex/panel-browser.mjs` | 4 | 2 | — | Translate comments and prose copy; preserve identifiers, protocol values and localized catalogue entries. |

## Runtime library

| File | CJK chars | CJK lines | Markdown sections with CJK | Action |
|---|---:|---:|---|---|
| `lib/brief-coverage.js` | 38 | 6 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/brief.js` | 394 | 33 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/client.js` | 1979 | 211 | — | Translate hard-coded comments/messages; preserve the zh localization catalogue and protocol values. |
| `lib/digest-write.js` | 202 | 28 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/distill.js` | 20 | 5 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/failure-streak.js` | 24 | 9 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/graph-renderer.js` | 39 | 3 | — | Translate hard-coded comments/messages; preserve the zh localization catalogue and protocol values. |
| `lib/habit-curation.js` | 3 | 1 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/habit-semantic.js` | 3 | 1 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/habit-store.js` | 5 | 2 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/hooks.js` | 136 | 6 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/hot-archive.js` | 2 | 2 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/hot-delivery.js` | 6 | 2 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/hot-text.js` | 23 | 5 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/hot.js` | 7 | 3 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/init-hint.js` | 588 | 18 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/lint.js` | 248 | 19 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/memory-panel.js` | 1934 | 301 | — | Translate hard-coded comments/messages; preserve the zh localization catalogue and protocol values. |
| `lib/memory.js` | 43 | 7 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/note-style.js` | 50 | 3 | — | Preserve language-recognition expressions; translate comments only. |
| `lib/panel-copy.js` | 729 | 73 | — | Translate hard-coded comments/messages; preserve the zh localization catalogue and protocol values. |
| `lib/prompt-recall.js` | 109 | 7 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/recall-cues.js` | 721 | 16 | — | Preserve language-recognition expressions; translate comments only. |
| `lib/recall-evidence.js` | 69 | 6 | — | Preserve language-recognition expressions; translate comments only. |
| `lib/recall-focus.js` | 21 | 2 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/recall-intent.js` | 1414 | 19 | — | Preserve language-recognition expressions; translate comments only. |
| `lib/recall-resolve.js` | 80 | 3 | — | Preserve language-recognition expressions; translate comments only. |
| `lib/recall-review.js` | 56 | 5 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/receipts.js` | 13 | 1 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/registry.js` | 72 | 4 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/services.js` | 21 | 4 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/session-planner.js` | 56 | 2 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/tool-registry.js` | 14 | 2 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/tool-schema.js` | 18 | 2 | — | Translate comments and non-protocol messages; preserve protocol literals. |
| `lib/vault.js` | 286 | 18 | — | Translate comments and non-protocol messages; preserve protocol literals. |

## Scripts and benchmarks

| File | CJK chars | CJK lines | Markdown sections with CJK | Action |
|---|---:|---:|---|---|
| `scripts/bench-memory.mjs` | 300 | 19 | — | Translate comments; preserve Chinese benchmark inputs and expected-language data. |
| `scripts/bench-recall.mjs` | 226 | 20 | — | Translate comments; preserve Chinese benchmark inputs and expected-language data. |

## Tests and fixtures

| File | CJK chars | CJK lines | Markdown sections with CJK | Action |
|---|---:|---:|---|---|
| `test/antigravity-hooks.test.js` | 12 | 3 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/antigravity-plugin.test.js` | 3 | 1 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/appraisal-action.test.js` | 4 | 1 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/architecture.test.js` | 2 | 1 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/auto-bind.test.js` | 199 | 32 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/auto-capture.test.js` | 334 | 47 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/binding.test.js` | 20 | 4 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/bootstrap.test.js` | 116 | 16 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/brief-page.test.js` | 25 | 8 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/brief-view.test.js` | 199 | 30 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/brief.test.js` | 1261 | 168 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/capture.test.js` | 28 | 5 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/codex-experience.test.js` | 63 | 5 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/codex-hooks.test.js` | 117 | 19 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/codex-mcp.test.js` | 41 | 5 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/convention-rotation.test.js` | 14 | 4 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/curation-auto.test.js` | 93 | 24 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/curation-baseline.test.js` | 204 | 29 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/curation-proposals.test.js` | 212 | 50 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/curation-residual.test.js` | 21 | 10 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/curation-review.test.js` | 132 | 24 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/curation-scan.test.js` | 357 | 96 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/curation-session-brief.test.js` | 54 | 7 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/curation-tty.test.js` | 43 | 6 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/curation-view.test.js` | 204 | 27 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/debug.test.js` | 4 | 1 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/delivery-integration.test.js` | 121 | 20 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/digest-write.test.js` | 4 | 1 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/distill.test.js` | 219 | 26 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/embedding-store.test.js` | 146 | 39 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/evidence-memory.test.js` | 23 | 4 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/failure-streak.test.js` | 5 | 1 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/fixtures/context-exam.json` | 1347 | 72 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/context-independent.json` | 778 | 50 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/context-pairs.json` | 1636 | 119 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/context-validation.json` | 1031 | 1 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/focus-confirmation.json` | 881 | 64 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/focus-e.json` | 987 | 64 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/focus-external.json` | 885 | 1 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/focus-f.json` | 1299 | 90 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/focus-g.json` | 1244 | 81 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/focus-h.json` | 1093 | 85 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/focus-i.json` | 1243 | 1 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/focus-sessions.json` | 1082 | 76 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/focus-transfer.json` | 1120 | 66 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Methods/重试策略.md` | 46 | 4 | # 重试策略 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/alpha--1c392abb/Conventions/命名规范.md` | 25 | 3 | # 命名规范 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/alpha--1c392abb/Daily/2026-09-22.md` | 18 | 3 | # 2026-09-22 会话日志 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/alpha--1c392abb/Decisions/调度器后端选型-旧版.md` | 27 | 3 | # 调度器后端选型 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/alpha--1c392abb/Decisions/调度器后端选型.md` | 35 | 3 | # 调度器后端选型 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/alpha--1c392abb/Docs/危险运算符.md` | 45 | 3 | # 危险运算符 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/alpha--1c392abb/Docs/坏元数据.md` | 42 | 3 | # 坏元数据 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/alpha--1c392abb/Docs/外部改写.md` | 18 | 3 | # 外部改写 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/alpha--1c392abb/Docs/归档说明.md` | 23 | 3 | # 归档说明 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/alpha--1c392abb/Docs/待删除.md` | 29 | 3 | # 待删除 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/alpha--1c392abb/Docs/调度器.md` | 37 | 3 | # 调度器 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/alpha--1c392abb/Inbox/待定条目.md` | 24 | 3 | # 待定条目 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/alpha--1c392abb/Pitfalls/调度器死锁.md` | 36 | 3 | # 调度器死锁 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/alpha--1c392abb/_meta/hot.md` | 34 | 7 | # 热记忆; ## 强约束; ## 进行中; ## 已完成 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/alpha--1c392abb/index.md` | 22 | 1 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/beta--9f8e7d6c/Decisions/调度器后端选型.md` | 29 | 3 | # 调度器后端选型 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/Projects/beta--9f8e7d6c/Docs/English Scheduler Notes.md` | 7 | 1 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/_meta/.history/tx-0001/manifest.json` | 18 | 1 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/_meta/Lint Report 2026-09-23.md` | 9 | 1 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/_meta/log.md` | 10 | 2 | # 写入收据 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/_meta/registry.md` | 5 | 1 | # 项目注册表 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus/_meta/user.md` | 33 | 4 | # 用户偏好 | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/fixtures/search/corpus.json` | 184 | 42 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/graph-client.test.js` | 6 | 1 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/graph-renderer.test.js` | 20 | 2 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/graph-route.test.js` | 2 | 1 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/graph.test.js` | 14 | 2 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/habit-semantic.test.js` | 121 | 14 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/hooks.test.js` | 551 | 66 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/hot-delivery.test.js` | 93 | 25 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/hot-planner.test.js` | 241 | 56 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/hybrid-recall.test.js` | 164 | 26 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/index-stats.test.js` | 15 | 4 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/init-hint.test.js` | 71 | 10 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/integration-write-read.test.js` | 649 | 101 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/lint.test.js` | 392 | 74 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/markdown-protocol.test.js` | 273 | 61 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/memory-panel-behavior.test.js` | 17 | 5 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/memory.test.js` | 983 | 191 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/model-transport.test.js` | 6 | 2 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/note-style.test.js` | 485 | 61 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/p0/llm-sqlite-probe.mjs` | 21 | 7 | — | Translate comments/narration; preserve CJK smoke and probe inputs. |
| `test/p0/run-coverage-snapshot.mjs` | 6 | 2 | — | Translate comments/narration; preserve CJK smoke and probe inputs. |
| `test/p0/run-failure-probe.mjs` | 98 | 1 | — | Translate comments/narration; preserve CJK smoke and probe inputs. |
| `test/p0/run-habit-probe.mjs` | 76 | 4 | — | Translate comments/narration; preserve CJK smoke and probe inputs. |
| `test/p0/run-teardown-probe.mjs` | 17 | 1 | — | Translate comments/narration; preserve CJK smoke and probe inputs. |
| `test/panel-actions.test.js` | 452 | 76 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/panel-assets.test.js` | 108 | 12 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/panel-client.test.js` | 559 | 132 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/panel-route.test.js` | 143 | 39 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/panel-ui.test.js` | 2171 | 454 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/prompt-recall.test.js` | 716 | 90 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/recall-context.test.js` | 206 | 25 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/recall-continuity.test.js` | 432 | 43 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/recall-eligibility.test.js` | 123 | 18 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/repo-gates.test.js` | 2 | 1 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/retrieval-envelope.test.js` | 40 | 8 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/retrieval-provider.test.js` | 15 | 5 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/retrieval-rank.test.js` | 78 | 10 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/route-guard.test.js` | 6 | 4 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/search-engine.test.js` | 1154 | 111 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/search-source-eligibility.test.js` | 139 | 21 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/search.test.js` | 449 | 74 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/services-hybrid.test.js` | 96 | 12 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/services-review.test.js` | 80 | 16 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/session-state.test.js` | 10 | 3 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/smoke/driver/index.js` | 198 | 22 | — | Translate comments/narration; preserve CJK smoke and probe inputs. |
| `test/smoke/records/smoke-record.json` | 1398 | 202 | — | Preserve: multilingual regression fixture; do not translate content or paths. |
| `test/smoke/run-smoke.mjs` | 157 | 6 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/sota-memory.test.js` | 32 | 10 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/status-search.test.js` | 3 | 3 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/three-end-parity.test.js` | 4 | 2 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/tools.test.js` | 93 | 16 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |
| `test/transaction.test.js` | 137 | 27 | — | Translate test names, comments and narration; preserve CJK test data and language cases. |

## Tool documentation

| File | CJK chars | CJK lines | Markdown sections with CJK | Action |
|---|---:|---:|---|---|
| `tools/embed-server/README.md` | 8 | 1 | — | Translate documentation example text. |

## Preserved language assets

These are not untranslated documents. They are runtime or test data whose removal would change behavior or coverage:

- Chinese UI catalogue in `lib/client.js`, `lib/memory-panel.js`, `lib/panel-copy.js` and the adapter panel code.
- Language-detection and note-style expressions in `lib/recall-*.js` and `lib/note-style.js`.
- Protocol values `强约束`, `进行中`, `已完成`, `已归档`, `习惯：` and fixed path/name components.
- Chinese search corpus and CJK language tests under `test/fixtures/`, `test/smoke/` and language-specific test cases.
- Benchmark cue phrases and queries in `scripts/bench-memory.mjs` and `scripts/bench-recall.mjs`.

The conversion records these as behavior, not as omissions.
