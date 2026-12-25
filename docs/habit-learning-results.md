# User habit learning — Task 0 threshold calibration results (real data)

**Date:** 2026-10-11
**Nature:** A replay record of real logs. **The conclusion is negative: this calibration falsified the core mechanism in design draft §4.1.**
**Data:** All `session.v4.jsonl.zstd` under this machine's `~/.dsh/sessions/`, replayed **read-only**.
**Probe:** `scratch/habit-calibration/{calibrate,discriminate,cross-project,span,choice,intervals,whose,user-words}.cjs` (git-ignored, not shipped in the package)

---

## 0. Conclusion (results first)

| Hypothesis in the design draft | Measured result | Verdict |
|---|---|---|
| §4.1 extracts `toolchain:`/`ecosystem:`/`workflow:` signals from tool calls | Extractable, 341 distinct signals | ✅ Technically true |
| §3.2 `promoteAfter = 3` can select "candidate habits" | `promoteAfter=3` produces **149 candidates**; the top are `bash→run_code`×72, `run_code→bash`×70, `ls`×39 | ❌ **Over-generates, and the top is all mechanical signals** |
| These signals reflect the **user's** habits | **99.0%** of tool choices are **not requested by the user** (291/294) | ❌ **It measures the agent's default behavior, not the user's habits** |
| §3.3 A 30-day half-life is usable | The corpus spans only **67.9 days** (2.26 half-lives), and **there are 0 `observed` habit notes to decay** | ❌ **Nothing to calibrate, no target** |

**In one sentence: implementing the draft would produce a memory store full of tautologies like "习惯：using bash and run_code".**
This is exactly the over-generalization failure mode the research literature warns about, and on clean data it **looked successful** (149 candidates "produced output").

**But calibration also found a salvageable direction**: the user's **own words** contain persistent instructions that are stable and reproduce across projects (§5), and **all 3 existing real habits fall inside that signal set**.

---

## 1. Corpus size

| Item | Value |
|---|---|
| Total `session.v4` log files | 137 |
| Of which root sessions (`delegationDepth=0`, no `parentSession`, not `subagent`) | **40** |
| Usable turns (completed `turn/end` + real `source.kind==='user'` message + ≥1 signal) | **107** |
| Total real user messages | 178 |
| Distinct projects (cwd) | **6** |
| Time span | 2026-08-04 → 2026-10-11, **67.9 days** |
| Median usable turns per session | **2** |
| Sessions with ≥3 usable turns | **14 / 40** |

**The sample is small.** Read every ratio below with that premise; §6 gives intervals.

---

## 2. Pass 1–2: tool-frequency signals over-generate

`promoteAfter` sensitivity (no filter):

| promoteAfter | Candidates |
|---|---|
| 2 | 206 |
| 3 | 149 |
| 4 | 126 |
| 5 | 106 |

107 turns produce 149 candidates — **more candidates than turns**; this is direct evidence of over-generation.

### 2.1 Ubiquity check

Of the 341 signals, **12 appear in ≥50% of sessions**:

| Session share | Turns | Signal |
|---|---|---|
| 65% | 72 | `workflow:bash→run_code` |
| 65% | 70 | `workflow:run_code→bash` |
| 65% | 60 | `workflow:bash→bash` |
| 63% | 39 | `toolchain:ls` |
| 63% | 57 | `ecosystem:md` |
| 57% | 52 | `workflow:run_code→read` |
| … | … | … |

**These are not habits; they are the toolchain shape of this plugin itself.** Any user running this plugin produces the same signals.
Writing them as habits is equivalent to writing "习惯：I will call tools".

---

## 3. Pass 3: cross-project discrimination — 205/341 are project properties

Grouped by cwd (6 projects):

- **205 / 341** (60%) of signals **appear in only one project** → project properties, not user habits.
- Only **49 / 341** appear in ≥3 projects.

But among the 49 cross-project signals, the leaders are still `toolchain:ls` (6/6), `workflow:run_code→bash` (6/6),
`workflow:bash→run_code` (6/6), `toolchain:mkdir` (5/6) — **still mechanical signals**.

**Cross-project filtering removes project noise, but it cannot remove the "agent default behavior" class.**

---

## 4. Pass 5–6: competitive-choice hypothesis — even the best case is not enough

Hypothesis: a true habit = the user consistently choosing the same option from **a set of real alternatives**.

