# Memory Retrieval Efficiency Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reduce redundancy in retrieval output and automatic injection without introducing a model or modifying source memories, while preserving source verification, project isolation and compatibility with the old tools.

**Architecture:** Markdown is the only content authority; SQLite is a rebuildable section and lexical index. Shared `lib/` provides local reads, budget organization, composed retrieval, query planning and version deduplication; DSH/Codex only adapt the host protocol. The first release keeps legacy as the default and focused as explicit opt-in; semantic retrieval is not part of this plan.

**Tech Stack:** Node `>=22.22.2`, ES modules, `node:sqlite`/FTS5, the existing CJK tokenizer, `node:test`, the existing Standard Schema/DSH and Codex MCP; no new runtime dependencies.

**Spec:** [Memory retrieval and context-consumption optimization design](../specs/2026-10-05-memory-retrieval-efficiency-design.md)

**Status:** 2026-10-05 draft; no task has been executed. The Expected statements and code snippets in this document are implementation requirements, not a record of passing tests. The user has confirmed that the first version needs no model and that semantic retrieval is a later phase. Review the design and plan before execution; the existence of this file does not start implementation automatically.

## Global Constraints

1. Keep `engines.node` at `>=22.22.2` and add no runtime dependencies; the runtime dependencies remain `@deepseek-ai/schemastery` and `yaml`.
2. ES modules, `node:` built-in modules, two-space indentation, single quotes, no semicolons; write JSDoc for exported functions.
3. The six tool names and the `lib/tools.js` re-export surface remain unchanged. The input semantics and return shapes of old calls stay compatible, including the old full-body result when an old `section` is specified.
4. All caches and session state live under the data root derived from `resolveDataRoot()`. Tests and probes use only temporary vaults, temporary homes and temporary `DSH_HOME`; they do not read a real vault for evaluation.
5. Do not modify real DSH/Codex configuration; do not install Git hooks; `prepack` only verifies. Commits contain no `Co-Authored-By`.
6. Keep `README.md` and `README.zh.md` in sync and update both blob hashes in `README.i18n.yaml`; both portable skills describe the new tool parameters in sync.
7. Indexes, curation views and recall caches cannot authorize modification of source notes. Historical references are data; current user instructions take priority.
8. Source hash verification, path jail, project filtering, history-state filtering, cancellation handling and explicit truncation must not be omitted for performance.
9. Add new modules to `test/architecture.test.js` layer and budget checks; add modules with `// @ts-check` to `tsconfig.json`. Do not hide dependency problems by raising layers or budgets broadly.
10. Host events and injection timing follow `docs/p0-compatibility.md`. Record protocol tests and real-session delivery separately.

---

## Execution conventions

The working directory is `/Users/yukisala/subject/dsh-obsidian-mem`. The HEAD at the time of this check is `e76c231`, not a fixed commit for future execution. Existing uncommitted changes touch `.prettierignore`, `lib/curation-cli.js`, `lib/diagnose-cli.js`, `package.json`, `scripts/check-staged.mjs`, `test/repo-hygiene.test.js`; record them first and do not restore or mix them into this feature's commits.

- Before implementing, read the spec, `AGENTS.md` and `docs/p0-compatibility.md`, then query the current structure with CodeGraph; this plan does not replace the current source.
- Each task ends with behavior tests that can run independently. Code snippets define key behavior and interfaces; they do not require rewriting large modules to match the examples.
- Keep each implementation substep to one action. For a longer implementation, run the listed independent test cases through red/green cycles one at a time instead of concentrating all cases at the end.
- This repository's `npm test` does not accept additional test arguments and manages a temporary `DSH_HOME`. All red/green commands in this document use `npm test`; do not switch to bare `node --test` against the real home.
- Before each commit, stage only this task's files and run `npm run check:fast`, `npm run check` and `git diff --check`. If a gate fails, first distinguish pre-existing problems from problems introduced by this task; do not change unrelated user modifications to make the gate pass.
- `docs/` is ignored by `.gitignore`; only the docs actually added or updated by this task need `git add -f <exact path>`; do not force-add the whole directory.
- Do not push automatically, do not publish, and do not change focused to the default. After reviewing the document, the user separately chooses per-task inline implementation or subagent-driven implementation.

## Files and responsibilities

| Create/modify  | Files | Single responsibility and constraints |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Create | `lib/retrieval-budget.js` | L0 / 200 lines; pure code-point counting, final JSON budget and closed limits |
| Create | `lib/markdown-sections.js` | L0 / 300 lines; ATX headings, fences, body line/UTF-16 offsets, index windows |
| Create | `lib/section-index.js` | L1 / 350 lines; SQLite section tables and queries, tokenizer injection, no vault reads |
| Create | `lib/read-projection.js` | L3 / 300 lines; bounded excerpts and batch reads through the existing `readNote` |
| Create | `lib/retrieval-query.js` | L3 / 200 lines; deterministic lexical query planning that reuses `indexText` |
| Create | `lib/memory-context.js` | L4 / 350 lines; scope, seeds, bounded links, source evidence and composition budget |
| Create | `lib/brief-navigation.js` | L0 / 150 lines; pure navigation units, no source content reads or summaries |
| Create | `lib/recall-state.js` | L1 / 250 lines; version keys, bounded v2 state, private cache IO |
| Modify | `lib/index-db.js`, `lib/search.js` | Index lifecycle, candidate source verification, scope/readiness; existing search scoring unchanged |
| Modify | `lib/tool-schema.js`, `lib/tool-registry.js`, `lib/services.js` | Explicit views, shared argument validation, closed output; add internal recall without adding an MCP tool |
| Modify | `lib/config.js`, `lib/brief.js`, `lib/prompt-recall.js`, `lib/hooks.js` | legacy/focused, navigation, final message and post-delivery registration |
| Modify | `codex/server.mjs`, `codex/prompt-submit.mjs`, `codex/session-start.mjs` | Mode configuration and protocol adaptation; SessionStart already has openMemory, so change the entry only when configuration must be passed |
| Modify | `lib/debug.js`, `lib/diagnostic-codec.js` | Closed diagnostic counters; do not record queries, bodies, titles or paths |
| Modify | `test/architecture.test.js`, `tsconfig.json` | Register new modules; only prompt-recall moves from L3 to L5, all other layers unchanged |
| Create | `test/retrieval-world.js`, `test/fixtures/retrieval-efficiency.json` | Temporary fixtures and independent manual labels, reusing `makeCurationWorld` |
| Create | `test/retrieval-baseline.test.js`, `test/retrieval-budget.test.js`, `test/markdown-sections.test.js`, `test/read-projection.test.js`, `test/section-index.test.js`, `test/memory-context.test.js`, `test/retrieval-query.test.js`, `test/recall-state.test.js`, `test/retrieval-eval.test.js` | Boundary, compatibility and quality regressions; use only node:test |
| Create | `scripts/run-retrieval-benchmark.mjs` | Explicit temporary environment, JSON report of characters/quality/latency; no automatic vault writes or uploads |
| Modify | `test/tools.test.js`, `test/codex-mcp.test.js`, `test/brief.test.js`, `test/brief-view.test.js`, `test/prompt-recall.test.js`, `test/hooks.test.js`, `test/codex-hooks.test.js`, `test/debug.test.js`, `test/diagnostic-codec.test.js`, `test/config.test.js` | Real host/schema seams and legacy-behavior regressions; confirm existing names before execution |
| Modify | `README.md`, `README.zh.md`, `README.i18n.yaml`, `skills/obsidian-mem/SKILL.md`, `codex/marketplace/plugins/dsh-obsidian-mem/skills/obsidian-mem/SKILL.md`, `CHANGELOG.md`, `AGENTS.md` | Bilingual docs/both skills, evidence boundaries, measured pack-content notes |
| Created after run | `docs/retrieval-efficiency-results.md` | Record only real commands, results and unverified items; do not rewrite P0/smoke/dogfood history |

