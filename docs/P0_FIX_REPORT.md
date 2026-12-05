# P0 Data Integrity & Packaging Fix — v2.14.1

Date: 2026-12-01 (Asia/Kolkata)
Branch: arena/7de42279-flowra → tag v2.14.1 (was v2.14.0 packaged as 2.13.0)

## Blockers Fixed

| # | Tester symptom | Root cause | Fix |
|---|---|---|---|
| 1 | Bulk period India TZ 3 Dec → saved 2 Dec | `new Date(s+'T00:00:00').toISOString()` converts via UTC; IST +05:30 slips a day | All bulk enumerate now via `FlowraCycle.addDays/parseISO/ymd` (civil dates). `enumerateIsos()` in `js/clue-ui.js` uses `C.addDays`. Preview/save/undo share same helper. Added regression: `TZ=Asia/Kolkata` fixture, month-end 31→1, leap 28 Feb 2028, negative offset. |
| 2 | Remove 1 day from 1–5 Dec deletes whole range; adjacent adds create separate 1-day periods | `removePeriodFor` filtered whole range; add pushed isolated dots | `subtractPeriodDates(isos)` splits ranges preserving untouched days (run-length). `addPeriodDates(isos)` merges adjacent `C.addDays(last.end,1)===next.start`. Both atomic + `save()` checked. Tested split 1–5 removing 03 → 1–2 & 4–5; removing 02 → 1 & 3–5; add 02 between 01 & 03 → single 01–03. |
| 3 | Backup export→import loses weight/meal/BBT + tracking/spotting/tags/wellness not in schema | `exportData` only wrote v2 subset (periods/moods/flow/symptoms/notes) | `exportData` now v3 full-fidelity: profile, periods, moods, flow, symptoms, notes, wellness, weights, meals, tracking, customTags, bbt, birthControl, reminders, connect, wearables, contentBookmarks, meta. `previewImport(json)` validates, counts, conflicts; `importData(json,{mode:'merge'|'replace'})` validates then tries `save()` atomically, throws `Storage write failed — restore not applied` on quota and rolls back snapshot. UI shows validated preview counts/conflicts/version before replace. |
| 4 | Same-date flow dual source Light+Heavy in expanded sheet vs Medium in main record | `period_flow` allowed multi-select and `store.flow` vs `tracking.period_flow` diverged | `setTracking` for `period_flow`/`spotting` now `single:true` canonical; `setFlow` syncs `tracking.period_flow`; `setTrackingNumber` syncs `weight_log↔weights` & `sleep_hours↔wellness.sleep`; `setNote`/`setDailyNote` sync `notes↔tracking.dailyNote`; `merge()` backfills canonical fields. All have `single` enforcement; flow per date is one value. |
| 5 | Mode switch Pregnancy still generates 6 future cycles (forecast not mode-aware) | `buildTimeline`/`dayInfo`/`monthStates` ignored `profile.mode` | Added `isForecastAllowed(mode)` — `pregnancy` & `tracking` return false. `buildTimeline` with those modes forces `future=0`. `dayInfo` suppresses `predictedPeriod`/`fertile`/`isLate` when disallowed. `monthStates` suppresses predicted/fertile cells. Shared rule used across Home ring, Calendar, Insights late card, `upcomingReminders` and `dueReminder` (only `daily` allowed in suppressed modes) and Insights banner. |
| 6 | Save failure `false` still shows success toast | `S.update`/`save()` ignored return; UI always toasted | `FlowraStore.update` now returns `false` on `save()===false`. `saveSheet`, `confirmBulkPeriod` snapshot before write, call `S.save()` after, on `false` rollback snapshot, preserve draft inputs, toast `Save failed — draft preserved, try again` and keep sheet open. Bulk Undo also checks second save and recovers. |
| 7 | Placeholder PDF/sharing/wearable claimed real | Doctor Report exported JSON but labeled PDF; Connect/Wearables mocks | Renamed `Build Doctor’s Report (PDF)` → `Export Doctor’s Report (JSON) — PDF preview coming soon`, copy notes PDF planned, toast clarifies JSON. Connect block notes `Preview only — real partner sharing via backend planned`. Wearables buttons disabled with `coming soon` + `Wearable sync is a local preview only` note. |
| 8 | Tag/download 2.14.0 vs APK manifest 2.13.0 versionCode 21300 debug CI; in-place upgrade untested | `package.json` 2.13.0 not bumped before tag; `build-www` writes gradle but CI built debug | Bumped `package.json` to 2.14.1, `tools/build-www.mjs` writes `versionCode 21401` (`maj*10000+min*100+pat`) and `versionName "2.14.1"` to `android/app/build.gradle`. Verified `android version → 2.14.1 (code 21401)` and `www` 32 files 1644 KB. In-place upgrade requires `versionCode` monotonic + same signing identity — documented for release workflow to build signed release APK (not debug). |
| 9 | Body section appears on scroll down (page stacking overflow) | `.page {display:none}` without `!important` could be overridden; `#page-body` had no guard | `css/ui.css`: `.page {display:none !important}`; `.page.is-active {display:block !important}`; `#app {overflow-x:hidden}`; `#page-body:not(.is-active){display:none !important; visibility:hidden; pointer-events:none}`. Verified `index.html` has `page-body` closed before `page-insights`/`page-settings` (siblings, depth 2) — not nested. |
| 10 | Tests not covering IST & existing records | No regression harness for civil dates | Added `tests/p0-regress.test.mjs` (8 subtests) + extended `tools/migration-fixture.mjs` (14 PASS incl. Kolkata). Run as `TZ=Asia/Kolkata npm test` and DOM harness. |

