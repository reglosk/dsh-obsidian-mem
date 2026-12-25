# 02 Quickstart

This page takes you through four things: install, restart, write your first memory, and verify the result.
The whole process takes about 20 minutes.

## Prerequisites

| Condition | Requirement | Check command |
|---|---|---|
| Node | `>= 22.22.2` | `node -v` |
| DSH | `0.1.5-rc.2` or `0.1.7-rc.2`, measured as passing | `dsh --version` |
| Git (version control tool) | Implicit binding requires a Git repository | `git --version` |
| Obsidian | Optional, only for reading | None |
| vault directory | Local disk, for example `~/Documents/dsh-memory` | `echo $HOME` |

The Node minimum comes from measurement. `node:sqlite` requires FTS5, and 22.22.2 is the lowest version that has been measured as usable.
For the reasoning, see [README requirements](../../README.zh.md#requirements).

## Step 1: Create the vault directory

Do not point it at an existing personal vault.
The plugin writes project directories and `_meta/` to the vault root. A dedicated directory prevents the two from colliding.

```sh
vault="$HOME/Documents/dsh-memory"
mkdir -p "$vault"
```

If you use a different path, point the plugin's `vaultPath` at it.

## Step 2: Trial-install in a throwaway profile (DSH profile)

This step does not touch your real `~/.dsh`.

```sh
export DSH_HOME="$(mktemp -d)"
dsh plugin --profile memcheck add github:bonerush/dsh-obsidian-mem
dsh --profile memcheck --dump-config | grep -n obsidian-mem
unset DSH_HOME
```

The last command should output three lines, including:

```text
# == dsh-obsidian-mem
- id: obsidian-mem
  name: dsh-obsidian-mem
```

If you do not see `obsidian-mem`, stop here. Check the installation error first; do not continue.

## Step 3: Install into your everyday profile

Replace `web` with the name of the profile you normally use.

```sh
dsh plugin --profile web add github:bonerush/dsh-obsidian-mem
dsh --profile web --dump-config | grep -n obsidian-mem
```

To pin a version, add `#<commit>` after the package name.

Then restart `dsh web` (or your host's start command) and start a new session.

Do not skip either action:

- **Restart the host**: plugin code loads only once per process.
- **Start a new session**: an old session holds the old plugin instance.

If you are developing this plugin, install it from a local path:

```sh
dsh plugin --profile web add "link:$PWD"
```

`link:` does not copy files; changes take effect immediately.

## Step 4: Write your first memory

Open a new session in a Git repository and tell the agent:

```text
Write "The index uses SQLite FTS5, not a vector database" into project memory, type convention.
```

Expect three things to happen:

1. `.obsidian-mem` appears at the repository root. This binding is triggered by the first write.
2. The project directory `Projects/<slug>--<id8>/` appears in the vault.
3. A Markdown note appears under `Conventions/` in that directory.

If the repository already has a pointer, the plugin does not overwrite it. An existing identity always takes precedence.

## Step 5: Verify

| Check | How to check | Expected |
|---|---|---|
| Plugin line is mounted | `dsh --profile web --dump-config \| grep obsidian-mem` | `- id: obsidian-mem` appears |
| Project is bound | Have the agent call `mem_admin(action="projects")` | Reports the current project and vault path |
| Note was written | `ls "$vault/Projects/"` | An `<slug>--<id8>` directory appears |
| Search works | Have the agent call `mem_search` with query `FTS5` | Returns the note just written |
| Brief exists | Have the agent call `mem_brief` | Returns fields such as `text` and `charCount` |

What `mem_brief` returns is exactly the text injected at session start.
If it returns `status: "unbound"`, the current directory is not bound yet.
The common-failures table below gives the next step.

## Step 6: Read with Obsidian (optional)

1. Open Obsidian.
2. Select **Open folder as vault**.
3. Select the vault directory.

You do not need to create files in advance. The plugin generates the skeleton on the first write.
Open the project directory under `Projects/` and start with `index.md`.
The plugin does not write `.obsidian/types.json` and does not change your existing notes.

## A safe start: look first, then open up

Automatic distillation is on by default. It calls a model after a turn ends and writes real notes.
On first use, start by watching:

```yaml
distill:
  dryRun: true
```

Set this in the `config:` of the plugin line. Restart the host after changing it.
`dryRun: true` writes only receipts, not memory notes.
After observing a few turns, change the value to `false` and restart again.

If you have already changed other fields in `config:`, list them together when overwriting.
For the complete field table, see [README configuration](../../README.zh.md#配置).

## Three common failures

| Symptom | Common cause | Where to check |
|---|---|---|
| No `mem_*` in the tool list | The plugin line is not mounted, or the host has not been restarted | [09 Troubleshooting](09-troubleshooting.md) |
| Write is rejected with code `no-git-root` | The current directory is not a Git repository | Use `mem_admin(action="bind", mode="local")` |
| Search returns `index-not-ready` | The index is still in its first scan | Wait for the scan to finish, or run `mem_admin(action="index")` |

The complete symptom table is in [09 Troubleshooting](09-troubleshooting.md).

## Next step

You have now completed your first memory.
The next page explains seven core concepts, so you know why each step is designed this way.

Next page: [03 Core concepts](03-concepts.md)
