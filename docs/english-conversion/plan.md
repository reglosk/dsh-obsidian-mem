# English-conversion plan

## 1. Outcome

The repository's authored documentation, comments, test narration and English source copy become English. English becomes the server-side locale fallback; browser language detection and the Chinese localization catalogue remain. The plugin keeps its Chinese localization catalogue, protocol values, language-recognition logic and multilingual regression data, because those are runtime behavior rather than untranslated prose.

The work is tracked on branch `doc/english-conversion`.

## 2. Scope and policy

### 2.1 Translate

1. Root documentation: `README.zh.md`, the Chinese fragments in `README.md`, `CHANGELOG.md`, and the Chinese comments in `.gitignore`.
2. Documentation set: every Chinese page and section under `docs/guide/`, `docs/superpowers/`, `docs/validation/`, `docs/habit-*.md`, `docs/curation-review-panel-validation.md`, and `.superpowers/sdd/`.
3. Figure text: labels and titles in `docs/guide/figures/*.svg`, `docs/guide/figures/src/*.mmd`, and their README.
4. Skills and agent rules: `skills/obsidian-mem/SKILL.md` and the two packaged copies, plus `antigravity/plugin/rules/AGENTS.md`; keep protocol literals.
5. Source comments and developer-facing messages in `lib/`, `scripts/`, `client/`, `adapters/`, `codex/`, `antigravity/`, `docs/guide/*.mjs` and configuration comments.
6. Test names, comments and narration in `test/`; update assertions only where they follow a translated message.
7. English fallback: change the server-side default in `lib/locale.js`. Browser language detection and the Chinese UI catalogue remain.
8. Hash bookkeeping: re-record `README.md` and `README.zh.md` in `README.i18n.yaml` after their English text is final.

### 2.2 Keep unchanged

- All executable logic, control flow, validation, ordering, error codes, tool contracts, transaction steps and cache layout.
- All identifiers: function, class, variable, export and file names; tool names; parameter names; config keys; JSON/YAML keys; frontmatter keys and values; note type and status values.
- All paths and URLs, including `README.zh.md`, `Inbox/`, `Projects/<dir>/`, `Conventions/`, fixture paths and Chinese fixture file names.
- Commands, environment variable names, package names, versions, commit hashes, version tags, issue references and measured numbers.
- Markdown structure: headings levels, tables, code fences, list markers, anchors, image targets and Mermaid block syntax.
- Protocol literals read as data: `强约束`, `进行中`, `已完成`, `已归档`, `习惯：`, zone labels, fixed directory names and fixed note markers. English prose may gloss them but must keep the literal token in code formatting.
- The Chinese UI/API localization catalogue. Only the server-side fallback locale changes.
- Chinese language-matching expressions in `lib/recall-*.js`, `lib/note-style.js` and related tests.
- Multilingual fixtures, benchmark inputs and recorded outputs under `test/`, `test/fixtures/`, `test/smoke/`, `scripts/bench-*.mjs`, and language-specific tests. These prove that CJK behavior still works.
- Historical records: dates, measurement results and version claims are not updated or reconciled as part of this translation.

### 2.3 Translation rules

- Translate meaning, not word order. Keep the original document's voice and level of certainty.
- Keep headings short. Preserve all heading-level structure and all heading targets.
- Use sentence case for headings unless the source is a proper name.
- Keep technical terms consistent with this glossary.

| Source term | English rendering |
|---|---|
| 记忆 | memory |
| 笔记 | note |
| vault | vault |
| 指针 | pointer |
| 绑定 | binding |
| 项目目录 | project directory |
| 简报 | brief |
| 逐轮检索 / 召回 | per-turn retrieval / recall |
| 检索 | search / retrieval (use "search" for `mem_search`, "retrieval" for the system) |
| 蒸馏 | distillation |
| 整理 | curation |
| 提案 | proposal |
| 候选 | candidate |
| 审阅 / 评审 | review |
| 热层 | hot layer |
| 温层 / 冷层 | warm layer / cold layer |
| 事务 | transaction |
| 回执 | receipt |
| 清单 | manifest |
| 锁 | lock |
| 宿主 | host |
| 适配器 | adapter |
| 门禁 | gate |
| 实测 | measured |
| 回退 / 兜底 | fallback |
| 码点 | code point |
| 引用数据 | quoted data |
| 证据 | evidence |
| 生命周期 | lifecycle |
| 取代 | supersede |
| 有争议 | contested |
| 收件箱 | `Inbox/` |

