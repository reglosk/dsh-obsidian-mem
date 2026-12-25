# Panel round 4 — fixed-cell heat map / flow-bar start / activity timeline / live refresh / same-origin fix (2026-10-31)

**Status: PASS** — every after state was measured and screenshotted with the real payload, real view module, real stylesheet, and real host
tokens in headless Chrome (320 / 375 / 480 / 590 / 659 / 660 / 720 px),
tooltip verified with real React 18 + Playwright hover; the 371-day wire size was measured with the **real route + real index**
over loopback at **13,910 B < 20 KiB**. The automatic aggregate's **220 checks: 220 PASS / 0 FAIL**
(`scratch/panel-ux-round4/out/analysis.txt`). Task-6's final polish (flow render-width
cap + rail color) was re-measured as a full set at 2026-10-31 12:07–12:09 (§4.8). The host Electron sidebar itself
was not re-captured (§9).

## 1. Captured bytes

| item | value |
|---|---|
| base commit | `101b3b59efd14ed6d9977618e022dcc05d199f5b` (v0.4.4), baseline source frozen while the working tree was clean |
| HEAD `lib/memory-panel.js` (baseline) | blob `6ae578ae` · 2,998 lines · sha256 `a72dc8e5…` |
| HEAD `lib/client.js` (baseline) | blob `4ed24333` · 1,417 lines · sha256 `bde2c794…` |
| HEAD `lib/panel-route.js` (baseline) | blob `e5cd9705` · 796 lines · sha256 `721ffe10…` |
| final `lib/memory-panel.js` (including task-6 polish) | blob `98dcccb2` · **3,339 lines** · sha256 `951d7112…` |
| final `lib/client.js` (including task-6 polish) | blob `1c5bb90b` · **1,453 lines** · sha256 `981de491…` |
| final `lib/panel-route.js` | blob `16213797` · **888 lines** · sha256 `01168f38…` |
| final `lib/index-stats.js` / `lib/index-db.js` | blob `41f35d1d` / `10873f12` · sha256 `b39f8ff0…` / `c5d858f9…` |
| live overview payload (days:182, real host) | **10,697 B** · activity 182 days (2026-05-03 → 2026-10-31) · created 973 / updated 142 · sha256 `d0639bb1…` |
| live health payload | **5,391 B** · sha256 `fd19b795…` |
| live index snapshot (`sqlite3 .backup`) | 8,060,928 B · 1,236 notes / 16,248 fm_kv · sha256 `472abf1e…` |
| real 371-day activity series | **6,400 B** · 2025-10-26 → 2026-10-31 · created 973 / updated 142 · sha256 `3d3c5d96…` |
| merged estimated envelope | **13,910 B** · sha256 `c8d39653…` |
| **real route** 371-day answer (`probe-route-371.mjs`) | **13,910 B** · activity 371 days / 973 / 142 / 6,400 B · byte-identical to the merged estimate except `health.lastScan` |
| **real route** 182-day answer | **10,697 B** · byte-identical to the live payload except `health.lastScan` |
| default (no days) 84-day answer | 9,031 B |
| capture pages | overview 7 widths × (static + real-React) + health 4 widths + timeline fixture 1 page + flow 26-week window fixture 7 widths |
| screenshots | `scratch/panel-ux-round4/out/` 174 PNGs total (after 126 / baseline 41 / other 7) |

Size gate: 20 KiB = 20,480 B. The real 371-day envelope is **13,910 B**, headroom **6,570 B**; the live
182-day payload is 10,697 B, and extending it to 371 days adds only **3,213 B** (activity 3,187 → 6,400).

## 2. Method

All scaffolding is in `scratch/panel-ux-round4/` (`scratch/` is ignored by .gitignore and not shipped),
copied from round 3's `/tmp/panel-ux` with paths pointed at the repo and this directory. Baseline source files were frozen with `git show HEAD:`
before anyone touched `lib/`, as `head/memory-panel-head.js` and `head/client-head.js`,
so before/after use **the same builder**, changing only the view source and payload.

### 2.1 Payload (real host)

```sh
curl -sS -o scratch/panel-ux-round4/live-overview-182.json -X POST \
  http://127.0.0.1:52074/obsidian-mem/panel \
  -H 'content-type: application/json' \
  --data-binary '{"sessionId":"session-3aca8158-1224-438e-b552-e5e3eb6572d5","action":"overview","days":182}'
# -> HTTP 200, 10,697 bytes
```

