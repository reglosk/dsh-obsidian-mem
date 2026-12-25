# Memory retrieval and context consumption optimisation design

**Date:** 2026-10-05

**Status:** design draft; the accompanying implementation plan has been written, but production implementation and outcome measurement have not yet been executed.

**Scope confirmation:** the user chose model-free optimisations for the first release; semantic retrieval is listed for a later stage.

**Baseline:** repository HEAD at the time of this source check was `e76c231`; the worktree contains other uncommitted changes. Before implementation, re-check HEAD, the worktree, interfaces and the engineering gate; this commit must not be treated as a permanent baseline.

**Implementation plan:** [2026-10-05-memory-retrieval-efficiency.md](../plans/2026-10-05-memory-retrieval-efficiency.md)

## 1. Decision and scope

Adopt progressive reading, section-level lexical indexing and a combined context with a total budget. The Markdown vault remains the single authoritative content source; SQLite and session recall state are both rebuildable. DSH and Codex share `lib/`'s reading, query planning, context organisation and deduplication policies; adapters handle only host events and protocol.

The first release includes true local reading, bounded batch reading of up to eight notes, compact search results, section search, one-hop expansion over explicit links, a condensed session brief and version-aware per-turn recall. It calls no embedding, reranking model or read-side LLM; adds no runtime dependency; does not modify source notes; does not execute curation proposals; and adds no seventh `mem_*` tool.

The first released automatic injection still defaults to `retrievalMode: 'legacy'`. `focused` is an explicitly selectable mode; the new tool parameters can be used independently. Changing the automatic mode to the default later needs another release decision backed by measurements and is not part of this plan. This choice lets the same inputs be compared along both paths and preserves a low-cost fallback.

### Option comparison

| Option | Benefits and costs | Decision |
| -------------------------------------- | -------------------------------------------------------------- | -------------------------------- |
| Fix only local reading and shorten the directory | Fewer interface changes, but the retrieval unit is still the whole note, so cross-tool exploration is not reduced | A deliverable starting point, not the full goal |
| Compatible local reading + section index + combined context | Reduces both redundant output and round trips; requires index, protocol and dual-adapter validation | Adopted for the first release |
| Add vectors, free-form query expansion and model reranking in the first release | May improve paraphrases, but introduces model choice, downloads, inference latency and new failure modes | Separate design and measurement later |

## 2. Current evidence and problems

This section records source observations and one isolated probe from 2026-10-05, not a pass record for any new feature.

- `lib/services.js:toNoteView` always returns the full-text `body`, and when a section is specified also appends `sectionBody`. Reading a hand-written note in a temporary vault through `codex/server.mjs:callMemoryTool` with a 31-character selected section produced an actual JSON result of 11,695 characters; a manual projection keeping only section, path and hash was 170 characters. This proves the response body contains duplication, not that the real model token cost fell by 98.55%.
- `lib/brief.js:buildBrief` uses a default budget of 6,000 code points to assemble the hot layer, hubs, convention directory, curation view, recent memory and preferences. The brief received in this round was marked `5960/6000 chars`; long paths and titles in the directory are expressed redundantly.
- `lib/prompt-recall.js:promptRecall` inspects eight and delivers three by default, with an independent per-turn budget of 900 code points; for long prompts, the first six plus last ten query terms can miss the middle topics.
- Query terms are produced by the shared CJK bigram/Latin tokenizer; there is no read-side semantic model, so the referent of a short follow-up is absent from the current prompt.
- Per-turn deduplication is by path. Another section of the same note, or an edited version, must not be suppressed long-term just because the path appeared before.
- `lib/index-db.js` already has FTS5, a link table and source-file hash verification; the display graph in `lib/graph-data.js` selects nodes by connectivity and can show historical state, so it should not become the automatic recall candidate set directly.
- The existing condensed curation view can only provide navigation that has verified its sources. This design does not generate another set of model summaries or change that feature's proposal-execution boundary.

## 3. Global constraints