- Keep `mem_search`, `mem_read`, `mem_write`, `mem_log`, `mem_brief`, `mem_admin`, `mem_*`, config keys, file paths, commands, error codes and URLs verbatim.
- Do not translate example filenames, node IDs, fixture paths, Chinese test titles that name a fixture, or language-specific search queries.
- Do not reformat Markdown. Do not wrap prose differently unless a target-language sentence requires it.
- Do not add facts that are absent from the source. A translation that cannot preserve a claim should retain the literal term or note.
- Do not translate English text into different English. Leave English passages untouched unless they are stale because a heading or path changed.

## 3. Work order

### Stage 0 — Freeze the baseline

- Record commit, branch, test result, lint, types and guide-checker result.
- Record the CJK inventory with counts and affected sections.
- No source edit starts before this plan exists.

### Stage 1 — Root documents

1. Translate `README.zh.md` in full, preserving section order, tables, code fences, links, images and anchors.
2. Translate the Chinese fragments in `README.md`; replace the two inaccurate `收件箱/` references with `Inbox/`, keeping `习惯：` as a protocol literal.
3. Translate `.gitignore` comments.
4. Translate `CHANGELOG.md`'s Chinese entries into English. Keep version numbers, dates, links, code identifiers and historical measurements unchanged.
5. Update README pair hashes only after the text is final.

### Stage 2 — Guide

1. Translate `docs/guide/README.md` and `01-what-is.md` through `12-glossary.md`, in file order.
2. Translate `docs/guide/ste-style.md` as the record of the Chinese style rules. Do not pretend it is an English-only STE rule set.
3. Translate the guide figure README, Mermaid source, SVG labels and alt text.
4. Translate comments and output labels in `check-guide.mjs` and `build.mjs` where they are narration. Keep the CJK measurement logic.
5. Verify all internal guide links after heading conversion. Do not break anchors.

### Stage 3 — Design and validation records

1. Translate `docs/superpowers/specs/*` in chronological order.
2. Translate `docs/superpowers/plans/*` in chronological order. Keep task numbers, checkboxes, file paths, code snippets and acceptance criteria.
3. Translate `docs/validation/*.md`, `docs/habit-learning-results.md`, `docs/habit-semantic-validation.md`, `docs/curation-review-panel-validation.md` and `.superpowers/sdd/*`.
4. Translate quoted Chinese labels only when they are explanatory. Keep test names, protocol values, recorded outputs and error codes intact.

### Stage 4 — Source comments, skills and messages

1. Translate `.gitignore`, YAML/JSON comments and JS/MJS comments.
2. Translate `skills/obsidian-mem/SKILL.md` and its two copies in lockstep. Keep Chinese protocol markers and quoted Chinese question patterns.
3. Translate `antigravity/plugin/rules/AGENTS.md` and remaining Chinese in adapter files.
4. Translate hard-coded runtime messages that are not localization-catalogue entries and not protocol values. Update dependent tests with them.
5. Set `DEFAULT_LOCALE` and client fallbacks to English while retaining the Chinese locale catalogue.
6. Update comments and tests that describe the old Chinese fallback.

### Stage 5 — Tests and test prose

1. Translate test titles, comments and explanatory messages.
2. Do not translate Chinese fixture content, search queries, CJK note-style cases, or language-recognition cases; they verify behavior.
3. Update assertions that quote a changed runtime message.
4. Update the default-locale tests and the tests that assumed no-locale means Chinese, while keeping explicit-zh coverage.

### Stage 6 — Verification and publication