The desktop host proxy strips Origin when forwarding (the root cause of item 5), so this curl reproduces the **desktop shape without Origin**;
read requests return 200 under `trusted()`'s existing tolerance. The currently running host still uses the pre-reinstall old route
(`ACTIVITY_DAYS_MAX = 182`); 371-day behavior is proved by the production-path probes in §2.3/§2.4.

### 2.2 Real 371-day series (not a fixture)

`sqlite3 "<live index>" ".backup scratch/panel-ux-round4/index/index.db"` takes a consistent snapshot
(checkpointing the WAL too, to avoid copying only the .db and losing 4 MB of un-checkpointed transactions), then uses **shipped code's**
`activityWindow()` / `bucketActivity()` / `normalizeActivityRow()` (`lib/index-stats.js`)
to aggregate from `notes` + `fm_kv`:

- First recompute the **182-day** window and compare it field by field (from/to/days/created/updated) with the live payload's `activity`:
  **equal**.
- Then extend the same 973-row series to **371 days**: 2025-10-26 → 2026-10-31, created 973 / updated 142.
  Event distribution: created has only 22 non-zero days, updated 7; of the 53 Sunday-first weeks, only weeks 47–52 have data
  (201/0, 408/98, 149/0, 87/3, 6/0, 122/41), and the first 47 weeks are all empty — this is exactly the real shape needed by item 2
  "flow bars start from the left" and item 3 "initially scrolled to the right end".
- `prep-payload-371.mjs` replaces the 371-day series into the live envelope's `value.activity`, producing
  `overview-371.json` (13,910 B) — every byte except activity is the host's real answer.

### 2.3 Shipped-reader probe (can the production read path accept a 371-day window)

Found and reported a real production break: the route's `readActivity()` calls
`index.activity({ scope:'project', days })`, while `lib/index-stats.js`'s
`MAX_ACTIVITY_DAYS = 365` throws `RangeError`, and the route's `catch` returns `activity: null` —
changing only the route's `ACTIVITY_DAYS_MAX` to 371 would leave the real host's heat map/flow bars **with no data**.
The Lead assigned the index-side fix to task-2 (`MAX_ACTIVITY_DAYS` 365 → 371, `index-db.js` JSDoc,
`test/index-stats.test.js` boundary), which landed.

`probe-shipped-reader.mjs` verifies with the **production entry point** (not just the unit tests):

```
openIndex({ vaultRoot: <真实 vault 的临时副本>, dataRoot: <mktemp>, backend:'sqlite',
            projectId:'05025725-00be-4852-aba6-4854f961cd01' })
  -> status: backend=sqlite ready=true notes=1236
  -> activity({days:182}) 与实时 payload 逐字段相等: TRUE
  -> 修复前: activity({days:371}) -> RangeError: activity days must be an integer between 7 and 365
  -> 最终树: activity({days:371}) -> 371 天, 973/142, 6,400 B, 与快照复算序列相等: TRUE
```

The real vault is read-only, not written: the index is rebuilt on a copy at `/tmp/vault-r4-*`, and dataRoot is `mktemp`;
evidence in `out/probe-reader-pre.txt` / `out/probe-reader-final.txt`.

### 2.4 Shipped-route probe (real 371-day wire size)

The running host still uses the old route, so curl cannot reach 371 days. `probe-route-371.mjs` therefore uses **shipped code**
`registerPanelRoute` to start a real HTTP route on loopback, with `services.indexForBinding` returning
the real index from §2.3 (vault copy + temporary dataRoot); the four `services.admin` cards are fed from the live payload's
own values (`jobs`/`hot`/`digest` are only projected by the route; the content is not fabricated), and `resolveBinding`
returns the same binding as the live payload (vaultRoot uses the real path, only so `projectOf()` outputs
the display shape `~/Documents/dsh-memory`). Final tree re-run:

| request | bytes | Conclusion |
|---|---|---|
| `days:182` | 10,697 | differs from the live payload only in `health.lastScan` (a newly opened index rescans; that field always moves; byte-identical after normalization) |
| `days:371` | **13,910** | activity 371 days / 973 / 142 (6,400 B) · **< 20 KiB** (headroom 6,570 B) |
| no days | 9,031 | activity 84 days; the design-window regression is unchanged |

Same-origin fence matrix (the server half of item 5): read without Origin → 200; mutation without Origin and header →
403; without Origin + `x-obsidian-mem-panel: 1` → 400 bad-request (**fence let it through**, later parameter validation
rejects); wrong Origin + header → 403 forbidden. Evidence `out/probe-route-final.txt`,
`out/probe-route-report.json`, `route-overview-371.json`.