1. `engines.node` stays `>=22.22.2`; no runtime dependency is added; runtime dependencies remain `@deepseek-ai/schemastery` and `yaml`.
2. ES modules, `node:` built-in modules, two spaces, single quotes, no semicolons; exported functions get JSDoc.
3. Six tool names and the re-export facade in `lib/tools.js` stay unchanged. Input semantics and return shapes of old calls stay compatible, including the old full-text result when specifying the old `section`.
4. All caches and session state live under the data root derived from `resolveDataRoot()`. Tests and probes use only temporary vaults, temporary homes and temporary `DSH_HOME`; no real vault is read for evaluation.
5. Do not modify real DSH/Codex configuration; do not install Git hooks; `prepack` only verifies. Commits contain no `Co-Authored-By`.
6. `README.md` and `README.zh.md` stay in sync, update both blob hashes in `README.i18n.yaml`; both portable skills describe the new tool parameters in sync.
7. The index, curation view and recall cache cannot authorise modifications to source notes. Historical citations are data; current user instructions take precedence.
8. Source-hash verification, path jail, project filtering, historical-state filtering, cancellation handling and explicit truncation must not be omitted for performance.
9. New modules are added to the layer and budget tables in `test/architecture.test.js`; modules carrying `// @ts-check` are added to `tsconfig.json`. Do not hide dependency problems by broadly raising layers or budgets.
10. Host events and injection timing follow `docs/p0-compatibility.md`. Protocol tests and real-session delivery are recorded separately.

## 4. Data flow

```mermaid
flowchart TD
  A[真实用户提示或显式工具查询] --> B[共享词法查询规划]
  B --> C[笔记 FTS 与小节 FTS]
  C --> D[项目和状态过滤]
  D --> E[重新读取候选并验证来源]
  E --> F[受限的一跳显式链接扩展]
  F --> G[按出处与版本去重]
  G --> H[按最终返回体或注入文本预算组织]
  H --> I[带出处的短证据与截断状态]
  I --> J[按需局部或批量读取]
  K[Markdown 源笔记] --> C
  K --> E
```

The default old `mem_search` and old `mem_read` do not enter the new return projection. `focused` automatic recall enters the same combined-context core and is then turned into a quoted-data message by the shared text renderer. Graph relationships only supplement candidates; final facts still come from the current source files.

## 5. Tool contracts

### 5.1 `mem_read`: keep the old contract, add an explicit excerpt mode

The old `{path, section?}` returns the existing Note unchanged. Only when `view: 'excerpt'` is added does it enter the new contract; the result carries neither the full-text `body` nor the complete `frontmatter`.

| Parameter | Rule |
| ---------------- | ----------------------------------------------------------------------------- |
| `path` / `paths` | Provide exactly one of the two; `paths` is 1..8 unique vault-relative Markdown paths |
| `view` | Defaults to the old read; batch `paths` must explicitly specify `excerpt` |
| `section` | In excerpt mode, may name an ATX heading; mutually exclusive with `fromLine` and `maxLines`; in a batch it applies to every note |
| `fromLine` | Start of the excerpt line range, default 1, positive safe integer |
| `maxLines` | Default 40, range 1..200; used when there is no `section` |
| `maxChars` | Global JSON budget for the excerpt result, default 4,000, range 512..24,000; the old read does not accept it |

Line numbers are relative to the parsed Markdown `body` and exclude YAML frontmatter. The result must state `lineBase: 'body'` and must not be advertised as absolute line numbers in the original file. Old section-matching rules are unchanged; a new excerpt that encounters multiple ATX headings with the same name reports `ambiguous-section`, disambiguated via a line range. Reading a parent section includes child headings until the next heading at a level not lower than the parent.

New return shape:

```js
{
  view: 'excerpt',
  notes: [{ path, hash, lineBase: 'body', fromLine, toLine, text, truncated }],
  errors: [{ index, code }],
  meta: { chars, maxChars, omittedNotes, omittedErrors, truncated }
}
```

