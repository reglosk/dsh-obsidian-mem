# 04 Architecture

This page answers two questions:

- How is the code divided into parts?
- Why is it divided this way?

## Two layers: protocol and adapter

| Layer | Contents | Depends on DSH? |
|---|---|---|
| Protocol layer | Vault layout, pointer, frontmatter, note rules | No |
| Adapter layer | Six tools, session hooks, automatic capture and distillation | Yes |

The protocol layer is a pure Markdown convention.
The Codex MCP adapter also reuses `lib/`, so both hosts share the same rules.

## Five code bands

The figure below simplifies 59 JS modules into five bands. The actual layer numbers are 0 to 12.

![Figure 2: module layers. Dependencies can only go downward, not upward or sideways within the same layer](figures/fig-layers.svg)

Figure 2: the five code bands. The figure keeps only the main boundaries.

| Code band | Main modules | Responsibility |
|---|---|---|
| Entry and facade | `index.js`, `tools.js` | Assemble services; keep external import paths stable |
| Orchestration | `services.js`, `hooks.js`, `brief.js` | Tool services, session events, budgeted brief |
| Domain | `memory.js`, `vault.js`, `capture.js`, `hot.js`, `curation-*.js` | Notes, binding, queue, hot layer, curation |
| Foundation | `transaction.js`, `search.js`, `index-db.js`, `frontmatter.js`, `pointer.js` | Transactions, retrieval, parsing, paths |
| Storage | vault Markdown, SQLite index, data root | Persistence |

## Dependency rules

- Each module has a fixed layer number.
- Dependencies can only point from higher layers to lower layers.
- Modules in the same layer cannot import each other.
- New modules must register a layer number and a line budget.

These rules are not just a verbal convention.
`test/architecture.test.js` reads the real import graph and checks layer numbers, cycles, and file size.
If a new module is not registered, the test fails.

The purpose of this is to:

- Prevent circular dependencies.
- Let foundation modules be tested in isolation.
- Make “the file is getting bigger” an explicit decision.

## One assembly

When the plugin starts, `lib/index.js` runs in a fixed order:

1. Validate the configuration. Unknown keys raise an error immediately.
2. If `enabled: false`, return immediately. Nothing is registered.
3. Resolve the single data root `<data-root>`.
4. Create the service collection shared by the six tools.
5. Register the six `mem_*` tools.
6. Register the session hooks.
7. Register the optional memory graph route.
8. Sync bundled skills to `$DSH_HOME/skills/`.

Key constraints:

- `resolveDataRoot()` is called only once. This keeps locks, the index, and the queue from pointing at different directories.
- `ctx.llm` is not a hard dependency. Use `ctx.get('llm')` when needed.
- A failed skill sync only logs; it does not make plugin loading fail.

## Host seams

The plugin depends on only a small set of host capabilities.

| Seam | Usage | On failure |
|---|---|---|
| `ctx.tools.register` | Register the six tools | Tools are not visible |
| `agent/session-start` | Initialize session state | The session can still continue |
| `agent/pre-step` | Inject the brief and retrieval results | No injection for this turn |
| `session/event` | Observe `turn/end` | This turn is not captured |
| `session/flush` | Sweep committed completed turns | Falls back to live capture only |
| `ctx.get('llm')` | Distillation calls the model | The job stays at `deferred` |

The event order comes from measurement, not guesswork.
For details, see `docs/p0-compatibility.md`.

## Module map

| Module | Layer | When you will read it |
|---|---|---|
| `index.js` | 10 | Change assembly order or add services |
| `tools.js` | 9 | Change the external export surface |
| `tool-registry.js` | 4 | Change tool names, descriptions, parameters |
| `services.js` | 8 | Change the behavior of the six tools |
| `hooks.js` | 8 | Change injection timing, session state |
| `brief.js` | 7 | Change brief content, budget, order |
| `capture.js` | 6 | Change capture, queue, retries |
| `distill.js` | 2 | Change the distillation prompt, validation |
| `memory.js` | 5 | Change note rendering, ownership, supersession |
| `vault.js` | 4 | Change binding, bootstrap, registry |
| `transaction.js` | 3 | Change locks, snapshots, publishing, recovery |
| `search.js` / `index-db.js` | 3 / 2 | Change retrieval and indexing |
| `hot.js` | 6 | Change hot-layer capacity and archiving |
| `note-style.js` | 0 | Change note language rules |

## What to read first for a change

| What you want to change | Read first | Related tests |
|---|---|---|
| What appears in the brief | `lib/brief.js` | `test/brief.test.js` |
| Tool parameters | `lib/tool-schema.js`, `lib/tool-registry.js` | `test/tools.test.js` |
| Write semantics | `lib/memory.js`, `lib/transaction.js` | `test/transaction.test.js` |
| Project binding | `lib/vault.js`, `lib/pointer.js` | `test/binding.test.js` |
| Distillation | `lib/distill.js`, `lib/capture.js` | `test/distill.test.js` |
| Retrieval | `lib/index-db.js`, `lib/search.js` | `test/search.test.js` |
| A new module | `test/architecture.test.js` | `npm test` |

When running a single test file, set a temporary `DSH_HOME` first:

```sh
DSH_HOME=$(mktemp -d) node --test test/brief.test.js
```

This keeps the test from writing to the real `~/.dsh`.

## Design trade-offs

- **One data root**: locks, index, queue, and receipts share one directory, so they cannot disagree.
- **One write entry**: all vault modifications go through the transaction engine and can recover after a crash.
- **Thin adapter layer**: DSH and Codex only wire things up; the rules stay in `lib/`.
- **Caches are disposable**: the index and memory view can both be rebuilt. The vault is the source of truth.
- **Refusal over guessing**: configuration, binding, and writes return an error code when they encounter ambiguity.

## Next step

You now know how the code is layered.
The next page follows a real session to see how these modules work together.

Next page: [05 A session](05-session.md)