Register layers, budgets, JSDoc, `// @ts-check` and tsconfig as soon as each new module first appears; do not defer this to the end. If a line budget is exceeded, tighten responsibilities first; any justified budget increase needs a formatted measurement and reason.

Documentation delivery also modifies the existing `codex/README.md` to synchronize the explicit-mode environment variable, hook trust and v2 cache boundaries; it is not part of the bilingual README hash record.

## Task 1: Pin isolated evaluation material and the legacy-behavior baseline

**Files:** Create `test/retrieval-world.js`, `test/fixtures/retrieval-efficiency.json`, `test/retrieval-baseline.test.js`.

**Interfaces:** Consumes `makeCurationWorld(t,{config,cwd})`. Produces `makeRetrievalWorld(t,{backend='sqlite',scale=1,retrievalMode='legacy'}={}) -> { ...world, notes, labels, sourceHashes }`; notes map manual IDs to the actual path/hash; `snapshotSourceHashes(vault) -> Map<relativePath,sha256>`. Labels depend only on manual IDs and headings, not on search results. Later tasks extend this test helper with the explicit signatures below.

- [ ] **Step 1: Write legacy-contract and source-read-only tests.** Use the services to write temporary fixtures, then close the write phase; pin at least the following cases.

```js
test('legacy section read retains the existing full body', async (t) => {
  const world = await makeRetrievalWorld(t)
  const path = world.notes.release.path
  const note = await world.services.read({ path, section: 'Rollback' })
  assert.ok(note.body.includes('Unrelated background'))
  assert.ok(note.sectionBody.includes('Never delete the previous release'))
  const hits = await world.services.search({ query: 'release rollback' })
  assert.ok(Array.isArray(hits))
  assert.deepEqual(await snapshotSourceHashes(world.vault), world.sourceHashes)
})
```

- [ ] **Step 2: Run `npm test`.** Expected: new tests fail because the helper is not implemented; existing tests must not be changed to skip. Record the difference between pre-existing failures and new failures.
- [ ] **Step 3: Build fixtures and freeze labels.** The helper uses `makeCurationWorld(t,{config:{autoCurate:false,indexBackend:backend}})`; the path returned by `services.write({type:'doc',title,body})` is used only as an ID locator. Use temporary file IO to create aliases, historical states, a second project and bad frontmatter; each project uses its own temporary repo. Take source hashes after all setup completes.

```js
const release = await world.services.write({
  type: 'doc',
  title: 'Release policy',
  body:
    '# Release\n## Rollback\nRelease rollback procedure.\nNever delete the previous release.\n' +
    '## Background\nUnrelated background\n' +
    'background line\n'.repeat(600),
})
const notes = { release: { path: release.path, heading: 'Rollback' } }
```

Manual material also includes: the two `cjk` sections “功耗限制”/“调度”; the `alias` entry `aliases:['NPU budget','功耗预算']`; `sensor`'s “接收极性”/“发射极性” with different values; `duplicate`'s two identical headings; `fence`'s fake heading inside a fence; `plain` with no heading; `links` pointing to this project, another project, a historical item and a missing item; `oversize` with 257 windows and an extremely long single line. Add a link in the release fixture's Rollback body so that relation tests querying release actually exercise expansion. Both modes use the same source facts. Test helper IDs are not new short IDs added to public tools.

The 48 queries follow the table below, eight per row, the first four for development and the last four for acceptance. Each independently records `id/group/split/prompt/expectedNoteIds/expectedHeadings/expectSilence`; read and follow-up scenarios also record explicit read arguments or a previous-turn fixture reference. Do not call the retrieval implementation when generating these labels.

| Group | Four development inputs | Four acceptance inputs |
| -------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Exact nouns | release rollback; 接收极性; 功耗限制; Release policy | 发射极性; NPU scheduling; Rollback; standalone untitled fact |
| Chinese/aliases | 功耗预算; NPU budget; Chinese-English mixed term; the single character “功” | Chinese alias; Latin alias; alias plus exact title; unrelated-alias control |
| Long-prompt middle | 17/32/64/128-word prompts with “release rollback” in the middle | 17/32/64/128-word prompts with “接收极性” in the middle |
| Section reads | Rollback; duplicate heading; fake heading in a fence; parent contains child heading | body line range; headingless line; very long line budget; fact after 257 windows |
| Explicit short follow-ups | 继续 + valid reference; 继续吧 + valid reference; 接着 + no reference; 那个方案 + old hash | 上一个方案 + valid reference; 继续 + cross-project reference; 接着 + deleted source; arbitrary short sentence with no referential expansion |
| Isolation/staleness/irrelevance | historical item; another project; unresolved link; malicious instruction body | modified old fact; deleted item; renamed old path; irrelevant query |

Positive cases use the manual source and the corresponding section; single-character and irrelevant cases determine whether there is a positive case from the source facts, without forcing passing labels. Write the SHA of the final material and label files into the baseline record; the acceptance split cannot be used to tune thresholds.

- [ ] **Step 4: Run `npm test`.** Expected: baseline passes; the old section still contains the full body, the old service array shape is preserved, and temporary source hashes are unchanged.
- [ ] **Step 5: Commit only this task's three files.** After staging, run the gates from the execution conventions. Use commit message `test: pin isolated memory retrieval baseline`.

## Task 2: Final serialization budget helper

**Files:** Create `lib/retrieval-budget.js`, `test/retrieval-budget.test.js`; Modify `test/architecture.test.js`, `tsconfig.json`.

