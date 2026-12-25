# Panel round 5 — startup race / daily sampling / real action receipts (2026-10-31)

**Status: PASS** — all three user-reported bugs were verified with real code paths: the route probe (real
`registerPanelRoute` + real index snapshot) **17 PASS / 0 FAIL**; the real-view probe (real
`lib/memory-panel.js` + real `lib/client.js` styles + real React 18 UMD + Playwright click)
**36 PASS / 0 FAIL**. Total **53 PASS / 0 FAIL**. The running desktop host still executes round 4 code,
so this round is entirely code-only verification (§7).

## 1. Captured bytes

| item | value |
|---|---|
| base commit | `101b3b59efd14ed6d9977618e022dcc05d199f5b` (v0.4.4) + uncommitted working tree |
| `lib/memory-panel.js` | blob `fe487240` · **3,571 lines** · sha256 `4ff118a7…` |
| `lib/client.js` | blob `88393104` · **1,467 lines** · sha256 `85cdb1c3…` |
| `lib/panel-route.js` | blob `163949ce` · **974 lines** · sha256 `1972c016…` |
| `lib/panel-actions.js` | blob `29c07394` · **870 lines** · sha256 `c9313e6b…` |
| `lib/index-db.js` | blob `70b1d7da` · **2,753 lines** |
| index snapshot (round 4 `sqlite3 .backup`) | 8,060,928 B · 1,236 notes · sha256 `472abf1e…` |
| real vault copy | `/tmp/vault-r4-57QdQ7` (read-only; the index dataRoot is mktemp) |
| 371-day overview real route answer | **14,138 B** · sha256 `608aae03…` · activity 371 days 973/142 |
| compact-hot preview / confirm | 800 B / 173 B |
| refresh-digest preview / confirm | 592 B / 312 B |
| screenshots | `scratch/panel-ux-round4/out/` 13 `r5-*.png` |

20 KiB ceiling: 14,138 B — headroom **6,342 B** (228 B more than round 4's 13,910 B, because daily sampling
replaces 8 recent rows with 4 days × 2 rows, with longer titles/dates; still inside the ceiling).

## 2. Method

### 2.1 Route probe (real route + real index, loopback HTTP)

The running host is the round 4 build and cannot reach the round 5 route, so
`probe-route-r5.mjs` uses **shipped code** `registerPanelRoute` to start a real HTTP service on `127.0.0.1`:

- index: copy the round 4 index snapshot **to** the path computed by `indexFilePath(vault copy, mktemp dataRoot)`,
  then open it with the shipped entry `openIndex()` (refresh scans only the copy incrementally); `status.notes = 1236`.
- binding/sessions: consistent with the desktop shape; the four `services.admin` cards come from the live payload, and the hot state is
  overridden as required to **used 5728 / capacity 9000 / trigger 6030**, with the queue emptied.
- All requests go through real `fetch` + the real route handler: `{sessionId, action, ...}`, with
  `content-type: application/json` and `x-obsidian-mem-panel: 1` (the desktop proxy strips Origin).
- The produced real preview/confirm envelopes are used directly as **view fixtures** (see 2.2), so what the browser
  renders is not a hand-written shape but the exact wire the route actually sent.

### 2.2 View probe (real views + real React)

`build-r5-pages.mjs` generates self-contained pages: the real `createMemoryViews` module, the real
`lib/client.js` `/* panel-css:start */…end */` slice, host
tokens extracted from the installed app.asar (including the `--dsw-alias-bg-overlay` / `--dsw-shadow-lv1` added in round 4), and real React 18
UMD. In-page `fetch` is replaced with probe responses dispatched by `action/mutation/token`:

| scenario | payload | assertion |
|---|---|---|
| overview 320/659 | `out/r5-overview-371.json` (real route answer) | multi-day timeline |
| overview-single-day 659 | same envelope, but recent all changed to today (synthetic worst case) | aggregate-only fallback |
| health-hot 659 | `r5-health-fixture.json` (live health + hot overrides 5728/9000/6030) | curation hot-layer pre/sheet/inline receipt |
| health-digest 659 | same health fixture | publish project digest pre/sheet/inline receipt |
| startup 659 | first overview POST returns **bodyless 404**, then succeeds | startup-race notice + retry renders the chart |

`capture-r5-views.mjs` uses Playwright 1.64.1 + `channel:"chrome"` headless (DPR 1) to
click real buttons, wait for React state, and read DOM text/roles/screenshots.

## 3. Route probe results (17/17 PASS)

### 3.1 371-day overview: wire and day-diverse recent

- HTTP 200, **14,138 B ≤ 20 KiB** (headroom 6,342 B); activity is still the real 371 days
  (2025-10-26 → 2026-10-31, created 973 / updated 142).
- recent array: **4 distinct updated days × 2 rows per day** (old behavior: 8 rows all on one day):