Error codes are `not-found`, `unsafe-path`, `section-not-found`, `ambiguous-section`, `range-not-found`, `too-large`, `read-failed`. When fromLine exceeds the total number of lines in the body, the result is range-not-found; an empty body counts as one empty line. Global cancellation follows existing exception semantics and does not return a successful batch that could be mistaken for complete. A missing single note may return a partial batch but is counted as an error; errors that do not fit the budget are counted in `omittedErrors`. When a complete body line cannot fit in the remaining allowance, the whole line is omitted and `truncated: true`; do not cut half a constraint line and present it as complete evidence.

Manual reading has the same access scope as the existing `mem_read` and adds no project restriction; automatic combined context must additionally respect the retrieval scope. Only delivered excerpts advance delivery state. When a file has changed, return the new hash and new body; do not serve cached old body.

### 5.2 `mem_search`: three explicit views

Add `view: 'hits' | 'compact' | 'context'`, defaulting to `hits`.

- `hits`: keeps the existing service array, the DSH `{hits}` wrapper and the current Codex result shape; existing scoring signals are unchanged.
- `compact`: returns `{view:'compact', hits, meta}`; each entry contains only `path/title/hash/snippet` and does not repeat all scoring and frontmatter fields. Uses the same scope/status filtering and source verification.
- `context`: returns `{view:'context', entries, meta}`; contains a small number of directly usable section evidence items and necessary relationship provenance; does not append full note bodies.

`compact/context`'s `maxChars` defaults to 4,000, range 512..24,000. `context`'s `limit` defaults to 3, maximum 8; `relatedLimit` defaults to 1, range 0..3, and expanded entries count toward `limit` and the total budget. `hits/compact` do not accept `relatedLimit`. Old `hits` does not accept `maxChars`, avoiding a parameter that looks valid but has no effect.

hits/compact default limit remains 8, maximum 50. The parameter table must not inject a static limit=8 into all views: remove the DSL static default for that field, state the two defaults in the description, and let the shared service fill it in per view; old-call runtime semantics are unchanged. DSH registration wraps only the old array as `{hits}`; the new envelope is passed through directly and must not be wrapped as `{hits:{view,...}}`.

```js
{
  view: 'context',
  entries: [{
    path, hash, sectionId, title, lineBase: 'body', fromLine, toLine,
    text, kind: 'seed', via: null, signals: ['section-match']
  }],
  meta: {
    chars, maxChars, omitted, truncated, backend,
    candidatesScored, sourceRejected, relatedRejected, fallbackReason
  }
}
```

`kind` is `seed/related`; a related entry's `via` is the seed path. `signals` has at most three items from the closed vocabulary: `title-exact`, `section-match`, `alias-match`, `body-match`, `explicit-link`, `note-fallback`. A source that was deleted, changed to no longer match, or is out of bounds is counted in `sourceRejected` and must not return stale facts. `fallbackReason` is `null`, `section-limit` or `section-index-unavailable`; falling back to a verifiable old note candidate is marked `note-fallback`.

compact's `meta` is fixed as `{chars,maxChars,omitted,truncated,backend,candidatesScored,sourceRejected}`. New views retain these fields even for an explicit empty result. Old hits' non-enumerable array metadata is not changed into a new envelope.

DSH parameter DSL and Codex schema are generated from the same parameter table; `path/paths` exclusivity, view-specific parameters and safe integer ranges are validated by the shared service and reachable on both sides. New results use closed schemas; the old Note schema stays unchanged. Do not duplicate a set of validation rules that only takes effect in Codex.

## 6. What the budget actually means

`maxChars` is a Unicode code-point budget on the final tool result `JSON.stringify(result)`, including paths, field names, punctuation, errors and `meta`; it excludes the JSON-RPC envelope and makes no claim about extra host wrapping. The injection budget counts the text of the final quoted message, including the header, paths and quote prefix. The two are measured separately; do not truncate the body first and then ignore the wrapper.

`meta.chars` itself affects length, so the serialisation helper must find a stable count; re-measure when candidates are added or omission counts grow. When the limit is exceeded, remove whole units from the low-priority tail, update the omission count and check the final result again. If even the minimal necessary envelope does not fit, report `budget-too-small` and do not return a successful result over budget.

