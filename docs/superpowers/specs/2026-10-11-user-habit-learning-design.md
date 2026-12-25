# Automatic extraction, quarantine and decay of user habits — design

**Date:** 2026-10-11

**Status:** design draft v2 (**corrected against Task 0 calibration**). **Not yet implemented; there is no pass record.**
The interfaces and thresholds in this document are implementation requirements, not acceptance evidence.

**⚠️ v2 key correction:** the initial draft's §4.1 `toolchain:`/`ecosystem:`/`workflow:` signal family **was falsified by measurement and removed**.
Task 0 replay over real logs found: **99.0% of tool choices were not requested by the user** (291/294); counting tool calls measures **the agent's default behaviour**, not user habits. See
[`docs/habit-learning-results.md`](../../habit-learning-results.md) §5.

**Research basis:** [`research/habit-learning-prior-art.md`](../../../research/habit-learning-prior-art.md)
(a source-level comparison of 13 systems: Mem0 / LangMem / Zep / Letta / limbic / ECC / ExpeL / CAPTURE and others).

**Calibration basis:** [`docs/habit-learning-results.md`](../../habit-learning-results.md)
(read-only replay of 137 local session logs, 40 root sessions, 107 usable turns and 178 real user messages).

**Scope confirmation:** the user asked for three things — (1) habits can be **automatically** extracted; (2) habits that no longer appear for a long time can be **automatically removed**;
(3) users can still describe and add them themselves. This design does only these three things; it does not change the six tool names, does not change the frontmatter closed vocabulary, and adds no runtime dependency.

**Baseline:** HEAD at check time was `b3c20d1` (0.1.13). Re-check HEAD and the worktree before implementation.

---

## 1. Problem and current state

### 1.1 Current state (source check)

| Capability | Current state | Location |
|---|---|---|
| Users' **stated** habits are automatically stored | ✅ already | `lib/distill.js`'s `习惯：` prefix + `habit-not-stated` rejection + `user-habit` tag |
| Habits the user **writes themselves** | ✅ already, read-only | `_meta/user.md`; `lib/vault.js:userTemplate()` builds the template; the plugin never rewrites it |
| Habits the model **observes** | ⚠️ only the **manual** path "ask the agent to `mem_write` itself" | `skills/obsidian-mem/SKILL.md` §3.1 |
| Habit **decay / removal** | ❌ **entirely absent** | —— |

The `SKILL.md` text: *"The automatic pipeline cannot take this step, because one completed turn cannot show a
pattern; that is why it is yours and why the user should be the one to confirm it."*

**That sentence is right, but it pushes the problem onto people.** What the user wants is exactly for the plugin to discover this "cross-turn pattern".

### 1.2 Why we cannot simply "let the model write habits"

This is the most important point from this research and must appear at the very front of the design.