| day | rows | activity total (created+updated) | titles |
|---|---|---|---|
| 2026-10-31 | 2 | 23 | 收件箱 / CI 在 Node 27.0.0 上 test/pack.test.js 失败 |
| 2026-10-30 | 2 | 12 | 习惯：块名放不下时换方案而非隐藏名字 / gotcha：index-stats 窗口级互斥让更新柱恒为 0 |
| 2026-10-29 | 2 | 10 | 0.3.x 相对 0.2.x 无需 vault 迁移 / 插件升级后按文件哈希与 import 解析校验 |
| 2026-10-28 | 2 | 7 | release workflow 自动完成版本发布流程 / digest 测试写死 2026-10-27 会让 CI 每天失败 |

Sampling bounds match the code contract: `RECENT_MAX_DAYS = 4`, `RECENT_PER_DAY = 2`,
`RECENT_SCAN_LIMIT = 500` (internal wide page); the wire is still ≤ 8 rows, and the ceiling is unaffected.

### 3.2 Nonexistent sessionId

`POST overview {sessionId:"session-does-not-exist-r5"}` → **HTTP 503**,
`error.code = "session-missing"` (old behavior 404: the browser read it as "route not registered" and showed a restart prompt).
The message stays the generic `memory panel unavailable` and does not leak host-internal state.

### 3.3 Same-origin fence (mutation half)

| request | result |
|---|---|
| read, no Origin | 200 |
| mutation, no Origin and no `x-obsidian-mem-panel` | **403** |
| mutation, no Origin + panel header | **200** (fence lets it through) |
| mutation, matching Origin (`http://127.0.0.1:<port>`) | **200** |
| mutation, mismatched Origin + header | **403** |

### 3.4 Real preview/confirm wire

- compact-hot: preview 200 (800 B) → `warning: "热层暂未超过触发线（5728 / 6030 码点）：本次整理不会搬出任何条目。"`,
  facts `使用 5728 / 9000 码点`, `触发线 6030 码点`, `可搬出 14 / 可归档 14` + three section rows;
  confirm 200 → `{"status":"compacted","moved":0,"folded":0,"reclaimed":0,"used":5728,"capacity":9000,"trigger":6030}`.
- refresh-digest: preview 200 (592 B) → target `_meta/digest.md`, window last 1 day,
  created 45 / updated 5 / sources checked 50; confirm 200 → `{"status":"updated","path":"Projects/dsh-obsidian-mem--05025725/_meta/digest.md","charCount":1625,...}`.

## 4. View renders (36/36 PASS)

### 4.1 Recent-changes multi-day timeline (overview 320 / 659, real payload)

Both widths show **4 groups**, matching the §3.1 wire one-to-one; no page horizontal overflow:

| group | 320px | 659px |
|---|---|---|
| Today | 23 total · showing only the latest 2 · 2 rows | same |
| Yesterday | 12 total · showing only the latest 2 · 2 rows | same |
| 2026-10-29 | 10 total · showing only the latest 2 · 2 rows | same |
| 2026-10-28 | 7 total · showing only the latest 2 · 2 rows | same |

- The day total comes from the activity series (not "2 rows") — consistent with the digest report's 23 for one day.
- `documentElement.scrollWidth === innerWidth` and `.mem-view.scrollWidth === clientWidth`
  (320:320/320; 659:659/659).
- Screenshots: `out/r5-overview-timeline-320.png`, `out/r5-overview-timeline-659.png`,
  `out/r5-overview-top-{320,659}.png`.

### 4.2 Aggregate-only fallback for single-day sampling (synthetic worst case)

After compressing all recent rows to "today": `今天` appears with 8 rows, count `共 23 条` (from the activity series,
not 8), hint `仅显示最近 8 条`; the two earlier active days are added as **aggregate-only groups**:
`昨天 共 12 条` (0 items, no hint), `2026-10-29 共 10 条` (0 items, no hint).
Screenshot: `out/r5-overview-single-day-timeline-659.png`.

### 4.3 Curation hot layer: pre state → preview sheet → inline receipt (health 659)

- pre-click: hot-layer card `.mem-hot-state` = **below trigger line (curation will move no entries)** (`.is-warn`),
  meter `5,728 / 9,000 字符`, meta `触发线 6,030`, no `.mem-action-result`.
- clicking `整理热层` → sheet title Curate hot layer, confirmLabel Curate hot layer, facts include
  `使用 5728 / 9000 码点`, `触发线 6030 码点`, three section rows; warning =
  `热层暂未超过触发线（5728 / 6030 码点）：本次整理不会搬出任何条目。`
- click the sheet's confirm (write button) → the real confirm wire `{status:"compacted", moved:0, ...}`
  is projected by the view into `.mem-action-result` inside the hot-layer card (`role="status"`, `aria-live="polite"`):
  **`未搬出内容：热层 5,728/9,000 字符，未到触发线 6,030（超过触发线后才会归档条目） · 刚刚`**;
  the sheet closes and the button returns to `整理热层`.
