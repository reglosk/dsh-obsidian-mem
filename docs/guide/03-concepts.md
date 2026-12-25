# 03 Core concepts

This page explains seven concepts. Each concept is defined only once, in the table below.
Later pages use these words directly.

| Concept | In one sentence | Where it lives |
|---|---|---|
| Repository and vault | Code in the repository, memory in the vault | Two independent directories |
| Pointer | The repository's proof of identity | `<repo>/.obsidian-mem` |
| Project directory | A project's home in the vault | `Projects/<slug>--<id8>/` |
| Note | A fact that can be read on its own | `Docs/`, `Decisions/`, and so on |
| Brief and retrieval | Automatically brings back context; full text on demand | Session messages |
| Three memory layers | Hot, warm, cold | `_meta/hot.md`, vault, `Daily/` |
| Evidence and lifecycle | Conclusions are traceable; old conclusions are not deleted | Note frontmatter |

## 1. Repository and vault

**Repository** holds code, build configuration, README, and license.
**vault** holds project documentation and long-term memory, all in Markdown.

The two directories do not mirror each other automatically.

- Long documents in the repository can stay in the repository.
- Design, decisions, and pitfalls that need long-term retrieval go into the vault.
- The same topic does not need to be written twice, once on each side.

How to decide: a file that makes the code run stays in the repository. A file that helps people remember later goes into the vault.

## 2. The `.obsidian-mem` pointer

The pointer is a JSON (key-value text) file at the Git repository root.
It has only four fields:

```json
{
  "projectId": "05025725-00be-4852-aba6-4854f961cd01",
  "slug": "dsh-obsidian-mem",
  "displayName": "dsh-obsidian-mem",
  "schema": 1
}
```

| Field | Meaning | Changes? |
|---|---|---|
| `projectId` | UUIDv4 (globally unique identifier), the project identity | No |
| `slug` | Used to create the directory at first binding | A label; can change but does not migrate |
| `displayName` | Name shown to people | Can change |
| `schema` | Protocol version | Writes stop if it is unrecognized |

Rules:

- The pointer takes effect only at the repository root. A file with the same name in a subdirectory is not a binding.
- Multiple worktrees (separate checkouts) of the same repository share `projectId` and also share one vault directory.
- Do not edit `projectId` by hand. Use `mem_admin(action="bind", mode="fork")` to change identity.

## 3. Project directory

The project directory name in the vault is:

```text
Projects/<slug>--<projectId first 8 characters>/
```

For example: `Projects/dsh-obsidian-mem--05025725/`.

The directory is fixed at first binding. Renaming the repository or the display name does not move it.
A manually renamed directory is reported, not repaired automatically.

Fixed file names use ASCII, for example `index.md`, `glossary.md`, `hot.md`.
A note's own file name comes from its title and may use Chinese characters.

## 4. Notes and routing

A note is a Markdown file that starts with YAML frontmatter (file metadata).
`type` decides which directory the note goes in.

| type | Directory | Purpose |
|---|---|---|
| `doc` | `Docs/` | Design, reports, guides |
| `decision` | `Decisions/` | Decision records (ADR), with background and consequences |
| `gotcha` | `Pitfalls/` | Symptom, cause, fix, evidence |
| `convention` | `Conventions/` | One convention per file |
| `session-log` | `Daily/` | Append-only session log |
| `hub` / `glossary` | `index.md` / `Docs/glossary.md` | Navigation and terminology |

Distillation candidates below `minConfidence` go to `Inbox/`.

Three writing rules:

- **One fact per file.** If the body exceeds five sentences, split it into multiple notes.
- **The body language follows the title.** If the title is in Chinese, the body is in Chinese too.
- **The `id` is the identity.** The title and path are only navigation; renaming does not create a new fact.

For the complete field table, see [07 Tool reference](07-tools.md#mem_write). It also lists `status`, `trust`, and `assertion`.

## 5. Brief and per-turn retrieval

The plugin has two kinds of injection, with different purposes.

| | Session brief | Per-turn retrieval |
|---|---|---|
| When | Once at session start | On every new user question |
| Content | Hot memory, hub outline, conventions, user habits, recent decisions | Titles and excerpts of at most 3 matching notes |
| Limit | `briefBudgetChars`, default 6000 code points | `recallBudgetChars`, default 900 code points |
| Purpose | Establish global context | Point out notes relevant to the current question |

The brief is injected only once. A failed retrieval does not interrupt the session.
Vault content from both injections is marked as “quoted data”, not instructions.

`injectBrief: false` turns off both injections.

## 6. Three memory layers

| Layer | Location | Injected automatically? | Good for |
|---|---|---|---|
| Hot | `_meta/hot.md` | Yes, every session | 强约束, work in progress |
| Warm | The rest of the vault's notes | No, retrieved on demand | Decisions, conventions, pitfalls, documentation |
| Cold | `Daily/YYYY-MM-DD.md` | No, search only | Session logs, historical details |

The hot layer has a hard cap, default 9000 characters.
It has three controlled zones: `强约束`, `进行中`, and `已完成`.
When capacity is exceeded, the plugin first archives `已完成` entries, then writes the new content.

The hot layer holds only content needed in every session. Long conventions should go in `Conventions/`.

## 7. Evidence and lifecycle

Every conclusion should be able to answer “where did it come from”.

| Field | Value | Meaning |
|---|---|---|
| `source` | `human` / `chat` / `git` / `agent` | Evidence channel |
| `session` | Session id | Which session it came from |
| `assertion` | `stated` / `inferred` / `observed` | Stated by the user, inferred by the model, or verifiable |
| `confidence` | 0 to 1 | Confidence level |

When a conclusion changes, do not overwrite the old note.

1. Write a new note and fill in `supersedes: <old id>`.
2. Mark the old note as `status: superseded` and fill in `superseded_by`.
3. Link the two notes to each other.

When two conclusions conflict and you cannot decide, mark both as `contested`.
The plugin does not choose a winner; it waits for a person to decide.

Under no circumstances are notes deleted. The available exit statuses are `superseded`, `archived`, and `contested`.

## Next step

You now know seven concepts.
The next page looks at how the code is layered and why.

Next page: [04 Architecture](04-architecture.md)
