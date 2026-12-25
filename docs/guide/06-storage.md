# 06 Storage layout

This page answers three questions:

- What is on disk?
- Which files can be deleted?
- Which copy is the source of truth?

## Three locations

| Location | Contents | Whose |
|---|---|---|
| Code repository | Source, README, `.obsidian-mem` | Yours |
| vault | Project docs, decisions, conventions, pitfalls | Yours, written by the plugin |
| Data root | Index, locks, queue, receipts, diagnostics | The plugin's |

The data root is `$DSH_HOME/data/obsidian-mem/` by default.
If `DSH_HOME` is unset, it defaults to `~/.dsh`.

Separating the three locations is intentional:

- The vault can be backed up or moved on its own.
- The data root's index and view can be deleted. The queue and proposals cannot.
- After uninstalling the plugin, the vault is still readable.

## Vault layout

```text
<vault>/
├── _meta/
│   ├── user.md                 User habits, read-only
│   ├── registry.md             Project registry
│   ├── log.md                  Write receipts
│   └── .history/               Pre-write snapshots
├── Methods/<slug>.md           Cross-project methods
└── Projects/<slug>--<id8>/
    ├── index.md                Project hub / MOC
    ├── Docs/
    │   ├── glossary.md         Glossary
    │   └── hot-archive.md      Hot memory archive
    ├── Decisions/              ADR-style decisions
    ├── Conventions/            One convention per file
    ├── Pitfalls/               Symptom / cause / fix / evidence
    ├── Daily/YYYY-MM-DD.md     Session log
    ├── Inbox/                  Unclassified
    └── _meta/hot.md            Hot memory
```

Rules:

- Files named by the plugin use ASCII, for example `index.md`, `hot.md`, `log.md`.
- Note file names come from titles and may use Chinese characters.
- Directory depth does not exceed 3 levels. Topic relationships are expressed with wiki links and tags.
- `_meta/user.md` is maintained by you. The plugin reads it and never writes to it.

## Data root layout

```text
<data-root>/
├── index/          Rebuildable SQLite search index
├── locks/          Repository-wide write lock
├── transactions/   Transaction log, used for crash recovery
├── receipts/       Receipts for each write and each job
├── pending/        Jobs awaiting distillation (0700 / 0600)
├── curation/       Curation state
│   └── proposals/  Proposals awaiting review (not rebuildable)
├── diagnostics/    Decision logs without body text (0700 / 0600)
└── processed/      Processed session ranges (0700 / 0600)
```

`pending/`, `curation/`, `diagnostics/`, and `processed/` contain sensitive information.
Their directory permission is `0700` and their file permission is `0600`.
Do not sync these directories to a public location.

## Which files can be deleted

| Path | Can it be deleted? | Consequence |
|---|---|---|
| `index/` | Yes | Rebuilt on the next scan |
| Cursor, records, and memory view in `curation/` | Yes | Rescanned |
| `curation/proposals/` | **No** | Lose work awaiting review |
| `pending/` | Do not delete by hand | Lose turns awaiting distillation |
| `transactions/` | Do not delete by hand | Break crash recovery |
| `locks/` | Delete only the corrupt lock file that an error names | Other writes wait and time out |
| `diagnostics/` | Cleaned up automatically by the plugin | Run files older than 7 days |
| vault notes | **No** | Lose facts |

`_meta/.history/` is recovery material, not a backup.
`mem_admin(action="lint", prune=true)` cleans up expired snapshots under the repository lock.

## Source of truth

| Data | Source of truth | Cache? |
|---|---|---|
| Note bodies | The vault's Markdown | No |
| Search results | vault | The index is a cache |
| Memory view in the brief | vault | The view is a cache |
| Write status | Receipts and the transaction log | No |
| Proposals awaiting review | The data root's `proposals/` | No |
| Graph on the page | vault and index | Yes |

In a conflict, the vault takes precedence.
A corrupt index, a stale memory view, or an empty graph can all be recovered by rebuilding.

## Backup and migration

**Back up the vault.** It contains all memory.
Copy the whole directory with Git, Time Machine, or a tool you trust.

**Do not back up the index.** It is a cache; just rebuild it.
`mem_admin(action="index", rebuild=true)` can rebuild it immediately.

**Move the repository.** A normal clone is enough.
`.obsidian-mem` contains no absolute paths, only four fields.
On the new machine, point `vaultPath` at the new vault; the project identity does not change.

**Rename.** Renaming the repository or the display name does not move the project directory.
The directory name is fixed at first binding.
`mem_admin(action="bind", mode="show")` only reports; it does not change anything.

**Multiple copies.** Worktrees of the same repository share `projectId`.
A true fork (an independent project) uses `mem_admin(action="bind", mode="fork")` to get a new identity.
If you changed the remote repository URL but still want to keep the identity, use `mode="retain"`.

## Local disk restriction

The vault must be on a local disk.
The following directories are rejected for both reads and writes:

- `~/Library/Mobile Documents/` (iCloud Drive)
- `~/Library/CloudStorage/` (Dropbox, OneDrive, Google Drive, and others)

The reason is that on-demand file downloads create placeholders.
A background process reading a placeholder fails in one of two ways: it blocks, or it returns `EDEADLK`.

The rejection code is `vault-cloud-managed`.
To fix it, move the vault to a local disk and update `vaultPath`.

## File ownership

The plugin only changes files it wrote itself. The criteria include:

- `trust: agent`
- `harness: dsh`
- A valid note `id`
- A manifest or hash that matches the last write

The plugin never touches these files:

- `_meta/user.md`
- Notes with `trust: owner`
- External Markdown that the plugin has no write record for

Generated blocks carry a hash marker.
If you manually edit a generated block, the plugin reports a conflict and does not overwrite it.

## Next step

You now know where files live and which ones can be deleted.
The next page is the complete reference for the six tools.

Next page: [07 Tool reference](07-tools.md)