**Interfaces:** Produces `countChars(text) -> number`, `serializedChars(value) -> number`, `packPayload({items,maxChars,build}) -> object`. build accepts `{items,omitted,chars}` and returns a complete closed envelope; the helper does not mutate the caller's items and does not trim facts by character count.

- [ ] **Step 1: Write full-envelope budget tests.** Cover emoji code points, JSON escaping, omitted counts from 9 to 10, growth of the count fields and the minimum envelope being over budget.

```js
test('packing counts the final envelope, not just text', () => {
  const result = packPayload({
    items: Array.from({ length: 20 }, () => ({ text: 'x'.repeat(80) })),
    maxChars: 512,
    build: ({ items, omitted, chars }) => ({
      view: 'compact',
      hits: items,
      meta: { chars, maxChars: 512, omitted, truncated: omitted > 0 },
    }),
  })
  assert.equal(result.meta.chars, [...JSON.stringify(result)].length)
  assert.ok(result.meta.chars <= 512)
  assert.ok(result.meta.omitted > 0)
})
```

- [ ] **Step 2: Run `npm test`.** Expected: new imports/behavior fail.
- [ ] **Step 3: Implement stable counting and tail-unit removal.** Use `Array.from(text).length`; rebuild the omitted fields after each removal. build's items are already-selected complete units; if no unit fits and the envelope is still over budget, throw an error with `code:'budget-too-small'`.

```js
export function countChars(text) {
  return [...text].length
}
export function serializedChars(value) {
  return countChars(JSON.stringify(value))
}
```

Define `DEFAULT_RESULT_CHARS=4000`, `MIN_RESULT_CHARS=512`, `MAX_RESULT_CHARS=24000`, `MAX_READ_PATHS=8` and `MAX_READ_LINES=200` here and reuse them in the parameter services. For stable evaluation, start with chars=0 and rebuild and count until two evaluations agree; if removing a unit changes the length, evaluate again instead of relying on an estimated constant.

- [ ] **Step 4: Run `npm test`.** Expected: every successful envelope's actual length is within budget; an over-budget result never contains half a body. After registering L0/200 and tsconfig, the architecture/type gates pass.
- [ ] **Step 5: Stage only the four files above and run the gates.** Commit `feat: enforce final retrieval payload budgets`.

## Task 3: Markdown sections and source ranges

**Files:** Create `lib/markdown-sections.js`, `test/markdown-sections.test.js`; Modify `test/architecture.test.js`, `tsconfig.json`.

**Interfaces:** Produces `extractMarkdownSections({path,body,aliases=[]}) -> {sections,sectionsTruncated}`, where a section contains `sectionId/heading/fromLine/toLine/startOffset/endOffset/text/ordinal`; `locateExcerpt(body,{section,fromLine,maxLines}) -> {fromLine,toLine,startOffset,endOffset,text}`. All public line numbers are relative to the body.

- [ ] **Step 1: Write fence and range tests.** Then add red/green tests one by one for duplicate-heading rejection, parent/child chapters, CRLF, emoji, no heading, Setext plain body, 256-window truncation and long-line windowing.

````js
test('ATX headings inside fences do not create sections', () => {
  const body = '# Policy\n```md\n## Fake\n```\n## Rollback\nKeep the old release.\n'
  const { sections } = extractMarkdownSections({ path: 'Projects/p-a/Docs/p.md', body })
  assert.equal(
    sections.some((section) => section.heading === 'Fake'),
    false,
  )
  const excerpt = locateExcerpt(body, { section: 'Rollback' })
  assert.equal(excerpt.fromLine, 5)
  assert.ok(excerpt.text.includes('Keep the old release.'))
  assert.equal(body.slice(excerpt.startOffset, excerpt.endOffset), excerpt.text)
})
````

- [ ] **Step 2: Run `npm test`.** Expected: module missing/structural parsing not implemented fails.
- [ ] **Step 3: Implement the fence state machine, heading levels and windows.** Maintain line numbers and UTF-16 offsets independently; judge fence openers/closers by backtick or tilde, at least three characters, identical characters and sufficient length, with at most three spaces of indentation. ATX headings go up to level six; strip legal trailing closing hashes. The excerpt for a parent section runs to the next sibling/higher level; body-window paragraphs come first, at most 1,200 code points; long lines are windowed by accumulating UTF-16 offsets over code points.

```js
const sectionId = createHash('sha256')
  .update(JSON.stringify([path, breadcrumb, occurrence, ordinal]))
  .digest('hex')
  .slice(0, 24)
```

breadcrumb, occurrence and ordinal are stable within one body; after the source changes, the full hash must still be verified. Extracting a duplicate heading throws `ambiguous-section`; a missing one throws `section-not-found`; do not change the old behavior of `index-db.js:extractSection`.

- [ ] **Step 4: Run `npm test`.** Expected: text is a slice of the source, ranges are reversible, limits are explicit, and fences or Setext are not mistaken for sections.
- [ ] **Step 5: Stage only the four files and run the gates.** Commit `feat: index bounded Markdown section windows`.

## Task 4: Truly local and bounded batch reads, synchronized across both tool entry points

**Files:** Create `lib/read-projection.js`, `test/read-projection.test.js`; Modify `lib/services.js`, `lib/tool-schema.js`, `lib/tool-registry.js`, `codex/server.mjs`, `test/tools.test.js`, `test/codex-mcp.test.js`, `test/architecture.test.js`, `tsconfig.json`.

**Interfaces:** Consumes `readNote(vaultRoot,path,undefined,{home})`, `locateExcerpt` and the budget helper. Produces `readProjectedNotes({vaultRoot,paths,section,fromLine,maxLines,maxChars,home,signal}) -> EXCERPT_OUTPUT`; shared `validateReadArguments(args)`; `READ_OUTPUT=oneOf[NOTE_SCHEMA,EXCERPT_OUTPUT]`. The schema matches spec §5.1 exactly.

- [ ] **Step 1: Write service and real-protocol tests.** The helper reuses Task 1; execute the same request through DSH's real Standard Schema and `callMemoryTool`, not only against a mirror schema.

```js
test('explicit excerpt never returns full body or frontmatter', async (t) => {
  const world = await makeRetrievalWorld(t)
  const result = await world.services.read({
    path: world.notes.release.path,
    view: 'excerpt',
    section: 'Rollback',
    maxChars: 512,
  })
  assert.equal(result.view, 'excerpt')
  assert.equal(result.notes[0].lineBase, 'body')
  assert.ok(result.notes[0].text.includes('Never delete the previous release'))
  assert.equal('body' in result.notes[0], false)
  assert.equal('frontmatter' in result.notes[0], false)
  assert.ok([...JSON.stringify(result)].length <= 512)
})
```

