# Writing standard and self-check

This documentation set is written along the lines of ASD-STE100.
STE is an English controlled-language standard. The body text is in Chinese.
We convert the STE rules into Chinese thresholds and then measure each one.
Goal: reach 80% equivalence.

This page makes no certification claim.

## The two parts of STE

ASD-STE100 has two parts:

- Writing rules: words, noun clusters, verbs, sentences, paragraphs, punctuation.
- Controlled dictionary: about 900 approved words.

Core STE requirements:

- One sentence expresses one idea.
- Step sentences use no more than 20 English words, descriptive sentences no more than 25.
- Use active voice.
- One word expresses only one meaning.
- Write complete sentences, without elliptical structures.

## Chinese conversion

Readers are Chinese users. The English dictionary cannot be used directly.
We keep the measurable parts:

| STE rule | Chinese practice |
|---|---|
| Short sentences | One sentence has no more than 40 Chinese characters |
| One topic per paragraph | One paragraph has no more than 5 sentences |
| Active voice | Sentences with 被 do not exceed 5% |
| One word, one meaning | The 15 core terms have fixed spellings |
| Warning before action | Each warning precedes the command |

Parts that do not apply:

- English articles. Chinese has no articles.
- The approved-word dictionary. Technical names must stay in English.
- Verb tense tables. Chinese uses time words and aspect markers.

## The 12 rules

| ID | Rule | Practice | Threshold | Weight |
|---|---|---|---|---|
| R1 | Sentence length | One judgment per sentence | ≤40 Chinese characters | 20 |
| R2 | One idea per sentence | Do not chain actions with “并且” or “同时” | ≤5% of sentences | 10 |
| R3 | Paragraph length | One topic per paragraph | ≤5 sentences | 10 |
| R4 | Active voice | Use sentences with “被” sparingly | ≤5% of sentences | 10 |
| R5 | Explicit qualification | Do not use “可能”, “应该”, or “尽量” | 0 occurrences | 10 |
| R6 | No dangling references | Do not use “该”, “此”, “上述”, or “前者” | 0 occurrences | 10 |
| R7 | No semicolons | One sentence-final punctuation mark per sentence | 0 occurrences | 5 |
| R8 | Noun clusters | No more than 3 layers of modifiers | Sample: 20 | 5 |
| R9 | Term consistency | The 15 core terms each use one spelling | 15 | 5 |
| R10 | Warnings first | The warning precedes the action | All items | 5 |
| R11 | Complete figures | Each figure has alternative text, a title, and a file | All | 5 |
| R12 | No repetition | The same sentence does not appear across files | 0 occurrences | 5 |

## Scoring method

Each rule first receives a score from 0 to 1.
Quantitative rules are scored from measured proportions.
Manual rules are scored from sampled checks.
The total score is the sum of each rule's score times its weight, divided by 100.

A rule score of 0.95 counts as met.
There are two passing lines:

- The total score is at least 80.
- At least 10 rules are met.

## Measured results

```sh
node docs/guide/check-guide.mjs
```

Latest results:

| Rule | Measured | Score |
|---|---|---|
| R1 Sentence length | 100.0% | 100 |
| R2 One idea per sentence | 98.6% | 100 |
| R3 Paragraph length | 100.0% | 100 |
| R4 Active voice | 98.1% | 100 |
| R5 Explicit qualification | 0 | 100 |
| R6 No dangling references | 0 | 100 |
| R7 No semicolons | 0 | 100 |
| R8 Noun clusters | Sample 20, 0 violations | 100 |
| R9 Term consistency | 15 terms, 0 conflicts | 100 |
| R10 Warnings first | Checked item by item, all first | 100 |
| R11 Complete figures | 7, 0 broken | 100 |
| R12 No repetition | 0 | 100 |

Total score: 100.0 / 100.
Rules met: 12 / 12.
Conclusion: PASS.

A score of 100 means only that all 12 rules met their targets; it does not mean the text meets every STE requirement.

### Per-file data

