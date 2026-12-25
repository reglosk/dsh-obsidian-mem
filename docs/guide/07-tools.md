# 07 Tool reference

The plugin provides six tools to the model.
This page is the reference for parameters and return values. Conceptual explanations are in [03 Core concepts](03-concepts.md).

## Choose a tool first

| What you want to do | Which tool to use |
|---|---|
| Find something written earlier | `mem_search`, then `mem_read` |
| Save a decision or a pitfall | `mem_write` |
| Record what happened today | `mem_log` |
| View the brief injected into the session | `mem_brief` |
| Repair the index, hot layer, or queue | `mem_admin` |
| Promote a method across projects | `mem_admin(action="promote")` |

## mem_search

Searches titles, body text, and frontmatter.

| Parameter | Required | Default | Description |
|---|---|---|---|
| `query` | Yes | None | Search terms. Two-character Chinese words also work |
| `scope` | No | `project` | `project`, `global`, `all` |
| `type` | No | None | Search only one note type |
| `projectId` | No | Current project | Only usable with `scope=all` |
| `includeHistory` | No | `false` | Whether to include superseded or archived notes |
| `limit` | No | `8` | Maximum number of results |

The meaning of `scope`:

- `project`: searches only the currently bound project. Passing a different `projectId` is rejected.
- `global`: searches `Methods/` and `_meta/user.md`.
- `all`: searches across projects.

Results contain the path, title, excerpt, and type.
The excerpt is for judging relevance; it does not replace the full text.

## mem_read

Reads the full text of a note.

| Parameter | Required | Description |
|---|---|---|
| `path` | Yes | Vault-relative path |
| `section` | No | Only the body under a given ATX heading |

Returns the body, parsed frontmatter, and content hash.

Rejected cases:

- Absolute paths
- Paths containing `..`
- Symbolic links
- Internal paths such as `_meta/.history/`

Reading immediately after a write lets you verify the content hash.

## mem_write

Writes a project note.

| Parameter | Required | Description |
|---|---|---|
| `type` | Yes | Determines the directory; see the table below |
| `title` | Yes | Title, also the source of the file name |
| `body` | Yes | Body text without frontmatter |
| `tags` | No | Array of tags |
| `status` | No | Lifecycle status |
| `confidence` | No | 0 to 1 |
| `assertion` | No | `stated`, `inferred`, `observed` |
| `supersedes` | No | `id` of the note being superseded |
| `id` | No | `id` of an existing note, used for updating |
| `idempotencyKey` | No | Returns the original result on retry |

The two most important behaviors:

- **Without `id`, a new note is always created.** Updating requires an existing `id`.
- **`supersedes` validates the old id.** The old note is marked `superseded`; both notes link to each other.

`type` and directory:

| `type` | Directory |
|---|---|
| `doc` | `Docs/` |
| `decision` | `Decisions/` |
| `gotcha` | `Pitfalls/` |
| `convention` | `Conventions/` |
| `session-log` | `Daily/` |
| `hub` | Project `index.md` |
| `glossary` | `Docs/glossary.md` |

`Inbox/` is not a `type`. See [03 Core concepts](03-concepts.md) for routing low-confidence candidates.

Values of `status`:

`active`, `proposed`, `accepted`, `superseded`, `deprecated`, `provisional`, `contested`, `archived`.

A successful write returns the vault-relative path.
A failed write returns an error code and changes no files.

## mem_log

Appends a record to today's log.

| Parameter | Required | Description |
|---|---|---|
| `text` | Yes | One record |
| `session` | No | Session id |
| `section` | No | Log heading, or hot-layer section |
| `idempotencyKey` | No | Returns the original result on retry |

Reserved values of `section`:

- `hot`: writes to the `进行中` section of the hot layer.
- `强约束`, `进行中`, `已完成`: writes directly to the corresponding section.

Logs are idempotent per session.
Calling again in the same session does not append a second identical record.

When the hot layer exceeds capacity, a write archives first.
If no space can be freed, it returns `hot-over-capacity`.
See [09 Troubleshooting](09-troubleshooting.md) for the fix.

## mem_brief

No parameters.