This first release adds no strong token ceiling and does not write `chars/4` as actual tokens. Evaluation may accept an installed tokenizer with a stated model and version, or use real host usage; when unavailable, tokens are `null`. Reports list separately response-body characters, tokens, tool round trips, cache billing and retrieval context remaining in the session.

## 7. Section index and query planning

### 7.1 Sections and windows

Add `lib/markdown-sections.js`, responsible for recognising ATX headings outside fences in the body, same-name heading ordinals and body line ranges. Fences, blank space, subheadings and untitled notes must have tests. The first release does not treat Setext headings as structure; they remain ordinary body text and old reading does not change their interpretation.

Index windows preferentially combine complete paragraphs, with at most 1,200 code points of body; an overly long single line is windowed by exact string ranges, preserving source offsets and owning lines without rewriting the body. `startOffset/endOffset` are JS UTF-16 string indices used only for internal source slicing; public line numbers remain body line numbers. A section key is generated from path, heading level, same-name ordinal and window ordinal as the first 24 hex characters of a SHA-256; any delivery key still contains the full source hash.

Each note indexes at most 256 windows; beyond that, record the note's `sectionsTruncated` and keep the old whole-note FTS, without pretending later body text does not exist. If candidate verification finds a changed file, rebuild that note's sections and re-match; do not reuse old offsets to slice a new file.

### 7.2 SQLite and scan

Add `sections` and `sections_fts`, storing the source path/hash, section key, title, range, window and tokens from the same tokenizer. Section subtable implementation lives in `lib/section-index.js`; `index-db.js` injects the database handle and existing candidate-verification capability. `section-index.js` does not import `index-db.js` in reverse.

Note update, section deletion and rebuild are completed in one SQLite transaction. The cache schema version increases, reusing the existing old-version isolation and rebuild path; source notes are not migrated. The `scan` backend generates the same windows, follows the existing scanned-row cap and explicit truncation, and does not traverse the vault unboundedly. A not-ready index is still an error state, not an empty result.

New `index.searchSections(options)` and `index.neighbors(options)` use the same scope/status/type filtering as the old search. Whole-note and section candidate lists each hold at most 24; rank fusion is done first in their own order with constant `k=60`; an exact full-title hit takes priority and type/freshness only order ties in the fused score. The first release does not change old `hits` scoring. At most 24 distinct source files are verified in the end; remaining candidates are marked truncated.

### 7.3 Query planning

Add `lib/retrieval-query.js` exporting `planRecallQuery(prompt, options)`. It accepts only real user text; fenced code does not enter natural-language terms. Keep the existing tokenizer and at most 16 query terms; for long prompts use the first four, eight evenly spaced in the middle and the last four, deduplicate, and do not fill gaps with generic words when fewer than 16 remain. Middle sampling uses stable indices and must not depend on randomness or a model.

This is a sampling rule awaiting evaluation; it does not guarantee recovering a topic from an arbitrary position. If the development set shows misses or regressions for early topics, keep the failing cases and adjust the deterministic rule during development; do not change human labels to pass acceptance.

The index may use existing `aliases` in the source frontmatter: at most eight non-empty strings, each at most 64 code points, whose content is still data. Aliases only add lexical candidates for that note and its windows; they do not generate new synonyms, modify frontmatter, or bypass scope/status filtering.

For short follow-ups that exactly match `继续/继续吧/接着/那个方案/上一个方案`, extract query terms from the section title and heading of at most three cited items only when the most recently delivered citations still verify against source hashes. With no verifiable citations, stay silent as before. Do not persist historical prompts or scan the host's full session; this feature can only continue the last recalled topic and must not claim to recover arbitrary conversational reference or judge the topic of the most recent full conversation. Product documentation must keep this limitation.

## 8. Combined context and explicit relations

Add `lib/memory-context.js`, combining new section search, old note candidates and excerpt projection. It does not depend on `services.js` or the host, nor call the display graph `projectGraph`. Explicit tool queries do not apply the per-turn recall gate on top; automatic recall uses the existing precision gate, and new alias/section-title signals are only auditable lexical evidence and must not merely lower the floor to manufacture "more hits".

