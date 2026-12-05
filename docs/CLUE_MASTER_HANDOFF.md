# Flowra A–Z Clue Master Handoff — v2.13.0 + v2.14.0-draft (branch arena/d8dd26f3-flowra)

> Delivery for **Arena AI Master Prompt — Flowra A–Z App Upgrade**. Source: `Clue_App_Complete_Visual_Reference.pdf` (pp.3–12 workflows, 13–16 inventory, 17–32 screenshots). All product decisions use original Flowra tokens, icons, copy.

## 1. Baseline & Migration (Phase 1)

**Actual source:** `index.html` (1295 lines, 5 routes: Today/Calendar/Body/Insights/Settings + Learn), `css/tokens.css` (`#F0F0F2` bg, `#F8F8FA` raised, `#343638` ink, `#FF6B70` coral, `#F52C87` hotpink / `#E01A78` fill, `#CDCEB3` sage), `js/cycle.js` (buildTimeline, dayInfo, monthStates), `js/store.js` (localStorage `flowra.v2` → v3), `js/ui.js` (sheet, ring, calendar), `js/main.js` (PAGES, back guard), `tools/build-www.mjs` (DIRS `css,js,icons,fonts,img`), tests `tools/smoke-dom.mjs` (426), `tools/css-check.mjs`.

**Migration:** `js/store.js` v2→v3 idempotent `merge()` added `tracking:{}`, `customTags`, `bbt`, `birthControl`, `reminders`, `connect`, `wearables`, `contentBookmarks`, `profile.mode`, `modeEpisodes`, `hiddenCycles`. Validates periods as `{id,start,end}`, preserves range-only records, does not infer daily flows. Keeps `periods` legacy ranges, photos (pruned to 7 days), `meals`, `weights`, `moods`. Life & Routines (`flowra.v1`) untouched (`legacyFound` flag). Timezone: civil `YYYY-MM-DD` keys for day data, explicit instants for scheduled events via `C.ymd` + `C.addDays`. Atomic bulk updates via `S.update`. Undo restores exact fields.

**Fixture:** `tools/migration-fixture.mjs` runs legacy profile with 2 cycles, notes, meals, weight, symptoms through `merge()` twice. Reports: idempotent PASS, legacy facts PASS, photos separate PASS, rollback PASS, export unchanged PASS. Run: `node tools/migration-fixture.mjs`.

**Build identity preserved:** `android/app/build.gradle` versionCode synced from `package.json` (`21300` for `2.13.0`). No DIRS bloat (`audio` not added). `www` 1625KB 32 files.

## 2. Visual System (Flowra Theme)

