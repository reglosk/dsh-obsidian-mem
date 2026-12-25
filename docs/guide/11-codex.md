# 11 Codex adapter

Codex cannot install this DSH plugin itself.
The plugin depends on Cordis tool registration and DSH session events, which do not exist in Codex.

The Codex adapter provides four capabilities and explicitly lacks one.

| Capability | Form in Codex | Notes |
|---|---|---|
| Protocol | Agent Skills skill | vault layout, frontmatter, note rules |
| The six tools | MCP (Model Context Protocol) server | Reuses the same `lib/` |
| Session brief | `SessionStart` hook | Injected before the first model call |
| Per-turn related notes | `UserPromptSubmit` hook | Uses the same retrieval strategy |
| Automatic distillation | **Not portable** | MCP has only tools, not turn boundaries |

The memory layer has only one copy of the code.
The MCP server and both hooks import from this repository's `lib/`; there is no second copy.

## Installation

Prerequisites: Node `>= 22.22.2`, and `npm ci` run in the checkout directory.

```sh
npm ci
node codex/prepare.mjs

codex plugin marketplace add "$PWD/codex/marketplace"
codex plugin add dsh-obsidian-mem@dsh-obsidian-mem-local

codex plugin list
codex mcp list
```

`prepare.mjs` is not an optional step.
Codex copies the plugin directory to `~/.codex/plugins/cache/`.
The two generated declaration files must contain absolute paths so they do not break after copying.
After moving the checkout directory, run `prepare.mjs` again.

Expected results:

- `codex plugin list` shows `dsh-obsidian-mem`.
- `codex mcp list` shows `obsidian-mem`.

## Approving hooks

On the first session start, Codex asks you to review the new hooks.

You must approve the `dsh-obsidian-mem` hooks.
Unapproved hooks are **silently skipped**: no error, and no context.

Use this switch only when you trust the code being run.
`--dangerously-bypass-hook-trust` skips the review and prints a warning in the session.

```sh
codex --dangerously-bypass-hook-trust
```

## MCP only

If you want only the tools, not the skill and hooks:

```sh
codex mcp add obsidian-mem --env DSH_HOME="$HOME/.dsh" -- node "$PWD/codex/server.mjs"
```

This variant has no hooks.
No brief is injected automatically at session start.
The agent must call `mem_brief` and `mem_search` itself.

## Behavior differences

| Behavior | DSH | Codex (full plugin) |
|---|---|---|
| Automatic turn capture | Yes | No |
| Automatic distillation | Yes | No |
| Automatic curation | Yes | Only in a trusted `SessionStart` hook |
| The six tools | Yes | Yes |
| Session brief | Yes | Yes |
| Per-turn retrieval | Yes | Yes |
| Write method | Tools and automatic distillation | Mainly explicit `mem_write` / `mem_log` |

Codex has no automatic distillation.
Facts remain only when written explicitly.
This requires the user or agent to actively decide "this must be remembered."

## Hook details

The `SessionStart` hook reads the session working directory, builds the brief, and then outputs a JSON object.

It handles four sources:

| source | Behavior |
|---|---|
| `startup` | Inject |
| `clear` | Inject |
| `compact` | Inject, because compaction loses the brief |
| `resume` | Read the rollout: do not inject again while the brief is still present |

The hook timeout is 15 seconds.
Whether it succeeds or fails, it exits 0 and does not block the session.

The `UserPromptSubmit` hook retrieves related notes on every new prompt.
It uses the same `lib/prompt-recall.js` as DSH.

## Troubleshooting

| Symptom | Check |
|---|---|
| No brief | First check whether the hooks are approved, then check `trustStatus` in `hooks/list` |
| Tools do not exist | Whether `codex mcp list` has `obsidian-mem` |
| A tool reports unbound | Whether the current directory has `.obsidian-mem` |
| Data is written elsewhere | Whether `DSH_HOME` matches the DSH side |
| Broken after moving the directory | Run `node codex/prepare.mjs` again |

Untrusted hooks produce no error.
This is the easiest item to miss.

## Next

You know what the Codex side can do.
The next page is the glossary and frequently asked questions.

Next page: [12 Glossary](12-glossary.md)