The core slices only bodies that have just passed verification: first compare the full source hash, then use the offsets of that version's windows. Old windows cannot locate a new file. context may return complete index windows, including long-line windows marked with a range; if the budget is insufficient, omit the whole window. `mem_read`'s complete-line omission rule does not change; the two reading units must be distinguished in tests.

One-hop expansion uses only wikilinks that actually exist in the seed source file, checks at most 12 link targets, and finally adds at most `relatedLimit` entries. Resolution reuses `lib/graph-links.js`; fuzzy or unresolved targets count as rejected. All entries in the context use the same resolved scope/type/history filter; cross-project or historical targets cannot enter automatically just because they are linked. `index.md` and the project's `_meta/hot.md` are not evidence for expansion: the former is a directory, the latter already has a persistent delivery.

Related entries can only state "the seed links to this note"; they must not infer causal, supporting or superseding relationships from an ordinary link. Every entry contains a fresh source hash and a readable path. Seeds take priority over expanded items, each note has at most two sections by default, and the total is bounded by `limit` and the global budget. Notes at different paths must not be collapsed merely because their titles are the same or their bodies are similar; existing curation's exact display grouping continues to use its own source-verification rules.

## 9. Condensed brief and per-turn delivery

### 9.1 Condensed brief

Add `retrievalMode: 'legacy' | 'focused'` to config, default `legacy`. DSH uses the standard Config; Codex's `openMemory` gains an explicit `retrievalMode` option and uniformly reads the optional environment variable `OBSIDIAN_MEM_RETRIEVAL_MODE`. An illegal value must error; after the hook catches it, the current user task continues and it must not silently be interpreted as focused. Generating installation config does not write this variable.

The focused brief keeps the binding, quoted-data declaration, the hot layer's `强约束`/`进行中`, user preferences, index status and reachable directories; the convention directory uses one `Conventions/index.md` entry instead of a long title per item. Recent navigation has at most three items, coming from existing source reads or a verified curation view. Each path and title appears at most once; no short IDs that require another lookup are introduced.

The compact target is `min(briefBudgetChars, 1800)`. If the mandatory section does not fit, it may expand to the user's existing `briefBudgetChars` and record `mandatory-over-target`; if it still does not fit, keep the existing complete-block omission, `truncated/omitted` and hot-layer snapshot retry semantics. 1,800 is an engineering target, not a guarantee that all hard constraints always fit. The compact omission count includes navigation items replaced by the directory entry and not shown item by item; the copy explains that they can be queried on demand and does not equate to deleting notes.

delta mode keeps the existing hot-layer hash-change trigger and the rule that the snapshot advances only after a complete delivery; shortening persistent text alone must not resend the full brief. Corrupt, stale or incomplete curation views continue to fall back to source paths.

### 9.2 Per-turn recall and state

Focused automatic recall takes candidates from the shared combined core and renders them under the final message's `recallBudgetChars`, still defaulting to 900 code points and at most three items. Each item contains usable short evidence and the full vault-relative path; all source content is presented as quoted data. Do not give only an ID and expect the model to read it itself, and do not inject a whole note body.

Direct matching for the precision gate is a match of the complete normalised query in the current title, section title, existing alias or body; otherwise it requires the current evidence's query-token intersection to reach the old floor (minimum three, maximum four). A `section-match/body-match` tag alone is not enough to waive the floor. A direct match for a short alias query must have complete alias evidence; no overlap of any word may be counted as a complete alias hit.

Internal `services.recall({prompt,state},signal,exec)` unifies project resolution, the combined core and the automatic precision gate; it is not an MCP tool and is not added to the six-tool mapping in `TOOL_NAMES/SERVICE_KEYS`. The focused decision includes the actually rendered `entries`; adapters call `advanceRecallState` only after the DSH message is queued or the Codex additionalContext is output. Do not register in advance when there is no message or on failure. legacy still uses the original per-turn path.

The delivery key is `sha256(path + '\0' + sourceHash + '\0' + sectionId + '\0' + excerptHash)`, where `excerptHash` hashes the evidence actually delivered. A different version, section or piece of evidence may be delivered again; the same evidence is not repeated. The delivery key is recorded only after the final message actually contains that entry. Directory navigation does not mean the body was delivered.