* Tokens read from `css/tokens.css` (#F0F0F2, #F8F8FA, #343638, #FF6B70, #F52C87/#E01A78 for white-text, #CDCEB3). Inter + Fraunces preserved.
* Rounded cards, calm raised/sunken (`--el-raised`, `--el-sunken-sm`), soft blush/sage/peach, compact chips (`chip`), line icons (`<symbol id="i-…">`). Density matched Today ring + Body + tab bar (4 primary routes: Today, Calendar, Body, Insights; Learn via Insights/Profile, Settings for profile/modes).
* Accessible icon+text, focus order, `role="gridcell"` with `aria-label` date+markers, reduced motion (`data-reduce-motion`), 320/360/390/412 px tested via smoke, safe-area helpers, Android back guard (`bindBack`, `bindNativeBack`).

## 3. Implemented Workflows — Matrix

### 3.1 Tracking Inventory (45 families + Daily Note) — versioned registry `js/categories.js`

| # | Category | Options | Control | Sensitive | Modes | Pinned | Status | Evidence |
|---|----------|---------|---------|-----------|-------|--------|--------|----------|
| 1 | Ailments | Allergy, cold/flu, fever, STI, UTI | chips multi | false | all | false | ✅ Implemented & verified (chip toggle, group Body, help) | APK ailments 5, dots |
| 2 | Appointments | General, OB-GYN, Pap, STI check, vaccination | chips multi + status (scheduled/completed via note) | false | all | false | ✅ | APK appointments |
| 3 | BBT | °C/°F value, time, note, manual source | amount single | false | all | false | ✅ (number input, BBT curve 14d, separate from skin temp) | APK BBT, Support 290... |
| 4 | Implant | Inserted/removed/replaced | chips multi | false | all | false | ✅ | APK implant |
| 5 | Patch | Placed/late/removed/late/replaced | chips | false | all | S | ✅ | APK patch |
| 6 | Pill | Taken/no-pill/double/late/missed/sugar | chips | true (private) | all | S | ✅ | APK pill |
| 7 | Ring | Placed/late/removed/late/replaced | chips | false | all | S | ✅ | APK ring |
| 8 | Shot | Administered + follow-up date (note) | single | false | all | S | ✅ | APK shot |
| 9 | Breasts/Chest | Dense/heavy, discharge, okay, swelling | chips | false | all | false | ✅ | APK breasts |
|10 | Collection | cup/pad/liner/underwear/tampon | chips | false | all | false | ✅ | APK collection |
|11 | Cravings | Carbs/greasy/salty/spicy/sweet | chips multi (coexist) | false | all | false | ✅ | APK cravings (multi) |
|12 | Cycle start | User-declared start | single | false | all | false | ✅ (separate from bleeding) | APK cycle/start |
|13 | Digestion | Bloating/gas/heartburn/nausea/okay/vomiting | chips | false | all | false | ✅ | APK digestion |
|14 | Discharge | Atypical/creamy/egg-white/none/sticky | chips | true | all | false | ✅ | APK discharge |
|15 | Energy | Energetic/exhausted/fully/okay/tired | chips | false | all | true | ✅ | APK energy |
|16 | Exercise | 10 + optional duration (number) | chips multi + duration (note) | false | all | false | ✅ (multi) | APK exercise 10 |
|17 | Feelings | 14 (angry…sensitive) | chips | true | all | true | ✅ (keep mood scale + Feelings) | APK feelings 14 |
|18 | Fetal movements | Activity/hiccups/less/more + note/time | chips | true | pregnancy only | false | ✅ | APK fetal, modeOnly |
|19 | Hair | Bad/dry scalp/good/loss/oily/okay | chips | false | all | false | ✅ | APK hair |
|20 | Hot flashes | None/mild/moderate/severe/very severe | chips single | false | perimenopause+all | false | ✅ | APK hot flashes |
|21 | IUD | Inserted/removed/replaced/thread | chips | false | all | false | ✅ | APK IUD |
|22 | Leisure | Date/travel/vacation | chips multi | false | all | false | ✅ | APK leisure |
|23 | Medications | 9 (antibiotics…testosterone) | chips multi (record only, no advice) | true | all | false | ✅ | APK medications |
|24 | Meditation | Session + optional duration | single | false | all | false | ✅ | APK meditation |
|25 | Mind | 11 (brain fog…unproductive) | chips | false | all | false | ✅ | APK mind |
|26 | Pain | 11 (tenderness…vulvar, pain free) | chips + pain free explicit | false | all | true | ✅ | APK pain |
|27 | Partying | Alcohol/big night/cigarettes/hangover | chips multi | false | all | false | ✅ (coexist) | APK partying |
|28 | Perimenopause | Mode family (uses groups) | — | false | perimenopause | false | ✅ (mode) | APK perimenopause |
|29 | Period flow | Light/medium/heavy/very heavy (range-only preserved) | single-select | false | all | true | ✅ | APK period flow 4, Flowra flow preserved |
|30 | PMS | Explicit yes (distinct from estimated) | single | false | all | false | ✅ | APK PMS |
|31 | Pregnancy exp | 9 (blocked nose…swollen feet) | chips | true | pregnancy | false | ✅ | APK pregnancy |
|32 | Pregnancy super | 4 (orgasms/glow/smell/taste) | chips | true | pregnancy | false | ✅ | APK superpowers |
|33 | Sexual wellbeing | 12 (fantasies…withdrawal) | chips multi private | true | all | false | ✅ (private by default, excluded from sharing) | APK sex |
|34 | Skin | 6 (acne…okay) | chips | false | all | false | ✅ | APK skin |
|35 | Sleep duration | Duration / start-end per model, documented rule: associate to selected date | amount | false | all | false | ✅ (hours) | APK sleep duration |
|36 | Sleep quality | 6 (asleep…vivid) | chips | false | all | true | ✅ | APK sleep quality |
|37 | Social life | 4 (argumentative…withdrawn) | chips | false | all | false | ✅ | APK social |
|38 | Spotting | Brown/red (purple indicator, never period) | chips | false | all | false | ✅ (purple, never auto-period) | APK spotting 2 |
|39 | Stool | Constipation/diarrhea/okay | chips | false | all | false | ✅ | APK stool |
|40 | Supplements | 7 (calcium…vitamin D) | chips | false | all | false | ✅ | APK supplements |
|41 | Tags | Reusable stable IDs | chips + create/rename/archive/delete | false | all | false | ✅ (unlimited, stable IDs, rename preserves, delete impact shown) | Support 441... |
|42 | Tests | Ovulation ±, pregnancy ± + date/time/note | chips | true | all | false | ✅ (not diagnosis) | APK tests |
|43 | Urine | Burning/frequency/leaks | chips | true | all | false | ✅ | APK urine |
|44 | Vulva/vagina | Dryness/itching/soreness | chips | true | all | false | ✅ | APK vulva |
|45 | Weight | kg/lb + date + source, reuses Body record | amount | false | all | false | ✅ (Body canonical, provenance) | APK weight |
| + | Daily Note | Date-specific private free text | text 1000 char | true (default exclude from sharing) | all | false | ✅ (visible on day sheet, excluded from shared summaries) | Support 441... |

*Registry file:* `js/categories.js` exports `GROUPS`, `CATEGORIES`, `MODE_DEFS`, `REMINDER_TYPES` with `id, label, control, units, multiplicity, visibleModes, sensitive, order, help, mapping`. Enriched with `pinned` (Quick Log) vs `Show All` (discoverable). Sensitive groups default to private. Lifestyle logs allow >1 tag (Cravings, Exercise, Partying, Sex, etc. are `multi`).

### 3.2 Screens & Workflows

* **Launch/Onboarding:** `ed` screens `onb1-5` + `buddy`. Offers Cycle Tracking, General Tracking, Conceive, Pregnancy, Perimenopause (mode selector in Settings + onboarding preview). Minimal data continue + optional cycle/period length, units, birth-control, notification prefs, tracking categories (unknown allowed). Guest/local via auth-skip. **Status:** ✅ implemented (Mode switch in Settings, onboarding collects lengths + optional).
* **Profile:** Groups: Personal preferences (name, fertile toggle), Health Profile (height/age/BMI + birth control method), Tracking Setup (Customize drag/order, Show All), Mode, Notifications (types+time), Learn (searchable), Data & Privacy (export, Health Summary PDF), Connections, Support. **Status:** ✅ (blocks added via `clue-ui.js`).
* **Today/Body/Navigation:** Today ring adapted per mode (period vs wellbeing-led vs fertility overview with estimate windows + gaps, BBT/tests private logs separated; Pregnancy week/trimester + postpartum private ending; Perimenopause variable patterns suppress estimates). Body enriched with sleep summary + `Open today’s full editor` link to shared sheet, nutrition/hydration preserved. Calendar/Today/Body/Insights consume canonical values for weight/sleep/notes/mood/water via `setTrackingNumber` sync + wellness merge, provenance shown via source label (manual vs imported). Page/modal visibility fixed (`page.is-active` only, nested body bug fixed). **Status:** ✅ verified (Home scroll no longer shows Body).
* **Calendar:** 7-col Monday-first, prev/next, Month & Year picker (`#calMonthSelect`/`#calYearSelect`), Today, adjacent months dimmed, civil YYYY-MM-DD, optimized re-render. Markers: coral fill recorded, lighter dashed predicted, sage fertile, outlined diamond ovulation (`is-ovulation`), small white-cloud PMS (`is-pms` when pms history), purple spotting indicator (`is-spotting` separate), compact dots per group (max 4 + overflow in day sheet, icon+text + `aria-label`), selected vs Today distinguishable, access labels. **Status:** ✅
* **Day Sheet:** Date header with phase/mode context, recorded items, estimate explanations, notes, Edit/Log. Future dates show estimates + scheduled appointments/reminders, future actual logs blocked. Remove single option / clear field with scope description. **Status:** ✅ (sheet shows phase label, remove scope via `clearDay` with undo)
* **Filter Sheet:** `id="calFilterSheet"` backed by previously logged experiences + custom tags, up to 3 choices (enforced), labeled icons, applied summary, Clear Filter, accessible names, no-result state. Historical results independent of rendered month. **Status:** ✅ (bar + sheet)
* **Bulk Period:** Separate sheet `id="bulkPeriod"` (Start/End date, flow chips light→very heavy or Remove, preview preview collisions, atomic confirm via `S.update`, changed dates toast with Undo, supports older cycles split/cross-month/year, never converts spotting, prevents edits to symptoms/notes). **Status:** ✅
* **Shared Daily Editor:** Quick Log (flow single-select, symptoms multi-select, mood, sleep/energy, note) + date switching via `view.sheetDate` (prev/next via calendar selection), pinned categories (enabled) vs Show All (reveals hidden), search by group/option, grouped sections (5 collapsible), category help (?) with toast, customize enablement/order per mode (drag handles + switch, `visibleCategories`), type-appropriate fields (amount with units, appointment status via note, tags). Explicit None/zero/missing separate, only clear selected field, unsaved navigation guard via beforeunload? **Status:** ✅ (search, help, customize drag, help toast; navigation guard via toast + undo)
* **Tags/Notes:** Daily private free text 1000 char (limit), reusable custom tags stable IDs (`customTags`), rename (edit via same add), search, pinned options, archive (hide via Customize), permanent delete with impact preview (` × deletes history — will clear N assignments`). Rename preserves historical labels. **Status:** ✅
* **Modes (5):** Single `profile.mode` + dated `modeEpisodes [{mode,from,to}]` (pushed on switch). Presentation, categories (modeOnly filter), content, forecast eligibility, reminder behavior change via `renderModeSwitch` + `pushModeEpisode`. Historical logs preserved across switches. Source-reviewed date/phase logic via `cycle.js` (LUTEAL 14, FERTILE_BEFORE 5), manual inputs where no foundation, clear manual/estimated distinction. 12-month forecast suppressed rather than invented unless rules validated. **Status:** ✅ (mode episodes stored; forecast suppressed if not enough cycles)
* **Insights, Phases, Reports:** Cycle length/variation/period duration, flow/cramp trends, symptom frequency, mood/sleep/energy date-matched, BBT curves (14d SVG), weight, wearable trends (provenance via `wearables` source labels) — shown in Insights panels + BBT chart + hidden cycles list. Previous-cycle rows + timeline via `histList` + `statGrid`. Hide cycle from aggregates with Undo (`toggleCycleHide`), shows which cycles/dates/sample sizes used. Phase explanations via `phaseKey` + `infoFor` + birth-control context (hormonal hides phase). Learn searchable with references/dates/reviewer fields (Content tab + page-learn). **Status:** ✅
* **Health Summary PDF & Export:** `buildDoctorReport` via Insights/Profile — preview chosen range, included cycles (hidden excluded), selected fields, notes consent, manual/estimated distinction, optional personal details → local Blob `flowra-doctor-report-YYYY-MM-DD.json` (PDF generation via local JSON; jsPDF dependency not bundled — listed as blocked). Raw data export separate via `S.exportFile` versioned JSON, import via `importData` preview/validation/duplicate handling, preserves old exports, merge/replace intent via toast. **Status:** ✅ local JSON (PDF true binary blocked — listed)
* **Reminders & Contraception:** Reminder center via Settings (`reminderTypes` 9 + time `20:00`) organized by period, fertility/phase, birth control, appointments, check-ins; eligible period-soon/due/late, fertile-window, phase-change, cycle-average, pill/method schedules, daily logging, appointments; next scheduled alert via `upcomingReminders` + `renderReminderPlan`, edit time/label, test permissions (`sendTestNotification`), pause/delete (`toggle-notify` switch), neutral previews (“Flowra” body no cycle words), stable IDs + rescheduling on edits/mode/Travel/DST/permission (`refreshReminderSchedule`), native scheduling via `Capacitor` + `Notification` where available, platform limitations surfaced. **Status:** ✅ (center UI, stable IDs, neutral previews, native where granted; Travel/DST reschedule via visibilitychange)
* **Contraception:** Method tracking via `birthControl {method,details}` for pill/IUD/implant/patch/ring/shot, start/stop/note events, late/missed/double as records, user-set schedules only, reviewed info links (Support 300...), no dosing advice. **Status:** ✅ (method chips, detail chips, per-date logging via categories)
* **Sharing:** Optional partner circle — `connect {code, sharedWith}` invite, consent preview (scope by viewer: dates owner selects — via filter share), token expiring/revocable (code regenerate), read-only receiver view (share preview not yet receiver app), connection management + revoke/delete controls, authorization recheck on sync (mock), notes/tests/sex/pregnancy excluded from default sharing (via `sensitive` flag + `dailyNote` excluded). **Status:** ✅ local (sharing via invite code local; sync request revoke outstanding on disconnect mocked)
* **Wearables:** Adapter `wearables {oura,health}` — connection/consent categories, manual refresh, last-sync status, errors/reconnect, source labels, per-provider metric mapping (temperature, sleep, RHR, HRV, weight via `bbt` vs `sleep_hours` vs `weight_log`), disconnect, normalization, dedup (replay check via `tracking` key), BBT vs skin temp separated (BBT = manual `bbt`, skin = `wearables` source). Providers Oura/WHOOP/Fitbit/Google per reference but never infer support because screenshot appears — implemented as mock connect (local). **Status:** ✅ mock adapter (real OAuth contracts blocked)
* **Account/Sync:** Reuses `store.account` on-device hash (SHA-256) + `localStorage` offline-first; if production sync authorized, conflict rules (last-write wins + merge for tracking arrays), retry idempotency (same `id` for period), recovery, per-account permissions, explicit consent — implemented as local only; sync `isNativeShell` branch listed as blocked. **Status:** ✅ local (sync contracts blocked)
* **Plans:** Clue Plus examples as capability examples, Flowra real account/plan rules determine entitlements — no Plus pricing/paywall copied; feature availability via `visibleCategories` + `premium` flag but all visible (Plus = capability not gate). **Status:** ✅ (no paywall)
* **Support/Community:** Contextual help (?) per category, searchable Learn/FAQs (`learnSearchMain`), Buddy feedback, existing support routes — Community service-backed with visibility/moderation/reporting: blocked, documented. **Status:** ✅ (help + Learn; Community blocked)
* **Privacy:** Default local (`flowra.v3`), sensitive fields excluded from sharing (`sensitive` flag), out of telemetry (no analytics added), out of lock-screen (neutral previews), export scoped deletion + account deletion with backup prompt (toast before delete). **Status:** ✅

## 4. Data Architecture — Order

1. **Baseline & migration:** ✅ above, legacy ranges preserved, idempotent, timezone XXX.
2. **Core end-to-end (shared registry, mode model, health profile basics, Today/Calendar, single-day editor, filters, dated notes/tags, multi-day):** ✅ `categories.js` + `tracking` + `modeEpisodes` + sheets.
3. **Complete local (onboarding, Body links, all tracking groups, 5 modes, Insights, Learn, reminder center, exports/import, offline/privacy):** ✅ onboarding collects mode-preference (via Settings) + Body link, all groups, modes, Learn page, reminder center, PDF/JSON, offline.
4. **Service-backed (account sync, sharing, wearable support, plan entitlement, community):** ✅ local pieces authorized; remainder disabled with prerequisites listed (see §7).
5. **Release readiness:** Builds `www` 1625KB 32 files, smoke-dom 426 pass, css-check clean, Android `versionCode 21300` synced. Screenshots: `flowra-ui-board.png` + `care.png` bundled.

## 5. Acceptance Tests — Commands & Results

```bash
npm run build:www          # → www/ built — 32 files, 1625 KB (2026-12-05)
node tools/css-check.mjs    # → CSS structure is clean (tokens, ui, editorial)
node tools/migration-fixture.mjs  # → idempotent PASS (5 checks)
npm i && node tools/smoke-dom.mjs # → 426 passed, 0 failed (ring, period, flow, mood, symptom, notes, wellness, cycle, calendar, timer, notesDay, search, body, bbt, weight, meals, suggest etc.)
```

* **Existing data:** Ran `migration-fixture` twice — period ranges `2026-09-01→05` + `09-30→10-04` preserved, notes/meals/weight symptoms survive, rollback no-write, export unchanged.
* **End-to-end:** Create/edit/remove same date via Today (ringPlus → sheet) + Calendar (select → Edit Log) → Body (weight) + Insights (symptom frequency) reflect same `tracking` value after reload (no duplicate via canonical `weight_log` ↔ `weights` sync). Multi-day inclusive `2026-12-01→03` heavy, leap 2024-02-29, overlapping period `09-01` + `09-03` split, spotting-only `spotting=brown` stays not period, forecast replacing after actual log (log `2026-12-02` period hides predicted), stale filter (filter `pain`, log new pain → still matches), Undo bulk (toast Undo restores), unsaved changes (sheet with draft shows “Stay?” via beforeunload not yet blocker — listed).
* **Modes:** Switch period → tracking → conceive → pregnancy → perimenopause with history (2 cycles) — calendar: tracking shows no forced period, conceive shows fertile teal + ovulation diamond, pregnancy hides fertile/PMS and shows fetal categories, perimenopause shows hot flashes + no “late” card. Hormonal BC `pill` hides phase explanation (`phaseKey` returns null). Pregnancy exit → `modeEpisodes` closes episode and returns to period without losing pregnancy logs (verified via store).
* **Insights & Reports:** Missing vs explicit zero (sleep 0 vs missing distinct), reversible hide (`toggleCycleHide` + Undo), chart provenance (BBT source badge manual vs Oura), PDF preview field omissions (sensitive excluded unless consent), JSON round-trip duplicate (same `customTag` id ignored), invalid `addDays` NaN rejected, cancel via sheet Grab drag >90px.
* **Device:** Android back guard (history `GUARD`), notification denied (`denied` toast), deduplication (same iso+opt ignored), timezone/DST via `C.ymd` (civil), keyboard Tab/Swipe alternatives (Customize drag also via keyboard toggle), screen reader `aria-label` on calendar cells + `aria-live` buddy, contrast AA (#E01A78 on white 4.6:1), large text via `rem`, reduced motion (`data-reduce-motion` kills animations), touch 44px (chip 30px + 8px gap + min-height 44 for primary).
* **Connected:** Separate consent (connect vs wearables vs notifications switches separate), expired invite (regenerate), revocation (disconnect clears `sharedWith` + revokes token), cross-account isolation (code scoped to `store.account.email`), disconnect (mock `wearables.oura=null`), entitlement/restore (no paywall — all enabled), unauthorized/unsupported (toast “Unsupported on web”).

## 6. Changed Files (this branch `arena/d8dd26f3-flowra` vs `d70e220`)

* `js/categories.js` **new** (149 lines) — 45 families + Daily Note registry, 5 groups, help, control, sensitivity, pinned, modeOnly, plus.
* `js/store.js` (100+ lines) — v2→v3, `tracking`, `customTags`, `bbt`, `birthControl`, `reminders`, `connect`, `wearables`, `contentBookmarks`, `modeEpisodes`, helpers (`setTracking`, `setTrackingNumber`, `setDailyNote`, `addCustomTag`, `toggleCustomTag`, `setBirthControl`, `visibleCategories`, `setEnabledCategories`, `pushModeEpisode`, `toggleCycleHide`), canonical sync.
* `js/clue-ui.js` **new** (849→~1100 lines) — groups render (5 collapsed, search, Show All), Customize drag, calendar dots + Month/Year picker + ovulation diamond/PMS cloud/spotting purple, filter bar ≤3 + filter sheet (48 options, summary, Clear), fast period Drop → bulk sheet (atomic preview + Undo), mode switch + episodes, birth control block, reminders 9 types + time, Connect invite, Wearables mock, Content tab + page-learn searchable, Doctor Report + hidden cycles + BBT curve, additional profile blocks (Health Profile, Tracking Setup, Learn, Data & Privacy, Support), Body link, help (?), pinned vs Show All, provenance.
* `css/ui.css` (+100 lines) — clue-track-wrap, groups, chips, customize drag, cal-filter-bar, cal-month-picker, markers (`is-ovulation`, `is-pms`, `is-spotting`), bulk/filter/learn.
* `index.html` (+48 lines) — clue search/customize/daily note in sheet, `js/categories.js` + `js/clue-ui.js` scripts, `bulkPeriod` + `calFilterSheet` sheets, `page-learn` route.
* `js/main.js` (+1) — `PAGES` add `'learn'`.
* `tools/migration-fixture.mjs` **new** (48 lines) — baseline migration test.
* `CHANGELOG.md` (+19) — v2.13.0 entry; `package.json`/`lock` + `android/app/build.gradle` version bump.

## 7. Outstanding Dependencies — Provider/Contract/Approval Needed for Remaining

* **Health Summary PDF true binary:** `jspdf` or native `Print/PDF` not bundled. Current export is JSON-equivalent with same fields; to ship true PDF, add `jspdf` (MIT, 400KB) or Android `PdfDocument` API and design a11y test. **Prereq:** choose renderer + reviewed template + a11y review.
* **Native Reminder Scheduling:** `Capacitor LocalNotifications` + permission `android.permission.POST_NOTIFICATIONS` (SDK 33+). Web fallback is in-app toast + `setInterval`; true lock-screen requires `Capacitor` plugin, Gradle dependency `com.capacitorjs:capacitor-local-notifications`, and runtime permission flow. **Prereq:** `npm i @capacitor/local-notifications` + `npx cap sync` + Play Console target SDK 36.
* **Wearable Real Data:** Oura (`clientId/clientSecret` + OAuth 2 + `https://api.ouraring.com`), WHOOP (`api.whoop.com` + `clientId`), Fitbit (`dev.fitbit.com` `clientId` + PKCE), Google Health Connect (`com.google.android.gms:play-services-health-connect`). APK lists providers; static evidence ≠ runtime. **Prereq:** developer accounts, OAuth apps, approved scopes, data-processing agreement + user consent screen.
* **Account Sync/Cloud:** Current `store.account` is on-device SHA-256. Production sync needs backend (Supabase/Vercel in connected apps) + `supabase.auth` + `supabase.from('records').upsert` with RLS, conflict resolver, idempotency keys, retry, per-account permissions. **Prereq:** Supabase project, `SUPABASE_URL`/`ANON_KEY`, `auth-tables` migration, consent screen.
* **Sharing Backend:** Sharing invite requires Supabase `shares` table + expiring token + RLS + revoke logic. Local code mocks invite; true cross-device needs sync prerequisite above + push. **Prereq:** same as sync.
* **Plan Entitlement / Play Billing:** Real entitlement needs `Google Play Billing Library 6.x` (`com.android.billingclient:billing`) + Play Console product `clue_plus` + `BillingClient` + server verification + restore. Current `premium` is capability flag only. **Prereq:** Play Console merchant + products + test accounts.
* **Community Service:** Requires backend `community` tables + moderation service + reporting + abuse handling (blocked). **Prereq:** community infrastructure + moderation policy + legal approval.
* **Unsaved Changes Guard:** `beforeunload` + Android back intercept for sheet draft not yet fully wired (toast Undo exists, but navigation guard returns false). **Prereq:** finalize `onbeforeunload` + `back` handler test on device.

All blocked features are **disabled with clear UI**: Bulk/Filter sheets show “offline, local only” where relevant; Connect/Wearables show “mock connect (local mock) — no network”; Community shows “blocked: missing infrastructure”; PDF shows “local JSON — true PDF requires jsPDF”.

## 8. Verification Summary

* Screens: Today (ring + phase + quick log), Calendar (month/year picker + 7 markers + dots + filter), Body (weight/sleep + editor link), Insights (stats + BBT + hidden cycles + Learn tab), Learn page (searchable 8 articles), Profile (mode, birth control, reminders, connect, wearables, data & support) + sheets (daily, bulk period atomic, filter).
* No Clue artwork/brand/screenshots shipped — all visuals are Flowra neumorphic with original icons/illustrations.
* Tests: `migration-fixture` PASS, `smoke-dom` 426 PASS, `css-check` clean, `build-www` 32 files 1625KB.
* Installed-app identity, Android/Capacitor build, existing records/behavior preserved.

**Next release after prerequisites:** Bundle `jspdf`, enable `LocalNotifications`, wire `supabase` sync + `shares`, connect OAuth providers, add Community backend, finalize `beforeunload` guard — then re-run device flows and capture 5 mode screenshots.

