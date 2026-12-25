# User Habit Learning Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the plugin automatically discover candidate habits from committed evidence across turns, automatically retire them from injection and archive them when they no longer appear over time, while preserving habits the user described themselves, and **without** injecting automatically derived results directly as user preferences.

**Architecture:** Three new modules carry the work in layers: `habit-signals` (L0, pure functions, extracting closed-vocabulary signals from committed events), `habit-state` (L1, private JSON state + idempotent decay + state transitions), `habit-learning` (L3, counters and thresholds, calling the existing `applyCandidate` on promotion). The note-writing path fully reuses the existing transaction/receipt/jail; this feature adds no new write primitive, no new tool and no new frontmatter property.

**Tech Stack:** Node `>=22.22.2`, ES modules, `node:` built-in modules, `node:test`, the existing Standard Schema; **no new runtime dependencies** (still `@deepseek-ai/schemastery` and `yaml`).

**Spec:** [Automatic extraction, quarantine and decay of user habits](../specs/2026-10-11-user-habit-learning-design.md)

**Prior art:** [`research/habit-learning-prior-art.md`](../../../research/habit-learning-prior-art.md)

**Status:** 2026-10-11 draft **v2 (Task 0 completed; the plan was revised according to its conclusions)**.
**No tasks executed yet; the Expected statements and code snippets in this document are implementation requirements, not a record of passing tests.**
Review the design and calibration results before execution; the existence of this file does not start implementation automatically.

**Task 0 is complete, and its conclusion is negative:** [`docs/habit-learning-results.md`](../../habit-learning-results.md).
It disproved v1's `toolchain:`/`ecosystem:`/`workflow:` signal families (**99.0% of tool selections were not requested by the user**),
and changed the signal to **cross-session recurrence of the user's own words**. This plan was rewritten to match, with Task 1/3 redone and a new Task 8 (deferred decay).

---

## Global Constraints

1. Keep `engines.node` at `>=22.22.2`; no new runtime dependencies.
2. ES modules, `node:` prefix, two spaces, single quotes, no semicolons; write JSDoc for exported functions.
3. The six tool names and the `lib/tools.js` re-export surface stay unchanged; **do not add a `mem_*` tool**.
4. **The §6.4 frontmatter closed vocabulary stays unchanged**: use only `status` (`provisional`/`active`/`archived`), `assertion` (`observed`/`stated`) and `confidence`. **Do not add property names** (Obsidian registers property types vault-wide).
5. **Never delete notes**: only state transitions.
6. `_meta/user.md` is **never written**.
7. All private state lives under the data root derived from `resolveDataRoot()`; tests use only a temporary vault / temporary home / temporary `DSH_HOME`, and **never point at a real vault** (`~/Documents/dsh-memory`, `~/.dsh/data/obsidian-mem/`).
8. Signals store **only closed-vocabulary enum values**: no command text, absolute paths, tool output bodies or credentials.
9. Register new modules in `test/architecture.test.js` layers and budgets, and modules with `// @ts-check` in `tsconfig.json`.
10. Do not modify real DSH/Codex config; do not install Git hooks; `prepack` only verifies; commits contain no `Co-Authored-By`.
11. Host events and injection timing follow `docs/p0-compatibility.md`.

---

## Execution conventions

Working directory `/Users/yukisala/subject/dsh-obsidian-mem`. At check time HEAD is `b3c20d1` (0.1.13) and the worktree is clean; re-verify before implementation.

- Read the spec, `AGENTS.md` and `docs/p0-compatibility.md` first, then inspect the current source; this plan does not replace the current source.
- This repository's `npm test` **does not accept additional test arguments**, and manages a temporary `DSH_HOME`. All red/green commands use `npm test`; **do not** run bare `node --test` in the real home.
- Each task ends with behavior tests that can run independently; red first, then green, and record both.
- Before each commit, stage only this task's files and run `npm run check:fast`, `npm run check` and `git diff --check`.
- `docs/` and `research/` are ignored by `.gitignore`; only docs actually added or updated by this task need `git add -f <exact path>`; **do not** force-add the whole directory.
- Do not push automatically and do not publish.

---

## Files and responsibilities

