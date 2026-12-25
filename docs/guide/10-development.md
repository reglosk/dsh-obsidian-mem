# 10 Development guide

This page is for people who modify the code.
It covers directories, commands, tests, code rules, and releases.

## Directory map

| Path | Contents | Shipped in the package |
|---|---|---|
| `lib/` | Plugin code, 59 JS modules | Yes |
| `client/` | Message contract for the graph Worker (build input) | No, generated output is in `lib/` |
| `skills/obsidian-mem/` | Portable method skill | Yes |
| `codex/` | Codex MCP adapter and hooks | No |
| `test/` | `node --test` tests | No |
| `scripts/` | Validation, build, and release scripts | No |
| `docs/` | Local maintenance documentation and measurement records | No |
| `research/`, `scratch/` | Research and temporary artifacts | No |

`docs/`, `research/`, `scratch/`, and `AGENTS.md` are not in version control by default.
This documentation set is in `docs/guide/` and is also local documentation.

## Common commands

| When | Command | Effect |
|---|---|---|
| Once | `npm ci` | Install dependencies from the lockfile |
| After code changes | `npm test` | Run the full test suite |
| Before commit | `npm run check:fast` | Checks only the staged area, about 1 second |
| Before push | `npm run check` | Run the complete gate |
| Before release | `npm run prepack` | Tests plus package manifest validation |
| After packing | `npm run pack:check` | Builds a real tarball (package archive) and checks it |
| Optional | `npm run hooks:install` | Install the pre-commit hook |

`npm run check` runs, in order:

1. `eslint .`
2. `prettier --check`
3. `tsc --noEmit` (checks only registered files)
4. `npm test` plus `verify-pack`
5. Builds a real tarball and checks the archive contents

CI runs the same command.
A check that exists only in CI means it passes locally and fails on push.

## Test isolation

`npm test` is not a direct run of `node --test`.
`scripts/run-tests.mjs` does this:

1. Creates a temporary directory.
2. Points `DSH_HOME` at this directory.
3. Runs `node --test test/*.test.js`.
4. Deletes the temporary directory.

So tests cannot write into the real `~/.dsh`.
When writing new tests, still pass an explicit temporary `dataRoot`; do not rely on the default.

Never point tests or manual probes at:

- The real `~/Documents` vault
- The real `$DSH_HOME/data/obsidian-mem/`
- Any note you do not want to lose

Use `mktemp -d` when you need a temporary directory.

## Code rules

- Use ES modules and built-in modules with the `node:` prefix.
- Two-space indentation, single quotes, no semicolons.
- Write JSDoc for exported functions.
- Comments explain "why"; they do not repeat the code.
- There are only two runtime dependencies: `schemastery` and `yaml`.
- Development dependencies are pinned to exact versions.

Architecture rules are also tests:

- Every module has a layer number.
- Dependencies may only point downward.
- Modules in the same layer must not import each other.
- Every file has a line-count budget.

Adding a module requires changing `test/architecture.test.js`.
Doing so makes a "structural change" an explicit decision.

## Type checking is a ratchet (tighten only, never loosen)

`npm run types` checks only files listed in `tsconfig.json` and marked with `// @ts-check`.
Files not in the list are not checked.

`test/repo-hygiene.test.js` guarantees that the two lists agree.
A marker cannot silently stop working.

## Release

This repository does not publish to the npm registry.
A release is one git tag plus one GitHub Release.

| Version change | When | Who |
|---|---|---|
| Patch | Every push into `main` | The workflow, automatically |
| Minor | A feature worth marking | A person, before push |
| Major | A breaking change | A person, before push |

The workflow does this in order:

1. Runs `npm run check` on the commit to be released.
2. Asks the remote whether a tag for this version already exists.
3. No tag: create the tag, publish, and finish.
4. Tag exists: check `## Unreleased`, move entries, increment the patch number, sync the manifest, commit, and publish.

After release `## Unreleased` is empty.
The next time you change `lib/`, add an entry on your own; otherwise the push is rejected.

`prepack` only validates; it does not build.
It does not start Obsidian, does not write to the vault, and does not run `npm pack`.

## README pair rule

`README.md` and `README.zh.md` are authoritatively equivalent.
Both files are English now; a change on one side must be made on the other side in the same change.

After editing, update the hash record:

```sh
git hash-object README.md README.zh.md
```

Write both values back to `README.i18n.yaml`.
A heading linked from the other file needs an explicit `<a id="english-slug"></a>` so the same anchor is reachable from both files.

## Before changing a host seam

For changes involving session events, `ctx.llm`, or injection timing, read first:

```text
docs/p0-compatibility.md
```

That is the measured host fact.
Code comments are not a source of truth.

## Pre-commit checks

```sh
npm run check
git diff --check
```

The first runs the full gate.
The second checks for whitespace damage.

Commit only after it passes locally.
CI runs the same command after a push.

## Next

You know how to develop and release.
The next page covers the Codex adapter.

Next page: [11 Codex adapter](11-codex.md)
