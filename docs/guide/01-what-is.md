# 01 What is this project

## In one sentence

`dsh-obsidian-mem` is a plugin for DeepSeek Harness (an agent host).
It writes project documentation and long-term memory as plain Markdown (a plain-text format) and stores them in an Obsidian vault.

## The three problems it solves

1. **Sessions are short; projects are long.** When a session ends, decisions and pitfalls are easily lost.
2. **Knowledge is scattered.** Decisions live in chat, conventions live in people's heads, and documentation lives in another directory.
3. **Memory is locked into tools.** Switching agent tools often leaves history unreadable.

The plugin responds with three practices:

- One repository maps to one stable `projectId`; the identity does not change with the directory name.
- Memory is written as ordinary files that any editor can read.
- Each session automatically brings back a one-page brief, and retrieves the full text when needed.

## Three objects

Remember these three objects and you have the project's backbone.

| Object | Location | Role |
|---|---|---|
| Pointer `.obsidian-mem` | Repository root | Proves “which project this repository is” |
| vault | A local directory, for example `~/Documents/dsh-memory` | Stores all Markdown notes |
| Plugin | Inside the DSH process | Reads and writes the vault, injects the brief, curates memory |

![Figure 1: how the repository, plugin, and vault relate](figures/fig-overview.svg)

Figure 1: the repository, plugin, and vault. Arrows show data flow, not the order of process calls.

How to read Figure 1:

- The `.obsidian-mem` pointer in the repository provides the `projectId`.
- The plugin uses `projectId` to find the project directory in the vault.
- The plugin writes Markdown. Obsidian only reads those files.
- The Codex adapter (another agent host, see [11](11-codex.md)) takes a different entry point but reuses the same `lib/`.

## What it does not do

| It is not | Reason |
|---|---|
| An Obsidian plugin | Obsidian does not load it. It only writes to directories Obsidian can open. |
| A note app | No editing interface. Reading relies on Obsidian or any editor. |
| A vector database | Search uses SQLite FTS5 (full-text search), not semantic vector retrieval. |
| A backup tool | Snapshots are only for failure recovery and do not replace backups. |
| A multi-user collaboration system | The threat model is a single user on a local disk. |
| A sync tool | The vault must be on a local disk. Known cloud-hosted directories are rejected. |

## When it fits

| Good fit | Poor fit |
|---|---|
| Long-lived code repositories | Several people writing to the same vault at the same time |
| One person or a small team | Must use a cloud-synced directory |
| Willing to record decisions and pitfalls | Require full automation with no human review |
| Vault on a local disk | Need real-time memory sharing across machines |

## Three boundaries

- **The project is young.** The current version is 0.2.0. The real boundaries are written in [the README's honest limits](../../README.zh.md#honest-limits).
- **Writes are conservative.** The plugin would rather refuse than guess the user's intent. A refusal comes with an error code.
- **Distillation calls a model.** With automatic distillation enabled, the text of completed turns is sent to the model route you configured.

## Next step

You now know what the project does.
The next page installs the plugin and writes your first memory.

Next page: [02 Quickstart](02-quickstart.md)
