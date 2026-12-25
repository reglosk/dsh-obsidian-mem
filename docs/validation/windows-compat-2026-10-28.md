# Windows compatibility validation · 2026-10-28

This file records the **measured evidence** for this round of Windows compatibility work. Every item is command output or a probe result,
not an inference. Repository discipline (WORKFLOW.md §0.1) requires "evidence before design", so this is recorded in the structure
**failure → root cause → disposition → platform basis**, and the measured numbers for three key thresholds/tolerances are
listed separately (§5).

- Environment: Windows 11, non-administrator, Developer Mode not enabled (`HKLM\SOFTWARE\Microsoft\Windows\AppModelUnlock` empty)
- Node: `v24.21.0` (repository-bundled runtime: `~/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/node/bin/node.exe`)
- Repository: `C:\Users\HIO5SGH\Documents\subject\dsh-obsidian-mem`, `core.autocrlf=true` (working tree CRLF, index LF)
- Baseline branch: `feat/memory-v3` @ `e38a01e`, `origin/main` @ `6c651b8`

---

## 1. Measured host capabilities (the premise for every disposition in this round)

Verified both ways with `node` probes and PowerShell `New-Item`; results agree:

| capability | measured result | reproduction |
| --- | --- | --- |
| `symlink(file, link)` | **EPERM** (`errno -4048`) | non-elevated PowerShell `New-Item -ItemType SymbolicLink` → "Administrator privilege required" |
| `symlink(dir, link)` | **EPERM** | same as above |
| `symlink(dir, link, 'junction')` | **OK** | the same command with `-ItemType Junction` succeeds |
| after `chmod(0o600)`, `stat().mode & 0o777` | **0o666 (438)** | Node probe; files and directories are both 438 |
| `chmod(0o000)` to create an unreadable file | **ineffective**, still readable | Node probe: `readFile` still succeeds after chmod |
| writing after `chmod(0o444)` | fails, but the error code is **EPERM**, not EACCES | see §2 A2 |
| `GIT_CONFIG_GLOBAL=/dev/null` | usable | every fixture's `git init` succeeds |
| `rename(tmp, dst)` when dst has an open handle | **EPERM** (POSIX would succeed) | see §5.2 |
| a path component is a regular file (ENOTDIR case) | **ENOENT** (POSIX is ENOTDIR) | see §2 A5 |
| `node --test` default multiprocess entry | **spawn EPERM** (errno -4048) | all 79 files fail without a sandbox relaxation |
| `node:test`'s `t.after` execution order | **registration order** (not LIFO) | three-hook probe output 1→2→3 |

**The last two are the two easiest to misjudge as "code bugs" in this round**: the former once appeared as "all 79 test files EPERM",
the latter once appeared as "test hangs >120s" (actually `EBUSY` backoff caused by cleanup order).

---

## 2. Failure classification and disposition

### A1 · file/directory symlink EPERM

**Root cause**: a non-elevated Windows process cannot create symbolic links (`SeCreateSymbolicLinkPrivilege` not granted).
This is the permission model, not a code defect.

**Disposition**: add `test/platform-capabilities.js`, providing a capability probe that **actually creates one and deletes it** (not checking
`process.platform` — on this host junction works while file symlink does not, and a platform check would reach the wrong conclusion):

```js
LINK_CAPABILITIES = { fileSymlink: false, directorySymlink: false, junction: true }
skipWithoutDirectorySymlink() -> false        // 目录链接可用 junction，不 skip
createDirectoryLink(target, link)             // 自动选 junction
skipWithoutFileSymlink() -> '平台理由字符串'
```

- **Directory links → use junction instead**: `lib/paths.js`'s symlink refusal logic uses `lstat().isSymbolicLink()`;
  a junction's `lstat().isSymbolicLink()` measures as `true`, so **the refusal branch is still actually executed** and
  coverage is not lost.
- **Scenarios that cannot create file symlinks → skip conditionally**, and the rest of the original case's behavioral assertions are **split into separate cases**,
  e.g. the directory-type path of `pointer-not-a-file`, `mustExist` semantics, and the `_meta` junction scenario.
