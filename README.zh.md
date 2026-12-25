# dsh-obsidian-mem

> Long-term project memory as plain Markdown in an Obsidian vault: readable by people, diffable by git, readable by any tool. The AI is only one adapter that writes and maintains it.

`3.0.0` · MIT · Node `>=22.22.2` · DSH `>=0.1.5-rc.2` · two runtime dependencies (`@deepseek-ai/schemastery`, `yaml`) · Obsidian optional

**New here?** Start with [Getting Started](#getting-started).

---

## What it is

Most "AI memory" is a store you cannot open, cannot move, and cannot audit: context gets truncated, summaries get overwritten, and a retrieval result is just a score. This project does the opposite: **the memory medium is an ordinary Markdown repository**.

Each project commits a `.obsidian-mem` pointer at the repo root (only a stable `projectId` and a display name — no local path). The plugin writes that project's decisions, conventions, pitfalls, documents, daily log and hot layer as notes in the vault; DSH sessions receive a budgeted navigation brief plus a few relevant snippets, so "what was remembered, and why it was recorded that way" stays readable by both the model and the user. Turn the plugin off and the vault is still readable, git-able and searchable; change the harness and the memory is still there.

Three chains make up the whole system:

| Chain | When it runs | What it produces |
|---|---|---|
| Read | session start and every turn | brief (≤6,000 code points) + per-turn recall (≤3 notes / 900 code points) + six explicit tools |
| Write | turn end or a tool call | one tool-free distillation call → strict JSON validation → transactional write into the vault → index refresh |
| Audit | any time | sidebar panel (overview / graph / health), diagnostic events, replayable receipts |

It is **not** a vector database, a SaaS, or a tool that takes over your personal knowledge base. It is a memory protocol plus three adapters (the DSH host plugin, a Codex CLI MCP + hooks adapter, and an Antigravity adapter with multi-workspace MCP + full-lifecycle hooks + aux-pane UI sidecar) sharing a single `lib/` implementation.

---

## How it differs from typical memory systems: six mechanisms

| Typical approach | What this project does | Why |
|---|---|---|
| Memory lives in the cloud or in an opaque store | **The vault is the only authority**; the index is a rebuildable cache outside the vault; the pointer is committed to the repo | Memory can be read by a person, versioned by git, grepped, and survives the plugin's disappearance |
| New information overwrites old memory | **Lifecycle**: `supersedes` chains, `contested` notes with evidence on both sides, `assertion: stated/inferred/observed` + `confidence` + `review_after` | Memory is valuable because it is traceable: no history deletion, no silent winner |
| Dump the whole vault or a summary into context | **Navigational, budgeted injection**: brief 6,000 code points, hot layer 9,000, per-turn recall 900, snippet ≤200 | The budget is a design constraint, not an afterthought; when content does not fit, paging entries make the omission auditable |
| Bind memory to one chat tool or plugin API | **Protocol layer + adapter layer**: vault layout, frontmatter vocabulary and distillation contract are harness-independent | Switching harnesses does not lose memory; a third adapter can be built on the same protocol |
| `fs.writeFile` straight into Markdown | **Transaction engine**: whole-vault lock → manifest → staged bytes + fsync → publish → receipt; old bytes first go to `_meta/.history` | Crash-recoverable, concurrency-detectable, and human edits are never overwritten |
| Wire up a vector store and call it "semantic memory" | **Three-tier recall** (strong / weak / abstain) + calibrated gates + fallback; measure the lexical ceiling before fusing | Weak matches are neither silenced nor invented; every threshold has an artifact on a frozen corpus |

---

## How these advantages were built

This section is the project's "how we worked" record: each advantage maps to a measurement, a rejected design and a cost we kept.

### 1. Accept that it does not fit, then turn injection into auditable navigation

On a real vault snapshot (877 files / 1,009,768 B), the old brief spent **5,960 of its 6,000** code points but emitted only **37 of 181 navigation units (20.4%)**; 144 were omitted with no id and no paging. Listing every convention name would take about **23,800 code points — four times the budget**.

The fix was not "raise the budget" (the 12,000/24,000 proposals were rejected for cache economics and lost-in-the-middle risk):

- inside the budget, put only **navigation units** (project identity, convention preview, recent decisions/pitfalls, the hot layer's `强约束` (constraints) / `进行中` (in-progress) zones);
- the index provides bulk `statusesForPaths`, and `buildBrief` must stay under 1 s at 2,000 conventions or the preview is not published;
- coverage accounting `{sections, considered, shown, omitted}` must satisfy an identity, and every page is ≤8,000 code points.

Measured outcome: the brief went from 5,960 → **2,135 / 6,000** code points; inline conventions 37/176 → **5/176** (46 superseded and 31 provisional entries excluded); recent 5 decisions/pitfalls 0/5 → **5/5**; paging 176/176 exact; warm median **175.2 → 156.7 ms**. These are single-machine descriptive numbers, not cross-machine guarantees.

### 2. Recall: measure the lexical ceiling, then add only channels with measurable gain

On a frozen 200-query corpus (5 classes × 40, Cohen κ = 0.893), the lexical baseline scored pooled P@3 **44.4% (71/160)**, in-gate precision 20.1% and no-answer FPR 50.0%; its failure mode was "the candidate set is empty or wrong".

The dense channel was added only after acceptance criteria were fixed: P@3 ≥60%, the exact class must not regress, no single-class loss >3pp, and **byte-identical** results to lexical when the provider is off. Weighted RRF (lexical 1.0 / dense 2.0 / k=60) with an adaptive lexical guard (keep lexical order when top-1 is a title-exact hit or tokenHits ≥8) produced:

- pooled P@3 **44.4% → 61.25% (98/160)**; exact **held at 96.9** (removing the guard drops it to 87.5, so the guard is part of the design);
- paraphrase 53.1 → 84.4, concept 37.5 → 59.4, deictic 18.8 → 43.8, cross-lingual 15.6 → 21.9;
- with the production Qwen3-Embedding-0.6B model, pooled P@3 **70.6%**; the old gate admitted only 23.3%, so the gate had to be recalibrated — token floor **6** (in-gate 39.8% / FPR 5.0%), weak tier at **cosine 0.55 + margin 0.02** (real promptRecall replay coverage **142/200 = 71%**).

Rejected designs are recorded too: dense replaces lexical (exact P@1 0.531 vs 0.906); unguarded RRF; hybrid-rank-only gate; linear blending (<53%); sqlite-vec (brute force over 1k vectors <1 ms). Two real engineering problems surfaced later: long prompts were truncated (86/200, P@3 70.6→61.9) → dense queries now use the full text capped at 800 code points; the lexical query plan scanned the whole FTS table (p50 202.5 ms) → unary `+` prefixes plus pinned bm25 weights cut lexical p50 to **22.3 ms** and hybrid p50 to **121.2 ms** (the remaining ~99 ms is one loopback embedding round trip).

Explicitly unmeasured: live trigger rate, the real effect of the 900-code-point injection budget, and the parts of cross-lingual/deictic that are bounded by candidate recall (the gold note is absent from the lexical union 44% and 37.5% of the time respectively).

**Following a conversation.** When a question names a note and automatic recall quotes that source alone, the session can keep a reference through several follow-ups. An explicit return such as “Back to the first topic” can recover a suspended source. The system retains at most three subjects and looks back at most eight recall turns. The extra state holds digest fingerprints, title lengths and turn numbers. A targeted lookup runs locally within the bound project, verifies the source again and checks for conflicting copies. Revisions on disk can replace the excerpt. A correction in chat can interrupt a chain without editing the note. Short notes can use the full 140-character excerpt allowance. Ambiguous references, implicit topic changes and long interruptions can still cause misses or mistaken references. Use the full title or `mem_search` when the distinction matters.

**Rechecking evidence.** Ask “Show the original again” for a fresh excerpt, or “Compare the last two notes” to bring both sources back together. The comparison requires two verified excerpts within the space limit. A repeated submission is normally suppressed. A clear objection such as “That note is wrong” can withhold the disputed body in this session, including identical copies in the project. This list holds the last eight challenged bodies. Editing the body makes it eligible for another check. For a lasting correction, update the source. When hybrid retrieval is enabled and a specific topic is requested, if a recent source has a clearly leading similarity score, that clue can help recognise a paraphrase. A close match can still be wrong. Check the original before acting.

**When automatic recall speaks up.** A distinctive full title inside a longer question can bring up a source-checked excerpt. If the previous turn showed just a path, a more specific follow-up can still surface the text. Candidates with the same project, type, title and body share a slot. Different bodies under the same title prompt a comparison of the originals. A second subject gets space before extra variants of the first. A past `review_after` date adds a reminder. Close scores without lexical support or a reranker that disagrees with a weak match can keep recall silent. Use `mem_search` for explicit searches and `mem_read` to check the original.

**Keeping notes current.** An old embedding cannot support a modified file. Curation recalculates due reminders by date, checks timestamps and size in batches, and rereads changes within the existing budget. When automatic review is enabled, pending candidates take turns. A proposed replacement attributed to the user without a supporting user event becomes an inference for human review. Navigation pages and automatic summaries do not occupy candidate slots and remain findable by manual search. Settings stay the same. When the embedding service returns HTTP 504, the plugin splits batches into smaller ones and retries, as it does for a local timeout. A timeout on a single item stops the attempt, and a cold start may take longer.

For an offline check, run `node scripts/bench-recall.mjs --lexical`. Only run `node scripts/bench-recall.mjs --embed sample.json` if you want to send the built-in synthetic texts to the loopback Qwen service on port 8790. Use `node scripts/bench-recall.mjs --replay sample.json [checkout]` to compare revisions on the same vectors.

### 3. Failure memory: only grows from "three hard failures in one turn plus a later success or explanation"

Failures become memory, but the source is tightly controlled: only **three hard failures of the same tool in one turn** create a candidate; filing it requires the hard failures, a later verified success of the same tool, and an explanation from the user or the final answer. The note is `assertion: inferred`, `status: provisional`, and the root cause is **never** marked `observed`. Tool output, commands, paths and credentials are never copied.

Measured: after three hard failures in one turn, the 39th sequence injected **230 code points** of failure recall (under the 900 cap) and all eight acceptance assertions passed; the candidate stayed in the Inbox (no user explanation), with the root cause left unknown. A successful tool call only proves "the retry worked", not the cause.

### 4. Habit learning: measure the unreliable signal to death, and count "do not learn" as a result

This is the most counter-intuitive falsification in the repository. The first design extracted "tool preferences" from 137 real session logs (40 root sessions, 107 usable turns, 178 user messages, 6 projects, 67.9 days). Replay showed that **291 of 294 tool choices (99.0%) never appeared in that turn's user message** — it was measuring the agent's default behaviour; and 205/341 (60%) of signals appeared in only one project, so they are project properties, not user habits. Decay could not save it either: 67.9 days is only 2.26 half-lives, and of the 9 `习惯：` notes, **0 were `observed`**.

The corrected contract: only **the user's own words repeated across sessions** count. The 6 candidates from a 12-word durable-instruction vocabulary seen in ≥3 sessions covered all 3 real cross-project preferences. A noise stress measured **67%** false promotion of one-off mentions; raising the threshold to 9 cleared the noise but lost real preferences — so the defence moved from "tune the threshold" to **isolation**: candidates are provisional + observed and stay out of the brief, so a wrong one merely adds a pending review item; the 75% false-promotion upper bound is pinned in a test. A semantic classifier detected 7/8 and 5/8 across two runs with 0/16 false positives on 24 labelled samples — evidence of variance, not production accuracy.

### 5. Write safety: a transaction engine, not direct file writes

Every write path (six tools, automatic distillation, curation proposals) shares one transaction:

1. take a whole-vault lock keyed by the vault realpath (the lock file lives in the data root, not the vault); an unfinished-transaction list makes recovery possible;
2. write the manifest, then stage all bytes and fsync;
3. publish new files with exclusive `link()`, replace old files with a same-directory rename; copy old bytes into `_meta/.history/<txId>/` before modifying;
4. a receipt records txId, session/seq, actions, paths, before/after hashes; replaying the same txId is idempotent.

Boundaries: human files (`trust: owner`, no plugin ownership record, or edited since the last write) are **never rewritten** — suggestions only go to `Inbox/`; rollback is allowed only while the current hash equals what this transaction wrote; after a crash, unfinished transactions are recovered before any new work. A SIGKILL probe produced exactly one receipt after restart, no duplicate note id, and zero vault changes in dry-run; residual boundaries (one-shot lifecycle window, "job still pending after process exit") live in CHANGELOG rather than in the README's `已完成` (completed) claims.

### 6. Engineering gates: make "not done" impossible to write as `已完成` (done)

- The first ESLint run caught a published defect: `lib/vault.js:504` referenced a `TransactionError` that was re-exported but never imported, so a short-circuit left a `ReferenceError` path on registry-transaction failure (present since 8c988dd, untested).
- `engines.node >=22.22.2` is a measurement: SQLite 3.47.2 in Node 22.13.0 has **no FTS5**; 22.22.2 and 25.9.0 do; 22.14–22.21 are untested.
- Architecture and size are tests: `test/architecture.test.js` reads the real import graph, requires no cycles, downward-only edges and no same-layer imports, and enforces a budget of "measured lines + 30, rounded up to 50" so no module grows silently.
- Dogfooding really does falsify the README: the 12-item checklist passed 10, and item F1 falsified the "binding happens on first write" claim → an automatic binding path and 15 real-seam cases were added, 558/558.
- Each release runs `npm run check` (lint → format:check → types → prepack → real tarball). For this change, `npm run pack:check` verified 113 archive entries, including 103 lib modules.

---

## Visualization: background-written memory needs an audit surface

### Why it is needed

Memory is not written by the user in the moment: the plugin captures, distils and curates it in the background and writes it into the vault. Readable Markdown is not enough — the user needs to see **what was recorded, how far curation got, why retrieval answered the way it did, and which actions can write**. The panel addresses four real problems:

- **Recall quality is not visible**: diagnostics are deliberately content-blind; hybrid recall has a measured gain (P@3 44.4→61.25%) but the user cannot see why a recall happened.
- **Curation approval was terminal-only**: at ADR-282 the queue held 20 pending and 16 rejected items. Most curation needs no human, but the small part that does should not require a terminal. Now the panel, the CLI, and bounded automatic review all funnel into the same write entry point.
- **Background maintenance is opaque**: index, queue, hot layer and today's digest are four gauges. One real production defect only appeared once rendered — the route asked for 371 days of activity while `MAX_ACTIVITY_DAYS` was still 365, so a `RangeError` left `activity: null`.
- **Memory changes must be visible without restarting DSH**: the server rescans the index at most every 5 seconds and the client polls every 15 seconds; only a plugin upgrade needs a restart.

In one sentence: the panel is the **audit surface** for background-written memory, not decoration.

### What the panel shows today

- **Overview**: KPI band (notes / links / orphans / pending + sparkline) → a fixed 371-day / 53-week activity heatmap → new-vs-updated flow bars → type × status composition (falls back to a stacked bar when real joint counts are unavailable — it does not fake flows) → tag-frequency treemap → recent-changes timeline. The overview has a 20 KiB payload budget; real 371-day answers measure 13,910–14,138 B.
- **Graph**: **no truncation** within scope — every node is drawn. The force layout is a 1:1 port of Obsidian 1.14.4's D3 fallback (after 300 ticks on a 400-node/592-edge graph the max deviation from Obsidian is **0.000**, versus 530.1 for the earlier worker). Default colours are five Morandi groups; the label layer has 60/200/240 guards so dense graphs stay responsive.
- **Health**: four gauges plus index / pending jobs / hot layer / today's digest / diagnostics sections and a "pending review" card. There are **five write actions** (retry job, compact hot, publish digest, approve proposal, reject proposal), all preview → confirm with a single-use 60-second token bound to session / project / operation / arguments / preview fingerprint.
- **Search**: retired from a tab to the shell search box; its results page is **lexical FTS5** (`index.search`) — it answers "which text matches", it does **not** run hybrid semantic recall. Do not equate the two.

### Evolution: every round driven by measurement

- The first "vault ledger" visual from 2026-10-27 was retired the next day: an imposed serif, Chrome-style tabs, duplicated idle copy, fake times and self-contradicting counts. The 2026-10-28 modern redesign replaced it (42px tab bar, roving tabIndex, a single state machine, Windows CI + `.gitattributes`).
- Chart rounds all have pixel/byte evidence: the treemap label predictor underestimated text width by 32–52% → after the fix all 24/24 labels had names at 659px (16 before); `rx:2` cut a notch into the zero line at stretched coordinates; the four KPI cells were recentred from left-aligned to x=93.63; the fixed 53×371 heatmap brought the 371-day payload to 13,910 B; round 5 measured 53/53 fence checks and a 14,138 B budget margin.
- The graph first fixed collision loss: with 1,236 nodes / 1,417 edges the median minimum neighbour distance went 51.85 → 112.07 after collision was restored; the same night it was replaced by the Obsidian-identical simulation (deviation 0.000), at the cost of giving up the wasm/SAB fast path.

### An experiment we measured and reverted: the semantic map

On 2026-11-03 we tried a PCA 2-D projection of the embedding cloud so users could "see why hybrid retrieval got better". On a real 1,400+ note vault the first semantic call measured **1,315 ms** against a 300 ms budget, a **174,915 B** payload against a 48 KB budget, PCA `explained` **0.0913**, and a renderer at **1.3 GB RSS / ~50% CPU**. After the user tried it on a real desktop, they asked for a revert: the semantic channel improved memory search, but the visualization was not necessary.

The revert removed only the visualization (`lib/semantic-map.js`, `lib/recall-trace.js`, `lib/graph-semantic.js` and their actions/client code) and **kept** hybrid retrieval plus the generic label-density guard added in the same commit. This is a "we tried it, measured it, and said no" example, not an unbuilt idea.

### Screenshots

![Overview: KPIs, 371-day heatmap, composition and recent changes](assets/panel-overview.png)
![Graph: an untruncated link graph within scope](assets/panel-graph.png)
![Search: lexical results page with filter chips](assets/panel-search.png)

> These screenshots were captured in the 2026-10-31 content round. Since then the health page gained four gauges and a review card, and the graph defaults to Morandi group colours; when this README was rewritten these images were known not to be pixel-accurate for 2.2.0.

---

## Architecture: one protocol, three adapters, one transaction engine

```mermaid
flowchart TB
  subgraph hosts["Hosts: wiring only"]
    direction LR
    dsh["DSH host<br/>six mem_* tools<br/>session hooks: brief / recall<br/>plugin page: panel, graph, settings"]
    codex["Codex<br/>MCP server, hooks, local panel<br/>shares lib/ and the vault"]
    antigravity["Antigravity plugin<br/>multi-workspace MCP<br/>SessionStart / PreInvocation / PostToolUse / Stop<br/>aux-pane Memory sidecar + worker"]
  end

  subgraph libs["lib/: the memory protocol (imports only downward)"]
    direction TB
    entry["L8-L12 entry and assembly<br/>lib/index.js apply: validate config -> build services -> register tools / hooks / routes"]
    orch["L5-L7 orchestration: read chain, write chain, curation<br/>brief · prompt-recall · capture · distill · curation · hot"]
    domain["L2-L4 domain and policy (harness-independent)<br/>memory · vault · transaction · pending · search · hybrid-recall · config · index-db"]
    leaf["L0-L1 leaves and single-domain parts<br/>fs-atomic · pointer · frontmatter · paths · model-egress · model-transport"]
  end

  vault["Obsidian vault (the only authority)<br/>Projects/&lt;project&gt;/<br/>Decisions · Conventions · Pitfalls · Docs · Daily · Inbox<br/>_meta/hot.md · user.md<br/>plain Markdown: readable, git-able, searchable"]
  index["Index / runtime state<br/>$DSH_HOME/data/obsidian-mem/<br/>index db · pending queue · locks · receipts<br/>rebuildable, deletable (except the pending queue)"]
  model["Model endpoints (off by default)<br/>distill.transport=http -> OpenAI-compatible /chat/completions<br/>retrievalProvider + egress=remote<br/>credential is an env-var NAME only; missing -> no socket; non-2xx -> status only"]

  dsh --> entry
  codex --> entry
  antigravity --> entry
  entry --> orch
  orch --> domain
  domain --> leaf
  orch -->|transactional write| vault
  domain -->|read cache| index
  vault -.->|rebuild| index
  leaf -.->|only an explicit config goes online| model

  classDef authority fill:#fff7ed,stroke:#f59e0b,stroke-width:1.5px
  classDef off fill:#f8fafc,stroke:#cbd5e1,stroke-dasharray:6 5
  classDef band fill:#eef2ff,stroke:#b8c4f0
  class vault authority
  class model off
  class entry,orch,domain,leaf band
```

In three sentences:

1. **The product is the vault**, not the plugin: `lib/` only translates sessions, models and timing into Markdown; the index and caches are rebuildable, and the vault is the only authority.
2. **Two reliable chains**: the read chain injects budgeted navigation and a few snippets at session start and on every turn; the write chain stages a committed turn in a durable queue, makes one tool-free model call to extract decisions/pitfalls/conventions, and applies them through the transaction engine.
3. **One implementation serves three entry points**: the DSH host plugin (tools + hooks + optional web routes), Codex (MCP server, `SessionStart`/`UserPromptSubmit`/`Stop` hooks, and loopback panel), and Antigravity (multi-workspace MCP + full lifecycle hooks + native sidecar/app panel + config inheritance); there is no second memory implementation.

### Three reads and one write chain per session

```mermaid
sequenceDiagram
  autonumber
  participant U as User
  participant H as DSH host
  participant R as lib read chain
  participant V as Obsidian vault
  participant W as lib write chain
  participant M as Model endpoint, off by default
  participant T as Transaction engine

  Note over U,M: Read: session start and every turn
  H->>R: agent/session-start, agent/pre-step
  R->>R: buildBrief waits for the index, at most 5 s
  R->>V: read _meta/user.md, hot layer, hub, convention preview, recent 5
  R-->>H: brief <= 6,000 code points, paging via mem_brief when it does not fit
  R->>V: per-turn prompt recall, <= 3 notes / 900 code points
  R-->>H: quoted data + source tag + short snippet
  H-->>U: the turn continues (injection failure is fail-open)

  Note over U,M: Write: after a committed turn
  H->>W: session/event -> turn/end
  W->>W: whitelist projection + credential scan + idle-window merge
  W->>W: pending queue: job persisted (0600) before the floor advances
  W->>M: one tool-free call (distillation, strict JSON + evidence seqs)
  M-->>W: candidates -> validation and routing
  W->>T: accepted needs user confirmation, otherwise provisional
  T->>T: whole-vault lock -> manifest -> staged fsync -> publish -> receipt
  T->>V: write Markdown, old bytes go to _meta/.history first
  W->>V: index.refresh (the index is only a cache)
  Note over W,M: no route or binding -> deferred, failure -> terminal, raw output kept
```

| Path | When | Budget / constraints | Failure mode |
|---|---|---|---|
| Session brief | session start; at most one delta when hot changes | 6,000 code points (Tier-2 compact target 1,800); paging via `mem_brief` when it does not fit | fail-open, never blocks a turn |
| Per-turn prompt recall | every `agent/pre-step`, query from the real user message | ≤3 notes, 900 code points, snippet ≤140; ACT-R/FSRS session decay & hash re-activation | no useful content → at most one abstain notice per session |
| Six tools | model-initiated | closed contract: `mem_search / mem_read (view="full"\|"excerpt") / mem_write / mem_log / mem_brief / mem_admin` | structured errors returned, never thrown at the host |
| Automatic distillation | after `turn/end`, through the queue | one tool-free call; strict JSON + evidence seqs; maxItems 12 | no route → deferred; failure → terminal, raw output retained |
| Transactional write | after a candidate validates | whole-vault lock, staged + fsync, publish, receipt | conflict → keep current bytes and stop automatic writes |

### Hard invariants (excerpt)

| Invariant | Why |
|---|---|
| The vault is the only authority; the index is rebuildable | The plugin or the index can disappear without damaging memory |
| Every vault write goes through the transaction engine | Crash recovery, concurrency detection, no overwriting human edits |
| Zero modification of human files | The plugin only writes its own machine-owned domains; suggestions go to `Inbox/` |
| Only machine-owned domains (decisions/conventions/pitfalls/task state/docs), never "insights about the user" | `_meta/user.md` belongs to the user; external material is linked, never summarized into memory |
| Injection is budgeted, source-tagged **quoted data** | Vault content must not become instructions; over-budget content is paged, not truncated |
| turn/end persists before any model call; the receipt is written before the job is deleted | At-least-once delivery; a restart never re-calls the model for the same work |
| Network is off by default; `egress: remote` is an explicit decision | Endpoints may be local or remote; credentials appear only as environment-variable names |
| The six tools are the model's only interface, with a closed contract | Changing harness does not lose semantics; Codex and Antigravity derive from the same `TOOL_PARAMETERS` |
| Diagnostics are content-blind and never throw | They can be attached to an issue without leaking bodies, paths, queries or keys |
| Architecture and file size are tests, not conventions | No cycles, downward-only, no same-layer imports; growth requires an explicit decision |

### Layers

`lib/` has 103 modules in L0–L12, and imports may only go downward: entry and assembly (L8–L12) → orchestration and background work (L5–L7) → domain and policy (L2–L4: memory, vault, transaction, pending, search, hybrid-recall, config, index-db) → leaves and single-domain parts (L0–L1: fs-atomic, pointer, frontmatter, paths, model-egress, model-transport). Layer numbers and line budgets are enforced by a test that reads the real import graph.

### Three entry points

| | DSH host plugin | Codex CLI adapter | Antigravity adapter |
|---|---|---|---|
| Entry | Cordis `apply`: tools, session hooks, web routes, client bundle | MCP stdio server and `SessionStart`, `UserPromptSubmit`, `Stop` hooks | Multi-workspace MCP server + `hooks.json` (`SessionStart` / `PreInvocation` / `PostToolUse` / `Stop`) + native UI sidecar |
| Read | brief and recall injected at session start / each turn | the same brief through hook output; prompt recall mirrored | same brief, `bindHint`, hot delta/continuation, `weeklyLintHint`, `promptRecall`, `FailureStreak`, compaction recovery |
| Write | automatic distillation after turn/end | automatic capture through `Stop` with an HTTP model, plus explicit tool writes | `Stop` (`NO_TOOL_CALL`) projects transcript into `$DSH_HOME/data/obsidian-mem/pending/`; sidecar `createQueueWorker` distils via HTTP route |
| Panel | overview / graph / health / settings page | shared page components, opened through the local browser | Antigravity panel hosting overview / graph / search / health / curation review and settings (writes `<dataRoot>/antigravity-config.json`, inherits DSH YAML read-only) |
| Shared | vault protocol, transaction and locks, retrieval policy, six-tool schema, data root, skill, frontmatter vocabulary | same | same |

### Where data lives

| Location | Contents | Authoritative? |
|---|---|---|
| repo root `.obsidian-mem` | four-field pointer: `projectId` / `slug` / `displayName` / `schema` | yes (identity) |
| vault (default `~/Documents/dsh-memory`) | `Projects/<slug>--<id8>/` with Docs / Decisions / Conventions / Pitfalls / Daily / Inbox, `_meta/`, `Methods/` | **the only authority** |
| `$DSH_HOME/data/obsidian-mem/` | index, pending, locks, transactions, receipts, diagnostics, session/route state | cache and runtime state; deletable except the pending queue |
| DSH persisted session state | injected/displayed paths, hot version | no bodies or prompts |

---

<a id="quick-start"></a>

## Getting Started

This walkthrough takes a fresh clone of this repository to the DSH host plugin running in a local `web` profile. It covers the primary DSH adapter. This DSH adapter has no standalone server and no `npm start`; it runs inside DeepSeek Harness. Obsidian is optional.

<a id="requirements"></a>

### Prerequisites

| Requirement | Version or state | Check | Notes |
|---|---|---|---|
| Node.js | `>=22.22.2`; also supported by your DSH release | `node --version` | The plugin needs the FTS5-enabled `node:sqlite`. DSH `0.3.0-rc.4` itself requires Node `^24.22.3 || >=26.13.1`; the walkthrough uses Node `26.15.1`. |
| npm | Bundled with Node | `npm --version` | Installs this checkout's dependencies and runs the test suite. |
| Git | Any current release | `git --version` | Needed to clone the repository and for implicit project binding. |
| DSH CLI | `>=0.1.5-rc.2` (declared in `engines.dsh`) | `dsh --version` | The walkthrough uses DSH `0.3.0-rc.4`. The `dsh` command must be on `PATH`. |
| DSH model route | Configured | Start a normal DSH session | The plugin uses the host model for distillation by default. No separate plugin account or API key is required. |
| Vault directory | Dedicated local directory | `echo "$HOME"` | Do not use a cloud-managed directory. iCloud and CloudStorage paths are refused. |
| Obsidian | Optional | — | The vault is plain Markdown; reading and writing work without Obsidian. |
| `dsh-better-sidebar` | Optional: `0.36.0` for DSH 0.3.x | — | Provides the in-DSH sidebar Memory panel and settings section. The six `mem_*` tools work without it. |

The plugin itself requires no account and no mandatory environment variable. `DSH_HOME` defaults to `~/.dsh`. Optional remote distillation and retrieval use environment-variable names that you configure through `distill.apiKeyEnv` and `retrievalProvider.apiKeyEnv`; store the secret in the environment and put only its variable name in the configuration.

The shell blocks below use POSIX syntax. On Windows, run them in Git Bash or WSL.

The commands reuse three shell variables. Set them once in the terminal that runs this walkthrough; replace the default values if your setup differs.

```sh
export DSH_HOME="${DSH_HOME:-$HOME/.dsh}"
PROFILE=web
VAULT_PATH="$HOME/Documents/dsh-memory"
```

| Variable | Default | Replace with |
|---|---|---|
| `DSH_HOME` | `$HOME/.dsh` | The DSH data home used by your DSH installation. |
| `PROFILE` | `web` | The web profile that will host the plugin. |
| `VAULT_PATH` | `$HOME/Documents/dsh-memory` | A dedicated, local vault directory. |

<a id="five-minute-install"></a>

### Installation

1. **Clone the repository.**

   ```sh
   git clone --branch doc/english-conversion \
     https://github.com/reglosk/dsh-obsidian-mem.git
   cd dsh-obsidian-mem
   ```

   This branch carries the English conversion in this fork. If the conversion has been merged into your fork's default branch, omit `--branch doc/english-conversion` and use that fork's URL. If you already have a clone on the English branch, keep using it and skip to the next step.

2. **Install the Node dependencies.**

   ```sh
   npm ci
   ```

   Run this before linking the checkout into DSH: the local link resolves the plugin's runtime dependencies from this checkout's `node_modules`.

3. **Install the plugin into the DSH profile.**

   ```sh
   dsh plugin --profile "$PROFILE" add "link:$PWD"
   ```

   `dsh plugin` initializes a shipped `web` profile if it does not exist yet. The local `link:` keeps the installed plugin tied to this checkout. The command can print peer-dependency warnings for `@deepseek-ai/*` packages and for the optional sidebar; see Troubleshooting. Success is the plugin appearing in the profile check under Verification.

4. **Optional: install the sidebar panel.**

   ```sh
   dsh plugin --profile "$PROFILE" add dsh-better-sidebar@0.36.0
   ```

   `dsh-better-sidebar` is the optional peer that renders the Memory sidebar panel and the plugin's settings section. Version `0.36.0` requires DSH 0.3.x. On another DSH release, install the sidebar version that supports that release. The memory tools work without this package.

**Alternative: install directly from Git (no checkout).** If you only want to run the plugin and do not need a local checkout, skip steps 1–3 and run:

```sh
dsh plugin --profile "$PROFILE" add \
  github:reglosk/dsh-obsidian-mem#doc/english-conversion
```

The package manager installs the runtime dependencies; `npm ci` is only needed for development and tests. If you want the sidebar, also run the optional command in step 4. The remaining examples use this checkout as the workspace; if you did not clone it, use your own repository as the DSH workspace and expect that project's directory and `projectId` instead.

### Initialization

1. **Create the vault directory.**

   ```sh
   mkdir -p "$VAULT_PATH"
   ```

   Use a dedicated directory on a local disk. The plugin writes project directories and `_meta/` into this vault root, so do not point it at an existing personal Obsidian vault. The plugin can also create a missing vault itself; explicitly creating the directory is fine. If you want Git to version this directory, run `git init "$VAULT_PATH"` yourself, because the default `initGitOnCreate` only initializes a directory that the plugin creates.

2. **Set `vaultPath` in the DSH profile.**

   Open `$DSH_HOME/profiles/$PROFILE/cordis.patch.yml` (the install command created it) and add this item to the YAML list. If the file already contains an `obsidian-mem` item, merge these fields into it instead of adding a second item.

   ```yaml
   - id: obsidian-mem
     name: dsh-obsidian-mem
     disabled: false
     config:
       vaultPath: "<VAULT_PATH>"
   ```

   Replace `<VAULT_PATH>` with the value of `$VAULT_PATH`; keep the quotes. A `~` path is also accepted. This is the only value required for a first install; the plugin schema fills the other defaults. A `config` block replaces the whole config object for this row, so if this profile already sets other `obsidian-mem` fields, keep them in the block as well. The same setting can be changed from the plugin settings page when the sidebar is installed.

3. **Optional safety step: enable dry-run first.**

   Automatic distillation writes notes after turns end. To observe the pipeline first, add this inside the same `config` block and restart DSH:

   ```yaml
       distill:
         dryRun: true
   ```

   While `dryRun` is `true`, automatic distillation writes receipts, not notes. Explicit `mem_write` calls still write. After you are satisfied with the setup, set `dryRun` to `false` or remove the field and restart DSH.

4. **Check the project binding.**

   This repository already contains `.obsidian-mem` at its root, with the stable `projectId` used by this project. Do not replace it, copy it from another project, or edit its `projectId`. The plugin recognizes this binding when a session starts. For a different Git repository, open that repository as the DSH workspace: the first successful write creates its `.obsidian-mem`. For a non-Git directory, ask the agent to call `mem_admin(action="bind", mode="local")` after the user chooses to bind. Reads never create a binding.

5. **Open the vault in Obsidian (optional).**

   In Obsidian choose **Open folder as vault** and select `$VAULT_PATH`. The project directory and its Markdown notes appear after the first write.

### Running the Project

1. **Stop any running DSH host.** A fresh process must load the new host rows and client bundles. In the terminal running DSH, press `Ctrl+C`; in DSH Desktop, quit the app.

2. **Start DSH from the repository root.**

   ```sh
   dsh --profile "$PROFILE" --host 127.0.0.1 --port 3080
   ```

   Use `--no-open` if the machine has no browser or you want to open the URL manually. To use another free port, replace `3080`.

3. **Confirm a successful start.** The terminal prints a line beginning with `dsh web:` followed by a URL. Open that URL, or `http://127.0.0.1:3080` when you used this command exactly. The browser opens the DSH Web UI by default. The DSH process stays in the foreground; keep the terminal open while you work.

4. **Open a new session in the `dsh-obsidian-mem` workspace.** The plugin is active in that session. Its English brief and six `mem_*` tools are available to the agent. With `dsh-better-sidebar` installed, the sidebar also shows the Memory panel.

<a id="verify-it-works"></a>

### Verification

1. **Confirm the plugin is mounted in the profile.**

   ```sh
   dsh --profile "$PROFILE" --dump-config | grep -n -A2 -B1 obsidian-mem
   ```

   Expected output includes:

   ```text
   # == dsh-obsidian-mem
   - id: obsidian-mem
     name: dsh-obsidian-mem
   ```

   If the profile row is absent or disabled, see Troubleshooting before starting a session.

2. **Confirm the web endpoint.** The URL printed by the start command loads the DSH Web UI. A failed bind or an unreadable port is covered in Troubleshooting.

3. **Confirm the project brief.** In a new DSH session opened in this repository, send the agent:

   ```text
   Call mem_brief and show its status, charCount, and indexState.
   ```

   Expected: the result is not `unbound`; the text names the project directory `Projects/dsh-obsidian-mem--05025725` (or the resolved directory shown for your binding), and `indexState.status` becomes `ready` after the initial scan. An `unbound` result means the session is not at the repository root or the plugin did not load.

4. **Write and verify the first memory.** Send the agent:

   ```text
   Use mem_write to save a convention titled "Getting Started check" with body "The memory plugin is installed and running."
   ```

   Expected: `mem_write` returns a success result with a vault-relative path. The note appears under `$VAULT_PATH/Projects/dsh-obsidian-mem--05025725/Conventions/`. List the vault:

   ```sh
   find "$VAULT_PATH/Projects" -maxdepth 4 -type f -name '*.md' | sort
   ```

   With `dsh-better-sidebar` installed, the same note is visible in the Memory panel's Overview/Search views.

5. **Run the automated checks.**

   ```sh
   env -u DSH_PROFILE npm test
   ```

   Expected: a summary with zero failures; platform-specific cases may be reported as skipped. This is the full suite; the `env -u` removes an inherited `DSH_PROFILE` that would make three configuration-inheritance tests read the live host profile. The full release gate is `env -u DSH_PROFILE npm run check`; it also builds and verifies the package tarball.

### Troubleshooting

| # | Symptom or error | Likely cause | Fix |
|---:|---|---|---|
| 1 | `node` or `npm` not found, or an unsupported Node version | Node.js is missing or too old for the plugin or DSH | Install Node `>=22.22.2` and a version accepted by your DSH release, open a new terminal, then check `node --version`. |
| 2 | `dsh` not found, or DSH reports an engine/peer incompatibility | The DSH CLI is not on `PATH` or the DSH release is outside the declared range | Install the DSH CLI, then check `dsh --version`. Use a DSH release that satisfies the plugin's `engines.dsh` (`>=0.1.5-rc.2`) and the compatible `dsh-better-sidebar` release. |
| 3 | `dsh plugin` fails with `EACCES`, `EROFS`, or "read-only file system" | The profile under `$DSH_HOME` is not writable from this shell | Run from a normal shell with write access to `$DSH_HOME`, or point both the install and the launch at a writable `DSH_HOME`. |
| 4 | DSH starts, but the session has no `mem_*` tools | The plugin was installed into a different profile, is disabled, or the session predates the install | Check the profile with `dsh --profile "$PROFILE" --dump-config \| grep -n obsidian-mem`; enable the `obsidian-mem` row in Plugins or set `disabled: false` in its profile patch; restart DSH and open a new session. |
| 5 | `EADDRINUSE` or "address already in use" when starting DSH | Another DSH host is using the port | Stop the other host or start with another port, for example `dsh --profile "$PROFILE" --port 3085`. Open the URL printed for that port. |
| 6 | DSH starts, but there is no Memory sidebar tab | `dsh-better-sidebar` is not installed, or its client bundle has not loaded | Install it with `dsh plugin --profile "$PROFILE" add dsh-better-sidebar@0.36.0`, restart DSH, and refresh the page. The tools remain usable without the panel. |
| 7 | `vault-cloud-managed`, a symlink rejection, or a read-only vault error | `vaultPath` points at a cloud-managed, symlinked, or unwritable directory | Move the vault to a local disk, correct `vaultPath`, and restart DSH. |
| 8 | `mem_brief` says `unbound`, or a write is rejected with `no-git-root` / `no-pointer` | The session is not at the repository root, or the directory has no binding | Start the session in the Git repository root and perform the first write. For a non-Git directory, use `mem_admin(action="bind", mode="local")`. Reads never bind. |
| 9 | The profile rejects a key as unknown or invalid YAML | A typo, wrong indentation, or unsupported config key | Fix the YAML and use keys from the Configuration table. The profile file must remain a YAML list. |
| 10 | Automatic distillation writes no notes after turns | `distill.dryRun` is still `true` | Set `dryRun` to `false` or remove it from the config block and restart DSH. Explicit `mem_write` calls still work while dry-run is on. |
| 11 | `npm test` reports configuration-inheritance failures while running inside DSH | The shell inherited `DSH_PROFILE` (and profile overrides) from the live host | Run `env -u DSH_PROFILE npm test` in a normal shell. The test runner already isolates `DSH_HOME`. |
| 12 | Remote distillation or retrieval fails with a credential/provider error | The environment variable named by `distill.apiKeyEnv` or `retrievalProvider.apiKeyEnv` is missing or empty | Export the variable before starting DSH. Keep the secret out of `cordis.patch.yml`; the config stores only the variable name. |
| 13 | `pnpm` prints unresolved peer-dependency warnings for the linked plugin or the sidebar | A local `link:` install cannot resolve host peers from the checkout; DSH supplies its host packages from its own installation, and the sidebar is optional | If the command exited 0 and the plugin row appears, continue. Install `dsh-better-sidebar` separately for the UI. If DSH reports a real load error or an engine refusal, use a DSH release compatible with the plugin's `engines.dsh` and peer ranges. |
| 14 | `pnpm` prints `Packages awaiting approval: dsh-obsidian-mem ... skills` | pnpm is asking for explicit review of an install-time item for the linked package | In the tested checkout the plugin loads and the bundled skill syncs without approving this item. Review it with `pnpm approve` in `$DSH_HOME/profiles/$PROFILE` if you want to grant it; never approve scripts you have not inspected. The authoritative check remains the plugin row and live `mem_*` tools. |
| 15 | DSH cannot start a session or answer, or automatic distillation stays deferred with no model | The DSH profile has no usable model route | Configure a model/account in DSH and verify a normal session works. The plugin's tools still work manually; automatic distillation needs the host model or an explicit HTTP model route. |

For runtime failures after setup (write conflicts, pending jobs, hot-layer limits), see [Failure recovery](#failure-recovery) below.

---

<a id="配置"></a>

## Configuration

### Edit from the plugin page

The DSH plugin detail page's configuration section edits every field (Basic / Capture and curation / Context budget / Model distillation / Retrieval / Other). Saves go to `$DSH_HOME/profiles/<profile>/cordis.patch.yml` and reload in about 1–2 seconds; the page switch is `enabled`, which is not part of the form.

- A row supplied by the home layer `$DSH_HOME/cordis.patch.yml` overrides the profile row, and the page is read-only in that case.
- Patch layers do **not** deep-merge: an inline `config:` must list the whole object (including `distill`).
- Unknown keys are load errors, not no-ops.

### Key fields

| Field | Default | Meaning |
|---|---|---|
| `vaultPath` | `~/Documents/dsh-memory` | must be on a local disk |
| `initGitOnCreate` | `true` | `git init` only in a vault directory this plugin just created; never commits |
| `injectBrief` / `bindHint` | `true` | brief injection; the one-time unbound-session hint (`bindHint`) |
| `briefBudgetChars` / `recallBudgetChars` | `6000` / `900` | two independent budgets; per-turn recall does not consume the brief |
| `briefConventionMode` | `summary` | `summary` gives an addressable preview; `flat` lists every name (more expensive) |
| `hotCapacityChars` / `hotArchiveRatio` | `9000` / `0.67` | hot-layer storage cap; over-capacity folds `已完成` (completed) items into pointer lines |
| `autoCapture` / `autoCurate` / `autoReview` | `true` | `autoCurate` only controls automatic curation triggers; the panel and CLI keep working |
| `captureIdleMs` | `90000` | consecutive turns within the idle window merge into one distill job |
| `retrievalEngine` | `hybrid` | `lexical` / `sparse` / `hybrid`; with no provider configured, `hybrid` falls back to lexical and records why |
| `retrievalProvider` | `enabled:false`, `egress:loopback` | once `enabled`: `egress` (loopback / remote), `apiStyle` (embed / openai), `endpoint`, `model`, `dimensions`, `timeoutMs`, `rerank` |
| `retrievalProvider.apiKeyEnv` | `""` | the **environment-variable name**, not the secret; read immediately before the request; missing → `provider-credential` with no socket opened |
| `distill.transport` | `host` | `host` uses the host llm (endpoint must be empty); `http` calls an OpenAI-compatible `/chat/completions` directly, so Codex / Antigravity / TUI / CLI can distil too |
| `distill.egress` / `endpoint` / `apiStyle` / `apiKeyEnv` | `loopback` / `""` / `openai-chat` / `""` | same egress rules as retrieval; `http` requires an endpoint, `host` forbids one |
| `distill.maxItems` / `minConfidence` | `12` / `0.75` | over-limit batches are refused whole; below min confidence goes to the Inbox |
| `distill.maxInputChars` / `maxOutputTokens` / `timeoutMs` / `maxRetries` | `24000` / `4000` / `60000` / `3` | failure is terminal and keeps the raw output; retry is explicit |
| `distill.dryRun` | `false` | writes run receipts only, no vault changes; use it first when wiring a remote route |
| `indexBackend` | `auto` | `auto` falls back to scan and reports when FTS5 is unavailable; `sqlite` fails loudly |
| `ignoreGlobs` | `[]` | only `*` / `**` / `?` and path characters; absolute paths, `..`, negation, braces and character classes are refused |

Curation proposals can be approved from the panel (Health → pending review), from the terminal via `dsh-obsidian-mem-review --vault <path> <id>`, or by bounded automatic review. Automatic curation must **never** silently merge, archive, supersede or delete a source note.

---

<a id="隐私边界"></a>

## Privacy and security boundaries

- **Persist before send**: a whitelisted projection (real user messages, final assistant reply, tool names + success/failure, bounded file paths) is written under `$DSH_HOME/data/obsidian-mem/pending/` with 0700/0600 before any model call; raw session transcripts never enter the vault.
- **Never sent**: plugin injections, reasoning blocks, raw tool output, tool arguments, subagent transcripts, credential files, environment variables.
- **Credential scrub**: a deterministic scan **skips the whole message** when it looks like a credential and records it; it is not exhaustive, so unrecognised secrets may still reach the model.
- **Destination**: only the configured model route or the session's last recorded route; without a route the job is deferred, never defaulted; no telemetry.
- **Egress**: `egress: loopback` accepts the literal `127.0.0.1` / `::1` only; `remote` is an explicit decision recorded on the search diagnostic. Endpoints reject embedded credentials, query strings and fragments; redirects are never followed; non-2xx responses report the status only and never echo the upstream body; secrets are removed from errors/diagnostics/logs via `redactSecret`.
- **Panel**: read-only baseline; only the five preview → confirm actions can write; loopback / same-origin fences (including the `dsh-app://` proxy).

---

<a id="honest-limits"></a>

## Honest limits

These are design boundaries, written down so you can judge the tool before enabling writes:

- The index is only a cache; the vault is the source of truth. The index can be deleted and rebuilt, but the pending queue under the data root must not be thrown away casually.
- The vault must be on a local disk: iCloud / CloudStorage are refused (dataless placeholder reads are unsafe, and sync clients can misread placeholders as deletion); unknown providers pause and report. Only the two documented macOS roots are claimed.
- Obsidian's `.obsidian/types.json` property registry **cannot be read offline**: preflight sees only types present in note bytes, reads at most the first 64 KiB, and reports the bound.
- Dates never come from mtime / ctime / birthtime; the index uses mtime+size only as a staleness hint.
- Hard links and bind mounts are invisible, and a TOCTOU window exists between `lstat` and `open`; the transaction narrows it with exclusive creation, hash verification before replacement, snapshots before modification and stopping on conflict. The threat model is single-user local, not a multi-tenant sandbox.
- Semantic retrieval is bounded by candidate recall: cross-lingual and deictic gold notes are not guaranteed to be in the lexical union; `sparse` cannot find synonyms the index never matched; the 900-code-point injection path has not been measured in real sessions. Hybrid live trigger rate, near-miss frequency, and the weak-tier threshold's applicability to other models are unverified.
- A receipt is an observation that something was delivered, not proof the model paid attention; panel writes are preview-confirmed, not two-phase-committed (replay works within 60 seconds); the cross-process lock is the least-tested part of the repository.
- The authoritative list of unverified items is `CHANGELOG.md` (1.0.0's *Known limitations and remaining risks* plus every Unreleased entry). This README neither repeats nor exhausts them.

---

## Failure recovery

| Symptom | First look / action |
|---|---|
| `vault-cloud-managed` | the vault is on a cloud path; move it to local disk |
| A file got offloaded | updates for that file pause and are never written as empty; retry after it returns to local |
| Property-type conflict on bootstrap | the plugin never rewrites note frontmatter; fix the property or choose another directory |
| Write / generated-block hash conflict | current bytes are kept and automatic writes stop; reconcile by hand |
| Search not-ready | `mem_admin` index status / rebuild; the vault is untouched |
| Job failed | `mem_admin` jobs + retry; `too-many-items` is terminal but keeps the raw output; retrying after raising `maxItems` does not call the model again |
| Job deferred | no route / no binding / validation refusal; retried in each idle window |
| After a crash | unfinished transactions recover on startup; a corrupt lock file can be deleted individually; a dead holder is reclaimed by pid |
| hot-over-capacity | `mem_admin` hot status → hot compact; still full → raise `hotCapacityChars` |
| The repository refuses writes | remote mismatch / projectId conflict / sibling worktree: `mem_admin` bind show / retain / fork; the plugin never edits the pointer automatically |
| A plain directory stays read-only | `mem_admin` bind local |
| Memory silently absent | unbound reads never build memory; check `mem_admin` projects. Reads never bind; the first write does |
| A curation proposal stays pending | by design; `dsh-obsidian-mem-review --vault <path> <id>` or the panel's Health → pending review |
| The brief looks stale | client cache; the next complete scan rebuilds it |

---

## Development and releases

```sh
npm ci                  # install exactly the lockfile
npm test                # throwaway DSH_HOME + node --test test/*.test.js
npm run check           # lint → format:check → types → prepack (suite + pack contract) → pack:check (real tarball)
npm run prepack         # read-only: suite + package contract, never builds, never launches Obsidian
```

- `npm run types` is a **per-file ratchet**: only files listed in `tsconfig.json` and marked `// @ts-check` are checked, and `test/repo-hygiene.test.js` keeps the two lists equal.
- Architecture rules live in `test/architecture.test.js`: real import graph, L0–L12 layers, downward-only, no cycles, no same-layer imports, and line budgets (measured + 30, rounded up to 50).
- Releases are not `npm publish`: a release is a git tag plus a GitHub Release. `release.yml` runs `npm run check`, asks the remote whether this version already has a tag, and if not bootstraps: tags the commit, publishes the Release with `dsh-obsidian-mem-<version>.tgz`. If the tag exists, a lib/ change without a real Unreleased entry is refused, the patch is bumped and the CHANGELOG section is moved. Since 1.0.0, the six tool names/parameters, the vault protocol and the config keys are SemVer compatibility promises.
- The README pair (`README.md` and `README.zh.md`) changes in the same commit; both files are English, and `git hash-object README.md README.zh.md` is written back into `README.i18n.yaml`.

---

## License

MIT. The D3 modules bundled into the graph worker (`d3-force` / `d3-quadtree` / `d3-dispatch` / `d3-timer`) are ISC; their notices are collected in `lib/graph-worker.LICENSE`. The force-layout constants are ported from Obsidian 1.14.4's D3 fallback; provenance and measurements are in `docs/obsidian-graph-source.md`.

## Further documentation

- [`docs/guide/`](docs/guide/README.md): the one-hour project guide (concepts, architecture, sessions, storage, reliability, troubleshooting, Codex)
- [`antigravity/README.md`](antigravity/README.md): Antigravity adapter overview, DSH config inheritance, and installation (`node antigravity/prepare.mjs --install`)
- [`docs/p0-compatibility.md`](docs/p0-compatibility.md): measured host facts (sessions, events, `ctx.llm`, injection timing)
- [`CHANGELOG.md`](CHANGELOG.md): capabilities and unverified items for every version
- [`docs/dogfood-results.md`](docs/dogfood-results.md) and [`docs/smoke-results.md`](docs/smoke-results.md): end-to-end run records