1. Add one Unreleased changelog entry describing the conversion. Run `npm run lint`, `npm run types`, `npm run format:check`, the full test suite with `DSH_PROFILE` unset, and `git diff --check`.
2. Run `node docs/guide/check-guide.mjs`; report any expected difference caused by English text.
3. Recompute `git hash-object README.md README.zh.md` and update `README.i18n.yaml`.
4. Review the final diff for accidental logic changes, broken links and untranslated prose.
5. Commit the conversion in logical commits.
6. Publish to `reglosk/dsh-obsidian-mem` after GitHub authentication is restored. If authentication is still unavailable, record that as the only outstanding step.

## 4. Detailed file and section inventory

See [inventory.md](inventory.md). It lists every file that carried CJK text at baseline, the affected sections where the file is Markdown, and whether the file is translated or preserved as behavior-critical data.

## 5. Non-language items to preserve

### Code and configuration

- File contents that are code, JSON, YAML, CSS, HTML, SVG structure or Mermaid syntax.
- Identifiers, signatures, exported names, type annotations, JSDoc type tags, regexes and SQL statements.
- Error codes and machine-readable enum values.
- Default values, schema versions and tool schemas.

### Paths and references

- Repository paths, vault paths, fixture paths and import paths.
- `.obsidian-mem`, `.obsidian/`, `_meta/`, `Docs/`, `Decisions/`, `Conventions/`, `Pitfalls/`, `Daily/`, `Inbox/`, `Methods/`, `Projects/`, `_meta/history/`, `_meta/hot.md`, `_meta/user.md`, `_meta/registry.md`, `_meta/log.md`, `_meta/digest.md`.
- Wiki-link syntax, anchors, relative links, URLs, issue links, package names and version tags.
- Commands, flags, env variables (`DSH_HOME`, `DSH_PROFILE`, `OBSIDIAN_MEM_*`, `QWEN_API_KEY`, `NODE_USE_ENV_PROXY`, `NODE_USE_SYSTEM_CA`, `NO_PROXY`) and file permissions (`0600`, `0700`).

### Commands and metadata

- `npm ci`, `npm test`, `npm run check`, `npm run check:fast`, `npm run types`, `npm run lint`, `npm run pack:check`, `npm run prepack`, `npm run hooks:install`.
- `node scripts/bench-recall.mjs`, `node scripts/bench-context.mjs`, `node scripts/bench-continuity.mjs`, `node docs/guide/check-guide.mjs`, `node docs/guide/figures/build.mjs`, `node antigravity/prepare.mjs`, `node codex/prepare.mjs`, `node codex/panel.mjs`, `dsh-obsidian-mem-diagnose`, `dsh-obsidian-mem-review`.
- Dates, version numbers, SHAs, test counts, token/code-point budgets and measured timings.

## 6. Verification checklist

- [ ] All planned Markdown files are English except preserved protocol literals and language-specific examples.
- [ ] All comments and test narration are English.
- [ ] No heading-dependent links or anchors are broken.
- [ ] `git diff --check` is clean.
- [ ] `npm run lint`, `npm run types` and `npm run format:check` pass.
- [ ] Full test suite is green with `DSH_PROFILE` unset.
- [ ] `README.i18n.yaml` holds the new blob hashes.
- [ ] No runtime behavior changed beyond the English default locale and translated copy.
- [ ] The branch is committed and, when authentication is available, pushed to the fork.

## 7. Risks

- **Protocol tokens accidentally translated.** Mitigation: keep fixed literals in code formatting and check every protocol-token occurrence against the allowlist.
- **Markdown anchors broken.** Mitigation: resolve every link and heading target after translation.
- **Test fixtures translated and coverage removed.** Mitigation: treat CJK fixtures, queries and style cases as immutable test data.
- **Double translation of English passages.** Mitigation: only edit Chinese paragraphs or mixed Chinese-English paragraphs; leave already-English text alone.
- **Locale defaults breaking tests.** Mitigation: update tests that intentionally describe the old default, and preserve the Chinese catalogue.
- **Large changelog drift.** Mitigation: translate entry by entry, preserving version headers and dates.