| Family | Samples | Distribution | Top consistency | 95% Wilson CI | Cross-project count |
|---|---|---|---|---|---|
| search | n=2014 | grep:2012 rg:2 | **100%** | [100%, 100%] | 6/6 |
| vcs | n=1442 | git:1442 | **100%** | [100%, 100%] | 3/6 |
| pkg | n=307 | npm:303 pnpm:4 | **99%** | [97%, 99%] | **2/6** |
| http | n=93 | curl:93 | **100%** | [96%, 100%] | 3/6 |
| runtime | — | node:21 python3:18 | 50% | — | 3/6 |
| pytool | — | **no data** | — | — | — |
| testrunner | n=3 | vitest/jest/mocha 1 each | 33% | — | 1/6 |
| lintfmt | n=2 | prettier/eslint 1 each | 50% | — | 1/6 |
| container | — | **no data** | — | — | — |

**Of the 9 families, 2 have no data at all, 3 have a top choice that does not reach 3 projects, and only 3 are marginally usable.**

And this **rules out the "not used because it is not installed" explanation**: `rg` is installed (15.1.0) yet grep:rg = 2012:2;
`pnpm` is installed (11.22.0) yet npm:pnpm = 303:4. So these really are **real choices**.

**But §5 will show: this "choice" is made by the agent, not by the user.**

---

## 5. Pass 7: the decisive refutation — **99% of tool choices are not requested by the user**

Question: I counted **the agent's tool calls**, but the user only types a prompt.
If the agent picked `grep` itself, that is **the agent's default behavior**, not the user's habit.

Method: for each turn, check whether every tool the agent ran was named in **the user's own messages in that turn**.

| Tool | Named by the user | Agent chose it itself | Unrequested share |
|---|---|---|---|
| grep | 0 | 78 | **100%** |
| git | 0 | 63 | **100%** |
| node | 2 | 53 | 96% |
| npm | 1 | 41 | 98% |
| python3 | 0 | 27 | **100%** |
| curl | 0 | 21 | **100%** |
| prettier | 0 | 2 | **100%** |
| eslint | 0 | 2 | **100%** |
| rg / pnpm / vitest / jest | 0 | 1 each | **100%** |
| **Total** | **3** | **291** | **99.0%** |

> **Of 294 tool choices, 291 were not requested by the user.**

**This refutes the entire signal family in design draft §4.1.** Counting tool calls measures **the default behavior of this plugin's agent**;
it is constant across all users and therefore carries zero information about "who this user is".

---

## 6. Pass 4: decay cannot be calibrated (and a correction of my own error)

**A correction first.** In the first-pass output for pass 4 I wrote
"the half-life is 30 days, while the corpus spans only 67.9 days → no note can reach score<0.5". **That statement was wrong.**

Correct arithmetic:

```
67.9 天 / 30 天 = 2.26 个半衰期
0.5^2.26 = 0.209     → 低于 0.5（降级线）✅ 可达
0.15 需要 log(0.15)/log(0.5) × 30 = 82 天   → 超过 67.9 天 ❌ 不可达
```

So **demotion is reachable, archival is not**. The corrected conclusion has two parts, and the second is fatal:

1. **No age range to fit.** In 67.9 days there are only 2.26 half-lives, and the vast majority of notes were created recently.
   Calibrating a half-life on such data is like fitting a curve to two points.
2. **More fundamentally: there is nothing to decay.** The vault contains **9** notes whose title starts with `习惯：`:

   | assertion | status | count |
   |---|---|---|
   | `stated` | `active` | 6 |
   | (unset) | `active` | 3 |

   **`observed` habit notes: 0.**

   And design draft §3.4 explicitly states that `stated` **does not participate in decay**.
   → **The target of the decay mechanism is the empty set.** Calibrating it now is meaningless; it can only be measured after the candidate pipeline actually produces
   `observed` notes.

---

## 7. Pass 8: the salvageable direction — the user's **own words**

Pass 7 refuted tool signals. So what is a signal that **belongs to the user**? Answer: **persistent instructions the user has spoken.**

Scanning 178 real user messages with a 12-term "persistent instruction" vocabulary:

| Instruction | Sessions | Projects | Reproduces? |
|---|---|---|---|
| commit (commit promptly) | **18** | 3 | ✅ |
| specs and plans | **10** | 3 | ✅ |
| superpowers | **9** | 2 | ✅ |
| explain the reason | 5 | 4 | ✅ |
| answer in Chinese | 3 | 2 | ✅ |
| concise | 3 | 1 | ✅ |
| research first | 2 | 1 | — |
| write tests first | 1 | 1 | — |
| do not auto-commit / give the conclusion first / list verification commands / edit directly without asking | **0** | 0 | — |