Add `lib/recall-state.js` to unify state format, validation and private-file IO. DSH keeps it in process; Codex's per-turn hook saves to a hashed session file under the existing data root. v2 state contains only version, projectId, at most 64 keys, and at most three `{path,hash,sectionId}` citations; it contains no user prompt, body, title or query terms. An old `{paths}` state migrates to "do not suppress new excerpts"; one repeated delivery is more acceptable than permanently missing a new version's evidence.

A path/version mismatch, symlink, over 32 KiB, corrupt JSON or project change all clear that recall cache without blocking the task. Directories are `0700` and files `0600`, using exclusive temporary files and atomic replacement. State is a prompt cache, not a transaction: concurrent writes to the same session may conservatively repeat recall and must not be relied on for strong consistency or for authorising note writes. Different sessions or projects cannot reuse citations.

MCP-only can still only query tools explicitly. Without a trusted hook, do not claim Codex automatic delivery works; do not infer from tests or tool registration that a real model has received a message.

## 10. Modules and interfaces

| Module | Responsibility and interface | Layer / initial line budget |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `lib/retrieval-budget.js` | `countChars(text)`, `serializedChars(value)`, `packPayload({items,maxChars,build})`, budget constants | L0 / 200 |
| `lib/markdown-sections.js` | `extractMarkdownSections({path,body,aliases})`, `locateExcerpt(body,{section,fromLine,maxLines})`, returns source ranges | L0 / 300 |
| `lib/section-index.js` | `createSectionSchema(db)`, `replaceSections(db,record,{tokenize})`, `removeSections(db,path)`, `selectSectionCandidates(db,plan,filters,limit)` | L1 / 350 |
| `lib/read-projection.js` | `readProjectedNotes({vaultRoot,paths,section,fromLine,maxLines,maxChars,home,signal})`, returns excerpt envelope | L3 / 300 |
| `lib/retrieval-query.js` | `planRecallQuery(prompt,{verifiedTopics})`, returns `{query,kind}`, kind is direct/continuation/no-query | L3 / 200 |
| `lib/memory-context.js` | `buildMemoryContext({index,vaultRoot,query,scope,type,projectId,includeHistory,limit,relatedLimit,maxChars,home,signal})`, `verifyRecallTopics({index,refs,signal})` | L4 / 350 |
| `lib/brief-navigation.js` | `compactNavigation({relativeDir,recent})`, pure navigation unit; does not access source files | L0 / 150 |
| `lib/recall-state.js` | `emptyRecallState(projectId)`, `deliveryKey(entry)`, `advanceRecallState(state,entries)`, `loadRecallState(path,projectId)`, `saveRecallState(path,state)` | L1 / 250 |
| existing `index-db/search/services/tool-schema/tool-registry` | new index interfaces, scope reuse, three search views, closed return schemas; facade unchanged | keep existing layers; new imports may only point downward |
| existing `brief/prompt-recall/hooks` and Codex hooks/server | new modes and state adapters, actual citation rendering, config and host protocol | only `prompt-recall` moves from L3 to L5 to depend directly on the L4 combined core; other existing layers unchanged |

`replaceSections` uses only the injected `record.path/hash/title/body/aliases`, tokenizer and database handle; it does not read the vault itself. `parseNoteRecord` adds a normalised `aliases` when reading frontmatter and does not change old FTS tokens. `index.searchSections({query,filters,limit,signal})` outputs `{hits,meta}` only after source verification; each hit contains path/hash/sectionId/title/text/fromLine/toLine/signals/rank; internally it also keeps the current source's startOffset/endOffset. `index.neighbors({paths,filters,limit,signal})` returns note candidates with the same structure and marks `via`. `index.recallTopics({refs,filters,limit,signal})` re-applies project/status filtering, source hash and section key verification to at most three citations and returns only `{title,heading}`; failed citations contribute no terms.

