# 12 Glossary

## Core objects

| Term | English | Meaning |
|---|---|---|
| 会话 | session | A continuous conversation with its own id |
| 回合 | turn | One complete request and response |
| 项目绑定 | binding | The mapping from a working directory to a vault project directory |
| 指针 | pointer | The `.obsidian-mem` file at the repository root, with four fields |
| 项目标识 | `projectId` | UUIDv4, the stable identity of a project |
| vault | vault | The local directory that holds all Markdown notes |
| 项目目录 | project directory | `Projects/<slug>--<id8>/` |
| hub | hub / MOC | The project home page `index.md`, the entry point to memory |
| frontmatter | frontmatter | YAML metadata at the top of a Markdown file |
| 属性 | property | One key in frontmatter, for example `status` |

## Writes and recovery

| Term | English | Meaning |
|---|---|---|
| 事务 | transaction | A group of file changes that either all succeed or all roll back |
| 回执 | receipt | A durable record of one write or one job |
| 快照 | snapshot | Old bytes saved before a change, in `_meta/.history/` |
| 引导 | bootstrap | Creating the vault skeleton after the first binding |
| 幂等 | idempotent | Repeating the same operation gives the same result |
| 取代 | supersede | Replace an old conclusion with a new note; the old note is kept |
| 争议 | contested | Two conclusions conflict and wait for a person to judge |
| 所有权 | ownership | The basis for deciding whether the plugin may modify a file |
| 热层 | hot layer | `_meta/hot.md`, injected at every session |
| 温层 | warm layer | The rest of the vault notes, retrieved on demand |
| 冷层 | cold layer | `Daily/` logs, searched but not injected |

## Retrieval and curation

| Term | English | Meaning |
|---|---|---|
| 简报 | brief | One page of context injected at session start |
| 逐轮检索 | recall | An index of relevant notes injected at each new prompt |
| 捕获 | capture | Write a completed turn as a pending job |
| 蒸馏 | distillation | Use a model to turn a turn into candidate notes |
| 整理 | curation | Duplicate checking and memory views over read-only Markdown |
| 提案 | proposal | A parked candidate waiting for a review decision |
| 索引 | index | SQLite FTS5 search cache, rebuildable |
| FTS5 | FTS5 | SQLite's full-text search module |
| MOC | Map of Content | A map of content, that is, the project hub |

## Tools and host

| Term | English | Meaning |
|---|---|---|
| DSH | DeepSeek Harness | The host that runs this plugin |
| Cordis | Cordis | DSH's plugin framework |
| MCP | Model Context Protocol | The tool protocol on the Codex side |
| 工具面 | tool surface | The six `mem_*` tools |
| 数据根 | data root | `$DSH_HOME/data/obsidian-mem/` |
| 工作树 | worktree | Another checkout directory of the same repository |
| ADR | Architecture Decision Record | Architecture decision record |
| STE | ASD-STE100 | A controlled English writing standard |

## Frequently asked questions

### 1. Is Obsidian required?

Not required.
The vault is an ordinary Markdown directory that any editor can read.
Obsidian only provides the reading experience and bidirectional-link navigation.

### 2. Can the vault be in iCloud or Dropbox?

No.
On-demand download placeholders make reads fail or block.
The plugin rejects reads and writes with `vault-cloud-managed`.
Keep the vault on a local disk and back it up with a versioned tool.

### 3. Can multiple repositories share one vault?

Yes.
Each project has its own directory, and the registry records all projects.
The write lock applies to the whole vault, so two projects will not interleave writes to shared files.

### 4. How do I move to a new computer?

Clone the repository, copy the vault, and point the new machine's `vaultPath` at it.
The pointer contains no absolute path, and `projectId` stays the same.
If you move only the repository and not the vault, the project bootstraps again.

### 5. Can I recover a note deleted by mistake?

The plugin never deletes notes.
Recovery depends on your backup: Git, Time Machine, or a vault copy.
`_meta/.history/` holds only transaction snapshots; it is not a complete backup.

### 6. Why can't I find content I just wrote?

Search reads the index by default.
When the index has not refreshed, first run `mem_admin(action="index")` to check its status.
If the index is corrupt, rebuild it with `rebuild=true`.

### 7. Are curation proposals applied automatically?

Curation itself does not apply proposals: merging, superseding, and archiving all change the facts.
There are three ways to decide: the panel's **Health → Pending review**, the review command `dsh-obsidian-mem-review`, and the plugin's built-in automatic reviewer (`autoReview` is on by default; it needs `distill.provider` + `distill.model` configured, is triggered by a DSH host automatic curation turn, and applies only to executable proposals with confidence ≥ 0.8). Read-only findings are not applied; the scan retires them when they no longer reproduce.

### 8. Can an agent approve proposals on my behalf?

No.
No tool, and no `mem_admin` action, parameter, or enum value can approve or reject a proposal.
The built-in automatic reviewer is internal to the plugin and bounded; each decision records `decidedBy` (automatic decisions also record the model id), and it is not a tool the agent can call.
The review command requires a real terminal and literal input.

### 9. What does distillation send to the model?

Only a whitelisted projection:

- User messages
- Final assistant text
- Tool names and success/failure markers
- Paths and line numbers with a cap

When `distill.learnHabits` is enabled, a limited project-habit context is also attached.
It does not send plugin injections, reasoning blocks, raw tool output, tool arguments, or credentials.
See [README privacy boundary](../../README.zh.md#隐私边界) for details.

### 10. Can I still read the vault after uninstalling the plugin?

Yes.
The vault is plain Markdown and does not depend on DSH.
After uninstalling, you lose automatic injection and the tools, but the files remain.

### 11. Why is a write rejected as `human-owned`?

The target note's `trust` is `owner`.
This means the file belongs to a person and the plugin cannot rewrite it.
Write the new conclusion to an adjacent note or `Inbox/`, then link to the original note.

### 12. How do I turn off automatic writes first?

There are three ways, with different effects:

| Setting | What it turns off |
|---|---|
| `autoCapture: false` | Stops capturing new turns |
| `distill.dryRun: true` | Keeps distillation but writes only a receipt |
| `autoCurate: false` | Stops automatic curation |

After any change, restart the host.

## Version

- Documented version: 0.2.0
- Code baseline: `3947363`

Back to contents: [README](README.md)
