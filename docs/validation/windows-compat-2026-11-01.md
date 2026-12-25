# Windows compatibility validation · round 2 (2026-11-01)

**Status: PASS** — the full gate passed on this Windows host, the panel's three views showed **0 layout violations across 432 states (width × DPR × language × theme)** in real Windows Chrome, and Windows performance of the graph at >2,000 nodes was measured for the first time. This round **fixed one Windows-compatibility defect in a test probe** (the real-archive contract case was wrongly skipped on Windows, unrelated to whether npm was installed), and **found no defect requiring a product-code fix**; the two README statements saying "Windows untested" are replaced with measurements from this host.

- Environment: Windows 11 Pro Insider Preview (10.0.26220, build 26220), AMD Ryzen 7 4800H
- Node **v24.20.0** (engine floor 22.22.2), npm **12.0.2**, git **2.56.0.windows.2**
- Repository: `G:\subject\dsh-obsidian-mem` @ `11fe068` (tag `v1.0.4`),
  `core.autocrlf=false`; `.gitattributes`'s `* text=auto eol=lf` pins the checkout to LF
  (spot-check `lib/fs-atomic.js`: CRLF 0 / LF 276)
- Chrome: **156.0.8078.74** (`--headless=new`, Windows x64, DevTools protocol 1.3)
- Previous round's record: `docs/validation/windows-compat-2026-10-28.md` (baseline `feat/memory-v3`,
  7 Windows defect fixes); this round's baseline is 1.0.4; the panel/graph/i18n were all rewritten after that.

---

## 1. Gates (same working tree)

Before the fix, `npm run check` was run once in full to get the baseline and skip list; after fixing the probe, it was re-run:

| command | result |
| --- | --- |
| `npm run check` (lint → format:check → types → prepack → pack:check) | **exit 0** |
| `npm test` (`scripts/run-tests.mjs`, isolated `DSH_HOME`) | **1,476 tests / 1,442 pass / 0 fail / 34 skipped** |
| `node scripts/verify-pack.mjs` | OK (files allowlist 7 entries, 16 required assets, 6 tools registered, 4 names published) |
| `node scripts/verify-tarball.mjs` | OK (**89 entries, 79 lib modules**, every required asset present) |
| `node scripts/build-graph-worker.mjs --check` | **graph worker assets: current** |

Before the fix the same chain was **1,475 / 1,440 / 0 / 35** (full suite separately re-run in 373.6 s); the difference is exactly the skipped `test/pack.test.js` case plus the new probe case (see §3).

---

## 2. Measured platform capabilities (this host, `scratch/win-round/env-probe.mjs`)

| capability | measured result |
| --- | --- |
| file symlink / dir symlink | **EPERM** (non-elevated process lacks SeCreateSymbolicLinkPrivilege) |
| junction | **ok**, and `lstat().isSymbolicLink() === true` |
| `mode & 0o777` after `chmod(0o600)` | **0o666** (NTFS does not express POSIX bits) |
| writing after `chmod(0o444)` | **EPERM**, not EACCES |
| rename over a target "opened by another handle" | **EPERM**; after closing the handle **ok** |
| fsync on a directory fd | **EPERM** |
| a path component is a regular file | **ENOENT** (POSIX is ENOTDIR) |
| `constants.O_NOFOLLOW` | **undefined** |
| regular file nlink | 1 |

Every item agrees with the same set of facts recorded in the 2026-10-28 round — showing that the dispositions made in that round are still necessary and still effective
(`renameWithRetry`, `fsyncDirectory` tolerating EPERM, `parentIsNotDirectory`,
`isPrivateMode`, the refusal path when `O_NOFOLLOW` is absent; see the suite evidence in §7).

---

## 3. This round's fix: the npm-availability probe misjudges on Windows (test coverage defect)

The environment gate for the real-archive contract case in `test/pack.test.js` is:

```js
function npmRuns() {
  const probe = spawnSync('npm', ['--version'], { encoding: 'utf8' })
  return probe.status === 0
}
```

On Windows npm is `npm.cmd`; a shell-less `spawnSync` reports **EINVAL**, so even with npm 12.0.2
installed and `scripts/verify-tarball.mjs` able to pack normally, this case was skipped — so
`the archive this checkout really produces satisfies the contract` never ran on Windows.
Yet the same "run `npm-cli.js` with this Node" resolution was added to `scripts/verify-tarball.mjs` back in 1.0.1
(that was the D7-class fix), while the test separately wrote a bare `spawn('npm')`.

**Fix**:

- `scripts/verify-tarball.mjs`: export `npmCommand()` (its comment states the test probe shares it).
- `test/pack.test.js`: `npmRuns()` uses `npmCommand()`; add a fix-unrelated case
  `the npm probe uses the npm JS entry through this Node, never a shell-less .cmd`,
  pinning "the probe does not spawn `.cmd`".