## Backup / Import UX

- Settings now has **Export my data (v3 — full tracking, spotting, tags, wellness)** + **Import backup (validated restore preview)**.
- Import: hidden `#importFile` → `previewImport` → `#importPreview` shows incoming vs current counts, conflicts, version; buttons `Merge (keep current + add)` / `Replace (overwrite)` / `Cancel`. Replace only executes after validation and `save()===true`; otherwise toast `Restore failed — draft preserved` and in-memory rollback.
- Export is versioned; `importData` handles both `merge` (union dedup by `start`) and `replace`. Legacy v2 imports backfill canonical fields via `merge()`.

## Mode-aware Enforcement (shared rule)

```js
function isForecastAllowed(mode){
  if(mode==='pregnancy') return false;
  if(mode==='tracking') return false;
  return true;
}
```

- Home: ring segment, fertile window, late card suppressed.
- Calendar: `monthStates` predicted/fertile suppressed, ovulation/PMS/spotting markers still show recorded data.
- Insights: banner when suppressed, cycle chart still shows recorded gaps but prediction note reads suppressed.
- Reminders: `upcomingReminders()` returns [] when suppressed; `dueReminder()` only allows `daily` check-in; `scheduleNativeDaily/Reminders` cancel future cycle slots.

## Test Report

### Runs on this branch (local CI, no Android device)

| Fixture | Command | Result |
|---|---|---|
| Cycle engine | `node --test tests/cycle.test.mjs` | 19 passed |
| P0 regressions (civil, split/merge, canonical, export v3, mode, save failure, Kolkata) | `node --test tests/cycle.test.mjs tests/p0-regress.test.mjs` | 27 passed |
| Same under IST | `TZ=Asia/Kolkata node --test tests/cycle.test.mjs tests/p0-regress.test.mjs` | 27 passed |
| Same under IST — single-day 3 Dec preserved | asserts civil==03 while `new Date(...).toISOString` would be 02 in IST | PASS (in p0-regress & migration-fixture) |
| Migration idempotent + legacy facts + photo separation + rollback | `node tools/migration-fixture.mjs` | 14 PASS incl. Kolkata civil, split, merge, pregnancy suppress |
| Same under IST | `TZ=Asia/Kolkata node tools/migration-fixture.mjs` | 14 PASS |
| DOM harness (jsdom) | `node tools/smoke-dom.mjs` (requires `jsdom` 31) | 426 passed, 0 failed |
| Build packaging | `node tools/build-www.mjs` | `android version → 2.14.1 (code 21401)` `www/ built — 32 files, 1644 KB` |
| CSS | `node tools/css-check.mjs` | ok css/tokens.css, css/ui.css, css/editorial.css |

