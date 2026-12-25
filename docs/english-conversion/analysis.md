# English-conversion analysis

Baseline: upstream `main`, commit `6b8d52e` (`chore(release): publish v3.3.0 from V3`).

## 1. What the project is

`dsh-obsidian-mem` is a DeepSeek Harness (DSH) host plugin for long-term project memory stored as plain Markdown in an Obsidian vault. The vault is the source of truth. The SQLite search index, navigation views, receipts, queues and locks are rebuildable runtime state outside the vault.

The repository contains one shared memory implementation in `lib/` and three adapters:

| Entry point | Location | Role |
|---|---|---|
| DSH host plugin | `lib/index.js`, `lib/tools.js` | Cordis plugin with six `mem_*` tools, session hooks, optional panel routes and client assets |
| Codex CLI adapter | `codex/` | MCP server, session hooks and a local panel that reuse `lib/` |
| Antigravity adapter | `antigravity/` | Multi-workspace MCP server, lifecycle hooks, aux-pane UI sidecar and config inheritance |

The six tools are `mem_search`, `mem_read`, `mem_write`, `mem_log`, `mem_brief` and `mem_admin`. Vault writes pass through the transaction engine in `lib/transaction.js`. The architecture is layered: modules have fixed levels from L0 to L12, dependencies must point downward, and same-layer imports and cycles are forbidden. Tests read the real import graph and enforce layer membership and file-size budgets.

Key protocol facts:

- A repository-root `.obsidian-mem` JSON file carries `projectId`, `slug`, `displayName` and `schema`.
- The vault layout uses `Projects/<slug>--<first-eight-of-projectId>/`, with `Docs/`, `Decisions/`, `Conventions/`, `Pitfalls/`, `Daily/`, `Inbox/` and `_meta/hot.md`.
- The hot layer has three fixed zone names, `强约束`, `进行中` and `已完成`. These are data-format identifiers, not prose.
- Observed habits use a fixed `习惯：` title prefix. This is also a data-format identifier.
- Search, recall and note-style code contain Chinese and English language-recognition expressions. These are executable behavior.
- UI copy has a Chinese catalogue and an English catalogue. The English catalogue is complete.

## 2. Repository shape and languages

The checkout has 431 tracked files. The source is JavaScript with ES modules and two runtime dependencies (`@deepseek-ai/schemastery` and `yaml`). The TypeScript compiler is used only as a per-file check ratchet through `// @ts-check`.

| Category | Count | Notes |
|---|---:|---|
| JavaScript / MJS | 271 | DSH plugin, adapters, browser client, tests, scripts |
| Markdown | 87 | READMEs, guides, design records, plans, validations, skills, changelog |
| JSON | 33 | Package metadata, plugin manifests, fixtures, recorded smoke runs |
| YAML | 9 | CI workflows, plugin patch, README hash record, examples |
| SVG | 8 | Guide figures with embedded labels |
| Other | 23 | PNG screenshots, CSS, HTML, Mermaid source, license files, hooks |

The English expression of the project is already authoritative in `README.md`, `WORKFLOW.md`, most specs from late 2026 onward, the package metadata, and a complete English UI catalogue. Chinese remains in:

- the complete Chinese README;
- the guide under `docs/guide/`;
- most design and validation records under `docs/superpowers/`, `docs/validation/` and `.superpowers/sdd/`;
- historical entries in `CHANGELOG.md`;
- comments in `.gitignore`, scripts and some source/test files;
- test names and comments;
- runtime copy, UI catalogues, protocol values and multilingual fixtures.

## 3. Where non-English text appears

A scan for CJK characters finds 221 files, 134,403 CJK characters and 9,840 lines containing CJK text. The distribution is:

| Area | Files | CJK characters | Translation treatment |
|---|---:|---:|---|
| `docs/` | 50 | 59,657 | Translate prose, headings, table cells, link labels and figure text |
| `test/` | 119 | 32,984 | Translate test narration and comments; preserve language data and fixtures |
| `CHANGELOG.md` | 1 | 22,020 | Translate Chinese historical entries into English |
| `lib/` | 35 | 9,423 | Translate comments, messages and non-protocol user-facing copy |
| `README.zh.md` | 1 | 8,470 | Translate to English |
| `scripts/` | 2 | 526 | Translate comments and narrative; preserve benchmark prompt data |
| `.superpowers/` | 3 | 457 | Translate review prose |
| `.gitignore` | 1 | 363 | Translate comments |
| `antigravity/` | 4 | 173 | Translate prose and rule copy; keep protocol literals |
| `codex/` | 2 | 157 | Translate labels and comments |
| `skills/` | 1 | 153 | Translate instructions; keep protocol literals |
| `README.md` | 1 | 12 | Replace the two `收件箱/` references with the actual `Inbox/` path and gloss the remaining literals |
| `tools/` | 1 | 8 | Translate the example query in the embed-server README |