- Evidence: after the fix, `test/pack.test.js` on Windows is **27/27 pass, 0 skip**; the real-archive case
  passes in 1.8 s and prints `verify-tarball: OK … 89 entries, 79 lib modules`; the whole-repo suite's skips
  drop from 35 to 34, and `npm run check` still exits 0.

---

## 4. Panel layout: real Windows Chrome (`scratch/win-round/`)

### 4.1 Method and matrix

- Views come from **shipped code** `lib/memory-panel.js`'s `createMemoryViews()`; styles are the evaluated **real slice**
  of `lib/client.js`'s `/* panel-css:start */ … /* panel-css:end */`;
  host tokens are extracted by `extract-tokens.mjs` from the installed DSH `app.asar` (both light and dark).
- Views are serialized into static DOM by the repository's own four-hook React stand-in, the same as `test/panel-ui.test.js`
  (the repository has no React dependency), then laid out and measured by **real Windows Chrome**; the 371-day activity fixture
  (production window); the composition Sankey is injected with the measured block width `max(292, width − 28)` for the page width, i.e. the `.mem-ledger`
  width the host ResizeObserver would measure.
- Matrix: **3 views (Overview/Search/Health) × Chinese/English × light/dark × 9 widths (300/320/375/480/590/659/660/720/760)
  × 4 DPRs (1/1.25/1.5/2) = 432 states**, 44 self-contained pages; widths are set with CDP
  `Emulation.setDeviceMetricsOverride` (a real Chrome window has a ~500px floor, so CSS width
  can only come from DevTools device emulation), and fonts are measured after `document.fonts.ready`.

### 4.2 Result: **432 / 432 states, 0 violations**

| assertion | result |
| --- | --- |
| page-level horizontal scroll (`scrollWidth > clientWidth`) | **0** states |
| element outside viewport (except inside a scroll container) | **0** states |
| heat-map geometry | 371 cells = **53 columns × 7 rows**; cell **10×10**; column/row pitch **12/12**; grid **634×82**; 13 month labels, **0 overlap**; at 320px scroll box client/scroll **292/648** (Chinese), **292/666** (English); at 760px the grid is fully visible |
| KPI band | >559px four cells on one row, `space-evenly`: at 590px gap 51.14 and edges 52.13/52.16 (≤1px); ≤559px 2×2 |
| composition Sankey | at 320px Chinese svg=**292**=block width; at 760px Chinese/English svg=**732**=block width; at 320px English svg=**354** > 292, inside the deliberately horizontally scrolling `.mem-sankey-scroll`; SVG text overflow **0** |
| health card figure grid | 6 items → 3 columns × 2 rows; 4 items → 4 columns wide, ≤559px 2×2; 2 items → 2 columns; **empty slots 0** |
| recent-changes vertical line | first group's line starts at the node center (6px less than the group box); the other groups' lines are the same height as the group box (continuous); node center x is consistent |
| DPR independence | document/view/heat grid/sankey/KPI band width differences at DPR 1/1.25/1.5/2 are **≤0.5px** |
| text truncation | the only truncated selector is `.mem-result-title` (CSS explicitly says `white-space:nowrap; text-overflow:ellipsis`; long titles are elided by design), appears in 32 states |

