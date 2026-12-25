# 05 A session

This page follows a real session from opening it to memory landing on disk.
It assumes the repository is already bound and the vault is on a local disk.

![Figure 3: a session within and after the turn. The top half injects, reads, and writes; the bottom half captures and distills|713](figures/fig-session.svg)

Figure 3: one session. The top half completes within the turn; the bottom half runs asynchronously after the turn ends.

## Stage 1: Session start

The host triggers `agent/session-start`. The plugin only prepares here:

- Record the session id.
- Initialize per-session state.
- Do not read the vault.

Project binding is resolved only at the first `agent/pre-step`.
This way the session-start path does not touch disk and does not slow down `turn/start`.

Resolution uses `mode: 'show'`. This mode only reports; it does not create a pointer.
Reading never binds the repository. Binding happens only on the first write.

## Stage 2: Inject the brief

The first `agent/pre-step` happens before the first model request.
The plugin assembles the brief here:

| Order | Content | Source |
|---|---|---|
| 1 | Project binding | Pointer and registry |
| 2 | 强约束 | `_meta/hot.md` |
| 3 | 进行中 | `_meta/hot.md` |
| 4 | hub outline | `index.md` |
| 5 | Convention summary | `Conventions/` |
| 6 | User habits | `_meta/user.md` |
| 7 | Memory view | Curation output (cache) |
| 8 | Recent decisions and pitfalls | `Decisions/`, `Pitfalls/` |

The brief has two limits:

- The total length does not exceed `briefBudgetChars`, default 6000 Unicode code points.
- When the budget is insufficient, entries are trimmed from the end of the table and marked `truncated`.

Every injected line of vault content is marked as “quoted data”.
The model sees data, not instructions.

If the directory has no usable project, the plugin sends at most one hint per session.
The hint states the reason, for example `no-pointer`, `no-git-root`, `cwd-missing`.
`bindHint: false` turns off this hint.

## Stage 3: User questions and per-turn retrieval

Every new question goes through `agent/pre-step`.
The plugin searches the current project using the question text and takes at most 3 notes.

| Limit | Value |
|---|---|
| Retrieval budget per question | `recallBudgetChars`, default 900 code points |
| Maximum notes | 3 |
| Search candidates | 8 |
| Excerpt length | About 120 code points |
| Notes already shown | Not repeated in this session |

Retrieval results contain only a title, path, and excerpt.
When the model needs the full text, it calls `mem_read`.

After tools hard-fail 3 times in a row, the plugin can retrieve the project's pitfall notes.
This capability is controlled by `failureRecall` and is on by default.
It shares the 900-code-point budget with per-turn retrieval.

## Stage 4: Tool calls

The model calls the six tools as needed.

- `mem_search`, `mem_read`, and `mem_brief` are read-only.
- `mem_write` and `mem_log` write.
- `mem_admin` performs low-frequency maintenance.

All writes go through the same transaction engine.
A single write can modify:

- A new note
- The status of an old note
- The project's `index.md`
- The shared registry
- The `_meta/log.md` receipt

These files must succeed or fail together. For why, see [08 Reliability](08-reliability.md).

## Stage 5: Turn end

The host commits `turn/end`. The plugin accepts only root turns with status `completed`.

- `aborted` and `error` turns are only recorded, not distilled.
- A completed turn is projected into one job.
- The job is written to `<data-root>/pending/`; the directory permission is `0700` and the file permission is `0600`.
- After `captureIdleMs` of idleness, the worker starts processing. The default is 90000 milliseconds.

`session/flush` sweeps committed completed turns.
It cannot recover turns that were never committed.

## Stage 6: Distillation

The worker takes the job and makes one model call without tools.

The input is a whitelist projection:

- User messages
- Final assistant text
- Tool names and success/failure markers
- File paths and line numbers, with limits

The input does not include plugin injections, reasoning blocks, raw tool output, tool arguments, or credentials.

The model returns at most `distill.maxItems` candidates, default 12.
Candidates become notes only after evidence validation.

| Result | Destination |
|---|---|
| `decision` | `Decisions/` |
| `gotcha` | `Pitfalls/` |
| `convention` | `Conventions/` |
| Below `minConfidence` | `Inbox/` |
| Title duplicates an existing note | Parked for review |
| Proposes superseding a note | Parked for review |

`doc` and `glossary` are created only by `mem_write`.
Distillation does not generate these two note types automatically.

With `distill.dryRun: true`, only receipts are written, not notes.

## Stage 7: Curation and indexing

Each committed write leaves a record of changed paths.
Automatic curation reads these paths and maintains a compact memory view.

Curation has three hard rules:

- Read Markdown only; do not call a model.
- Do not merge, archive, supersede, or delete any note.
- Items that look duplicated or need a decision are parked in the proposal queue.

One curation pass checks at most 256 notes and stops starting new checks after 500 milliseconds cumulative.
For a larger project, repeat `mem_admin(action="curation", operation="scan")`.

After a write commits, the index is notified.
An index failure does not roll back the vault write.
The index is only a cache and can be rebuilt.

## One-page summary

| Moment | What happens | Limit or state |
|---|---|---|
| Session start | Prepare session state | No disk reads |
| First pre-step | Inject the brief | 6000 code points |
| Every new question | Inject related notes | 900 code points, at most 3 notes |
| Tool write | Transaction commit | All or nothing |
| Turn end | Create a pending job | 0600 permission |
| 90 seconds idle | Call the model to distill | At most 12 candidates |
| After a write | Notify the index, trigger curation | Caches are disposable |

## Next step

You have now seen the full path of a session.
The next page looks at what is actually on disk and which files can be deleted.

Next page: [06 Storage layout](06-storage.md)