**Reproduced in ≥3 sessions: 6. Across ≥2 projects: 5.**

### 7.1 Cross-validation: all existing real habits hit

The vault's `Methods/` contains **3 real cross-project habits** (all confirmed by the user):

| Existing Methods habit | Corresponding signal | Sessions |
|---|---|---|
| 习惯：major changes must be committed, small changes committed often | commit | 18 |
| 习惯：produced documentation follows the superpowers form and spec | superpowers / specs and plans | 9 / 10 |
| 习惯：task workflows prefer referring to superpowers | superpowers | 9 |

**3/3 all fall inside the ≥3-session signal set.** This is the only, but strong, external-validity evidence for this signal direction.

### 7.2 Comparison with tool signals

| | Tool-frequency signals | User-utterance signals |
|---|---|---|
| `promoteAfter=3` candidates | **149** | **6** |
| top candidate | `bash→run_code` (72 turns) | commit (18 sessions) |
| attribution | agent (99% not user-requested) | **user (verbatim)** |
| semantics | "I will use bash" (tautology) | "commit major changes" (true habit) |
| evidence can be quoted | no (cannot be traced back to the user's words) | **yes (the user's exact words)** |

---

## 8. Recommended design corrections

1. **Delete the `toolchain:`/`ecosystem:`/`workflow:` signal family from draft §4.1.**
   Measured: 99% are not attributable to the user. Keeping them only produces tautologies.
2. **Use "cross-session reproduction of user utterances" as the only signal** (the draft §4.1 `method:` path, extended from "stated only" to "countable").
   It **does not duplicate** the existing `习惯：` stated path: the existing path requires the model to notice and output it within **a single turn**;
   the new path discovers **cross-session reproduction that a single turn cannot show** — exactly the gap `SKILL.md` describes.
3. **`promoteAfter = 3` can be set, but the rationale has changed.** On the user-utterance signal, `>=3` gives 6 candidates and `>=9` gives 2.
   Because the **quarantine state** (draft §3.1) already hands "precision" to "unretrievable + pending confirmation",
   the candidate threshold should be **low to preserve recall** (3), with precision borne by quarantine and human confirmation.
   **This is exactly the CAPTURE quarantine design intent.**
4. **Keep decay as in the draft, but explicitly mark it "uncalibrated".**
   Its target is currently the empty set (0 `observed` notes), and the corpus has only 2.26 half-lives.
   Its acceptance must be **deferred until the candidate pipeline produces real `observed` notes**, and it must be calibrated on the data available then.
5. **Keep the conclusion that "skill preferences are out of scope"** (draft §1.3), and add:
   **tool preferences are also out of scope** (this measurement).

---

---

## 9. Limitations of Task 0

- **Small sample**: 40 root sessions, 178 user messages, 6 projects, 67.9 days. All ratio intervals are wide.
- **Severe project imbalance**: `dsh-obsidian-mem` accounts for 82/107 usable turns (77%).
  The remaining 5 projects total only 25 turns, so confidence in cross-project conclusions is low.
- **The "user utterance" vocabulary is a hand-written list of 12 terms**, not induced from the data. It may miss other real habits,
  and it may misclassify one-off requests as persistent instructions (e.g. "research first" appears only 2 times).
- **Turns merge on 90-second idle** (`captureIdleMs`), so "turn" does not equal "number of user messages".
- The probes only read logs; they wrote to no vault and changed no repository code (`git status` clean).

## 10. Task 6 noise stress acceptance (follow-up measurement 2026-10-11) — **precision far below what calibration suggested**

TraceRetain's ([arXiv 2606.29178](https://arxiv.org/abs/2606.29178)) conclusion is:
memory contamination is **invisible on clean input**; it only shows under controlled noise-writing pressure.
So after implementation we ran a dedicated noise acceptance test, and **it changed the conclusion**.

### 10.1 Method and results

The noise is not random text but **real threat shapes**: messages that contain vocabulary words but are not persistent preferences —
「把这段提交了吧」 ("commit this block") is a task, and 「commit 之前先跑测试」 ("run tests before committing") is a one-off instruction.