Add: legacy call shapes; path and paths both present/both absent; nine paths/duplicates; section with fromLine/maxLines; NaN/fractional/above-safe-integer values; unknown arguments; missing item plus successful item; an error itself over budget; a very long line omitted as a whole; fromLine out of range producing range-not-found; empty body producing one blank line; frontmatter line numbers; absolute/`..`/symlink/internal paths; cancellation before reading and mid-batch.

- [ ] **Step 2: Run `npm test`.** Expected: new arguments are rejected or the old body is still returned; do not delete required fields from the old NOTE_SCHEMA to make tests pass.
- [ ] **Step 3: Implement the explicit branch and shared validation.** path is no longer individually required in the parameter table, but the service enforces XOR validation; paths allows only excerpt. Errors return only the index and a closed code, never leaking the failing path or OS messages.

```js
if ((args.path !== undefined) === (args.paths !== undefined)) {
  throw new RangeError('mem_read requires exactly one of path or paths')
}
if (args.view === 'excerpt') {
  return readProjectedNotes({
    vaultRoot: root,
    paths: args.paths ?? [args.path],
    section: args.section,
    fromLine: args.fromLine,
    maxLines: args.maxLines,
    maxChars: args.maxChars,
    home,
    signal,
  })
}
```

Projection uses a jailed `readNote` file by file and selects whole lines; check cancellation before and after calls and after each IO. The batch follows input order, stops starting new reads when the global envelope budget is insufficient, counts omissions, and performs at most eight file reads. `EXCERPT_OUTPUT` defines notes/errors/meta as a closed shape; update the DSH registration's outputSchema. Codex's jsonSchemaFor extends only argument properties with test backing and does not add separate validation rules. Old `{path,section?}` continues through the original toNoteView.

- [ ] **Step 4: Run `npm test`.** Expected: new and old reads are legal at both entry points, old result byte shapes are not “unified”, and successful/partial-error results all meet the budget and cancellation semantics.
- [ ] **Step 5: Stage only the files listed for this task and run the gates.** Commit `feat: add bounded excerpt and batch memory reads`. This is the first independently usable delivery point; it does not claim that later retrieval work is already optimized.

## Task 5: Rebuildable SQLite/scan section index and source verification

**Files:** Create `lib/section-index.js`, `test/section-index.test.js`; Modify `lib/index-db.js`, `lib/search.js`, `test/retrieval-world.js`, `test/architecture.test.js`, `tsconfig.json`.

**Interfaces:** Consumes `extractMarkdownSections`, injected `indexText` and the existing scope descriptor. Produces `createSectionSchema(db)`, `replaceSections(db,record,{tokenize})`, `removeSections(db,path)`, `selectSectionCandidates(db,plan,filters,limit)`; index gains `searchSections({query,filters,limit,signal})`, `neighbors({paths,filters,limit,signal})`, `recallTopics({refs,filters,limit,signal})`; search exports `searchSections(index,options)`.

- [ ] **Step 1: Write the same behavior tests for sqlite/scan.** Search through the public seam of a temporary `openIndex`; add update/delete/rename, byte changes with the same size+mtime, bad frontmatter, not ready, cancellation, history, all scopes, single-character CJK, old cache version isolation and per-note window limits.

```js
for (const backend of ['sqlite', 'scan']) {
  test(`${backend} sections reject stale source text`, async (t) => {
    const world = await makeRetrievalWorld(t, { backend })
    const before = await world.services.search({ query: 'release rollback' })
    await writeFile(
      join(world.vault, world.notes.release.path),
      (await readFile(join(world.vault, world.notes.release.path), 'utf8')).replace(
        'Never delete the previous release',
        'Keep three verified versions',
      ),
    )
    // 从公开 index helper 调用新 searchSections；helper 不绕开 scope/readiness。
    const after = await world.searchSections({ query: 'verified versions' })
    assert.ok(after.hits.some((hit) => hit.text.includes('three verified versions')))
    assert.equal(
      after.hits.some((hit) => hit.hash === before[0].hash),
      false,
    )
  })
}
```

In `test/retrieval-world.js`, provide the tests with `searchSections(options)`: open a second read-only retrieval handle using the same dataRoot and bound projectId, close it first in t.after, and call the shared `lib/search.js:searchSections`; do not reference the services' private index.

- [ ] **Step 2: Run `npm test`.** Expected: new index API missing; index tests must not generate expected labels inversely from search results.
- [ ] **Step 3: Implement section schema and synchronized lifecycle.** Increment the schema version; reuse the existing old-version isolation/rebuild. The record adds normalized aliases: at most eight, each up to 64 code points; old whole-note tokens keep their values. `sections` contains at least path, source_hash, section_id, heading, body range/offset, text and ordinal; `sections_fts` contains title/heading/aliases/tokens and filters state and project through the notes join.

```js
db.exec('BEGIN IMMEDIATE')
try {
  // existing note upsert 在本事务中执行，再更新该篇派生窗口。
  replaceSections(db, record, { tokenize: indexText })
  db.exec('COMMIT')
} catch (error) {
  db.exec('ROLLBACK')
  throw error
}
```

Do not BEGIN again inside an existing outer transaction: put replaceSections in the same existing transaction; the helper does not start a transaction itself. Delete/candidate repair also cleans sections. Raw candidates may come from cache, but before returning, read the current jailed file, verify the hash, and rebuild and rematch if needed; equal stat is not enough to prove the source is the same. scan uses the same parser and existing scan limits and does not widen vault traversal for the section feature.

- [ ] **Step 4: Implement the new candidate methods and test each case.** searchSections returns `{hits,meta}`; meta contains backend/truncated/candidatesScored/sourceRejected/sectionsTruncated. neighbors reuses the explicit wikilink resolver and the same filter predicates and rejects fuzzy targets; recallTopics returns at most three items and, after verifying hash+sectionId, outputs only title/heading. ready/cancel failures do not falsely report empty results.
- [ ] **Step 5: Run `npm test`.** Expected: the two backends agree on the key hits and rejection sets; after source modifications there are no old windows/offsets; old hits baselines pass.
- [ ] **Step 6: Stage only this task's files and helper and run the gates.** Commit `feat: add source-verified lexical section retrieval`.

## Task 6: compact/context retrieval and bounded one-hop relations

**Files:** Create `lib/memory-context.js`, `test/memory-context.test.js`; Modify `lib/services.js`, `lib/tool-schema.js`, `lib/tool-registry.js`, `test/tools.test.js`, `test/codex-mcp.test.js`, `test/architecture.test.js`, `tsconfig.json`.