Font facts: the printed element's `font-family` resolves to `-apple-system, BlinkMacSystemFont, "Segoe UI",
sans-serif` → actually **Segoe UI** on Windows; the 26px/600 measured sample width `约定 决策 文档 术语表` =
255.44 px, `515 8 12 2` = 114.54 px, `Windows performance` = 267.87 px.
This round covered the four items named in 1.0.4's unverified list: **Windows fonts, DPR ≠ 1, <320px (300), >720px (760)**.

Screenshots (`scratch/win-round/shots/`): `OverviewView-zh-light-{300,320,659,760}.png`,
`OverviewView-zh-dark-659.png`.

---

## 5. Graph layout performance (measurement of README's "Windows performance at >2,000 nodes untested")

- The subject is the **shipped asset** `lib/graph-worker.js`, loaded exactly as in `test/graph-worker.test.js`
  (`node:vm` + fake `self.postMessage`/`setTimeout`/clock).
- Graph: a deterministic LCG generates "binary local grid + 0.6n random chords", positions uniformly distributed, approximating a real vault's
  neighbour+chord density; each size runs 340 ticks (Obsidian's 300-step alpha schedule + margin),
  measuring wall-clock time per tick.

| nodes | edges | 340-tick total | **median tick** | p95 | max |
| --- | --- | --- | --- | --- | --- |
| **1,236** (real vault size) | 1,974 | 4.04 s | **12.81 ms** | 16.19 ms | 42.49 ms |
| 2,500 | 3,997 | 8.99 s | **28.81 ms** | 34.87 ms | 66.80 ms |
| 4,000 | 6,399 | 15.73 s | **50.69 ms** | 59.01 ms | 128.89 ms |
| 6,000 | 9,599 | 31.26 s | **99.89 ms** | 125.96 ms | 162.88 ms |

All four sizes fully converge (`cooled=true`, correct point counts). The reading is consistent with the 0.4.4 trade-off of "1:1 replication of Obsidian actively
accepting the quadtree collision cost": **1,236 nodes sit exactly at the 60 fps budget edge** (p95 already exceeds
16.7 ms); above about 2,000 nodes the layout is a **slow animation, not broken geometry** (2,500 nodes at roughly a 35 fps tick
rhythm), and this is not a new defect in this round. The README's Chinese and English halves now replace "Windows untested" with this table's numbers; the unverified list
leaves only "drag re-heating at that size" (not measured this round).

---

## 6. Suite skip audit (34 items after the fix)

| reason | count | note |
| --- | --- | --- |
| platform refuses file symlinks (EPERM) | 14 | the 2026-10-28 round split coverage preservable via junction/hardlink into separate cases; the rest can only be skipped |
| no expect(1) / pty helper | 10 | TTY-driven cases; Windows has no Tcl expect or pty helper |
| NTFS does not express POSIX bits / cannot create "unreadable" | 8 | after `chmod(0o000)` still readable; the corresponding refusal branches are covered by injected read-seam cases (transaction / registry / pointer / repo walk) |
| `/dev/fd` is a POSIX view | 1 | pre-existing skip |
| `MARKETPLACE_PROBE_LIVE=1` pre-existing opt-in | 1 | unrelated to Windows |
| **npm probe (fixed this round)** | **0** (was 1) | see §3; after the fix the real-archive case really runs on Windows |

No item was skipped to turn green; the cases added this round brought no new skips.

---

## 7. Existing dispositions for other platforms still effective on this host (evidence)

- Cases needing `renameWithRetry`, `fsyncDirectory` tolerance, `parentIsNotDirectory`, `isPrivateMode` (transaction / curation / diagnostic-journal / receipt, etc.) are all green on Windows (suite 0 fail), showing that the 2026-10-28 round's repairs are still really executed on this machine, not just present in comments.
- Documented Windows limits remain: curation review relies on `O_NOFOLLOW`, which on Windows cleanly refuses with `review-lock-unavailable` (the relevant `test/curation-review.test.js` cases pass on this host; README's "Failure recovery" note is unchanged). Reading, writing, and scanning are unaffected.
- `scripts/build-graph-worker.mjs --check` under this host's npm ci layout outputs `graph worker assets: current` (the check skipped on the previous machine because of pnpm's strict layout really passes here).

---

## 8. Not measured this round (boundaries)

- **End-to-end clicks in the real desktop Electron sidebar** were not run on this host: repository files are hardlink snapshots of the desktop profile, and the tree only loads after a full DSH quit and reopen; this round used real views + real styles + real Windows Chrome layout, not clicking buttons in the host.
- Panel views are serialized by the repository's own React stand-in and then laid out by the browser, **not a real React runtime**; platform-related layout (fonts/DPR/width) is done by real Chrome; the React runtime itself does not participate in layout.
- The Sankey block width was injected from the viewport as "the width the host will measure"; the in-page ResizeObserver measurement was not separately re-verified.
- The graph measured only the initial 340-tick layout cost; **drag re-heating at >2,000 nodes** and >6,000 nodes were not measured.
- Physical monitor scaling was not covered: DPR was emulated via CDP (equivalent for layout), not clicked on a real machine scaled to 125%/150%/200%.
- This round did not re-run macOS/Linux, nor Node 22.22.2 (the engine floor); CI's Windows 22.22.2 / 24.x two matrix legs were all green at the previous commit (`defc6bf`).

---

## 9. Reproduction and artifacts

```sh
# 门禁
npm run check
node scripts/build-graph-worker.mjs --check

# 平台能力 / 图谱性能
node scratch/win-round/env-probe.mjs
node scratch/win-round/graph-bench.mjs

# 面板布局（渲染 44 页 → 真实 Chrome 432 状态 → 断言）
node scratch/win-round/render.mjs
node scratch/win-round/measure.mjs
node scratch/win-round/analyze.mjs   # FAIL: 0
```

All artifacts are in `scratch/win-round/` (`scratch/` is gitignored and not committed): `results.json` (raw measurements for 432 states), `analysis.json` (assertions and summary, `FAIL: 0`), `pages/`, `shots/`.
Changes committed this round: `docs/validation/windows-compat-2026-11-01.md`, `README.md`,
`README.zh.md` + re-recorded hashes in `README.i18n.yaml`, the Unreleased entry in `CHANGELOG.md`,
and the §3 changes to `scripts/verify-tarball.mjs` / `test/pack.test.js`.
