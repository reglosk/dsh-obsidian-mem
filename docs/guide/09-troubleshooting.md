# 09 Troubleshooting

This page looks up problems by symptom.
Walk the decision tree first, then the symptom table.

![Figure 6: triage order for memory problems. Confirm the binding first, then check injection, the index, and the queue](figures/fig-troubleshoot.svg)

Figure 6: triage order. The "No" branch of each step gives one action you can take.

## Step 1: confirm the tools exist

In a session, ask the agent to call `mem_search`.
If the tool does not exist, the problem is in the installation layer, not the memory layer.

```sh
dsh --profile web --dump-config | grep obsidian-mem
```

If you cannot see `- id: obsidian-mem`:

1. Confirm the install command succeeded.
2. Restart `dsh web`.
3. Start a new session.

Plugin code loads once per process.
Old sessions still hold the old instance.

## Step 2: confirm the project binding

Ask the agent to call:

```text
mem_brief
```

When it returns `status: "unbound"`, look at `reason`.

| reason | Meaning | Action |
|---|---|---|
| `no-pointer` | The repository has no `.obsidian-mem` | `mem_admin(action="bind", mode="local")`, or write once first |
| `no-git-root` | The directory is not in a Git repository | `mem_admin(action="bind", mode="local")` |
| `cwd-missing` | The directory recorded for the session no longer exists | Start a new session in an existing directory |
| `pointer-corrupt` | The pointer cannot be parsed | Report it; do not repair or delete it |
| `pointer-unsupported-schema` | The `schema` version is not recognized | Upgrade the plugin, or switch back to a matching version |
| `pointer-not-a-file` | The pointer path is not a regular file | Report it; do not change it |
| `pointer-oversize` | The pointer file is too large | Check the file contents |

Reading does not create a binding.
Only the first write creates the pointer, and it does so automatically only for Git repositories.

## Step 3: confirm the brief

When `mem_brief` returns `text`, check three things:

| Check | Method |
|---|---|
| Whether injection is off | Whether `injectBrief` in the config is `false` |
| Whether the budget trimmed it | Whether the return value's `truncated` is `true` |
| Whether the hot layer is over the limit | `mem_admin(action="hot", operation="status")` |

When the budget is insufficient, the plugin trims in a fixed order.
What is trimmed first is the most recent decisions at the end of the table. User habits and `强约束` remain until the end.
Long-term facts belong in `Conventions/`, not piled into the hot layer.

## Step 4: confirm retrieval

When search returns nothing, check in order:

1. Whether `scope` is correct. By default it searches only the current project.
2. Whether the index is ready. `mem_admin(action="index")`.
3. Whether the note has been committed. `mem_search` reads only content already on disk.
4. Whether the search terms are words that appear in the note.

`index-not-ready` means the first scan has not finished.
Wait for the scan to end, or run:

```text
mem_admin(action="index", rebuild=true)
```

Rebuilding the index does not change the vault.

## Step 5: confirm writes

| Rejection code | Meaning | Action |
|---|---|---|
| `human-owned` | The file belongs to the user | Do not change it; write to `Inbox/` and report |
| `hash-mismatch` | The file changed after it was read | Read it again, then decide |
| `vault-cloud-managed` | The vault is in a cloud-managed directory | Move it to local disk |
| `lock-corrupt` | The lock file is corrupt | Delete only the file named by the error |
| `lock-timeout` | Another process holds the write lock | Wait, or confirm the holder has exited |
| `needs-manual-repair` | An external edit happened during a crash | Compare the two versions by hand |

On `lock-timeout`, do not delete a readable lock file.
Once the recorded process is gone, the lock is broken automatically.

## Step 6: confirm distillation

When a turn does not become a note, check in order:

| Check | Command or location |
|---|---|
| Whether automatic capture is off | `autoCapture` in the config |
| Whether the turn is complete | Only `completed` turns enter the queue |
| Whether it is a dry run | `distill.dryRun` in the config |
| Whether a model route exists | `distill.provider` and `distill.model` |
| Whether the job failed | `mem_admin(action="jobs")` |
| Whether the job is deferred | Look at `deferredReason` |

Common job errors:

| Error | Meaning | Action |
|---|---|---|
| `no-route` | No model route | Set `distill.provider` and `model` |
| `too-many-items` | Candidate count exceeds `maxItems` | Increase `maxItems` and retry |
| `truncated` | Model output was truncated | Increase `maxOutputTokens` |
| `failed` | Reached the maximum attempt count | Look at `lastError`, fix, and retry |

Retry command:

```text
mem_admin(action="jobs", jobId="<id>", retry=true)
```

## Step 7: confirm curation

A proposal staying `pending` with no note changed is normal: curation itself does not apply proposals. When `autoReview` is enabled, a model route is configured, and the DSH host finishes an automatic curation turn, the plugin automatically applies / rejects only executable proposals with confidence ≥ 0.8; a manual scan does not trigger automatic review, and the rest wait for a person to decide.

| Symptom | Action |
|---|---|
| Want to see the queue | `mem_admin(action="curation", operation="status")` |
| Want to scan now | `mem_admin(action="curation", operation="scan")` |
| Want to approve or reject | Open the **Health → Pending review** panel, or run `dsh-obsidian-mem-review` |
| Reports `reviewOnly: true` | Fix the source note as the finding says, then do one full scan; it retires automatically when it no longer reproduces |
| Reports `source-changed` | Review again; the proposal is still there |
| Reports `review-lock-unavailable` | Retry later; do not delete the private claim file |

## Step 8: check diagnostics

When everything above is normal but behavior is still wrong, read this process's decision ring:

```text
mem_admin(action="diagnostics")
```

It returns at most the 200 most recent events, covering ten categories:

`capture`, `distill`, `index`, `bind`, `job`, `transaction`, `brief`, `skill`, `recall`, `curation`.

Events contain only time, category, result, error code, and counts.
They contain no body text, titles, prompts, or paths.

When you need to attach a report to an Issue:

```sh
dsh-obsidian-mem-diagnose --output ./obsidian-mem-diagnostics.json
```

If the command is unavailable, run `node lib/diagnose-cli.js --output ./obsidian-mem-diagnostics.json` in the source directory.
The command does not upload files, does not read the real vault, and does not overwrite existing files.
Read the report yourself before attaching it.

## Common symptom table

| Symptom | Common cause | First step |
|---|---|---|
| The tool list has no `mem_*` | The plugin is not mounted or not restarted | Check `--dump-config`, restart, start a new session |
| The session has no brief | Unbound, or `injectBrief: false` | Call `mem_brief` and look at `reason` |
| Notes stop updating | The file was unloaded or is unreadable | Open the file, or move it out of a sync directory |
| Creating the skeleton for the first time reports `property-type-conflict` | An existing note has a property type conflict | Change that note, or use an empty vault |
| A generated block reports a conflict | Someone changed the generated block | Decide by hand which version to keep |
| Search returns nothing | The index is not ready or the scope is wrong | `mem_admin(action="index")` |
| A write is rejected with code `no-git-root` | The current directory is not a Git repository | `bind mode=local` |
| A hot-layer write is rejected | There are no entries to archive | `hot` `status`, then `compact` |
| The graph is blank | The index or memory-view cache is not ready | Refresh the page, or rebuild the index |
| The review command reports `review-recovery-required` | The last review was interrupted | Run the review again and `apply` |

## Next

You can now locate common problems.
The next page is for maintainers: commands, tests, and releases.

Next page: [10 Development guide](10-development.md)