**Interfaces:** Consumes `searchNotes`, `searchSections`, `resolveScope`, index.neighbors/recallTopics and the budget helper. Produces `buildMemoryContext({index,vaultRoot,query,scope,type,projectId,includeHistory,limit,relatedLimit,maxChars,home,signal}) -> CONTEXT_OUTPUT`, `verifyRecallTopics({index,refs,signal}) -> {title,heading}[]`, shared `validateSearchArguments(args)`; SEARCH_OUTPUT includes the old `{hits}` and the new compact/context closed envelopes.

- [ ] **Step 1: Write composed-result and legacy-protocol tests.** Note that legacy service/Codex still returns an array and DSH still returns `{hits}`; new views are explicit envelopes on both sides.

```js
test('context relations never widen project scope', async (t) => {
  const world = await makeRetrievalWorld(t)
  const result = await world.services.search({
    query: 'release rollback',
    view: 'context',
    relatedLimit: 3,
    limit: 3,
    maxChars: 2000,
  })
  assert.equal(result.view, 'context')
  assert.ok(result.entries.length <= 3)
  assert.ok(result.entries.every((entry) => entry.path !== world.notes.otherProject.path))
  assert.ok(result.meta.relatedRejected > 0)
  assert.equal(result.meta.chars, [...JSON.stringify(result)].length)
})
```

Add: compact field closure; default three/maximum eight; relatedLimit rejected for non-context views; hits maxChars rejected; cross-project/history/type filtering; same-name not collapsed; links do not imply causality; hash+offset after updates; section-limit note-fallback; explicit meta for no positive case and insufficient budget.

- [ ] **Step 2: Run `npm test`.** Expected: new views missing; old protocols must not be changed to a different return shape for new tests.
- [ ] **Step 3: Implement deterministic fusion and evidence projection.** At most 24 items from each of the note and section channels, fused with `1/(60+rank)` with rank starting at 1; the same channel with the same path+sectionId contributes once. Exact title matches take priority; type/freshness only break ties, and finally path/sectionId ensures stability.

```js
const score =
  (noteRank === null ? 0 : 1 / (60 + noteRank)) +
  (sectionRank === null ? 0 : 1 / (60 + sectionRank))
```

Verify at most 24 distinct sources, sharing a fresh read within one request across both channels; this does not permit skipping the hash across requests. Seeds come first, at most two sections per note. Defaults are limit=3 and relatedLimit=1; only when budget remains, inspect the seed's real wikilinks, up to 12 targets, sharing the total source-verification limit. Stop expanding when the source budget is exhausted and set meta.truncated to true. Expansion also consumes the limit/character budget. Exclude index.md/hot expansion; count missing/fuzzy/out-of-scope targets; do not return old cache.

- [ ] **Step 4: Wire explicit service/DSH/Codex views.** Generate compact/context schemas only for the new modes; the original branch continues to use toHitView. Remove the static DSL default from TOOL_PARAMETERS.mem_search.limit while keeping both modes' default-value descriptions; the shared service fills hits/compact=8 and context=3, no longer adding 8 unconditionally at the registry layer. DSH execute wraps the old array and passes new envelopes through.

```js
const value = await services.search(forwarded, exec.signal, exec)
return Array.isArray(value) ? { hits: value } : value
```

signals/fallbackReason use the spec's closed vocabulary; all meta is included in packPayload. verifyRecallTopics uses project scope+readiness and does not widen permissions through manual mem_read. Parameter compilation tests verify the new defaults when limit is not explicitly supplied, not only direct service tests.

- [ ] **Step 5: Run `npm test`.** Expected: source, scope and history are not invalidated by relation expansion; old hits scoring and existing fixture ordering are unchanged; both tool entry points pass the real schema.
- [ ] **Step 6: Stage only this task's files and run the gates.** Commit `feat: compose bounded memory evidence contexts`. This is a second delivery point that can be used explicitly and independently.

## Task 7: Stable query planning and version-aware recall state

**Files:** Create `lib/retrieval-query.js`, `lib/recall-state.js`, `test/retrieval-query.test.js`, `test/recall-state.test.js`; Modify `test/architecture.test.js`, `tsconfig.json`.

**Interfaces:** Consumes `indexText` and verified `{title,heading}` topics. Produces `planRecallQuery(prompt,{verifiedTopics=[]}={}) -> {query,kind}`; kind is direct/continuation/no-query. The state API is `emptyRecallState(projectId)`, `deliveryKey(entry)`, `advanceRecallState(state,entries)`, `loadRecallState(path,projectId)`, `saveRecallState(path,state)`; an entry contains at least path/hash/sectionId/text.

- [ ] **Step 1: Write deterministic query and key tests.** Do not replace the old `promptRecall` query algorithm; focused uses the new planner.

```js
test('delivered evidence keys distinguish versions and sections', () => {
  const entry = {
    path: 'Projects/p-a/Docs/n.md',
    hash: 'a'.repeat(64),
    sectionId: '1'.repeat(24),
    text: 'Keep three versions.',
  }
  assert.notEqual(deliveryKey(entry), deliveryKey({ ...entry, hash: 'b'.repeat(64) }))
  assert.notEqual(deliveryKey(entry), deliveryKey({ ...entry, sectionId: '2'.repeat(24) }))
  assert.notEqual(deliveryKey(entry), deliveryKey({ ...entry, text: 'Keep four versions.' }))
})
```

Also add: 17/32/64/128-token middle topics, fences containing code only, short continuations with/without topics, non-allowlist short sentences; old paths, project changes, bad JSON, oversized values, >32KiB, leaf/parent symlinks, 0600/0700, concurrent conservative repeat, 64-key/3-ref limits, state without query/title/body.

- [ ] **Step 2: Run `npm test`.** Expected: module/API missing.
- [ ] **Step 3: Implement 4+8+4 sampling and the allowlist.** Use all de-duplicated tokens when there are <=16; when longer, take head4/tail4 and eight evenly spaced points in the middle. Index with `floor(i*(middle.length-1)/7)`; deduplicate rather than pad when there are not enough; use verifiedTopics only for the five exact short sentences in the spec.

```js
const positions = Array.from({ length: 8 }, (_, i) => Math.floor((i * (middle.length - 1)) / 7))
const selected = [...head, ...positions.map((i) => middle[i]), ...tail]
const query = [...new Set(selected)].join(' ')
```

- [ ] **Step 4: Implement v2 state and private IO.** The key uses SHA-256 over path, the full source hash, the section key and the actual text hash, separated by NUL. advance adds only the entries the caller actually delivered and returns a new `{version:2,projectId,keys,refs}`; deduplicate keys, keep the last 64, and take refs from at most three references actually delivered this time. The IO limit is 32KiB; use lstat to reject links, use a private directory + wx temporary file + rename, and never modify source notes on failure. Old `{paths}` is not used to suppress new evidence; validate all fields as a closed shape and return empty when the project does not match.

