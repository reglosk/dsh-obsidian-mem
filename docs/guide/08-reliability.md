# 08 Reliability

This page explains three things:

- How one write is guaranteed to be all-or-nothing.
- How to recover after a crash.
- Where tasks go when distillation or curation fails.

## Why transactions are needed

A single note write changes more than one file.
It can change all of these at once:

- The new note
- The old note's `status`
- The project `index.md`
- The shared registry `_meta/registry.md`
- The receipt `_meta/log.md`

If the process dies halfway, the vault is left with half a fact.
The next session treats the half fact as true.

The transaction engine solves this.
All vault content changes go through `lib/transaction.js`.

## Write path

![Figure 4: transaction stages of one write. The receipt is the commit point; the index updates after commit](figures/fig-write-path.svg)

Figure 4: write transaction. Numbers are execution order; the second row continues right to left.

| Stage | What it does | On failure |
|---|---|---|
| PREPARE | Reads targets, computes final bytes, writes the manifest, stages temporary files, snapshots old content | Deletes staging; the vault is unchanged |
| APPLY | New files are published with `link`; updates verify the hash and then use `rename` | Rolls back published targets |
| COMMIT | Saves the machine receipt, marks the manifest `committed`, then notifies the index | An index failure does not roll back the write |
| ROLLBACK | Restores only when the current bytes still equal this write's hash | External edits are kept and go to manual repair |

Key points:

- The receipt is the last target. `steps.receipted` is the commit point.
- A failure before the commit point rolls back the whole transaction.
- A failure after the commit point leaves the vault in effect; the index can be rebuilt.
- New files are published with a hard link (`link`) to avoid overwriting a file that appears at the same time.
- Updated files are re-read and hash-verified before replacement.

## Lock

A whole-vault lock is taken before a write.

| Item | Value |
|---|---|
| Lock scope | The whole vault |
| Lock key | `sha256(realpath(vault))` |
| Default wait | 15000 milliseconds |
| Poll interval | 20 milliseconds |
| Preemption | The lock is broken only when the recorded process no longer exists |
| Reentrant | No |

The lock file is in `<data-root>/locks/`.
It constrains only this plugin. Obsidian and external editors ignore it.
So every replacement re-verifies the hash.

Nested lock acquisition in the same process deadlocks.
Code paths must not call `withVaultLock` in a nested way.

## Crash recovery

Recovery runs before every new write and holds the same lock.
Recovery is not `try/catch`; it follows the manifest state:

1. The receipt is durable: finish committing forward.
2. A target was published but not committed: roll back.
3. Only staging was written: discard staging.

If someone edited a file externally during the crash, both versions are kept.
The transaction becomes `needs-manual-repair`.
Until a person resolves it, later automatic writes are blocked.

This is a deliberate stop.
The plugin does not guess which version is correct.

## Read failures

A read failure is not an empty file.

The following pause operations and report:

- `EDEADLK`
- Other transient I/O errors
- macOS on-demand download placeholder characteristics

The plugin does not overwrite an unreadable file as if it were empty.
In cloud-sync directories, this behavior matters especially.

## Queue

After a turn ends, the job goes into `<data-root>/pending/`.
Each job is a JSON file with mode `0600`.

![Figure 5: states of a distillation job. Failure is terminal; deferral is not](figures/fig-job-states.svg)

Figure 5: job states. `deferred` retries; `failed` requires an explicit retry.

| State | Meaning | Does it continue? |
|---|---|---|
| `pending` | Waiting for an idle window | Yes |
| `deferred` | Missing model route or project binding | Yes, retried in each idle window |
| `distilling` | Calling the model | Yes |
| `failed` | Reached the maximum attempt count | Only an explicit retry |

The default `maxRetries` is 3.
Here 3 is the total attempt count: one call plus two exponential backoffs (the wait grows each time).
At the limit, the job becomes terminally `failed` and keeps the raw output.

`deferred` is not a failure.
An imported session with no model route stays `deferred` until a route is configured.

## Two barriers for model output

Model-returned text is written to disk first, then validated.

| State | Content | Purpose |
|---|---|---|
| `raw-durable` | Complete raw output | A crash does not lose the model's exact words |
| `validated` | Candidates that passed evidence validation | Can proceed to writing |

Once `validated` exists, it is immutable.
Writing the same content again is a no-op. Different content is rejected.

`too-many-items` rejects the whole batch; it does not trim.
After increasing `distill.maxItems` and retrying, the saved raw output is re-validated without calling the model again.

## Curation proposals

Automatic curation does not modify source notes.
Candidates that look like duplicates or need to supersede another note are parked in `<data-root>/curation/proposals/`.

There are three ways to decide a proposal:

1. **The health panel's pending-review queue**: the preview renders the candidate Markdown, **Approve…** applies exactly this proposal, and **Reject…** leaves the note unchanged; a read-only finding has only **Dismiss…**.
2. **The review command** (unchanged, one proposal at a time):

   ```sh
   dsh-obsidian-mem-review --vault /absolute/path/vault <proposal id>
   ```

   The command requires a real terminal and the literal input `apply <id>` or `reject <id>`.
3. **Automatic review**: when `autoReview: true` (the default), `distill.provider` + `distill.model` are configured, and the DSH host finishes an automatic curation turn, the plugin judges at most 3 executable proposals waiting for a decision, re-checking the source hash first; only `apply` / `reject` with confidence ≥ 0.8 take effect, and the rest stay pending. A manual scan does not trigger this path; the decision records `decidedBy: "auto"` and the model id, and proposals whose evidence has changed are retired rather than applied.

`autoReview: false` only turns off the third path; the panel and the command remain available as usual. No `mem_admin` action can approve a proposal. A full curation pass also deterministically retires review-only findings that it checked and that no longer reproduce.

## Hot-layer capacity

`_meta/hot.md` has a default limit of 9000 characters.
When the fill ratio exceeds 0.67, `已完成` entries are archived before a write.

After archiving, a pointer line is left in place:

```text
- [hot-…] 已归档 → [[…/Docs/hot-archive|热记忆归档]]
```

Pointers are not entries:

- They are not archived again.
- They are not injected into the brief.
- They do not count as entries.

When the hot layer is full and has no entries to archive, it returns `hot-over-capacity`.

Do not edit `_meta/hot.md` by hand.
The transaction verifies the bytes it read; manual edits cause `hash-mismatch`.

Recovery path:

1. `mem_admin(action="hot", operation="status")` shows the numbers for each section.
2. `mem_admin(action="hot", operation="compact")` folds pointers and archives the oldest entries.

If it is still over the limit after compact, increase `hotCapacityChars` and restart the host.

## Principles on failure

- **Fail closed; do not guess.** Return an error code and preserve the scene.
- **Do not lose candidates.** Candidates that cannot be decided are written to `Inbox/` or the proposal queue.
- **Do not overwrite external edits.** Conflicts go to manual repair.
- **Caches can be rebuilt.** The index, memory views, and graph do not affect the facts.

## Next

You now know how writes and recovery work.
The next page looks up problems by symptom.

Next page: [09 Troubleshooting](09-troubleshooting.md)