| File | Sentences | Average | >40 | Paragraphs >5 | Hedges | Deictics | Semicolons | Passive |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| README.md | 43 | 12.2 | 0 | 0 | 0 | 0 | 0 | 0 |
| 01-what-is.md | 32 | 11.4 | 0 | 0 | 0 | 0 | 0 | 1 |
| 02-quickstart.md | 52 | 11.3 | 0 | 0 | 0 | 0 | 0 | 0 |
| 03-concepts.md | 59 | 11.0 | 0 | 0 | 0 | 0 | 0 | 1 |
| 04-architecture.md | 51 | 10.3 | 0 | 0 | 0 | 0 | 0 | 1 |
| 05-session.md | 77 | 11.0 | 0 | 0 | 0 | 0 | 0 | 1 |
| 06-storage.md | 60 | 9.6 | 0 | 0 | 0 | 0 | 0 | 1 |
| 07-tools.md | 72 | 9.0 | 0 | 0 | 0 | 0 | 0 | 1 |
| 08-reliability.md | 89 | 10.7 | 0 | 0 | 0 | 0 | 0 | 3 |
| 09-troubleshooting.md | 50 | 10.0 | 0 | 0 | 0 | 0 | 0 | 1 |
| 10-development.md | 63 | 9.6 | 0 | 0 | 0 | 0 | 0 | 3 |
| 11-codex.md | 36 | 11.6 | 0 | 0 | 0 | 0 | 0 | 1 |
| 12-glossary.md | 41 | 10.9 | 0 | 0 | 0 | 0 | 0 | 0 |
| ste-style.md | 81 | 9.0 | 0 | 0 | 0 | 0 | 0 | 1 |

## Manual audit

**R8 noun clusters.** We sampled 20 noun phrases and counted each one:

| Noun phrase | Noun phrase | Noun phrase | Noun phrase |
|---|---|---|---|
| 项目绑定解析 | 会话简报预算 | 整仓写锁 | 事务提交点 |
| 搜索索引重建 | 热层归档条目 | 记忆视图缓存 | 蒸馏候选笔记 |
| 整理提案队列 | 项目注册表 | 写入回执 | 会话开始注入 |
| 工具参数校验 | 文件所有权检查 | 模型路由配置 | 数据根目录 |
| 队列重试窗口 | 笔记语言规则 | 跨项目方法提升 | 用户习惯候选 |

None of the 20 phrases has more than 3 modifier layers. Violations: 0.

**R9 terms.** The fixed spellings are:

简报、逐轮检索、搜索、整理、蒸馏、绑定、指针、事务、回执、热层、项目目录、数据根、提案、记忆视图、会话。

Each of the 15 terms has only one spelling. Mixed usage: 0.

**R10 warnings.** For every documented operation that has a warning, the warning precedes the action.
The checked scope covers the install directory, dry runs, cloud storage, the hot layer, lock files, diagnostic reports, test directories, and Codex hooks.

## Known deviations

- The thresholds are Chinese conversions, not the English word counts of the original STE text.
- Sentence length counts only Chinese characters. English terms do not count toward the length.
- R2 uses conjunctions as a proxy, not a complete semantic judgment.
- R4 counts only sentences containing “被” and does not distinguish fixed expressions.
- The controlled dictionary is not used. Technical names stay in English.
- Code blocks, tables, and headings do not take part in sentence-length counts.
- 80% is a weighted score, not a standards certification.
- Figures are checked by eye. There is no automatic overlap detector.

## Reproduction

```sh
node docs/guide/check-guide.mjs
node docs/guide/figures/build.mjs
```

The first command outputs per-file data and the total score.
Its last line is `PASS` or `FAIL`.
The second command rebuilds six hand-drawn figures.
When the generator finds that text does not fit, it reports an error instead of drawing overlapping labels.

## Acceptance record

- Acceptance date: 2026-10-19
- Version: 0.2.0
- Sentences: 806
- Average sentence length: 10.4 Chinese characters
- Overlong sentences: 0
- Long paragraphs: 0
- Hedges, deictics, semicolons: 0
- Links: 32, broken links: 0
- Figures: 7, all with alternative text and titles
- Tables: 65, with consistent column counts
- Duplicate sentences across files: 0
- Project tests: 1068 passed, 0 failed, 1 skipped
- Total score: 100.0
- Rules met: 12 / 12

This documentation set is in `docs/guide/`.
By repository convention, `docs/` is not shipped in the package.