`searchSections(index, options)` is a new export of `lib/search.js`; like `searchNotes`, it first runs `resolveScope` and readiness, then calls the index interface. `services.search` returns an envelope only for new views; old parameters still return the old array. `readProjectedNotes` and service-parameter validation use the same budget constants; the output schema does not duplicate a second set of numbers.

`focusedPromptRecall({prompt,index,vaultRoot,state,maxChars,home,signal})` is a new export of `prompt-recall.js`, returning `{outcome,text,paths,hits,chars,entries}`; outcome reuses the existing closed vocabulary, and entries contain only the evidence finally delivered. `verifyRecallTopics` first performs readiness and `resolveScope({scope:'project',boundProjectId:index.boundProjectId})`, then calls `index.recallTopics`; it does not widen automatic recall permission through manual-read scope. The new query planner, state and rendering implementations do not rewrite legacy's test baseline.

New module budgets are initial engineering ceilings, not measured line counts. If exceeded, first check responsibilities; any necessary budget change must record its reason in the commit message. Do not refactor all of `index-db.js` or `services.js` along the way.

## 11. Failures and fallbacks

| Situation | Behaviour |
| ----------------------- | ------------------------------------------------------------ |
| Index not ready, cancellation | Keep the existing distinctly differentiated errors; automatic hooks continue the user task and record the outcome |
| Source file changed/disappeared | Discard old hits, repair that note's cache, re-match; do not deliver when it cannot be confirmed |
| Section cap reached / index unavailable | Keep old whole-note search and mark note-fallback; do not falsely report an empty vault |
| scan backend | Generate the same windows with bounds; report backend and candidate truncation |
| One local read fails | Batch results carry closed error codes and omission counts; do not claim all notes were read |
| Budget insufficient | First remove related items and low-priority whole units; do not alter facts to fit length |
| Recall state corrupt / project switched | Clear the prompt cache and allow recall again; do not change source notes or config |
| Curation view stale | Reuse existing source-verification fallback; do not trigger semantic curation or proposal approval |

Diagnostics record only mode, stage, closed outcome/code, counts, character count, elapsed time and backend. Do not record query text, titles, excerpts or paths. New diagnostic fields are synchronised to the allowlist in `debug.js` and `diagnostic-codec.js` and to tests; do not copy tool results into the diagnostic log.

## 12. Evaluation and acceptance

### 12.1 Fixed, isolated evaluation material

Every note and every query in the human fixture has a fixed ID. At least 48 queries, in six groups of eight: exact nouns, Chinese/Chinese-English aliases, middle topics of long prompts, section reading, explicit short follow-ups, isolation and expired/unrelated content. Development and validation sets have 24 each, four per group; design parameters are tuned only on the development set, and the validation set runs only after the candidate is frozen. Relevance labels go to path + section; do not reverse-generate answers from implementation results.

Include same-name different-value notes, duplicate titles, pseudo-headings inside fences, untitled notes, the 256-window cap, editing/deletion/renaming, corrupt frontmatter, single-character CJK, one very long single line, unresolved and cross-project wikilinks, historical notes, malicious-instruction text, an empty index and scan degradation. Every evaluation verifies source byte hashes; the retrieval flow must not rewrite notes.

### 12.2 Release acceptance gate