| Create/modify | Files | Single responsibility and constraints |
| --- | --- | --- |
| Create | `lib/habit-signals.js` | **L0 / 200 lines**; pure functions. Matches **user message text** against the closed vocabulary and produces labels. **Does not parse tool arguments or read tool output**. No repository import, no `node:` import (it is a leaf like `failure-streak` and `note-style`) |
| Create | `lib/habit-state.js` | **L1 / 300 lines**; private JSON state IO, **idempotent decay**, state-transition decisions. Pure logic + one atomic write; **does not read the vault** |
| Create | `lib/habit-learning.js` | **L3 / 300 lines**; **session-level** counters, thresholds, promotion to candidates; calls the existing `applyCandidate` path |
| Modify | `lib/capture.js` | Attach a hook to the existing `turn/end(completed)` handling; **do not change the existing whitelist projection** |
| Modify | `lib/hooks.js` | Run decay once at session start (same pattern as the existing lint notice) |
| Modify | `lib/brief.js` | `provisional` habits **do not enter** injection (change the set used by `isStaleEntry`) |
| Modify | `lib/config.js` | `habitLearning` config block + range validation |
| Modify | `lib/debug.js`, `lib/diagnostic-codec.js` | Closed diagnostic counters; **do not record signal text, paths or commands** |
| Modify | `test/architecture.test.js`, `tsconfig.json` | Register the three new modules |
| Create | `test/habit-signals.test.js`, `test/habit-state.test.js`, `test/habit-learning.test.js` | Unit and boundary |
| Create | `test/habit-noise.test.js` | False-promotion rate under **noise-write pressure** (acceptance item 6) |
| Create | `test/habit-attribution.test.js` | **Attribution regression**: assert that signals come only from `source.kind === 'user'` and that tool calls cannot produce candidates (acceptance item 8, the v1 regression test) |
| Modify | `test/brief.test.js`, `test/config.test.js`, `test/capture.test.js`, `test/hooks.test.js` | Quarantine, config, hook regressions |
| Modify | `README.md`, `README.zh.md`, `README.i18n.yaml`, `skills/obsidian-mem/SKILL.md`, `codex/marketplace/plugins/dsh-obsidian-mem/skills/obsidian-mem/SKILL.md`, `CHANGELOG.md` | Bilingual/both-skills synchronization; update blob hashes on both sides |
| Created after run | `docs/habit-learning-results.md` | Record only real commands and results, including unverified items |

**The three new modules must register layers, budgets, JSDoc, `// @ts-check` and tsconfig when they first appear**, not at the end.

---

## Task 0: Threshold calibration — ✅ **completed, with a negative conclusion**

**Output:** [`docs/habit-learning-results.md`](../../habit-learning-results.md).
**Probe:** `scratch/habit-calibration/*.cjs` (git-ignored, not packaged, read-only logs).

It produced a **disproof**, not a confirmation:

| Original hypothesis | Measured | Result |
|---|---|---|
| Tool-frequency signals can pick candidate habits | `promoteAfter=3` → **149 candidates** (more than the 107 turns), top is `bash→run_code`×72 | ❌ over-generates |
| These signals reflect the user's habits | **99.0% (291/294)** of tool selections were **not requested by the user** | ❌ **measures the agent** |
| A 30-day half-life can be calibrated | corpus spans only 67.9 days (2.26 half-lives), and `observed` habit notes are **0** | ❌ nothing to calibrate |

**The three resulting corrections** (already in design v2):
1. **Remove** the `toolchain:`/`ecosystem:`/`workflow:` signal families.
2. **Switch to** cross-session recurrence of user speech: `>=3 sessions` → 6 candidates, and 3/3 of the existing real habits **hit**.
3. **Defer decay**: the target set is empty; ship the candidate pipeline first.

**Settled number:** `promoteAfter = 3` (**session-level**, not turn-level — the median usable turns per session is only 2).

**Still unsettled:** `halfLifeDays`. It **cannot be calibrated** now; see Task 8.

---

## Task 1: `lib/habit-signals.js` — matching user speech against a vocabulary — ✅ **completed**

**Files:** Create `lib/habit-signals.js`; create `test/habit-signals.test.js`

**Interfaces:**
- `export const BUILTIN_MARKERS = Object.freeze([...])` — a closed table of `{label, pattern}`
- `export function labelsFromUserText(text, extraMarkers = []) -> string[]`

- [ ] **Red**: test assertion — **accepts only user message text as input**. The function signature has **no** events/tools parameter,
      excluding the v1 mistake at the type level. This is the implementation surface for acceptance item 8.