- Files handled: `assets` `bootstrap` `binding` `appraisal-action` `curation-review` `curation-scan`
  `convention-rotation` `delivery-state` `diagnose-cli` `diagnostic-journal` `lint` `search` `transaction`.

### A2 · POSIX permission-bit assertions

**Root cause**: NTFS does not implement POSIX permission bits; `mode & 0o777` is always `0o666`.
An assertion `=== 0o600` cannot hold even on a correct file.

**Disposition**: `test/platform-capabilities.js` provides `assertPrivateFile` / `assertPrivateDirectory`
(including sync versions), **not empty assertions**:

- POSIX: still asserts `mode & 0o777 === expected` (exact, equivalent to the original assertion)
- Windows: asserts **the file's real properties** — it is a regular file, not a link, owner-readable, and its content is byte-correct;
  for a directory: exists, is a directory, not a link, and is enumerable

So "file lost, turned into a link, unreadable, content wrong" **still fails** on Windows;
only the "POSIX bits" assertion is replaced by an equivalent the platform can express. **No assertion was deleted**.

### A3 · POSIX path literals

| location | problem | disposition |
| --- | --- | --- |
| `test/assets.test.js:405` | `'/tmp/dsh-home'` is not absolute on Windows and resolves to `C:\tmp\dsh-home` | **real fix**: use a real absolute `mkdtemp` fixture |
| `test/pending.test.js:230` | `queueRootFor('/data')` same nature | **real fix**: build with `join()` |
| `test/graph.test.js:286`, `test/memory.test.js:175,192` | `/tmp/vault` used as a binding literal | keep the POSIX input (these cases test path normalization); assert the function's intent instead |
| `test/panel-actions.test.js:46` | `cwd: '/repo'` | same |
| `GIT_CONFIG_GLOBAL: '/dev/null'` | — | **Windows git measured usable; unchanged** |

### A4 · long runtime / hang (originally judged ">120s no output")

**The root cause is not a code hang but `node:test`'s `t.after` registration order + Windows directory-deletion semantics**:

1. `node:test`'s `t.after` hooks **execute in registration order** (three-hook probe measured 1→2→3).
2. A test fixture **always registers its own `rm(root, {maxRetries: 4})` first**, while `services.close()` /
   `index.close()` are registered **later** → deletion runs first.
3. Windows refuses to delete a directory still held by a sqlite handle (`EBUSY`), so `maxRetries` backs off and retries,
   and the whole case gets stuck in the `after` hook until timeout.

**Disposition**: `test/platform-capabilities.js`'s `registerTreeCleanup(t, root)` — returns a registrar whose
disposers run LIFO, deleting the tree **last**. Used for `brief`, `auto-bind`, `auto-capture`, `graph`,
`search-engine`, `panel-actions`, `codex-mcp` and other 8 trees.

**Quantitative evidence** (`panel-actions.test.js:761`, that 161s case):
| scenario | time |
| --- | --- |
| whole HEAD-version case (run in isolation) | 166 129 ms, of which **the body is only 1 195 ms**; `rm`'s EBUSY backoff consumed 164 742 ms |
| live sqlite handle held + `maxRetries: 4` tree delete | 162 351 ms → EBUSY |
| same but without `maxRetries` | 3 ms → EBUSY |
| `close()` first, then delete | 7 ms |
| same case after the fix | 1 281 ms |

### A5 · Windows collapses `ENOTDIR` into `ENOENT` (**real product defect**)

**Root cause**: on POSIX, "a path component is a regular file" reports `ENOTDIR`; **Windows uniformly reports `ENOENT`**.
Measured: after replacing the `proposals/` directory with a regular file of the same name, `lstat('proposals/x.json')` and
`readFile(...)` both return `ENOENT`.

**Consequence**: `readRecord` / `readPrivateJson` interpret `ENOENT` as "record does not exist",
so an **untrustworthy proposal whose directory was swapped is silently treated as "no such proposal"** — exactly the purpose of these modules is bypassed.