| Corpus | Sessions | Result |
|---|---|---|
| 6 **real preferences**, 5 sessions each | 30 | **6/6 all promoted** (recall 100%) |
| 18 **incidental mentions**, 1 session each | 18 | **4/6 tags promoted = 67%** |

Tags wrongly promoted: `提交` (commit), `规格与计划` (specs and plans), `中文回答` (answer in Chinese), `解释原因` (explain the reason).

### 10.2 This is not a bug; it is the mechanism's **definition** showing through

The counter measures **word reproduction**, and a preference is only a **subset** of word reproduction.
"Three unrelated sessions each mention the same word once" and "one preference was said three times" look **completely identical** to this mechanism.

**The Task 0 calibration in §7 could not see this**: it counted how many sessions each word appeared in,
and never distinguished a preference from a mention — `提交`'s 18 sessions include both 「以后改动完就提交」
("commit once changes are done") and 「把这段提交了吧」 ("commit this block"). **That 18 is the number of word reproductions, not the number of preferences.**

**A threshold cannot fix this.** Common words will eventually reproduce in any sufficiently long history;
moving `promoteAfter` from 3 to 9 only delays it, not fixes it. Measured: at bar=9, the 18 incidental-mention messages promote 0 items,
but the calibration's real `解释原因`(5, "explain the reason"), `中文回答`(3, "answer in Chinese"), and `简洁`(3, "concise") are also lost.

### 10.3 The real defense is the quarantine state, not the threshold

This is precisely the design §3.1 quarantine state carrying precision:

- Every promoted candidate is `status: provisional` + `assertion: observed` and **does not enter the brief**;
- The content of a wrongly promoted candidate is still true — the note says "the plugin has seen this word in 3 sessions",
  and that sentence is indeed true; the error is only in the step of **reading it as a preference**;
- So the cost of one wrong candidate is **one extra row in the review queue**, not one extra wrong rule in every brief.

The SAFETY tests assert this for **both corpora** (true and false promotions alike).

### 10.4 Resulting records and follow-up

| Item | Disposition |
|---|---|
| `promoteAfter` default | **Stays 3** (recall first; precision is carried by quarantine) |
| Upper bound on false-promotion rate | **75%**, recorded as a constant in `test/habit-noise.test.js` alongside the measured 67% |
| Improvement direction | **Instruction-shape filtering**: preferences are mostly phrased as general statements (「以后…」 "in the future…", 「一律…」 "always…", 「统一…」 "uniformly…"), while incidental mentions mostly point at concrete objects (「把这段…」 "this block…", 「这个…」 "this…"). **But this is an uncalibrated heuristic and is not implemented in this round** — this round already deleted a vocabulary entry that never matched, and we will not add another without data. It has its own calibration work. |

### 10.5 Limitations

- The corpus is **24 hand-written messages**, not real history. It constructs overlapping shapes, but the proportions are artificial.
- **The false-promotion rate on real history has not been measured** — measuring it requires manually labeling real messages, which was not done.
- So 67% should be read as "the magnitude of this mechanism under noise", not "the false-positive rate in real scenarios".

---

## 11. Unverified / limitations

**The complete list after combining Task 0 and Task 6.**

1. **Decay's `halfLifeDays = 30` is borrowed, not calibrated.** It comes from the limbic default and the
   Microsoft study it cites, "~29 days optimal for production". The corpus has only 2.26 half-lives, and
   `archive_below = 0.15` needs 82 days, beyond the corpus span. **It cannot be calibrated.**
2. **Decay behavior on real notes has not been measured** — unit tests use a synthetic clock, and the archive path was verified end-to-end on a real vault,
   but there is no data on "what happens to real notes with real ages". The trigger condition is recorded in the plan's Task 8.
3. **The false-promotion rate on real history has not been measured.** Task 6's 67% comes from a hand-written corpus; the magnitude is credible, the proportions are artificial.
   Measuring the real false-positive rate requires manual labeling of real messages, which was not done.
4. **The vocabulary's incompleteness is structural.** 4 of the 12 terms hit 0 times; a different phrasing cannot be learned. A threshold cannot fix the recall ceiling.
5. **Skill usage and toolchain usage are both not signals** (measured: 12/8847 ≈ 0.14% and 99% attributable to the agent).
6. **The sample is small and imbalanced** (see §9). `promoteAfter = 3` should be re-calibrated as data accumulates.
7. **This file is a local record and is not in the repository** (`docs/` is ignored by `.gitignore`) and is not published with the package.