- **Manufactured Confidence** ([arXiv 2606.29279](https://arxiv.org/abs/2606.29279)) measured: LLM merging rewrites a
  vague statement into a confident assertion; mem0 and LangMem both reached **100% (5/5 phrasings)**, while the verbatim-storage control was **0%**.
  Downstream agents rely on **the confidence of the wording, not the source**: the unauthorised-grant rate for confident wording was **0.81**, and for vague wording **0.00**.
  Paper conclusion: *"The defense must live in the store, not the agent."*
  And **post-hoc labelling proved ineffective**: a passive "unverified" mark is invisible to computation; active distrust instructions push
  false-escalation to 1.00, which is "giving up judgement" rather than "discriminating".
- **When Memory Becomes Authority** ([arXiv 2608.01679](https://arxiv.org/abs/2608.01679)) measured
  7 mergers × 7 backbones: **48 of 49** groups suffered authority collapse; collapsed memory led to a **50.3%** unauthorised-action rate;
  persisting authority labels took it from **16.9% → 0.0%**, with benign success unchanged.
- **This repository has already hit this pitfall**: `docs/habit-extraction-validation.md` records that the real model labelled **project rules**
  as personal habits (2/2 times), and only fixed it after adding a sentence.

→ **Conclusion: the output of automation cannot be a "habit" directly; it can only be a "quarantined candidate".** See §3.

### 1.3 Key measurement: skill signals are almost absent

Across 80 real sessions and **8,847 tool calls**:

| Signal | Count |
|---|---|
| `skill` tool called directly | **1** |
| `skill` called through a nested PTC path | 11 |
| Injected skill catalogue entries | 12 injections, at most **319 entries** in one |

**≈ 0.14%.** The agent can see hundreds of skills and almost never calls the `skill` tool.

→ **This design explicitly does not promise to learn "skill-usage preferences".** The user mentioned "identifying how the user uses skills and frameworks";
among those, **frameworks/toolchains** are observable (`node` 638, `python3` 600, `npx` 283, `npm` 249;
`js` 1709, `md` 440, `mjs` 96), but **skill calls are not**. This boundary must be written into the documentation and must not rely on optimistic assumptions during implementation.

Another measured trap: in user messages' `source.kind`, injected context (`plugin:obsidian-mem` 48,
`agent-instructions` 32, `runtime-context` 24, `skill-catalog` 12) is **more** than real user messages (`user` 40).
Any "user behaviour" statistic **must first filter by `source.kind === 'user'`**.

---

## 2. Design goals and non-goals

### 2.1 Goals

1. **Automatic extraction**: the plugin itself discovers candidate habits from committed evidence across turns and sessions, **without** requiring the model to assert them out of thin air during extraction.
2. **Automatic removal**: a habit that is no longer observed for a long time can automatically drop out of injection and eventually archive; it is **not deleted**.
3. **User-led**: users can still describe and add habits themselves; a user's explicit statement **always** overrides automatic inference.
4. **Auditable**: every promotion, demotion and removal has a deterministic, reproducible reason.

### 2.2 Non-goals

- Does not learn "skill preferences" (§1.3 measurements do not support it).
- Does not automatically write `_meta/user.md` (the existing hard boundary in §6.2, unchanged).
- Does not add frontmatter attribute names (§6.4 closed vocabulary; Obsidian registers property types vault-wide).
- Does not add a seventh `mem_*` tool.
- Does not introduce embedding, a vector store or a new runtime dependency.
- Does not call an LLM for **decay** decisions (ExpeL shows pruning can be fully deterministic).

---

## 3. Core mechanism: quarantined candidates + deterministic counting + idempotent decay

The three mechanisms each solve one problem and do not replace one another.

### 3.1 Quarantine: does automatic extraction pollute?

Borrowed from CAPTURE ([arXiv 2609.02265](https://arxiv.org/abs/2609.02265) §3.3), original text:

> *"A quarantined node is written into the ledger and decays like anything else, but it is
> **flagged non-retrievable**, so the selector cannot see it and it cannot influence a response."*
> *"…so it never influences a response while the decision is pending."*

Mapped to this repository:

- An automatically derived candidate habit is written to `Conventions/习惯：<…>.md` with `assertion: observed`,
  **`status: provisional`**, and the `user-habit` tag.
- **A `provisional` habit does not enter the brief's "user habits" section.**
  Basis: `lib/brief.js:isStaleEntry()` already decides by `status` whether a conventions-directory entry is injected;
  this design adds `provisional` to the **do not inject** set (but **not** to `SUPERSEDED_STATUSES`,
  because it is pending, not historical).
- During quarantine it **can be found by `mem_search`** (auditable, manually promotable), but **does not** enter context as a behavioural instruction.

**This is the key difference from "writing habits directly", and the only shape that satisfies both "automation" and "anti-pollution".**

### 3.2 Deterministic counting: how is a pattern counted?

**No LLM is used to decide "is this a habit".** Use reproducible counting:

- Each time a **real user turn** (`source.kind === 'user'`) ends, extract **signals** (§4) from the turn's committed tool events
  and compare them with existing candidates.
- When the same candidate is observed in an Nth **independent turn** (**N defaults to 3**), it is promoted from `provisional` to `active`.
- **It must span turns; the same turn must not count repeatedly** — running `npm test` 50 times in one turn counts once.
  This directly matches the user's own words, "one completed turn cannot show a pattern".
- **Counts and thresholds live in code**, not in the prompt (ExpeL's counter is likewise never shown to the LLM).

Basis for threshold 3: ExpeL's `+2 add / +1 agree` means a rule needs independent corroboration to survive;
CAPTURE requires "repeated high-confidence evidence rather than a single assertion",
and says outright *"which is what stops one sentence from redefining a user"*.

### 3.3 Idempotent decay: how is automatic removal done?

**The shape is borrowed directly from limbic `trust.py:apply_decay`, including the bug it records.**

```
anchor      = max(last_reinforced_at, created_at, last_decayed_at)   // 三者最新
days_since  = (today - anchor) 的天数
new_score   = score * 0.5 ** (days_since / half_life_days)
```

The four details that must be copied, each with a measured reason:

1. **The anchor is the newest of the three.** limbic's docstring records the consequence of anchoring only to `last_retrieved`:
   *"the same 27 days of real time were charged ~5 times, driving a healthy 0.69 to 0.036
   (**10x the correct decay**)"* — because decay runs every turn. **`last_decayed_at` is the source of idempotence.**
2. **`half_life_days = 30`.** limbic defaults to 30; the Microsoft "Human-Inspired Memory Architecture" it cites
   gives *"decay half-life ~29 days optimal for production"*. Use 30; do not invent a value.
3. **Decay is a ranking/state signal, not a filter.** mem0's `decay` is explicitly "a soft ranking bias, **never a filter**",
   with the multiplier clamped to `[0.3, 1.5]`. **In this design the score only decides "whether to drop out of injection" and never directly deletes any note.**
4. **Bad data fails open.** mem0: *"A bad date never makes a memory silently vanish."*
   A missing or unparseable date → no decay this time, record one diagnostic.

**State transitions (deterministic, no LLM):**

| Condition | Action |
|---|---|
| `score < demote_below` (default **0.5**, about one half-life without reinforcement) | `active` → `provisional` (**drops out of injection**, still searchable) |
| `provisional` and `score < archive_below` (default **0.15**) | `provisional` → `archived` (**archived, not deleted**) |
| Re-observed at any time | `score` resets to 1.0, `last_reinforced_at` = today; `provisional` → `active` |
| User explicitly states it | `assertion: stated`, **not subject to decay** (see below) |

`archive_below = 0.15` comes from CAPTURE's floor `phi = 0.15` (its quarantine rate 0.135/day, falling to about 0.15 over 14 days).

**Why "archive" rather than delete**: this repository's existing rule is "supersede rather than overwrite, **do not delete old notes**"
(`docs/superpowers/specs/2026-09-23-…-design.md` §6.3);
Graphiti uses a bi-temporal timeline and never deletes; MeClear explicitly opposes permanent overwriting
(*"permanent database overwrites prone to catastrophic cross-task performance regression"*);
ForgetForge also archives into Cold. `archived` is already in the §6.4 state vocabulary, so **no new attribute is needed**.

### 3.4 User-stated habits do not decay

`assertion: stated` (the user's own words) **never demotes automatically**. Reasons:
(a) an explicit user statement is the highest authority; this repository's existing rule places it below `_meta/user.md` and above everything else;
(b) our evidence is "the user said so", and "the user does not mention it often later" is **not** counter-evidence;
(c) the user wants "automatically removing habits whose **recorded actions** become rarer", which is exactly the semantics of `observed`.

When a user wants to remove a stated habit, use the existing `supersede` path (the user says "not like that any more").
**This is not a new capability in this design; it already exists.**

---

## 4. Signals: extracted only from committed evidence

### 4.0 Falsified signal family (v1's §4.1, removed)

v1 proposed extracting three signal families from tool calls: `toolchain:<name>` (bash first token),
`ecosystem:<ext>` (file extension), `workflow:<a>→<b>` (adjacent tool sequence).

**Task 0 falsified them on real logs.** See [`docs/habit-learning-results.md`](../../habit-learning-results.md):

| Test | Result |
|---|---|
| `promoteAfter=3` candidates produced | **149** (more than the 107 usable turns) — over-generation |
| Top candidates | `workflow:bash→run_code`×72, `run_code→bash`×70, `toolchain:ls`×39 — mechanical signals |
| Signals appearing in ≥50% of sessions | 12 — the shape of this plugin's toolchain, not any user's habit |
| Signals appearing in only one project | **205/341 (60%)** — project properties |
| **Share of tool choices not requested by the user** | **99.0% (291/294)** |

The last row is decisive. Method: for each turn, check whether every tool the agent ran was named in **that turn's user message**.

| Tool | Named by user | Chosen by agent |
|---|---|---|
| grep | 0 | 78 |
| git | 0 | 63 |
| python3 | 0 | 27 |
| curl | 0 | 21 |
| **Total** | **3** | **291** |

**Counting tool calls measures the agent's default behaviour.** It is constant across all users and says nothing about "who this user is".
Implemented as v1, it would produce a memory vault full of tautologies like "习惯：use bash and run_code" —
and it **looks successful** on clean data (149 candidates "produced").

**The alternative explanation "it was not used because it is not installed" is ruled out:** `rg` is installed (15.1.0) yet grep:rg = 2012:2;
`pnpm` is installed (11.22.0) yet npm:pnpm = 303:4. So those really were choices —
**just choices made by the agent.**

### 4.1 Adopted signal: the user's own words (cross-session recurrence)

The only signal that belongs to the user is a **persistent instruction the user said out loud**.
Task 0 scanned 178 real user messages with a 12-item "persistent instruction" vocabulary:

| Instruction | Sessions | Projects |
|---|---|---|
| 提交（及时提交） | 18 | 3 |
| 规格与计划 | 10 | 3 |
| superpowers | 9 | 2 |
| 解释原因 | 5 | 4 |
| 中文回答 | 3 | 2 |
| 简洁 | 3 | 1 |

**6 recurred in ≥3 sessions; 5 span ≥2 projects.**

**External-validity cross-check:** the vault's `Methods/` contains 3 real cross-project habits (confirmed by the user),
and **3/3 fall inside this signal set**:

| Existing Methods habit | Corresponding signal |
|---|---|
| 习惯：重大改动必须提交，小改动勤提交 | 提交（18 会话） |
| 习惯：产出文档按 superpowers 形态与规格书写 | superpowers / 规格与计划（9 / 10） |
| 习惯：任务工作流优先参考 superpowers | superpowers（9） |

**It does not duplicate the existing `习惯：` stated path:** the existing one requires the model to notice and output within a **single turn**;
this path discovers **cross-session recurrence that a single turn cannot show** — exactly the gap `SKILL.md` describes.

**Comparison with tool signals:**

| | Tool-frequency signal (removed) | User-utterance signal (adopted) |
|---|---|---|
| `promoteAfter=3` candidates | 149 | **6** |
| Top candidate | `bash→run_code` (72 turns) | 提交（18 会话） |
| Attribution | agent (99% not user-requested) | **user (verbatim)** |
| Evidence citable | no | **yes (the user's exact words)** |

**Signal carrier:** the user message text itself (`capture.js` already projects it and it has passed `containsCredential`).
This design **adds no read of tool arguments or output.**

### 4.2 Required filters

1. **`source.kind === 'user'`**: only real user messages count (§1.3 measurement).
2. **Root sessions**: keep `isRootSession()`; subagents do not count.
3. **Credential scan**: keep `containsCredential()`; any matching message is skipped entirely.
4. **Store only normalised labels**: state stores the **vocabulary entry's slug** (e.g. `提交`, `superpowers`),
   **not the user's original sentence**. The original sentence stays in the session log; a human can look it up when a citation is needed.
   This is consistent with §10.3 "do not write the raw conversation into receipts".

### 4.3 Where it is stored

**`$DSH_HOME/data/obsidian-mem/habits/<vaultHash>/<projectId>.json`**, alongside `pending/` and `curation/`,
through the existing `resolveDataRoot()`. Reason: this is **rebuildable derived state**, not vault content;
only promoted notes go into the vault. This is consistent with "the vault is never the plugin's scratch space".

Count fields: `{label, sessions, firstSeen, lastReinforced, lastDecayed, score, noteId}`.
**The counting unit is "session", not "turn"** — the measured median usable turns per session is only 2 (Task 0 §1);
counting by turn would charge repeated expressions within one session over and over. `noteId` is backfilled on promotion so decay can locate the note whose state changes.

**The vocabulary is closed and must be maintainable as it grows.** It cannot cover every habit expression —
Task 0's hand-written 12-item vocabulary is proof (4 of them hit 0 times). The vocabulary is part of the configuration (§9);
unmatched expressions **produce no signal** instead of being guessed into one. This is the same approach as `failure-streak.js`:
*"an unrecognised body contributes `unknown`, which is a poor query and an honest one."*

---

## 5. Data flow

```
session/event: turn/end(completed)          ← 既有钩子，capture.js 已在此处工作
  → 该回合是否有真实用户消息？               ← 没有则完全跳过
  → 对每条用户消息匹配封闭词表（无原文落盘）  ← 新增，纯函数
  → 更新习惯状态（会话级计数 / 幂等衰减）     ← 新增，纯函数 + 一次原子写
  → 会话数达阈值？ → 写 provisional 笔记     ← 走既有 applyCandidate 路径
  → 用户陈述？   → stated 笔记（既有路径不变）
```

**When decay runs**: no resident timer is introduced (§11 existing constraint: *"v1 does not implement a resident timer"*).
Decay runs once **after the binding resolution at the start of each session**, the same "incidental at session start" pattern as
`mem_admin(action="lint")`'s "hint when more than 7 days since last". The idempotent anchor guarantees the same result whether it runs often or rarely.

**But decay currently has no target** (Task 0 §6): there are 0 `observed` habit notes, and `stated` is immune under §3.4.
The implementation order is therefore **the candidate pipeline first (signals + counting + quarantine), with decay after it** —
not an idle decayer built first.

**At injection time**: `lib/brief.js`'s `preferences` section (`_meta/user.md`, written by the user, unchanged)
and `conventions` section (project conventions directory) already exist. **A `provisional` habit does not enter either section.**
An `active` habit is already in `Conventions/index.md` through the existing `isStaleEntry()` path.

---

## 6. Relationship to existing invariants

| Existing rule | How this design complies |
|---|---|
| §6.4 frontmatter closed vocabulary (17 properties) | **No new property.** Reuse `status` (`provisional`/`active`/`archived`), `assertion` (`observed`/`stated`), `confidence`, `review_after` |
| "Do not delete old notes" | State transitions only; never delete or move |
| `_meta/user.md` read-only | Not touched at all |
| vault is not scratch space | State lives in `$DSH_HOME/data/` |
| Six tool names unchanged | No new tool |
| No `Co-Authored-By` | — |
| Path jail / source-hash verification / project filtering | Promotion uses the existing `applyCandidate` → `createMemoryWithId` and inherits all of it |
| Register new modules' layers and budgets | Listed in §8 |

---

## 7. Acceptance criteria (including "noise must be constructed")

TraceRetain ([arXiv 2606.29178](https://arxiv.org/abs/2606.29178)) proves:
*"pollution does not appear naturally at these horizons"* — on clean data the strategies' differences fall within confidence intervals,
and only appear under a controlled 75% distractor stress (Precision@5 from 20.2% to 12.4%).
**So acceptance for this feature must be done under noise-write pressure; otherwise "it ran" is not evidence of anything.**

1. **Determinism**: run the same input sequence twice; state transitions and result notes are byte-identical.
2. **Idempotence**: run decay N times within the same day; `score` is the same as running once (regression test for limbic's 10× bug).
3. **Quarantine**: a `provisional` habit does not appear in any section of `buildBrief()`.
4. **Non-deletion**: after decaying to `archived`, the file remains at its original path and its body is byte-identical.
5. **stated immunity**: a habit with `assertion: stated` is still `active` after an arbitrarily long time span.
6. **Noise pressure**: with a fixture injecting distractor signals, the false-promotion rate has an upper bound and **has a number**.
7. **Real red / real green**: every behaviour gets a failing test first and then a passing test; both are recorded.
8. **Attribution** (new in Task 0): signal assertions come only from messages with `source.kind === 'user'`;
   no input from tool calls may produce a candidate. This is a regression test for the v1 mistake.

### 7.1 Task 6 result (run 2026-10-11) — **criterion 6 produced an unfavourable number**

After implementation, the noise-pressure acceptance was run; **it changed the conclusion**, so the result is recorded here rather than only in tests.

| Corpus | Sessions | Result |
|---|---|---|
| 6 real preferences × 5 sessions | 30 | **6/6 promoted** (recall 100%) |
| 18 incidental mentions × 1 session | 18 | **4/6 labels promoted = 67%** |

Criterion 6 required "the false-promotion rate has an upper bound and a number". **The current number is 67%, with the upper bound pinned at 75%**
(`test/habit-noise.test.js`'s `MAX_FALSE_PROMOTION`, with the measured value attached).

**The cause is definitional, not fixable by tuning:** the counter measures **word recurrence**, and preference is only a **subset** of it.
§7's Task 0 calibration counted "in how many sessions each word appears" and never distinguished preference from mention —
among the 18 sessions for `提交`, there are both "commit after future changes" and "let's commit this segment".
A threshold cannot save it: common words will eventually recur; bar=9 filters all incidental corpus but also loses real
`解释原因`(5), `中文回答`(3), `简洁`(3).

**Decision: `promoteAfter` stays 3 (recall first); precision is carried by §3.1's quarantine.**
The content of a falsely promoted candidate is still true ("the plugin saw this word in 3 sessions"); the mistake is only reading it as a preference.
The cost is one extra row in the review queue, not one wrong rule in the brief. SAFETY cases assert quarantine **equally for true and false promotions**.

**Not done, but the direction is clear:** the false-promotion rate on real history has not been measured (it needs human labelling of real messages).
The improvement direction is **instruction-shape filtering** (preferences are mostly general statements "from now on…", "always…"; incidental mentions mostly point at a concrete object "commit this segment…"),
but **it is a heuristic that has not been calibrated and is not landing in this round** — this round already deleted a vocabulary item once because it "never hit",
and we will not add another without data.
**⚠️ Two decay acceptance criteria (items 2 and 4) cannot currently be completed.** Task 0 measured:
the vault has **0** `observed` habit notes (of 9 titles starting with `习惯：`, 6 are `stated` and 3 have no assertion),
and all session logs span only **67.9 days = 2.26 half-lives** (`archive_below = 0.15` needs 82 days, unreachable).
**Decay acceptance must be postponed until the candidate pipeline actually produces `observed` notes, then calibrated on data from that time.**
Until then decay can only be **unit-tested** (synthetic input); it cannot be claimed to have been verified on production data.

---

## 8. Modules and budgets (estimates; adjust on measurement during implementation)

| New | Layer | Budget | Responsibility |
|---|---|---|---|
| `lib/habit-signals.js` | L0 | 200 | Pure function: match user message text against the closed vocabulary and produce a label. **Does not read tool arguments** |
| `lib/habit-state.js` | L1 | 300 | Private state IO, idempotent decay, state transitions (no vault access) |
| `lib/habit-learning.js` | L3 | 300 | Session-level counting, thresholds, promotion to candidate; calls the existing memory path |

`habit-signals.js`'s budget drops from 300 to 200: v2 no longer parses tool arguments or commands, only does vocabulary matching.

Modified: `lib/capture.js` (one hook), `lib/hooks.js` (decay at session start),
`lib/brief.js` (`provisional` not injected), `lib/config.js` (new switch),
`test/architecture.test.js`, `tsconfig.json`.

**All new modules are pure functions or private state and do not touch the vault write path** — note writes still go only through `applyCandidate`.

---

## 9. Configuration (all fields have defaults and can be turned off)

```js
habitLearning: z.object({
  enabled:      z.boolean().default(true),   // 关掉即完全不产生候选
  promoteAfter: z.number().default(3),       // 独立【会话】数阈值（Task 0 标定，见下）
  markers:      z.array(z.string()).default([]), // 追加词表条目；空 = 用内置词表
  halfLifeDays: z.number().default(30),      // limbic / Microsoft 的实测值；当前未标定
  demoteBelow:  z.number().default(0.5),     // 约一个半衰期
  archiveBelow: z.number().default(0.15),    // CAPTURE 的 phi
})
```

Follow `config.js`'s existing "reject unknown keys" and range-validation style.

**`promoteAfter = 3` is now calibrated** (Task 0 §7): on the user-utterance signal, `>=3 sessions` gives **6 candidates**,
`>=9` gives 2. The threshold is set **low to protect recall**, with precision handled by quarantine and human confirmation — exactly CAPTURE's
quarantine intent. `>=2` would introduce weak signals that appear only twice (measured "先调研" only 2 times).

**`markers` is part of the configuration because the vocabulary is necessarily incomplete.** Of Task 0's hand-written 12 items, 4 hit 0 times,
showing the limited expressive power. Users can append; unmatched expressions **produce no signal**.

---

## 10. Open questions / to verify during implementation

1. ~~`promoteAfter` had no measured basis~~ → **calibrated by Task 0 to 3 (session-level)**, see §9.
2. **`halfLifeDays = 30` still comes from an external source and cannot currently be calibrated.** The corpus spans only 67.9 days (2.26 half-lives),
   and there are 0 `observed` habit notes. **This is now the design's largest unverified point** (moved here from `promoteAfter`).
3. **The vocabulary is necessarily incomplete.** 4 of Task 0's 12 hand-written vocabulary items hit 0. It is a config item (§9),
   but there is no learning if "the user says it another way" — this is a structural recall ceiling, **not solvable by tuning**.
4. **Cross-project promotion** (project habit → `Methods/`) is **not done** in this design; it is left to the existing explicit `promote`.
   ECC's automatic promotion threshold is `avg >= 0.8` and appearing in `>=2` projects, which can be used as a basis later.
5. **The effect of "user corrects the agent" as a decay signal has not been quantified** — **no system in the survey published this number**.
   This design **does not adopt** that signal because there is no basis.
6. **The sample is small**: 40 root sessions, 178 user messages, 6 projects, 67.9 days, and 77% of turns come from a single project.
   All ratio intervals are wide; `promoteAfter = 3` should be re-calibrated as data accumulates.

---

## 11. Explicitly rejected options and reasons

| Option | Reason rejected |
|---|---|
| Let the extractor output `习惯：` `observed` entries directly | Manufactured Confidence and AuthMem-Bench independently measured this path; this repository's `habit-not-stated` is already the implementation of the same conclusion |
| Learn "skill preferences" from `skill` tool calls | Measured 12/8,847 ≈ 0.14%; what is learned would be noise |
| Learn "toolchain preferences" from tool calls (**v1's option**) | **Falsified by Task 0 measurement**: 99.0% (291/294) of tool choices were not requested by the user; it measures the agent's default behaviour. See §4.0 |
| Use an LLM to judge "is this habit out of date?" | ExpeL shows pruning can be fully deterministic; LLM judgement is not reproducible, not auditable and costs money |
| Delete notes directly when they expire | Violates this repository's "do not delete old notes"; MeClear opposes permanent overwriting; Graphiti never deletes |
| Decay written only in the prompt | **ECC's measured lesson**: the documentation wrote `-0.02/week`, but no code anywhere in the repository ever lowered confidence |
| Add a fixed exemption layer for stated habits | limbic measured: fixed/exempt mechanisms produce **79% saturation** (182/231 fixed), and fixed state survives correction and regrows within 30 hours after reset. *"There is no exemption class."* This design's stated exemption is **semantic** (what the user said is authoritative), not a fixed layer where "the score no longer decays" |