When bound, returns the brief injected into the current session:

| Field | Meaning |
|---|---|
| `text` | Brief body |
| `charCount` | Actual length, in code points |
| `truncated` | Whether it was trimmed because of the budget |
| `omitted` | Number of complete entries trimmed |
| `hotItems` | Array of hot-layer entries (id, section, body, source) |

When unbound, returns `status: "unbound"` with a machine-readable `reason`.

Common `reason` values:

| reason | Meaning |
|---|---|
| `no-pointer` | The repository has no `.obsidian-mem` |
| `no-git-root` | The directory is not in a Git repository |
| `cwd-missing` | The directory recorded for the session no longer exists |
| `pointer-corrupt` | The pointer exists but cannot be parsed |
| `pointer-unsupported-schema` | The pointer's `schema` is not recognized |

`mem_brief` writes no files.

## mem_admin

Low-frequency maintenance entry point. Every action requires `action`.

| `action` | Extra parameters | Effect |
|---|---|---|
| `lint` | `report`, `prune` | Inspect the vault; read-only by default |
| `index` | `rebuild` | View or rebuild the search index |
| `bind` | `mode` | View or perform binding |
| `projects` | None | List registered projects |
| `promote` | `path` | Copy a note to `Methods/` |
| `jobs` | `jobId`, `retry` | View or retry queue jobs |
| `curation` | `operation` | Read or run curation |
| `hot` | `operation` | View or compact the hot layer |
| `diagnostics` | None | Read this process's decision ring |

`bind` modes:

- `show`: report only, no writes.
- `local`: explicitly bind the current directory; works for ordinary directories too.
- `fork`: create a new identity for a worktree.
- `retain`: confirm the current identity and record a remote hint.

`curation` operations:

- `status`: reads the cursor, memory views, and proposal queue without scanning.
- `scan`: runs one bounded scan immediately.

Proposal review is not part of the tools. A person previews in the **Health → Pending review** panel (the drawer renders the candidate as Markdown), then decides with **Approve…** / **Reject…**; the unchanged review command `dsh-obsidian-mem-review --vault /absolute/path/vault <proposal id>` is another path, and a read-only finding has only **Dismiss…**. The top-level setting `autoReview` (default `true`) enables the plugin's built-in automatic reviewer: it needs `distill.provider` + `distill.model` and is triggered by the DSH host after an automatic curation turn (a manual `operation="scan"` does not trigger it); it judges at most 3 actionable proposals, and only `apply` / `reject` decisions with confidence ≥ 0.8 take effect, recording the decision as `decidedBy: "auto"` and the model id.

`hot` operations:

- `status`: reports capacity, characters per section, entry count, and pointer count.
- `compact`: folds pointer lines and archives the oldest movable entries.

`jobs`'s `retry` only works for jobs that failed terminally.
If the job has saved model output, a retry only re-validates and does not call the model again.
If there is no output yet, the retry calls the model again.

## What to do on failure

| Rejection | Meaning | Action |
|---|---|---|
| `human-owned` | The file belongs to the user | Do not change it; write to `Inbox/` and report |
| `hash-mismatch` | The file changed after it was read | Read it again, then decide |
| `index-not-ready` | The index is still in its first scan | Wait or `mem_admin(action="index")` |
| `hot-over-capacity` | The hot layer has no entries to archive | `mem_admin(action="hot", operation="compact")` |
| `vault-cloud-managed` | The vault is in a cloud-managed directory | Move it to local disk |
| `no-git-root` | The current directory is not a Git repository | `mem_admin(action="bind", mode="local")` |

Full symptom table in [09 Troubleshooting](09-troubleshooting.md).

## Three working rules

1. **Search before guessing.** The vault is authoritative for project conclusions, not conversation memory.
2. **Do not bypass a rejection.** When a tool refuses a write, do not edit the file directly with a shell.
3. **A proposal is not a result.** Curation proposals can only be decided by the health panel's pending-review queue, the review command, and (when enabled) the automatic reviewer; tools cannot approve them.

## Next

You now know each tool's parameters.
The next page explains why writes need transactions and how to recover after a crash.

Next page: [08 Reliability](08-reliability.md)