- Safety and correctness: project/history filtering, source hashes, path jail, truncation, cancellation and the old contract all pass. Even if length is reduced, any out-of-bounds or stale-fact delivery blocks shipping.
- Retrieval quality: both old hits and new context compute `Recall@3/MRR@3` by deduplicated path ranking against the same human path labels; each group is not below the old baseline. The new mode additionally computes path+section `EvidenceRecall@3`: positives with explicit section labels must all return the correct section; do not treat old mode's lack of a section field as an old-mode error. Isolation/unrelated groups use rejection and false-delivery rates, and do not compute MRR on queries with no positive. The unrelated-entry delivery rate must not exceed the old baseline.
- Local reading: excerpt results for a long hand-written document carry no full text, and every successful result is genuinely within maxChars; paths and necessary evidence in compact results are directly locatable. A 30% character reduction is a target for long-document fixtures and must not be stated as a guarantee for all notes.
- Condensed brief: for a directory-dense fixture with the same mandatory section, navigation characters are reduced by at least 30%; inputs with a larger mandatory section may exceed the compact target but not the user's original budget, and complete-block/retry semantics stay correct.
- Performance: repeat 30 times under a fixed environment with a warm cache; focused automatic recall p95 is no higher than `1.25× legacy p95 + 20ms`. Cold start and 100/1,000-note fixtures are reported separately. This threshold is a release engineering gate, not a current measurement promise.
- Tokens: only a measured tokenizer or real host usage can support token-cost claims; cached and uncached input are kept separate. Missing data is written `null/unverified`; do not fabricate from character ratios.
- DSH/Codex: with the same project, source files, mode and prompt, the new core returns the same source set; both protocols stay valid. Observe the brief and per-turn messages separately in one real isolated session each; hosts that were not run are listed as unverified in CHANGELOG.
- Engineering: run `npm run check`, `git diff --check`, inspect the real tarball; both READMEs and both skills stay in sync. Keep failing cases and do not rewrite historical smoke/dogfood/P0 records.

The evaluation report goes in `docs/retrieval-efficiency-results.md` and is filled in only after a real run. It records fixture/label hashes, code SHA, Node/host versions, commands, per-group results, characters/available tokens, latency and untested scenarios; it contains no real user conversation, raw model output or sensitive paths.

## 13. Admission conditions for later semantic retrieval

Semantic retrieval is not in this plan's implementation list. First save paraphrase and context-dependent cases that the first release still fails to hit; only after showing that lexical aliases and section indexing are insufficient, create a separate spec/plan. Later compare local multilingual embedding, BM25+vector RRF and optional reranking, measuring Chinese quality, model size, cold start, inference latency, offline operation and failure fallback. Vectors may only produce candidates and must still verify vault source files; they cannot become a second authoritative source.

## 14. References and evidence boundaries

The following official repositories were investigated on 2026-10-05; external numbers are not this plugin's results. The first three source links are pinned to the SHA returned by the API at investigation time; the last two are main-branch documentation links from that day and need re-checking at implementation time.

- [CodeGraph context implementation](https://github.com/colbymchenry/codegraph/blob/511d86e94dc9f26e74e32741477b6ffaae1695a7/src/context/index.ts): entry retrieval, bounded relationship expansion, source-block composition, per-file count limits. [Cost and residual-context notes](https://github.com/colbymchenry/codegraph/blob/511d86e94dc9f26e74e32741477b6ffaae1695a7/README.md) warn that total processed tokens and resident context are different metrics. The local CLI package metadata is 0.9.5, so main-branch new capabilities cannot be used to describe this installed version.
- [QMD MCP implementation](https://github.com/tobi/qmd/blob/26b703c5daa8037df089a8104cbf7eeab4e51874/src/mcp/server.ts): search-result locating, local reading and batch returns. [Search pipeline](https://github.com/tobi/qmd/blob/26b703c5daa8037df089a8104cbf7eeab4e51874/README.md) uses BM25/vector/RRF/reranking; the first release borrows only lexical composition and output control, and model-related mechanisms are for later evaluation.
- [Basic Memory build_context](https://github.com/basicmachines-co/basic-memory/blob/194afe165b3e7676496aaa53b70e39a78ea5aa4f/src/basic_memory/mcp/tools/build_context.py): bounded depth, item count and compact relationship output; compact output itself does not guarantee a total token ceiling.
- [Claude-Mem search documentation](https://github.com/thedotmack/claude-mem/blob/main/docs/public/usage/search-tools.mdx): short index, on-demand relationship context, batch detail. Only the flow is cited here, not its advertised savings multiples; the link is the main-branch page from the day of investigation.
- [Hindsight official practices](https://github.com/vectorize-io/hindsight/blob/main/hindsight-docs/src/pages/best-practices.mdx): multi-route recall and the time dimension, as a reference for later problem classification; do not introduce that service or change global Hindsight configuration.

Direct reuse of third-party source code is outside this design; implementation uses existing modules in this repository and Node built-ins. Whether to release is decided by this repository's isolated evaluation and real-host evidence.