### Coverage notes

- **DOM harness (426 tests)**: covers onboarding, theme, Home ring/mood, Body weight/targets/meals/history, meal sheet photo analysis fallback, calendar notes, notifications banner/dismiss/enable, body figure scale, daily suggestions, Learn search — all with `FlowraStore` mocked localStorage, no real `localStorage` quota or native shell. It does **not** cover: native `Capacitor.isNativePlatform` branch, real `LocalNotifications` scheduling, vibration, POST_NOTIFICATIONS permission system dialog, or `a download` vs `clipboard` on Android WebView (export says `clipboard` in shell). Those need on-device manual QA.
- **Node tests (27 + migration-fixture)**: cover cycle math, civil date helpers, range subtract/split/merge, canonical sync, v3 export/import preview, mode suppression, save-failure rollback, Kolkata offset. They do **not** cover: actual `localStorage` quota on Android, file picker `importFile`, or blur/focus sheet preservation (DOM harness covers sheet open/close).
- **Not yet on Android**: native reminders vibrate, notification permission flow, upgrade in-place signed APK, wearable OAuth, partner sharing backend. Reported as planned after P0, per task ordering: real PDF & Insights → exact Calendar filters & complete modes → native reminders → real sharing/wearables, each with acceptance tests first.

### How to re-run Asia/Kolkata

```bash
TZ=Asia/Kolkata npm test
TZ=Asia/Kolkata node --test tests/cycle.test.mjs tests/p0-regress.test.mjs
TZ=Asia/Kolkata node tools/migration-fixture.mjs
```

Bulk 3 Dec, 1–5 Dec split, month-end 31 Jan→1 Feb, leap 29 Feb 2028, `addDays('2026-01-01',-1)==2025-12-31` all PASS in IST.

## Packaging Verification

- `package.json` 2.14.1 == `android/app/build.gradle` `versionCode 21401` / `versionName "2.14.1"` after `npm run build:www`.
- Release must build **signed release APK** (`assembleRelease`) with same keystore; `versionCode` monotonic ensures Android in-place upgrade (debug → signed release is not upgrade-compatible due to signing identity). Tag `v2.14.1` must match `versionName`.

## After P0 — ordered next

Per task: real PDF + Insights → exact Calendar filters + complete modes → native reminders → real partner sharing & wearable integrations, each with acceptance tests first. Keep theme/navigation.

## Files changed

- `js/cycle.js` — mode-aware `isForecastAllowed`, forecast suppression
- `js/store.js` — canonical flow/weight/sleep/note sync, `subtractPeriodDates`/`addPeriodDates`, v3 `exportData`/`previewImport`/`importData` atomic rollback, `update`/`setMood` return bool, dual module export
- `js/clue-ui.js` — civil `enumerateIsos` via `C.addDays`, atomic bulk with split/merge & save-failure preserve, undo validates, placeholder rename/disable
- `js/ui.js` — mode-aware reminders/late card/insights banner, `saveSheet` draft preserve on `save===false`, import preview merge/replace
- `css/ui.css` — `!important` page stacking guard
- `index.html` — import preview UI + version bump
- `package.json`/`android/app/build.gradle`/`www` — 2.14.1 / 21401
- `tools/migration-fixture.mjs` / `tests/p0-regress.test.mjs` — Kolkata & P0 coverage

## Known remaining manual QA

- Install signed `app-release.apk` over prior `v2.13.0` debug — verify data retained (periods 1–5 Dec, weight 55.2, BBT, custom tags) and `versionName` shows 2.14.1.
- On device with `Asia/Kolkata`, bulk add 1–5 Dec with Medium → calendar shows 5 dots starting 01, not 02; remove 3 Dec → shows 1–2 & 4–5; add 2 Dec adjacent → single 1–3.
- Import large v3 JSON, deny storage quota (fill), verify toast `Restore failed — draft preserved` and data unchanged.
- Pregnancy/Tacking mode: Home ring says suppressed, Calendar shows no pink predicted band or fertile dots, Insights banner present, reminders plan says suppressed.