Key point: `route-overview-371.json` (the route's real answer) and `overview-371.json` (live payload +
recomputed activity estimate) are **byte-identical except health.lastScan** — wire size is no longer an estimate.

### 2.5 Rendering and measurement

- **Views and styles are shipped code**: real `createMemoryViews`, the
  `/* panel-css:start */…end */` slice from `lib/client.js`, and host tokens extracted from the installed DSH app.asar
  (`tokens.css`); the shell's tabbar/searchbar/mem-view match `lib/client.js`'s structure.
  Tokens were supplemented once when the Lead reviewed the UI diff: the new tooltip uses `--dsw-alias-bg-overlay`
  (= `--dsw-static-neutral-bluish-150:#e9ecf2`), tooltip/confirm sheet use `--dsw-shadow-lv1`;
  all three were re-extracted from the same app.asar before capture (in the light theme lv1 is `0 2px 4px 0 #0000000d`
  = `rgba(0,0,0,.05)`; round 3's capture script had `0 1px 2px .06`, which was wrong), otherwise the tooltip
  would have a transparent background and the screenshots would understate the design.
- **Two builders**:
  - `build-pages.mjs`: a four-hook React stand-in serializes the virtual tree into static HTML (for geometry measurement),
    pages served over `file://`;
  - `build-react-pages.mjs` + `capture-after-react.mjs`: **real React 18 UMD**
    (installed in `scratch/panel-ux-round4/runtime/`, capture-only, not shipped) mounts the real view module,
    pages served over loopback HTTP — hover tooltip, initial scroll position, and scroll-hide **behaviors** must
    run in a real DOM.
- **Measurement**: Playwright 1.64.1 + `channel:"chrome"` headless, DPR 1;
  `getBoundingClientRect` / `getComputedStyle` / SVG attribute reads, screenshots per width;
  at each width also check `documentElement.scrollWidth == innerWidth` and
  `.mem-view.scrollWidth == clientWidth` (the page itself must never scroll horizontally).
- The static builder's inline style serialization was corrected during the final polish re-measurement: it previously wrote
  `style={maxWidth}` as `maxWidth:` (invalid CSS, dropped by the browser), so on the static page the
  flow showed no cap (measured 81px bar width), while the real React page correctly applied `max-width` (24px).
  After the fix, the static and real-React pages give the same numbers (§4.8); this record uses the corrected capture.
- Automatic aggregation: `analyze-after.mjs` reads all JSON and produces **220** PASS/FAIL checks
  (`out/analysis.txt`); every number in this record is recomputed from those artifacts, not hand-copied.

### 2.6 Multi-day timeline fixture

The live payload's 8 recent rows are **all "today"** (2026-10-31), so it only renders 1 group,
which is not enough to observe rail continuity across groups. `make-timeline-fixture.mjs` replaces only the `updated` values of `value.recent`
with today/yesterday/10-29/10-29/10-29/10-21/09-30/null, while all other fields (including activity) remain
the real 371-day envelope, producing `overview-timeline-fixture.json` (13,902 B). The live payload verifies
the single-group shape, and the fixture verifies the 6-group rail geometry; both are labeled by source in the record.

## 3. Before (baseline: HEAD 101b3b5 + live 182-day payload)

| panel px | heat grid w | cols | cells | cell px | pitch px | flow viewBox | first bar x | recent rows | page overflow |
|---|---|---|---|---|---|---|---|---|---|
| 320 | 292 | 12 | 84  | 22.50 | 24.50    | 0 0 140 80 | 72  | 8 | none |
| 375 | 347 | 15 | 105 | 21.27 | 23.2656  | 0 0 176 80 | 108 | 8 | none |
| 480 | 452 | 19 | 133 | 21.89 | 23.8906  | 0 0 224 80 | 156 | 8 | none |
| 590 | 562 | 24 | 168 | 21.50 | 23.50    | 0 0 284 80 | 216 | 8 | none |
| 659 | 631 | 26 | 182 | 22.34 | 24.3438  | 0 0 308 80 | 240 | 8 | none |
| 660 | 632 | 26 | 182 | 22.38 | 24.375   | 0 0 308 80 | 240 | 8 | none |
| 720 | 692 | 26 | 182 | 24.69 | 26.6875  | 0 0 308 80 | 240 | 8 | none |

- The baseline heat map is a "12–26-week tail slice that grows with width": cells 21.27–24.69 px, not fixed, with no scroll
  container/month/weekday labels/hover tooltip; the payload has only 182 days, and 320px draws only 84 cells.
- The baseline flow bars start at the window's left edge: first bar x = 72/108/156/216/240/240/240 (leading empty weeks take x);
  the baseline SVG is a bare `width:100%` with no cap, so bars are stretched to 15.77–17.97px (different at each 320→720).
- The baseline "recent changes" is a flat 8-row `.mem-recent` list (each row h≈57.69), with no timeline.
- Baseline health: the document width equals the viewport at every width; the five sections' y/h are exactly the same at all widths
  (y=337.19/500.56/570.75/864.31/1088.88, h=139.38/46.19/267.56/200.56/149.06).
- Screenshots: `out/baseline-overview-{top,heat,flow,recent}-{w}.png`,
  `out/baseline-health-top-{w}.png`; measurements `out/measure-baseline-{overview,health}.json`.

## 4. After (final working tree)

### 4.1 Heat map: fixed 10px calendar (item 3)

All widths use a uniform 53 columns × 371 cells, cells **10×10 px**, pitch **12 px** (gap 2 px), grid height
**82 px** (7×10 + 6×2); the container varies between 292–692 px, and the calendar is a fixed 634 px wide + 14 px weekday gutter =
648 px canvas; **only `.mem-heat-scroll` scrolls horizontally; the page itself never overflows**.

| panel px | before (cols/cells/cell) | after (cols/cells/cell) | heat scroll box client/scroll (max) | page overflow |
|---|---|---|---|---|
| 320 | 12 / 84 / 22.50 px | 53 / 371 / 10×10 px | 292 / 648 (356) | none |
| 375 | 15 / 105 / 21.27 px | 53 / 371 / 10×10 px | 347 / 648 (301) | none |
| 480 | 19 / 133 / 21.89 px | 53 / 371 / 10×10 px | 452 / 648 (196) | none |
| 590 | 24 / 168 / 21.50 px | 53 / 371 / 10×10 px | 562 / 648 (86) | none |
| 659 | 26 / 182 / 22.34 px | 53 / 371 / 10×10 px | 631 / 648 (17) | none |
| 660 | 26 / 182 / 22.38 px | 53 / 371 / 10×10 px | 632 / 648 (16) | none |
| 720 | 26 / 182 / 24.69 px | 53 / 371 / 10×10 px | 692 / 692 (0, calendar 44px narrower than body) | none |

- **Initial scroll position**: after real React mounts, `scrollLeft` equals `maxScrollLeft` directly
  (320:356, 375:301, 480:196, 590:86, 659:17, 660:16; 720 has no scroll, so 0) — the first screen lands on the current week.
- **Scrolling stays in its own box**: in both scrollLeft 0 and max states, `documentElement.scrollWidth`
  always == viewport (320:320, 375:375, 480:480, 590:590, 659:659, 660:660, 720:720);
  at scrollLeft=0 the first cell is at x=28 (inside the box), and at max the last cell's right edge == the box's right edge (320:306, 375:361…).
  Screenshots `out/after-overview-heat-{320,375}-scroll-{zero,max}.png` and
  `out/after-react-{320,375}-heat-scroll-{zero,max}.png`.
- **Month labels**: 13 (October 0px, November 36, December 72, January 120, February 168, March 216, April 276,
  May 324, June 384, July 432, August 480, September 540, October 588), pairwise non-overlapping at all widths
  (closest gap > 2px), following GitHub's "first + month change with ≥3 columns since the last labeled column" rule.
- **Weekday labels**: gutter width 14px; rows 2/4/6 are Mon/Wed/Fri (Sunday-first).
- **meta / aria / legend**: meta = `近 53 周（371 天）· 本周 6 天有更新 · 合计 1115 条`;
  aria-label = `近 53 周活动，共 1115 条，峰值 322`; legend = hover to view each day + Few + 5 `is-l0..is-l4` swatches + Many; every cell keeps the `<date> · n 条` aria-label and `.mem-sr`
  text; **no cell has a native `title`** (371/371 cells have sr text, 0 cells have title).
- Screenshots: `out/after-overview-heat-{w}.png`, `out/after-react-{w}-heat-{zero,max}.png`.

### 4.2 Tooltip: find defect → fix → re-measure (item 3's clamp)

In this round's validation, real Chrome once measured a **clamp defect** (reported to panel-ui): the old implementation clamped the
**center point** into `[16, clientWidth-16]`, while CSS uses `translate(-50%)` + `white-space:nowrap`,
so a ~120–125px box overflowed by about half its width at both ends. At 320px before the fix:

| hover | tooltip rect | `.mem-heat` rect | Conclusion |
|---|---|---|---|
| leftmost visible cell (scrollLeft 0) | x=-29.55 .. 95.55 | x=14 .. 306 | **left overflow 43.5px (already outside the viewport)** |
| rightmost visible cell (scrollLeft max) | x=229.88 .. 350.13 | x=14 .. 306 | **right overflow 44.1px** |

panel-ui changed it to **two-pass box-edge clamping** (first frame estimates by glyph count; the layout effect re-clamps with
the measured `getBoundingClientRect().width`: centre = round(max(w/2+6, min(anchor, box-w/2-6))),
and stores the width in state to avoid jitter). Final tree re-measurement (real React 18 + Playwright hover):

| width | scenario | tooltip rect | box headroom (left/right) | inside |
|---|---|---|---|---|
| 320 | leftmost cell | x=20.45 .. 145.55 | 6.45 / 160.45 | yes |
| 320 | rightmost cell | x=179.88 .. 300.13 | 165.88 / **5.87** | yes |
| 375 | leftmost cell | x=20.45 .. 145.55 | 6.45 / 215.45 | yes |
| 375 | rightmost cell | x=234.88 .. 355.13 | 220.88 / **5.87** | yes |
| 720 | rightmost cell (no scroll) | x=579.88 .. 700.13 | 565.88 / **5.87** | yes |

- Text form is correct: recorded `2026-09-24 · 89 条`; zero record `2025-10-26 · 无记录`;
  rightmost cell `2026-10-31 · 23 条` (19 created + 4 updated on the same day, not double-counted, still 23).
- Show/hide: appears on hover; disappears after `.mem-heat-scroll` scrolls; disappears after mouseleave
  (verified at 320/375/480/590/659/660; at 720 no scroll can be triggered, so that state stays visible — no scroll event).
- Screenshots: `out/after-react-{320,375}-tip-{nonzero,zero,edge-left,edge-right}.png`.

### 4.3 Flow bars start from the left (item 2)

The real 371-day data has only 6 weeks with events (weeks 47–52); before the fix they were drawn at the window's right edge;
the final tree's after: `viewBox 0 0 68 80`, **firstBarX = 0**, lastBarRight = 68, 8 rects
(6 weeks × 2 series; zero-value weeks draw no bar), zero line `y1=y2=40`, no `rx`. The meta uses the cropped week count:
`近 6 周净增 831` (created 973 − updated 142), consistent at all 7 widths.

After task-6 polish, render width has a cap: SVG `max-width = viewBoxWidth × 3` (`FLOW_RENDER_SCALE = 3`),
CSS still `width:100%` → a 6-data-week window renders **204px** (68×3) at **all** 7 widths, bars
**24px**, left-aligned (leftInset 0), no longer stretched with the panel (old behavior: 320px had bar widths on the order of 81px).
Screenshots: `out/after-overview-flow-{w}.png` (overwritten with the capped version after re-measurement).

### 4.4 Recent changes → activity timeline (item 4)

The live payload (all 8 items "today") renders 1 group: `今天 / 8 条`, 12px accent dot
(`rgb(65,118,230)`, 2px `rgb(255,255,255)` ring, radius 16px) + a 1px
`color-mix(in srgb, var(--dsw-alias-label-secondary) 22%, transparent)` `::before`
rail (computed `color(srgb 0.380392 0.4 0.419608 / 0.22)`, height 395.5px, covering the whole group), with 8 items
inside, each with a 6px dot + title + `<typeLabel> · <statusLabel>`.

Cross-group continuity was measured at 720px with the 6-group fixture from §2.6:

| group | Today | Yesterday | 2026-10-29 | 2026-10-21 | 2026-09-30 | Unknown |
|---|---|---|---|---|---|---|
| count | 2 items | 1 item | 2 items | 1 item | 1 item | 1 item |
| node y | 1263.19 | 1392.56 | 1477.25 | 1606.63 | 1691.31 | 1776 |

- All 6 node centers x are 20 (spread 0); adjacent group boxes touch top/bottom (gap 0, chained);
  each group's `::before` height == that group's box height (the first group is 6px less by CSS, i.e. the line starts 6px above the node),
  and the whole rail is continuously covered by adjacent boxes + 1px lines, with no break.
- Ordering: newest→oldest dates, `未知` always last; date labels today/yesterday/YYYY-MM-DD are all correct.
- Screenshots: `out/after-overview-timeline-{w}.png`,
  `out/after-fixture-overview-timeline-720.png`.

### 4.5 Verification boundaries for live refresh (item 1) and the same-origin fix (item 5)

- The **server fence** of item 5 is proved by the real route matrix in §2.4 (no Origin + header passes; no header
  403; wrong Origin 403); the **client**'s `x-obsidian-mem-panel: 1` is pinned by task-1's two-source test
  (owner report; this record did not send a real mutation in the browser — the desktop host is still the old build).
- Item 1's server refresh throttling and the client's 15s silent polling are covered by task-1/task-2 unit tests
  (owner report); this round's screenshots do not wait for the 15s poll, so **the end-to-end live-refresh behavior was not measured in this record** (§8).

### 4.6 Health view regression (320 / 375 / 659 / 720)

All 4 widths have no horizontal overflow (doc/client equal), and the five sections' y/h are **exactly the same** as baseline
(y=337.19/500.56/570.75/864.31/1088.88, h=139.38/46.19/267.56/200.56/149.06) —
this round's changes did not incidentally change the health view layout. Screenshot `out/after-health-top-{w}.png`.

### 4.7 Automatic check summary

`analyze-after.mjs` runs **220** assertions over all before/after/fixture/flow26/health/react JSON:
**220 PASS / 0 FAIL** (`out/analysis.txt`). Coverage: no page horizontal overflow, fixed 53×7 calendar /
10px cell / 12px pitch / 82px height, months non-overlapping, weekdays Mon/Wed/Fri, heat meta/aria/legend,
initial scroll to the right end, both scroll states not widening the page, flow firstBarX=0 + viewBox 68 + meta, tooltip
appear/clamp/scroll-hide/mouseleave-hide/no native title/371 cells sr text, timeline 6-group order and counts/
concentric nodes/continuous rail/6px item dots, health sections identical to baseline, wire size < 20 KiB,
182-day route answer == live payload (lastScan normalized).

### 4.8 Final polish re-measurement (task-6, 2026-10-31 12:07–12:09)

panel-ui added two polish changes in task-6, triggering a full-set re-measurement. Re-measured tree:
`lib/memory-panel.js` blob `98dcccb2` · 3,339 lines · sha256 `951d7112…`;
`lib/client.js` blob `1c5bb90b` · 1,453 lines · sha256 `981de491…` (other files unchanged).

**(a) Render-width cap for created and updated series.** `flowBars` adds inline
`max-width = viewBoxWidth × FLOW_RENDER_SCALE` (3) to the SVG; CSS stays `width:100%`.
Real 6-data-week payload (viewBox 68):

| panel px | svg clientWidth | max-width | container width | bar width (rendered) | scale | left inset |
|---|---|---|---|---|---|---|
| 320 | **204** | 204px | 292 | **24 px** | 3 | 0 |
| 375 | **204** | 204px | 347 | **24 px** | 3 | 0 |
| 480 | **204** | 204px | 452 | **24 px** | 3 | 0 |
| 590 | **204** | 204px | 562 | **24 px** | 3 | 0 |
| 659 | **204** | 204px | 631 | **24 px** | 3 | 0 |
| 660 | **204** | 204px | 632 | **24 px** | 3 | 0 |
| 720 | **204** | 204px | 692 | **24 px** | 3 | 0 |

All 7 widths have identical numbers (no longer stretched with the panel); the SVG is left-aligned, and firstBarX remains 0;
the real React page measured the same set with `getBoundingClientRect()` (svg 204 / bar 24).

**(b) Long windows still fill the body.** 26-data-week fixture (`overview-flow26-fixture.json`,
synthetic activity: only the last 26 weeks have events; other fields are still the real payload). The layout is a
**width-driven window**: narrow panels draw only 12–24 weeks, and 659/660/720 fill all 26 weeks (viewBox
`26×12−4 = 308`, cap `924px`):

| panel px | weeks drawn | viewBox | max-width | svg clientWidth | container width | bar width | fills? |
|---|---|---|---|---|---|---|---|
| 320 | 12 | 140 | 420px | 292 | 292 | 16.69 | yes (cap above container) |
| 375 | 15 | 176 | 528px | 347 | 347 | 15.77 | yes |
| 480 | 19 | 224 | 672px | 452 | 452 | 16.14 | yes |
| 590 | 24 | 284 | 852px | 562 | 562 | 15.83 | yes |
| 659 | 26 | 308 | 924px | 631 | 631 | 16.39 | yes |
| 660 | 26 | 308 | 924px | 632 | 632 | 16.42 | yes |
| 720 | 26 | 308 | 924px | 692 | 692 | 17.97 | yes |

At long windows, the cap (924) is above the body width (≤692), so `width:100%` still fills; only short windows
(6 weeks, viewBox 68, cap 204) are narrowed by the cap. No page horizontal overflow at any width.
Screenshots: `out/after-flow26-overview-flow-{320,375,480,590,659,660,720}.png`.

**(c) Timeline rail color.** `.mem-timeline-group::before` changes from
`var(--dsw-alias-border-l1)` (4% black) to
`color-mix(in srgb, var(--dsw-alias-label-secondary) 22%, transparent)`.
The 6-group fixture measured: computed width **1px**, background
`color(srgb 0.380392 0.4 0.419608 / 0.22)` (= label-secondary rgb(97,102,107) 22%,
a visible hairline, not near-transparent 4%); each group's `::before` height still == group box height
(first group 6px less by CSS), adjacent boxes gap 0 → continuous rail.
Screenshot: `out/after-fixture-overview-timeline-720.png` (overwritten with the 22% version).

**(d) Engineering-side finding.** The first re-measurement step found that the static builder serialized `style={maxWidth}` into
an invalid `maxWidth:` CSS property (dropped by the browser), and the static page measured 81px bar width; after fixing it to
kebab-case matching React, static and real-React numbers agree (§2.5 records this). This is also why this round cross-validated
the flow numbers with both builders.

**(e) Re-measurement conclusion.** 220 automated checks: **220 PASS / 0 FAIL**; heat / tooltip / timeline /
health / page overflow / 371-day wire size all agree with §4.1–§4.7 (numbers did not regress);
only flow render width (new cap numbers) and rail color (new computed value) are new evidence after polish.

## 5. 371-day wire size and the 20 KiB ceiling

| payload | bytes |
|---|---|
| live 182-day overview (old route's real answer) | 10,697 |
| of which activity 182 days | 3,187 |
| real activity 371 days | 6,400 (+3,213) |
| merged estimated 371-day envelope | **13,910** |
| real route 371-day answer (final tree) | **13,910** (byte-identical to the estimate except `lastScan`) |
| default (no days) 84-day answer | 9,031 |
| new ceiling (20 KiB) | 20,480 |
| headroom | **6,570** |

The spec estimate "fully active year ~16.5 KB" is still below 20 KiB; the real data 13,910 B shows that the 371-day window on
the current vault does not trigger `shrink()`'s first stage (pulling activity back to 84 days).

## 6. Test counts (owner report; not re-run in this record)

- Owner report (when task-1/task-2 completed): panel-ui 65 / panel-client 23 (88 total) · panel-route 37 ·
  index-stats 29, all pass; after task-6's polish changes the owner did not report counts again, and this record does not re-run
  the suites. Final line counts (after task-6): `memory-panel.js` **3,339** / `client.js` **1,453** /
  `panel-route.js` 888 / `index-stats.js` 221.
- `test/architecture.test.js` budgets raised by the Lead: panel-route 800 → 950,
  memory-panel 3,000 → 3,400 (per the measured-plus-30 rule).

## 7. Commands

```sh
# 真实 payload / 序列 / 探针
curl -sS -o scratch/panel-ux-round4/live-overview-182.json -X POST http://127.0.0.1:52074/obsidian-mem/panel \
  -H 'content-type: application/json' \
  --data-binary '{"sessionId":"session-3aca8158-1224-438e-b552-e5e3eb6572d5","action":"overview","days":182}'
node scratch/panel-ux-round4/real-activity-371.mjs     # 182 天回归 + 371 天真实序列
node scratch/panel-ux-round4/prep-payload-371.mjs      # -> overview-371.json (13,910 B)
node scratch/panel-ux-round4/probe-shipped-reader.mjs  # 生产读路径 182/371
node scratch/panel-ux-round4/probe-route-371.mjs       # 真实路由 182/371 + 同源围栏矩阵

# 基线页（HEAD 源 + 实时 182 天 payload）
MEMORY_PANEL_SRC=…/head/memory-panel-head.js CLIENT_SRC=…/head/client-head.js \
  PAGE_PREFIX=baseline-overview PAYLOAD_FILE=…/live-overview-182.json \
  node scratch/panel-ux-round4/build-pages.mjs --view=overview 320 375 480 590 659 660 720
MEMORY_PANEL_SRC=…/head/memory-panel-head.js CLIENT_SRC=…/head/client-head.js \
  PAGE_PREFIX=baseline-health PAYLOAD_FILE=…/live-health.json \
  node scratch/panel-ux-round4/build-pages.mjs --view=health 320 375 480 590 659 660 720
node scratch/panel-ux-round4/measure-round4.mjs --view=overview --tag=baseline --prefix=baseline-overview 320 375 480 590 659 660 720
node scratch/panel-ux-round4/measure-round4.mjs --view=health   --tag=baseline --prefix=baseline-health   320 375 480 590 659 660 720

# after 页（最终工作树 + 真实 371 天 payload）
PAGE_PREFIX=after-overview PAYLOAD_FILE=…/overview-371.json \
  node scratch/panel-ux-round4/build-pages.mjs --view=overview 320 375 480 590 659 660 720
PAGE_PREFIX=after-health PAYLOAD_FILE=…/live-health.json \
  node scratch/panel-ux-round4/build-pages.mjs --view=health 320 375 659 720
PAGE_PREFIX=after-fixture PAYLOAD_FILE=…/overview-timeline-fixture.json \
  node scratch/panel-ux-round4/build-pages.mjs --view=overview 720
PAYLOAD_FILE=…/overview-371.json node scratch/panel-ux-round4/build-react-pages.mjs --view=overview --tag=after 320 375 480 590 659 660 720
node scratch/panel-ux-round4/measure-round4.mjs --view=overview --tag=after --prefix=after-overview 320 375 480 590 659 660 720
node scratch/panel-ux-round4/measure-round4.mjs --view=health --tag=after --prefix=after-health 320 375 659 720
node scratch/panel-ux-round4/measure-round4.mjs --view=overview --tag=after-fixture --prefix=after-fixture 720
node scratch/panel-ux-round4/capture-after-react.mjs --tag=after 320 375 480 590 659 660 720
node scratch/panel-ux-round4/capture-after-react.mjs --tag=after 320 375 480 590 659 660 720
node scratch/panel-ux-round4/analyze-after.mjs         # 220 PASS / 0 FAIL

# final polish（task-6）复测：双 builder、同一组断言
PAGE_PREFIX=after-flow26 PAYLOAD_FILE=…/overview-flow26-fixture.json \
  node scratch/panel-ux-round4/build-pages.mjs --view=overview 320 375 480 590 659 660 720
node scratch/panel-ux-round4/measure-round4.mjs --view=overview --tag=after-flow26 --prefix=after-flow26 320 375 480 590 659 660 720
```

## 8. Artifacts (`scratch/panel-ux-round4/`, uncommitted)

- Pages: `pages/page-{baseline,after}-{overview,health}-{w}.html`,
  `pages/react-after-overview-{w}.html`, fixture pages.
- Screenshots (`out/`, 174 total): baseline `baseline-overview-{top,heat,flow,recent}-{w}.png`,
  `baseline-health-top-{w}.png`; after `after-overview-{top,heat,flow,timeline}-{w}.png`,
  `after-overview-heat-{320,375,480,590,659,660}-scroll-{zero,max}.png`,
  `after-react-{w}-{heat-scroll,tip-*}.png`, `after-health-top-{w}.png`,
  `after-fixture-overview-timeline-720.png`;
  task-6 polish re-measurement added `after-flow26-overview-flow-{320,375,480,590,659,660,720}.png`,
  and overwrote `after-overview-flow-{w}.png` / `after-overview-timeline-{w}.png` /
  `after-fixture-overview-timeline-720.png` with post-polish versions.
- Measurements: `out/measure-{baseline,after}-*.json`, `out/capture-after-react.json`,
  `out/analysis.txt`, `out/probe-reader-*.txt`, `out/probe-route-*.json|txt`,
  `overview-371.json`, `route-overview-371.json`, `activity-371.json`,
  `live-overview-182.json`, `live-health.json`, `index/index.db` (consistent snapshot).

## 9. Unverified

- **The desktop Electron sidebar itself was not re-captured**: what was verified is the real view module + real stylesheet + real host
  tokens rendering in headless Chrome. The desktop profile is a hard-link snapshot of repository files; the user must reinstall/
  fully restart DSH to see the new panel.
- **The running desktop host process has not loaded the new route** (still the old build, 182-day clamp): 371-day wire size
  and the same-origin fence are proved by the "real index read path" + "real `registerPanelRoute` loopback HTTP probe"
  (§2.3/§2.4); the desktop host itself was not measured.
- **End-to-end live-refresh behavior for item 1 was not measured**: server refresh throttling and client 15s silent polling are covered by
  task-1/task-2 unit tests (owner report); this validation does not wait for the 15s poll to observe new cross-process memory.
- item 5's real mutation (curation hot layer / publish summary) was not clicked in the browser: the desktop host cannot load the new route,
  and the client header is only pinned by two-source tests.
- Native scrollbar appearance, DPR≠1, Windows/Segoe UI fonts, and <320 or >720 panels were not covered.
- No separate timezone test was constructed for the 371-day cross-DST window (same localDate/shiftDay as the 84-day window).