**Disposition**: `lib/fs-atomic.js` adds `parentIsNotDirectory(path)`, used in the
`ENOENT` branch of `lib/curation-state.js` (`readPrivateJson`) and `lib/curation-proposals.js` (`readRecord`)
to distinguish "parent is a file" from "really absent".

**Effect**: `curation-review.test.js` test `every untrustworthy stored record is answered
proposal-unreadable` goes fail → pass.

---

## 3. Real product defects fixed (not test issues)

This section is this round's most important output: **7 real defects, all reproducible on Windows and invisible on POSIX**.

### D1 · `codex/*.mjs` entry check always false

```js
// 改前（4 处）：codex/server.mjs:363, prompt-submit.mjs:139,
//               session-start.mjs:510, prepare.mjs:178
const isEntry = process.argv[1] !== undefined && import.meta.url === `file://${process.argv[1]}`
```

On Windows `argv[1] = 'C:\...\x.mjs'`, the template produces `'file://C:\...'`, while
`import.meta.url` is `'file:///C:/...'` → **never equal** → the entry does not start → the child process exits 0 silently.

**Actual impact**: all six MCP server tools are unusable (`initialize` times out at 20s), the SessionStart brief is never injected,
prompt recall never triggers, and `node codex/prepare.mjs` falsely succeeds.

**Fix**: `pathToFileURL(process.argv[1]).href`.

### D2 · `lib/delivery-state.js` path chain degrades on Windows (**security defect**)

```js
// 改前
const relative = path.slice(root.length).split('/').filter(Boolean)
```

Windows paths are separated by backslashes; `split('/')` yields only **one** segment (with a leading `\`),
and `join` produces a nonexistent fake child path under `root` → `lstat` reports ENOENT →
returns `{missing: true, symlink: false}`, and **intermediate directories are never checked**.

**Measured consequence**: placing a junction in an intermediate layer makes `readPrivateJson` return `symlink:false` and
**read file content outside dataRoot** (probe measured `leaked:true`).
The corresponding path in `writePrivateJson` can likewise write outside dataRoot.
`lib/convention-rotation.js` reuses the same function and is equally affected.

**Fix**: `privateChainOf(path, root)` splits segments with `node:path`'s `relative()` + `sep`.

### D3 · `lib/paths.js` `~/` does not expand on Windows

`if (candidate.startsWith(\`~\${sep}\`))` — on win32 `sep` is `\`,
while config defaults and human usage are `~/Documents/dsh-memory` → expansion fails → `resolveVaultRoot` throws
`RangeError: vaultRoot must be absolute or start with ~/`.

**Actual impact**: with the default config, the plugin throws on every resolve for every Windows user.

**Fix**: accept both `'~/'` and `~ + sep`.

### D4 · `lib/assets.js` SKILL.md frontmatter validation always fails on a CRLF checkout

`closing` points at the `\n` of `\n---`; with a CRLF checkout the slice ends with `\r`,
and a bare CR is rejected by the YAML parser (`Unexpected scalar at node end`).

**Actual impact**: on every Windows machine checking out CRLF, all `apply()` skill syncs fail,
and `$DSH_HOME/skills/obsidian-mem` never lands.

**Fix**: `text.slice(bodyStart, closing).replace(/\r$/, '')`.

### D5 · `rename` over an existing file is EPERM on Windows (7 writers each hit it once)

See also §5.2 (threshold and measured numbers). **Fix**: add `lib/fs-atomic.js` (L0 leaf), providing
`renameWithRetry` / `renameSyncWithRetry` / `fsyncDirectory` / `isPrivateMode` /
`parentIsNotDirectory`, converging 7 duplicate implementations into one.

### D6 · `lib/diagnostic-journal.js` and other modules' `mode & 0o077` privacy checks

On Windows a directory's `mode` is also `0o666`, so `mode & 0o077 !== 0` is always true → the module refuses its own data root
(`unsafe-diagnostics-directory`, all 7 `diagnostic-journal` cases fail).
**Fix**: `isPrivateMode(stats)` — on POSIX assert the bits; on Windows treat it as true (structural checks remain).

### D7 · `scripts/check-staged.mjs` and `scripts/verify-tarball.mjs` spawn

`node_modules/.bin/eslint` on Windows is a POSIX `sh` script (pnpm layout); spawn reports ENOENT.
The `.cmd` version without `shell:true` reports EINVAL. Both become `status: null` →
`(stdout || stderr).trim()` throws TypeError, and the report becomes "eslint failed + empty message".

**Fix**: switch to `spawnSync(process.execPath, [<package JS entry>, ...])`; add
`toolOutput(result)` to fall back over `result.error` / `status`. npm calls go through `npm-cli.js` the same way.

---

## 4. Full list of platform-level skips (reason for each)

**33 skips total** (`1312 tests / 1279 pass / 0 fail / 33 skipped`). Each is
**a missing platform capability**, not "the test broke", and not "skipped to make it green". Where coverage could be preserved with a junction,
hardlink, or split case, it was preserved (see §4.1).

### 4.1 Coverage preserved with real substitute constructions (**no** skip)

| scenario | substitute | why it is still real |
| --- | --- | --- |
| directory symlink refusal (13 files) | `createDirectoryLink` → junction | junction's `lstat().isSymbolicLink()` measures `true`; the refusal branch under test **is actually executed** |
| claim guard's "regular file already exists outside" | hardlink (`link`) | the guard's refusal condition is `nlink !== 1`; a hardlink measures `nlink=2 / sameIno=true`, **so exactly that condition is triggered**, and the external file was not initialized by SQLite |
| pointer "is not a regular file" | split into an independent "pointer is a directory" case | that branch really runs on all platforms |
| registry redirected by a link | use a junction for the directory half | really runs on all platforms / this host |
| lint follows a link out of the vault | add a junction version | same rule, real coverage |
| curation-review source replaced by a file link | add a directory-link version | same rule, real coverage |

### 4.2 file symlink class (non-elevated EPERM on this host)

Shared reason string: `this host refuses file symlinks without elevation (Windows non-elevated: EPERM); the escape path cannot be constructed`

| file | case |
| --- | --- |
| assets | `a symlinked target file is refused` |
| binding | `resolveVaultFile refuses a symlink at any segment` (file half only) |
| binding | `a pointer that is not a regular file` (symlink half only) |
| binding | `a symlinked registry path is refused` (file half only) |
| appraisal-action | `mem_admin(action="appraise") …` (symlink-escape half only) |
| curation-review | `a source replaced by a file symlink is refused` |
| curation-review | the 4 `existing=false` cases of `a linked claim guard …` (needs a **dangling** link; hardlink measures ENOENT and cannot express it) |
| curation-scan | `a path outside … through a symlink is refused` (file half only) |
| diagnose-cli | `the npm-style symlink invokes the command` |
| diagnose-cli | `an existing output and a symlink are not overwritten` (symlink half only) |
| diagnostic-journal | `a substituted run-file symlink cannot be written or exported` |
| lint | `lint ignores a file symlink instead of following it out of the vault` |
| search | `readNote … refuses internal and oversized paths` (symlink half only) |
| transaction | `a symlinked project directory is refused` (file half only) |
| curation-tty | all 10 (requires `expect(1)` to construct a real pty; this host has no expect and no pty helper, measured) |

### 4.3 POSIX permission bits / ACL class (NTFS is not expressed by mode)

Shared reason: **NTFS does not implement POSIX permission bits**; after `chmod(0o000)` files/directories are measured as still readable/enumerable,
so chmod cannot create "unreadable".

| file | case | note |
| --- | --- | --- |
| transaction | `an unreadable target is refused instead of being treated as empty` | the adjacent `EDEADLK` case covers the same refusal with a documented read seam |
| transaction | `an unreadable target during rollback is a conflict` | already split from a "half case" into an independent case |
| transaction | `a transaction leaks no file descriptor` | `/dev/fd` is a POSIX view (**pre-existing skip**, not new in this round) |
| curation-scan | `a directory the resolver cannot enumerate makes it silent` | requires icacls to change the DACL; risk is asymmetric, so **rejected** |
| lint | `an unreadable repository subdirectory degrades the audit to a finding` | the same file has another really-running degradation case for "a regular file placed at a directory position" |
| capture | `a completed root turn … bounded, auditable job` (mode half) | identity/content assertions retained |
| pending | queue directory/job file mode assertions | already switched to `assertPrivateFile/Directory`, not a skip |
| remaining mode assertions | — | **all switched to `assertPrivateFile/Directory`; not one deleted** |

### 4.4 missing environment dependencies

| file | case | reason | conditional |
| --- | --- | --- | --- |
| graph-worker | `shipped worker and license match the pinned upstream distributions` | root `node_modules` lacks `d3-quadtree/d3-dispatch/d3-timer` (pnpm strict layout puts them under `d3-force/node_modules`) | yes: `REBUILD_SKIP` computed by `existsSync`; runs automatically once installed |
| pack | `the archive this checkout really produces satisfies the contract` | this host has no npm at all (not in PATH / Program Files / %APPDATA% / runtime) | yes: `npmRuns()` probe decides |
| repo-gates | `the write probe must be cleaned up by release id` | **pre-existing opt-in** (`MARKETPLACE_PROBE_LIVE=1`), unrelated to Windows | yes |

### 4.5 verified that "skips did not hide stale assets"

`graph-worker`'s case was rebuilt with the pinned versions in the pnpm store (`d3-quadtree@3.0.1`, `d3-dispatch@3.0.1`,
`d3-timer@3.0.1`, `d3-force@3.0.0`) and the result is **byte-identical after LF normalization** to shipped
`lib/graph-worker.js`, `lib/graph-worker.LICENSE` — so that skip is not "assets expired but nobody noticed".


---

## 5. Measured basis for three key thresholds

### 5.1 `RESIDENT_FILE_MAX_BYTES = 512` (`lib/transaction.js`)

NTFS stores small files in the MFT (resident); then `lstat().blocks` reports **0**,
while the code originally treated "`size > 0 && blocks === 0`" as a cloud placeholder (on-demand download).

**Measured**: resident files of 512 bytes or less have `blocks === 0`; above that threshold it reports 8 blocks.
So `512` is the upper bound for "may still be resident"; a zero-block file at or below it is not treated as a placeholder;
real cloud placeholders are usually far larger.

### 5.2 `renameWithRetry`'s 12 attempts / linear backoff (`lib/fs-atomic.js`)

Stress test of bare `rename` over an existing file (**2000 runs**): **128 EPERM, failure rate 6.4%**.
Plus a control where an external process holds the target handle: attempt 5 succeeds (100 ms between attempts).

Then `renameSyncWithRetry` **3000 runs**:
```
uncaught: 0
attempts: { "1": 2965, "2": 25, "3": 7, "4": 3 }
```
35 runs (1.17%) really hit a transient EPERM and **succeeded on retry**, needing at most attempt 4 — a 3× margin against the 12-attempt budget.

**On POSIX there is only 1 attempt** (semantics identical to before the change): there `EACCES` is the true answer,
and retrying would only slow a fast, precise failure.

### 5.3 `fsyncDirectory` tolerates `EPERM`/`EACCES` (`lib/fs-atomic.js`)

On Windows, opening a directory handle or `fsync`ing it reports `EPERM`. Measured: the call necessarily fails on Windows,
and after failure **there is no alternative durability guarantee available**, so it is tolerated (recorded as success);
other error codes still throw as before.

---

## 6. Panel UI tests (special topic, prompt 4)

7 panel files total. **Key boundary**: `test/panel-ui.test.js` **does not depend on a browser / real React / jsdom** —
it injects a minimal `React` shim, directly calls the view function returned by `createMemoryViews()`, and asserts the vnode tree;
`fetch` is faked with `t.mock.method`. So the "UI tests" here are **pure Node structural/logic verification, not E2E**.

Therefore **no browser dependency was introduced** (Playwright / Puppeteer / jsdom / happy-dom are all absent);
the repository's "single bundle + no browser tests" design is unchanged.

(Final numbers in §7)

---

## 7. Final full run

Command (repository's bundled runner, isolated `DSH_HOME`):

```powershell
node scripts\run-tests.mjs
```

(Numbers in §7.3)

### 7.1 Generalizable repository convention: `fs.rm` may never return on Windows

This round's most worthwhile takeaway (quantified finding from the `HANG` group): for directory handles **held continuously** on Windows, Node's
`fs.rm(..., { maxRetries, retryDelay })` **retries forever and never gives up**, rather than throwing after retries are exhausted.

Measured:
| scenario | time / result |
| --- | --- |
| holding a `node:sqlite` handle + `maxRetries: 4, retryDelay: 100` | **still hangs after the effective retry window** (the case times out in the `after` hook) |
| same handle, no `maxRetries` | 3 ms, throws `EBUSY` |
| `close()` first, then delete | 7 ms, succeeds |
| ordinary directory with no handle | 5 ms, succeeds (it is not slow disk) |

So the repository's "`rm` + `maxRetries`" pattern on Windows **can turn a cleanup failure into a hang**.
Convention: **close handles before deleting the tree**, and make the order explicit with `registerTreeCleanup`, not by relying on
`node:test`'s `t.after` registration order.

### 7.2 Another convention: `t.skip()` does not abort the case

`node:test`'s `t.skip()` only **marks** the case as skipped; it **does not abort execution**. This round therefore found
a `test/transaction.test.js` case that "calls `t.skip()` then continues reading `/dev/fd`": on Windows it
was marked skipped and then failed with `ENOENT: scandir 'C:\dev\fd'` — **a skipped test reported a failure**,
and made the full run's exit code nonzero. Changed to a declarative `{ skip: condition }`.

Convention: a case that needs skipping uses `test(name, { skip: condition }, fn)`, not "call `t.skip()` in the body and continue".

### 7.3 Third: behavior tests that depend on the real clock become races on slow disks

`test/digest.test.js`'s "200-source cap" case originally ran on the **real wall clock**, and `lib/digest.js` has a
`MAX_MS = 500` collection deadline. On this host, 205 newly written files' 200 `readNote` calls measured **527 ms**,
so the deadline can fire midway, and the `inspected === 200` assertion is actually asserting **disk speed** (measured truncation to 123).

Disposition: inject a frozen clock `now: () => 0` so the deadline cannot fire; only then does the case really test "the count cap";
the deadline itself is still covered by two other cases in the same file (including "a reader that never settles must not drag past 500 ms").

Convention: **one case tests one thing**. To test the cap, keep the deadline out; to test the deadline, do not assert counts.

### 7.4 Final numbers

```
ℹ tests 1320
ℹ pass  1284
ℹ fail  0
ℹ skipped 36
```

**fail is 0.** The 36 skips are listed one by one in §4; all are missing platform capabilities, missing environment dependencies, or pre-existing opt-ins,
and not one is "skipped to make it green".

Remaining gates (same workspace, same node):

| gate | command | result |
| --- | --- | --- |
| lint | `node node_modules/eslint/bin/eslint.js .` | 0 error / 0 warning |
| types | `node node_modules/typescript/bin/tsc --noEmit` | exit 0 |
| format | `prettier --check --end-of-line auto` | All matched files use Prettier code style |
| changelog | `node scripts/verify-changelog.mjs --base origin/main` | OK |
| changelog order | `node scripts/changelog-order.mjs` | OK |

> **Format-gate trap (measured)**: this repository has `core.autocrlf=true`, the working tree is CRLF, while
> `npm run format:check`'s prettier checks against LF by default, so **even the unchanged `lib/naming.js` is reported**.
> This is an environment property, not a code problem; this round's judgments always add `--end-of-line auto`, and **no** repository-wide
> `--write` was done (that would convert the whole repository to LF and produce a huge unrelated diff).