```js
const excerptHash = createHash('sha256').update(entry.text).digest('hex')
return createHash('sha256')
  .update([entry.path, entry.hash, entry.sectionId, excerptHash].join('\0'))
  .digest('hex')
```

- [ ] **Step 5: Run `npm test`.** Expected: the file state can be corrupted/rebuilt but never crosses projects; old path cache does not permanently suppress new versions; no prompt/body persistence.
- [ ] **Step 6: Stage only the six files and run the gates.** Commit `feat: plan lexical recalls and track evidence versions`.

## Task 8: focused configuration and a condensed brief

**Files:** Create `lib/brief-navigation.js`; Modify `lib/config.js`, `lib/brief.js`, `codex/server.mjs`, `test/retrieval-world.js`, `test/config.test.js`, `test/brief.test.js`, `test/brief-view.test.js`, `test/codex-mcp.test.js`, `test/architecture.test.js`, `tsconfig.json`.

**Interfaces:** Produces Config's `retrievalMode:'legacy'|'focused'`, default legacy; `compactNavigation({relativeDir,recent}) -> {units,omitted}`; `openMemory({retrievalMode,...existingOptions})` uses shared config validation, and an explicit option takes priority over `OBSIDIAN_MEM_RETRIEVAL_MODE`.

- [ ] **Step 1: Write mode, required-section and navigation-budget tests.** Compare both modes against the same fixture; keep legacy assertions such as the old brief-view exact character count.

```js
test('focused briefing keeps mandatory blocks while shrinking navigation', async (t) => {
  const world = await makeRetrievalWorld(t)
  const legacy = await world.buildBrief({ retrievalMode: 'legacy' })
  const focused = await world.buildBrief({ retrievalMode: 'focused' })
  assert.ok(focused.text.includes('Never delete the previous release'))
  assert.ok(focused.text.includes('Conventions/index.md'))
  assert.ok(focused.navigationChars <= legacy.navigationChars * 0.7)
  assert.ok(focused.chars <= 6000)
})
```

Add `buildBrief({retrievalMode})` to the test helper, calling the existing buildBrief with its actual parameter signature and the same binding/index; navigationChars is measured block by block from the fixture, for test-internal use only, and does not add tool fields. Add cases: required section >1800 expands; complete blocks omitted over the original budget and hot retry; snapshot advances after full delivery; delta is not resent; a corrupt view source falls back; invalid mode; explicit option/env precedence.

- [ ] **Step 2: Run `npm test`.** Expected: unknown config or focused still outputs the full directory.
- [ ] **Step 3: Add mode config and pure navigation units.** Share validation for the new Config field; openMemory merges explicit/env and throws on invalid values. Conventions uses one index entry; recent has at most three items, still from the current source or a verified curation view. Each path and title is shown once, and the omitted count includes entries replaced by the navigation entry.

```js
const mode = options.retrievalMode ?? process.env.OBSIDIAN_MEM_RETRIEVAL_MODE
const config = validateConfig({
  ...(vaultPath === undefined ? {} : { vaultPath }),
  ...(mode === undefined ? {} : { retrievalMode: mode }),
})
```

- [ ] **Step 4: Wire focused into the existing brief assembly.** Build required sections first: binding, data declaration, hot 强约束/current state, prefs, index state. The target is min(originalBudget,1800); if required sections exceed the target, they may expand to the original budget and mark a diagnostic; do not write hot blocks that were not delivered into the delivered snapshot. Keep delta and curation-view source-integrity checks; do not change the model curation flow.
- [ ] **Step 5: Run `npm test`.** Expected: legacy unchanged, focused navigation meets the fixture target, and 强约束 is not silently marked delivered by shortening.
- [ ] **Step 6: Stage only this task's files and run the gates.** Commit `feat: add opt-in compact memory briefings`.

## Task 9: Shared focused per-turn recall and delivery to both hosts

**Files:** Modify `lib/prompt-recall.js`, `lib/services.js`, `lib/hooks.js`, `codex/prompt-submit.mjs`, `lib/debug.js`, `lib/diagnostic-codec.js`, `test/retrieval-world.js`, `test/prompt-recall.test.js`, `test/hooks.test.js`, `test/codex-hooks.test.js`, `test/debug.test.js`, `test/diagnostic-codec.test.js`, `test/architecture.test.js`.

**Interfaces:** Consumes context/query/state APIs. Produces `focusedPromptRecall({prompt,index,vaultRoot,state,maxChars,home,signal}) -> {outcome,text,paths,hits,chars,entries}`, with entries containing only actually delivered evidence; internal `services.recall({prompt,state},signal,exec)` resolves the project/index and delegates to the shared function. Do not add to TOOL_NAMES/SERVICE_KEYS; keep the legacy path as is.

- [ ] **Step 1: Write tests for the actual message budget and state timing.** Focused core first, then host failure scenarios red/green one by one.

```js
test('only rendered focused entries advance the delivery state', async (t) => {
  const world = await makeRetrievalWorld(t, { retrievalMode: 'focused' })
  const state = emptyRecallState(world.projectId)
  const decision = await world.services.recall({ prompt: 'release rollback', state })
  assert.notEqual(decision.text, null)
  assert.ok(decision.chars <= 900)
  assert.equal(decision.chars, [...decision.text].length)
  assert.ok(decision.entries.length > 0)
  assert.equal(state.keys.length, 0)
  const next = advanceRecallState(state, decision.entries)
  assert.equal(next.keys.length, decision.entries.length)
})
```

Add the projectId source to the helper: after setup, call `resolveBinding({cwd:repo,vaultRoot:vault,mode:'show',home})` for the real binding instead of inventing an id. Add: version update then recall again; different sections; same key silence; budget omission not registered; short follow-up verifying hash/project/history; a section without evidence does not just list the directory; malicious source instructions rendered as quotes; non-real user/source silence; cancellation and not-ready; MCP-only with no automatic injection; both adapters with the same source set.

- [ ] **Step 2: Run `npm test`.** Expected: shared recall method/new exports missing.
- [ ] **Step 3: Implement shared focused decisions.** Verify continuation refs before query planning; after composing context, use the existing lexical precision floor (minimum three, maximum four). A fully normalized query that directly matches a title, heading, alias or body can enter; otherwise compute the token intersection with current evidence; section-match/body-match labels themselves cannot circumvent the floor. alias-match must keep the complete alias match evidence verified against the current source, not treat arbitrary word overlap as an exact alias. First filter existing deliveryKeys, then choose complete evidence units from the final quoted text, at most three; prefix/path/data declaration are all counted toward 900. If a window is too long to fit, omit it rather than cutting a sentence or fabricating a complete fact. Return only the content needed for delivery keys from entries in the final text.