The detailed per-file inventory is in [inventory.md](inventory.md). It records the baseline CJK count, the affected Markdown sections and the planned treatment.

### 3.1 Documentation

- `README.zh.md` is a full Chinese counterpart of the English README. Its headings include: what it is; differences from typical memory systems; how the advantages were built; visualization; architecture; quick start; configuration; privacy boundaries; honest limits; failure recovery; development and releases; license; further documentation.
- `README.md` is already English. It contains three literal protocol references (`收件箱/`, and `习惯：`) and an outdated Chinese directory name.
- `docs/guide/` is a 14-file Chinese guide plus generated figures. Every page has Chinese headings and prose.
- `docs/superpowers/specs/` and `docs/superpowers/plans/` are mixed-language engineering records. Many later files are English; the earliest large records are Chinese.
- `docs/validation/`, `docs/habit-learning-results.md`, `docs/habit-semantic-validation.md`, `docs/curation-review-panel-validation.md` and `.superpowers/sdd/` contain Chinese measurement records.
- `CHANGELOG.md` is a 5,528-line history. The newest entries are English; older and operational entries are mixed Chinese and English.
- `skills/obsidian-mem/SKILL.md` and its two packaged copies are mostly English with Chinese protocol values and examples.
- `WORKFLOW.md` is English and needs no translation.

### 3.2 Source, configuration and tests

- `.gitignore` has Chinese maintenance comments.
- `lib/` has Chinese comments and some hard-coded Chinese messages. It also has bilingual UI catalogues and Chinese protocol values.
- `test/` has English test logic mixed with Chinese test names, comments, expected strings and multilingual fixtures.
- `scripts/bench-memory.mjs` and `scripts/bench-recall.mjs` embed Chinese cue phrases and queries. Those are benchmark inputs, not narration.
- `docs/guide/check-guide.mjs` and `docs/guide/figures/build.mjs` measure and render the Chinese guide. They include language-specific rules and labels.
- `test/fixtures/search/corpus/` contains Chinese source notes and file names used by the search tests. The `.md` names include Chinese characters and must not change.
- `test/smoke/records/` contains recorded snapshots with Chinese paths. Those are immutable test records.
- `lib/recall-intent.js`, `lib/recall-cues.js`, `lib/recall-evidence.js`, `lib/recall-resolve.js` and `lib/note-style.js` contain language-recognition expressions over Chinese and English input.

## 4. Translation constraints

The conversion must preserve:

- executable code, exceptions, return shapes, transaction behavior and ordering;
- tool names, parameter names, config keys, frontmatter keys, status values and type values;
- file and directory names, including `README.zh.md`, `Inbox/` and Chinese fixture paths;
- URLs, anchors, version numbers, commit ids, commands, environment variables and error codes;
- Markdown structure, tables, code blocks, lists, image references, HTML tags and Mermaid source;
- protocol literals such as `强约束`, `进行中`, `已完成`, `已归档` and `习惯：` where they are read as data;
- localized runtime catalogues and multilingual test data that exist to verify behavior.

The translation must not introduce new features, reorder sections, change measurements, or make unverified claims. Where a Chinese passage describes a protocol value, the English sentence may gloss it but must keep the literal value in code formatting.

## 5. Baseline verification

Before any translation, with the ambient `DSH_PROFILE` unset:

| Command | Result |
|---|---|
| `npm test` | 1,917 tests, 1,899 passed, 0 failed, 18 skipped |
| `npm run lint` | pass |
| `npm run types` | pass |
| `node docs/guide/check-guide.mjs` | pass, score 95 |
| `npm ci --ignore-scripts` | installed 116 packages |

A plain test run in this session inherits `DSH_PROFILE=web`; the documented test command must be run with that variable unset so config-inheritance tests do not read the host's current profile. This is an environment seam, not a project defect.

## 6. GitHub fork status

The source checkout is based on the exact upstream `main` commit. The GitHub CLI credential present in this environment is expired, and its refresh token was rejected by GitHub. The fork API therefore returns HTTP 401 until the account is authenticated again. The translated tree is prepared as a branch in this checkout; publishing to the fork remains an authenticated step.