- [ ] **Red**: test assertion — text that matches no vocabulary entry returns `[]`, **no guessing, no fallback**.
      Basis in Task 0: 4 of the 12 handwritten vocabulary entries hit 0 times, showing limited expressiveness;
      `failure-streak.js` does *"an unrecognised body contributes `unknown`, which is a poor query
      and an honest one."*
- [ ] **Red**: test assertion — output contains **only labels** (e.g. `提交`, `superpowers`),
      **no user sentence, no paths, no whitespace** (assert on the output: no whitespace, bounded length, inside the vocabulary).
- [ ] **Red**: test assertion — empty string, `null`, non-string and oversized text do not throw.
- [ ] **Red**: test assertion — `extraMarkers` can append entries; duplicate labels are deduplicated.
- [ ] **Red**: test assertion — regexes in the vocabulary are **literals**, with no catastrophic backtracking triggered by user text
      (run one 100,000-character input once with a wall-clock bound).
- [ ] **Green**: implement. Pure function, no `node:` import, no repository import.
- [ ] Register L0 / 200 lines, `// @ts-check`, tsconfig and the architecture budget.

---

## Task 2: `lib/habit-state.js` — idempotent decay and state transitions — ✅ **completed**

**Files:** Create `lib/habit-state.js`; create `test/habit-state.test.js`

**Interfaces:**
- `export const HALF_LIFE_DAYS = 30`
- `export const DEMOTE_BELOW = 0.5`
- `export const ARCHIVE_BELOW = 0.15`
- `export function decayScore({score, lastReinforcedAt, createdAt, lastDecayedAt, today, halfLifeDays}) -> number`
- `export function nextStatus({score, status, assertion, demoteBelow, archiveBelow}) -> string`
- `export async function readHabitState(dataRoot, vaultHash, projectId)`
- `export async function writeHabitState(...)`

- [ ] **Red (idempotence, the most important regression test in this design)**: `decayScore` uses
      `anchor = max(lastReinforcedAt, createdAt, lastDecayedAt)`, and `0.5 ** (days / halfLife)`.
      Assertion: **calling it N times on the same day gives the same result as calling it once**.
      This corresponds directly to the bug recorded by limbic — anchoring only to `last_retrieved` charges the same real time interval about 5 times,
      taking 0.69 down to 0.036 (**a 10× wrong decay**).
- [ ] **Red**: the anchor is the newest of the three; when only `lastDecayedAt` advances and everything else is unchanged, a second call decays by 0.
- [ ] **Red (fail open)**: missing / unparseable / non-string date → return the original `score` **without throwing**, and record one diagnostic.
      Basis in mem0: *"A bad date never makes a memory silently vanish."*
- [ ] **Red**: `nextStatus` — `score < 0.5` and `active` → `provisional`;
      `provisional` and `score < 0.15` → `archived`;
      **when `assertion === 'stated'`, no score demotes it** (return the original status).