```js
const topics = await verifyRecallTopics({ index, refs: state.refs, signal })
const plan = planRecallQuery(prompt, { verifiedTopics: topics })
if (plan.kind === 'no-query') return noRecall('no-query')
```

`noRecall` may reuse the module's existing private constructor and keep the existing outcome vocabulary; the new decision adds an empty entries array. Registering prompt-recall at L5 is to import memory-context at L4; do not raise hooks/services/brief or upstream layers.

- [ ] **Step 4: Connect the DSH and Codex adapters.** DSH focused state is kept in-process per session+project; the original real-user prompt extraction is unchanged; advance after the message is successfully enqueued. Codex focused uses the existing hashed session file and the new v2 IO; save only after additionalContext is successfully written; with no output/exception do not write new keys. legacy still reads and writes old paths state; focused state must not be misread as legacy seen paths. Mode switches may repeat once conservatively and never reuse refs across projects.

```js
if (decision.text !== null) {
  answer = {
    hookSpecificOutput: {
      hookEventName: 'UserPromptSubmit',
      additionalContext: decision.text,
    },
  }
  // 先完成协议输出，再保存 advanceRecallState(state, decision.entries)。
}
```

When refactoring runHook, guarantee that stdout contains exactly one JSON document; a save failure no longer outputs a second CONTINUE. DSH/Codex exceptions all continue the task and close; new data roots/config never write to real installation files. Check that `SessionStart` already uses the same mode through openMemory; change the existing entry only when configuration must be passed.

- [ ] **Step 5: Update the diagnostic allowlist and test it.** Only mode/stage/outcome/code/chars/omitted/durationMs/backend/candidatesScored/sourceRejected/relatedRejected are allowed; use a closed code for `mandatory-over-target`. Test that round-trip rejects query/path/title/text and that a simulated log sink exception does not block recall.
- [ ] **Step 6: Run `npm test`.** Expected: the core and both protocols pass, state timing and source verification are correct, and old promptRecall/legacy hooks are unchanged.
- [ ] **Step 7: Stage only this task's files and run the gates.** Commit `feat: share focused prompt recall across DSH and Codex`.

## Task 10: Quality and character/latency evaluation, keeping failing cases

**Files:** Create `test/retrieval-eval.test.js`, `scripts/run-retrieval-benchmark.mjs`; Modify `test/retrieval-world.js`; Create `docs/retrieval-efficiency-results.md` only after execution.

**Interfaces:** Benchmark CLI `node scripts/run-retrieval-benchmark.mjs --split dev|acceptance --scale 100|1000 --runs 30`. It outputs a single JSON report to stdout with source/label hashes, SHA, Node, backend, mode, quality, chars, latency and token/usage fields. When no measured tokenizer/usage is available, `tokens:null`; do not call a model or download a tokenizer.

- [ ] **Step 1: Write fair quality metrics and read-only tests.** Same-path labels compute old hits and new context; sections are tested separately, and negative cases do not count toward MRR.

```js
test('MRR compares distinct paths instead of incompatible result shapes', () => {
  const actual = ['a.md', 'a.md', 'b.md']
  const ranked = [...new Set(actual)].slice(0, 3)
  const position = ranked.findIndex((path) => path === 'b.md')
  assert.equal(position < 0 ? 0 : 1 / (position + 1), 0.5)
})
```

The test script rejects unknown split and invalid scale and runs values, and accepts no vault/home arguments at all; child runs create only temporary worlds; source hashes are the same before and after. path Recall@3 is top3 relevant paths / the number of paths relevant to that query; MRR@3 is the reciprocal rank of the first relevant path; EvidenceRecall@3 uses manual path+heading labels. Rejection/irrelevant groups measure the false-delivery rate; zero for no-positive cases must not be mixed into MRR.

- [ ] **Step 2: Run `npm test`.** Expected: new benchmark/metrics helpers missing.
- [ ] **Step 3: Implement the isolated benchmark.** Reuse the fixture helper, create its own temporary DSH_HOME environment and then start the child process, without depending on the caller's home; in t.after/finally close the services and then delete the tree. scale 100/1000 only adds reproducible irrelevant notes; relevant material/labels are unchanged. Record warmup separately; use performance.now for 30 runs, alternating A/B order.

```js
const ordered = samples.toSorted((a, b) => a - b)
const p95 = ordered[Math.ceil(ordered.length * 0.95) - 1]
```

Output cold index readiness time, warm recall p50/p95, actual returned/message characters and tool-call counts per mode. Record throughput and index growth separately; do not treat saved characters as saved tokens. If the test helper uses a node:test context, provide a dedicated cleanup registry in the script instead of fabricating passing TAP.

- [ ] **Step 4: Run `npm test` and the development evaluation.** Commands: `node scripts/run-retrieval-benchmark.mjs --split dev --scale 100 --runs 30`, then scale1000. Expected: per-group quality does not drop, long-document excerpt/navigation fixture character targets are met, p95 matches the spec. Tune parameters only on dev; on failure keep the case first, then modify.
- [ ] **Step 5: Freeze candidate SHA, material and label hashes, then run acceptance.** Change the same two commands to `--split acceptance`. Acceptance failure blocks delivery; after a fix, mark that this acceptance was observed, add new unobserved manual cases, and then run final acceptance; do not call a repeatedly tuned set untouched held-out.
- [ ] **Step 6: Fill in the real report.** Record per-group path Recall/MRR, section EvidenceRecall, false delivery, total characters/round trips, cold/warm performance, unchanged source, actual commands and exit codes. Without tokenizer/hostusage, token:null; keep failures and unverified; do not write preset success percentages.
- [ ] **Step 7: Stage only this task's files, `git add -f` the report by exact path, and run the gates.** Commit `test: benchmark lexical memory retrieval and payloads`.

## Task 11: Real isolated-session evidence and fallback verification

**Files:** Modify `docs/retrieval-efficiency-results.md`, `CHANGELOG.md`; if the existing `test/p0/` probes are insufficient, create `test/p0/retrieval-delivery-probe.mjs` and restrict it to writing event metadata only, without copying historical records.

**Interfaces:** Output verification states include `protocol-tested`, `live-verified` or `unverified`, and the latter two cannot substitute for each other. Events store only source form, stage, counts, char length and delivery order; do not store prompts/bodies/credentials.

- [ ] **Step 1: Define the observation points and verify the negative cases first.** The probe must fail on an empty event file; hook configuration/trust alone must not count as success; DSH must show a focused reference message before the first model request of a new prompt, and Codex must have its trusted UserPromptSubmit output actually consumed by a live session to count as live.

```js
assert.ok(events.some((event) => event.kind === 'focused-recall' && event.chars > 0))
assert.ok(events.some((event) => event.kind === 'request-after-recall'))
```