- Screenshots: `out/r5-health-hot-pre-659.png`, `out/r5-health-hot-sheet-659.png`,
  `out/r5-health-hot-after-659.png`, `out/r5-health-hot-top-659.png`.

### 4.4 Publish project digest: inline receipt (health 659)

Clicking `发布项目摘要` → sheet title Publish project digest / confirmLabel Write digest, target
`_meta/digest.md`, window last 1 day, created 45 / updated 5 / sources checked 50; after confirm,
the `.mem-action-result` inside today's digest card (role=status):
**`摘要已更新：Projects/dsh-obsidian-mem--05025725/_meta/digest.md（1,625 字符） · 刚刚`**,
sheet closes. Screenshots: `out/r5-health-digest-sheet-659.png`, `out/r5-health-digest-after-659.png`.

### 4.5 Startup race: 404 → notice → retry renders the chart (overview 659)

The first overview POST returns a **bodyless 404** (page fetch stub), and the view does not show the "restart DSH"
fatal copy; instead:

- `.mem-notice` text = **`记忆接口正在启动，正在重试…`**
- `role="status"`, `aria-live="polite"`, class `mem-notice is-stale`,
  **no** `role="alert"`;
- after about 1 s (`STARTUP_RETRY_MS = 1000`) the second overview POST succeeds: 371 heat cells,
  4 timeline groups all render, the notice disappears, and `window.__stubCalls` has exactly 2 overview calls.
- Screenshots: `out/r5-startup-notice-659.png`, `out/r5-startup-after-659.png`.

## 5. Checks summary

| lane | checks | result |
|---|---|---|
| route probe (373 wire / recent / 503 / fence / preview+confirm) | 17 | **17 PASS / 0 FAIL** |
| view renders (timeline 320/659 / single-day fallback / hot / digest / startup) | 36 | **36 PASS / 0 FAIL** |
| Total | **53** | **53 PASS / 0 FAIL** |

Raw assertion logs: `node probe-route-r5.mjs`, `node capture-r5-views.mjs` (commands in §6 below);
evidence JSON: `out/probe-route-r5-report.json`, `out/capture-r5-report.json`.

## 6. Commands

```sh
cd /Users/yukisala/subject/dsh-obsidian-mem/scratch/panel-ux-round4
node probe-route-r5.mjs        # 真实路由 + index 快照：17 PASS / 0 FAIL
node make-r5-fixtures.mjs      # health fixture（hot 5728/9000/6030）+ 单日 fixture
node build-r5-pages.mjs        # 真实视图 + 真实 React 页面（5 个 scenario）
node capture-r5-views.mjs      # Playwright 点击/断言/截图：36 PASS / 0 FAIL
```

## 7. Artifacts (`scratch/panel-ux-round4/`, uncommitted)

- Probes: `probe-route-r5.mjs`, `make-r5-fixtures.mjs`, `build-r5-pages.mjs`,
  `capture-r5-views.mjs`, `r5-health-fixture.json`, `r5-overview-single-day.json`.
- Real wire: `out/r5-overview-371.json` (14,138 B), `out/r5-compact-preview.json`,
  `out/r5-compact-confirm.json`, `out/r5-digest-preview.json`, `out/r5-digest-confirm.json`.
- Reports: `out/probe-route-r5-report.json`, `out/capture-r5-report.json`.
- Pages: `pages/r5-{overview-320,overview-659,overview-single-day-659,health-hot-659,health-digest-659,startup-659}.html`.
- Screenshots (13): `out/r5-overview-timeline-{320,659}.png`,
  `out/r5-overview-top-{320,659}.png`, `out/r5-overview-single-day-timeline-659.png`,
  `out/r5-health-hot-{pre,sheet,after,top}-659.png`,
  `out/r5-health-digest-{sheet,after}-659.png`,
  `out/r5-startup-{notice,after}-659.png`.

## 8. Unverified

- **The running desktop host is still round 4 code**: this round did not reinstall/restart, and clicks in the real Electron sidebar
  were not observed. All assertions target the working-tree source + real React/Chrome rendering + real route handler.
- **Real-service mutations were not executed**: compact/digest preview/confirm are generated by real
  `panel-actions` code, but the `services.admin` hot compact / digest refresh answers were
  constructed from the values the user reported; the real hot file and digest writes were not changed in this round (read-only verification).
- **The startup-race 404 was created by the page stub** (a 404 cannot be injected inside the real host's 1-second startup window):
  the notice copy/role/retry-render logic is real, `~1 s` is the behavior of the code constant `STARTUP_RETRY_MS = 1000`,
  and it was not measured with wall-clock timing.
- The health fixture comes from the live host's health payload (5,572 B shape) with the hot numbers overridden;
  the retry-job path was not clicked in this round (queue empty).
- The single-day aggregate-only fixture is synthetic (the real wire already samples 4 days).
- DPR≠1, Windows/Segoe UI fonts, and <320 or >720 panel widths were not covered.
