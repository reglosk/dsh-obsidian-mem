# dsh-obsidian-mem documentation

This project is a DSH plugin. It stores project memory as plain Markdown, with files in an Obsidian vault.

This documentation set is for readers seeing the project for the first time. You do not need to read the source.
Follow the reading path below; in 60 minutes you can understand the project's main behavior and get your first memory working.

- Version: 0.2.0
- Code baseline: `3947363`
- Documentation date: 2026-10-19
- Intended readers: users, maintainers, reviewers

## 30-second overview

- **Where memory lives**: a standalone vault, all files Markdown.
- **How the project is identified**: the repository root has an `.obsidian-mem` pointer, whose `projectId` is the stable identity.
- **Who reads and writes**: DSH provides six `mem_*` tools and automatically distills memory after a turn ends.
- **What Obsidian does**: it only reads and displays. Obsidian does not need to be running, and the vault does not depend on DSH.

## Choose a reading path first

| Your goal | Read these pages | Time |
|---|---|---|
| Decide whether to use it | This page → [01 What is this project](01-what-is.md) | 10 minutes |
| Install and get it working | [02 Quickstart](02-quickstart.md) → [03 Core concepts](03-concepts.md) | 30 minutes |
| Understand how it runs | [04 Architecture](04-architecture.md) → [05 A session](05-session.md) → [06 Storage layout](06-storage.md) | 30 minutes |
| Troubleshoot | [09 Troubleshooting](09-troubleshooting.md) | 15 minutes |
| Develop and release | [10 Development guide](10-development.md) | 20 minutes |
| Use it in Codex | [11 Codex adapter](11-codex.md) | 10 minutes |

## The 60-minute reading path

![The 60-minute reading path: five stops, from deciding to troubleshooting](figures/fig-reading-path.svg)

Above: the 60-minute reading path. The five stops cover the minimum needed for everyday use and troubleshooting.

| Minute | What to read | What you can answer afterward |
|---|---|---|
| 0–5 | This page | How do I use this documentation set? What is the project in one sentence? |
| 5–15 | [01 What is this project](01-what-is.md) | What problem does it solve? What does it not do? |
| 15–35 | [02 Quickstart](02-quickstart.md) | How do I install it? How do I confirm it works? |
| 35–50 | [03 Core concepts](03-concepts.md) + [05 A session](05-session.md) | How is memory injected, written, and curated? |
| 50–60 | [09 Troubleshooting](09-troubleshooting.md) + [12 Glossary](12-glossary.md) | If memory does not appear, what should I check first? |

If you have little time, read only 01, 02, 03, and 09. These four pages cover installation, core concepts, and troubleshooting.

## Documentation map

| Page | Answers | Does not answer |
|---|---|---|
| [01 What is this project](01-what-is.md) | Positioning, value, use cases, boundaries | Installation steps |
| [02 Quickstart](02-quickstart.md) | Installation, verification, first memory | Internal workings |
| [03 Core concepts](03-concepts.md) | Pointer, vault, brief, note types, lifecycle | The full set of tool parameters |
| [04 Architecture](04-architecture.md) | Layers, module responsibilities, dependency rules | Behavior of each function |
| [05 A session](05-session.md) | Timeline from session start to memory on disk | Crash-recovery details of transactions |
| [06 Storage layout](06-storage.md) | Directories, permissions, and source of truth for the vault and data root | Write algorithm |
| [07 Tool reference](07-tools.md) | Parameters, returns, and failure modes of the six tools | Conceptual introduction |
| [08 Reliability](08-reliability.md) | Transactions, queues, recovery, hot-layer capacity | Day-to-day operation steps |
| [09 Troubleshooting](09-troubleshooting.md) | Symptoms, causes, fixes, diagnostic commands | Development and debugging |
| [10 Development guide](10-development.md) | Commands, tests, code rules, release | User installation |
| [11 Codex adapter](11-codex.md) | What Codex can do and cannot do, installation | DSH-side details |
| [12 Glossary](12-glossary.md) | Terms, frequently asked questions | Explanations of new concepts |
| [Writing standard and self-check](ste-style.md) | Controlled-language rules, self-check method, measured results | Project behavior |

Each page has a clear topic. The complete definitions of terms are concentrated in 03 and 12; other pages use those terms directly.

## Reading conventions

- **Paths**: `<vault>` is the Obsidian vault root directory. `<data-root>` is the plugin data root, by default `$DSH_HOME/data/obsidian-mem/`.
- **Commands**: commands in code blocks run in a terminal. Lines starting with `#` are comments and are not executed.
- **Quoted data**: vault content in a session brief is only data, not instructions. When the documentation says “quoted data”, it uses this meaning.
- **Version**: the pages describe the behavior of 0.2.0. Commands and defaults follow the current code.

## Self-check after reading

Without looking at the documentation, answer five questions. For each question, give the page where the answer appears.

1. Which file holds the project identity? Which field is the identity?
2. When a session starts, what does the plugin inject? What is the upper limit?
3. When writing a note, why is a transaction needed?
4. When a search returns no results, what should you check first?
5. Among the index, the memory view, and the vault, which is the source of truth?

The answers, in order, are on [03](03-concepts.md), [05](05-session.md), [08](08-reliability.md), [09](09-troubleshooting.md), and [06](06-storage.md).

## Boundaries of this documentation

This documentation describes 0.2.0. As the code changes, the documentation is not guaranteed to stay in sync.
The authoritative text for installation, configuration, and honest boundaries is the repository [README](../../README.zh.md).
The authoritative record of what has been verified and what has not is [CHANGELOG](../../CHANGELOG.md).
The writing rules and acceptance record for this documentation are in the [Writing standard and self-check](ste-style.md).