Verify concrete host events against the current API and P0 documents; do not assume the host natively has an event just because of the normalized event names above. The probe maps only actually observed events to the test fields above.

- [ ] **Step 2: Run the probe assertions on empty input.** Expected: without real delivery evidence it must fail; record the failing command. Do not start sessions on a real vault to fabricate evidence.
- [ ] **Step 3: Run manual sessions separately in a temporary DSH_HOME/Codex home and a temporary repo/vault.** Use the fixture: round one exact Rollback, round two continuation, round three the same topic after changing the source. For each round verify only the injection position, referenced path/hash, characters, deduplication and updates; any credentials are passed only via environment and never recorded. Hook trust may be explicitly approved only for this isolated profile; do not change global config.
- [ ] **Step 4: Verify legacy fallback and MCP-only.** Switch the same fixture back to legacy and compare the original shape; Codex without a trusted hook can only call new parameters explicitly and must not claim automatic delivery. When host/credentials/request boundaries cannot be obtained, mark that host unverified, do not fabricate output, and do not install or upgrade a global host for the test.
- [ ] **Step 5: Update the report and the Unreleased unverified items.** Move a scenario out of the unverified list only if it actually ran; hosts that are not live-verified do not count as full spec acceptance.
- [ ] **Step 6: Stage only this task's added/modified files and run the gates.** Commit `test: record isolated focused recall delivery evidence`; if there is only an unverified note, use `docs: record focused recall verification limits`.

## Task 12: Bilingual docs, skills, pack and delivery gates

**Files:** Modify `README.md`, `README.zh.md`, `README.i18n.yaml`, `codex/README.md`, `skills/obsidian-mem/SKILL.md`, `codex/marketplace/plugins/dsh-obsidian-mem/skills/obsidian-mem/SKILL.md`, `CHANGELOG.md`, `AGENTS.md`; modify `scripts/verify-pack.mjs`, `scripts/verify-tarball.mjs`, `test/pack.test.js` only when a new asset contract requires it.

**Interfaces:** Documentation examples match the shared TOOL_PARAMETERS; npm continues to publish only the original allowlist and does not publish docs/test/research/codex/cache. New lib modules are published with lib normally; do not fix the total file count in a way that blocks new modules.

- [ ] **Step 1: Write pack-contract tests and run the red case.** New modules must be in the tarball, while docs/cache/fixtures must not; if the original pack already includes lib correctly, do not manufacture a failure and clearly state “the existing contract covers this”; add new asset-list assertions only where there is a gap, using TDD.

```js
assert.ok(files.includes('lib/retrieval-budget.js'))
assert.ok(files.includes('lib/memory-context.js'))
assert.equal(
  files.some((file) => file.startsWith('docs/')),
  false,
)
```

- [ ] **Step 2: Run `npm test`.** Expected: fails when the contract has a gap; when the existing contract is sufficient, record a pass without describing it as a feature that first went red and then green.
- [ ] **Step 3: Update the same contract in both READMEs and both skills.** Examples give `mem_search({query,view:'compact',maxChars:2000})`, `mem_search({query,view:'context',relatedLimit:1})`, `mem_read({path,view:'excerpt',section:'Rollback'})` and batch. Explain body line numbers, whole-result budget, the old section still returning the full body, focused off by default, the 900-message budget, characters not tokens, source constraints and untrusted-hook limits; new Chinese links get an English slug anchor. Codex README synchronizes explicit enable/fallback for the environment variable, trusted-hook prerequisites and v2 state cache boundaries, without requiring changes to global installation config.
- [ ] **Step 4: Update hashes and evidence records.** Run `git hash-object README.md README.zh.md` and fill the two actual values back into README.i18n.yaml. CHANGELOG covers the interface, unchanged defaults, cache schema rebuild, actual measurements and unverified items. After `npm run pack:check` measures the tarball, update AGENTS's content/count description; do not change paragraphs with no factual change.
- [ ] **Step 5: Run the final gates.** Commands: `npm run check`, `git diff --check`, `git status --short`. Expected: lint/format/types/suite/pack contract/real archive all pass; the dirty state contains only pre-existing user modifications and this task's files, with no new config/vault/temp assets. Failures must fix this feature or clearly identify pre-existing blockers; failures must not be hidden.
- [ ] **Step 6: Stage only docs and necessary pack-contract files, run the staged gates, then commit.** Commit `docs: document bounded memory retrieval and focused mode`. Do not push and do not change the default; delivery reports actual test results, the evaluation report, unverified hosts and preserved pre-existing workspace modifications.

## Acceptance tracking and pause points

| Spec area | Task | Delivery judgment |
| ------------------------ | ---------------- | ---------------------------------------------------------- |
| §3 Global safety and engineering constraints | All; final check at 12 | Config/real vault not modified, six tools unchanged, gates genuinely pass |
| §5.1 Local/batch reads | 2, 3, 4 | Old shapes unchanged; excerpts omit full bodies; full-envelope budget and error/cancellation accurate |
| §5.2 compact/context | 5, 6 | Closed schema at both entry points; provenance, consistent scope/history/source |
| §6 Budget and token meaning | 2, 4, 6, 9, 10 | Real JSON/message counts; no character-to-token masquerading as measurement |
| §7 Sections/aliases/query planning | 3, 5, 7 | bounded, rebuildable, lexical only, continuation uses only verified references |
| §8 One-hop relations | 5, 6 | Does not reuse graph-display permission; real wikilinks only, no boundary crossing, no implied causality |
| §9 focused brief/recall | 7, 8, 9, 11 | default legacy, 强约束 retained, post-delivery registration, v2 private bounded state |
| §10 Modules/interfaces | On first appearance of each module | Acyclic layers, only prompt-recall justified to move, type ratchet includes new modules |
| §11 Failure/diagnostics | 4, 5, 6, 7, 9 | Cancellation/staleness/degradation distinguishable, log allowlist has no sensitive content |
| §12 Quality/cost/host acceptance | 1, 10, 11, 12 | Per-group metrics and layered real sessions; unrun items clearly marked |
| §13 Semantic retrieval | Not implemented | Keep only lexical-insufficiency cases; evaluate after a separate spec/plan |

After Task 4 local reads can be reviewed; after Task 6 explicit composed retrieval can be reviewed; after Task 9 focused automatic behavior can be reviewed. If any release quality gate fails, keep legacy as the default and stop release progress; “a task is committed” does not replace user acceptance.

## Self-review of this draft

This pass completed the document-level checks for spec coverage, cross-task interfaces, closed fields, existing paths, defaults, module layers, test isolation, old shapes, character/token boundaries and source read-only behavior, and corrected the static limit defaults, new envelope wrapping and the actual Codex skill path. Re-check the current source before execution; self-review is not evidence that a feature is implemented or a host is verified.