- [ ] **Red**: `archived` is terminal; further decay never turns it into another state.
- [ ] **Red**: `halfLifeDays <= 0` makes decay the identity (limbic's kill-switch semantics) and never divides by zero.
- [ ] **Green**: implement. Private JSON under `resolveDataRoot()`, atomic write (reuse `receipts.js:writeJsonAtomic` or equivalent).
- [ ] Register L1 / 300 lines.

---

## Task 3: `lib/habit-learning.js` — session-level counting and promotion — ✅ **completed**

**Files:** Create `lib/habit-learning.js`; create `test/habit-learning.test.js`

**The counting unit is a session, not a turn.** Task 0 measured a median of only **2** usable turns per session;
counting by turn would charge repeated expressions within the same session repeatedly.

- [ ] **Red**: repeated occurrences of the same label in one session count once; promotion requires crossing `promoteAfter` (default 3) **independent sessions**.
- [ ] **Red**: promotion uses the existing `applyCandidate`, producing a note with
      `assertion: 'observed'`, `status: 'provisional'`, `tags` containing `user-habit`, and a title starting with `习惯：`.
- [ ] **Red**: **promotion adds no frontmatter properties** — assert that the set of written note property names is a subset of `OWNED_FIELDS`.
- [ ] **Red**: re-observing an already promoted label → `score` resets to 1.0, `lastReinforcedAt` updates,
      **and no second note is created** (reuse `noteId`).
      **Note: do not automatically go `provisional` → `active`.** Promotion to `active` requires human confirmation
      (design §3.1: the point of quarantine is that when the decision is undecided it does not affect answers). Re-observation only refreshes the decay clock.
- [ ] **Red (attribution, acceptance item 8)**: construct a turn with only `tool/call` events and **no user message**;
      assert that it **produces no candidate and writes no state**. This is the regression test for the v1 mistake.
- [ ] **Red**: when `habitLearning.enabled === false`, no candidate is produced and no state is written.
- [ ] **Red**: user messages that hit credentials (`containsCredential`) do not participate in matching.
- [ ] **Red**: child sessions (where `isRootSession` is false) are not counted.
- [ ] **Red**: state **does not persist the user's original sentence** — assert that the JSON contains only labels and counts, no message text.
- [ ] **Green**: implement. **The write path adds no primitive**; everything goes through the existing `applyCandidate` → `createMemoryWithId`.
- [ ] Register L3 / 300 lines.

---

## Task 4: Quarantine — `provisional` does not enter injection — ✅ **completed**

**Files:** Modify `lib/brief.js`; modify `test/brief.test.js`

- [ ] **Red**: `buildBrief()` for a `status: 'provisional'` `习惯：…` convention
      outputs it in **no section** (assert both `conventions` and `preferences`).
- [ ] **Red**: the same entry changed to `status: 'active'` **must** appear in `conventions` (proving the previous assertion was not a false green from "nothing was output at all").
- [ ] **Red**: `provisional` is **not added** to `SUPERSEDED_STATUSES`/`HISTORY_STATUSES`
      (it is still current memory, just not injected) — assert that `mem_search` still finds it.
- [ ] **Green**: implement. Add `provisional` to the `isStaleEntry` check, and **do not change** `note-health.js`'s
      `HISTORY_STATUSES` (that would also exclude it from default search, contradicting "auditable").
- [ ] Update the `lib/brief.js` module comment to explain why the quarantine set and the history set are different sets.

---

## Task 5: Wiring (`capture.js` / `hooks.js` / `config.js`) — ✅ **completed**

**Files:** Modify `lib/capture.js`, `lib/hooks.js`, `lib/config.js`; modify the corresponding tests

- [ ] **Red**: `config.test.js` — defaults and range validation for the five `habitLearning` keys;
      unknown keys are still rejected (the existing `rejectUnknownKeys`).
- [ ] **Red**: `hooks.test.js` — decay runs **exactly once** at session start; a failure does not block binding or the brief.
- [ ] **Red**: `capture.test.js` — **the existing whitelist projection is byte-for-byte unchanged** (this feature adds nothing to `safeInput`).
- [ ] **Green**: wire it. The capture path is **synchronously short** (`session/event` is a fire-and-forget notification),
      with heavy work in a tracked promise; decay runs at session start and introduces no resident timer (following the existing §11 constraint).
- [ ] Diagnostics: add a closed code and **do not record signal text**.

---

## Task 6: Noise-write pressure acceptance — ✅ **completed, with 67% false promotion**

**Output:** `test/habit-noise.test.js` (4 cases) + [`docs/habit-learning-results.md`](../../habit-learning-results.md) §10.

TraceRetain's conclusion was that contamination is invisible on clean data, so this was a dedicated noise acceptance. **Its numbers are unfavorable and changed the conclusion:**

| Corpus | Sessions | Result |
|---|---|---|
| 6 real preferences × 5 sessions | 30 | **6/6 promoted** (100% recall) |
| 18 incidental mentions × 1 session | 18 | **4/6 labels promoted = 67%** |

**This is not a bug; it is the mechanism's definition showing itself:** the counter measures phrase recurrence, and preferences are only a subset of that.
Two independent sessions each mentioning the same word once look exactly the same as one preference stated three times.
Task 0's calibration could not see this (it counted word occurrences and never distinguished preferences from mentions).

**Acceptance is therefore not "zero false promotion" but three things:**

1. **Recall holds** — with 75% noise, 6/6 real preferences are still promoted (the threshold cannot be so high that nothing is learned).
2. **The false-promotion rate is measured and bounded** — measured 67%, bound 75%, pinned in test constants.
3. **The safety property holds** — **both corpora are asserted identically**: every promoted candidate is in quarantine
   (`status: provisional` + `assertion: observed`), so the cost of a mistake is one extra review-queue row,
   not one extra wrong rule in the brief.

A fourth case: a higher threshold promotes **strictly fewer** candidates on the same corpus, turning this knob's actual effect into a measurement rather than a belief.

**Decision: `promoteAfter` stays 3**; recall takes priority, and quarantine carries the precision.
The improvement direction (instruction-shape filtering) is **not implemented** — it is an uncalibrated heuristic and is not added without data.

**Files:** Create `test/habit-noise.test.js`

TraceRetain (arXiv 2606.29178) shows that contamination is invisible on clean data and appears only under controlled noise.
**Passing on tidy input is not evidence of anything.**

- [ ] Build a fixture: `k` real habit signals + `m` one-off distractor signals (ratio following the paper's 75% distractors).
- [ ] Assert that the false-promotion rate (share of distractor signals promoted to candidates) **has an upper bound**, and record that bound **as a number** in
      `docs/habit-learning-results.md`.
- [ ] Assert that real signals are **still promoted** under the same noise (preventing the false green of "raise the threshold until nothing promotes").
- [ ] Run a `promoteAfter` sensitivity check: at least values 2, 3 and 5, recording each one's false-promotion and missed-promotion rates.

---

## Task 7: Documentation and gates — ✅ **completed**

- [ ] `README.md` + `README.zh.md` in sync (change together in one commit), then
      `git hash-object README.md README.zh.md` and write both values back to `README.i18n.yaml`.
      New link targets on the Chinese side need explicit `<a id="english-slug">` anchors.
- [ ] Both portable skills in sync: `skills/obsidian-mem/SKILL.md` and
      `codex/marketplace/plugins/dsh-obsidian-mem/skills/obsidian-mem/SKILL.md`.
- [ ] `CHANGELOG.md` Unreleased section: state the measured vs unverified boundary clearly,
      and explicitly write **"skill-usage preference is out of scope, because measured 12/8,847 ≈ 0.14%"**.
- [ ] Run `npm run check` and `git diff --check`; use `git add -f <exact path>` for new docs under `docs/`.
- [ ] `docs/habit-learning-results.md` records only real commands and output, including unverified items.

---

## Task 8: **Deferred** decay acceptance (direct consequence of Task 0)

**Task 0 §6 measured: decay currently has nothing to act on.** In the vault there are 9 notes whose titles start with `习惯：`
(6 `stated`, 3 without an assertion), and **0 `observed` habit notes**;
design §3.4 makes `stated` immune to decay. And all logs span only **67.9 days = 2.26 half-lives**;
`archive_below = 0.15` needs 82 days, which is **unreachable**.

- [ ] **Implementation order: ship Tasks 1–7 first (signals + counting + quarantine + wiring). Decay comes after.**
      Do not build an idle decayer first — that code would have no test object and could not be accepted.
- [ ] Task 2 (`habit-state.js`) is **still required**, but with **unit tests only** (synthetic input).
      It can be ready before the candidate pipeline produces real `observed` notes.
- [ ] **Use 30 for `halfLifeDays` for now and mark it "uncalibrated" in code and docs**; do not claim it is verified.
- [ ] **Decay acceptance is deferred until** the candidate pipeline has produced at least some real `observed` habit notes
      and their `firstSeen` is at least one half-life old. At that point rerun a Task-0-shaped probe
      and calibrate `halfLifeDays` and `demoteBelow` from the age distribution of real notes.
- [ ] Append a section to `docs/habit-learning-results.md` recording whether the trigger conditions for this deferred acceptance have been met.

**Expected:** a clear "decay not yet accepted" record, not a false green that looks like a pass.

---

## Known unverified points (must be resolved or explicitly recorded before implementation)

1. ~~`promoteAfter` has no basis in this repository~~ → **Task 0 calibrated it: 3 (session-level)**, see Task 0.
2. **`halfLifeDays = 30` is still an external source and cannot currently be calibrated** (the target set is empty, and the corpus spans only 2.26 half-lives).
   **This is the largest unverified point in the plan now**, see Task 8.
3. ~~The sequential window of the `workflow:` signal~~ → **Task 0 disproved and removed that signal family**; the question disappears.
4. **The vocabulary is necessarily incomplete.** 4 of Task 0's 12 handwritten entries hit 0 times.
   "If the user rephrases it, it cannot be learned" is a **structural cap on recall that tuning cannot fix**; `markers` is a config option.
5. **Cross-project promotion** (→ `Methods/`) is **not done** in this plan; it is left to the existing explicit `promote`.
6. **"User corrects the agent" as a decay signal**: in the research **no system has published quantitative results**, so this plan **does not use it**.
7. **The sample is small**: 40 root sessions, 178 user messages, 6 projects, 67.9 days, and **77% of turns come from a single project**.
   `promoteAfter = 3` should be recalibrated after more data accumulates.
