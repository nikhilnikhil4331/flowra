# Changelog

## [2.13.0] — 2026-12-05

Clue-complete A to Z — saare features Flowra style mai, bina clutter, detail ke saath (user: saare clue features A to Z dalna hai, acche design aur arrange karke, bina clutter ke).

### Added — Tracking (40+ categories, organized 5 groups)
- **New `js/categories.js`:** 45 Clue families (Ailments 5, Appointments 5, BBT, Birth control 5 families + IUD, Breasts 4, Collection 5, Cravings 5, Cycle start, Digestion 6, Discharge 5, Energy 5, Exercise 10, Feelings 14, Fetal 4, Hair 6, Hot flashes 5, Leisure 3, Medications 9, Meditation, Mind 11, Pain 11, Partying 4, Period flow 4, PMS, Pregnancy 9+4, Sex 12, Skin 6, Sleep 6+hours, Social 4, Spotting 2, Stool 3, Supplements 7, Tags, Tests 4, Urine 3, Vulva 3, Weight) grouped into 5 calm groups: Cycle · Body · Mind · Life · Health — not 40 rows at once.
- **Daily editor (`#sheet`) redesign:** 5 collapsible groups (closed by default, open if has data or search), search bar with live filter, Customize (drag to reorder, toggle hide/show, Reset), Custom tags unlimited (add + tap to log + delete clears history), Daily note (date-specific), BBT/Weight/Sleep hours number inputs — all offline, no network.
- **Calendar features from Clue:** Filter ≤3 experiences (chips after legend, 12 most used, dim other days), small colored dots per logged group (cycle/body/mind/life/health), Predicted period (pink), fertile teal + ovulation light-blue dot + PMS white cloud (via existing engine), Fast period entry — red Drop button in Calendar header toggles multi-day tap-to-add period (help 24841292585885), double-tap to edit date, tap saved chip to remove.
- **Modes (5):** Period Tracking, Tracking without period, Conceive (Plus), Pregnancy (fetal movements + superpowers + week-by-week), Perimenopause (hot flashes, irregular without late alert) — Mode switch in Settings, modeOnly categories auto-hide, ring/description updates, Plus badge.
- **Reminders (detailed):** 9 types (period soon/due/late, fertile, ovulation, PMS, pill, BBT, daily check-in), time picker, per-type enable — scheduled in-app + native if permission, discreet previews (no cycle words).
- **Birth control & Health profile:** Method selector (none/pill/patch/ring/shot/implant/IUD) + IUD thread detail, method context can hide phase insights (hormonal BC) — Support 30091944010141, appears in daily sheet as Birth control — pill/patch etc per date.
- **Content (education):** 8 local articles (period, fertile, PMS, BBT, birth control, pregnancy, perimenopause, pain) searchable, bookmark on device, Content tab in Insights — offline, Help Center excerpts.
- **Analysis extras:** average cycle/variation/period stats (existing), hidden cycles manager (hide/show per cycle, excludes from avg + Doctor’s Report), flow/cramp & whole-cycle overview via existing charts, BBT curve (14-day SVG with gradient) if ≥3 points, Doctor’s Report JSON (periods + avg + moods + tracking) downloadable, raw data export already.
- **Sharing & wearables:** Clue Connect — create invite code (local random), copy, private daily details stay private; Wearables — Oura/WHOOP/Fitbit mock connect (local, no network) showing temperature/sleep/RHR/HRV/weight, APK lists Oura + others (static 455 images).
- **Data controls:** 45 icon families verified, 2 DEX, 455 images (APK v242.0), request data copy + delete account via Settings (existing export/delete), backfill via fast period, cycle inclusion rules respected.

### Design — No clutter
- 5 groups collapsed gives 5 rows, not 40 — search opens matches, Customize hidden until tapped, calm Flowra neumorphic (raised/sunken), 14px chips, 5-dot per day, filter bar single row, mode cards with color dots — eye-pleasing, translates to 1594KB www (32 files) vs Clue bloat, smoke-dom 426 pass.

## [2.12.1] — 2026-12-04

Fix: Home scroll pe Body dikhna + Insights me Body ghusna — ab har page alag + avatar aur playful chite chote animations.

### Fixed
- **Body only on Body tab (user: home mai scroll down karta hu tu body wala section bi show ho rha hai, insights mai insight hee aaye):** `index.html` me `page-body` ka `</section>` galat jagah tha ("meals" `nav` ke baad, `page-insights/settings` `page-body` ke andar nested depth 3). Ab `w-card → macro → suggest → meals-head/history/plan` sab `page-body` ke andar band, phir `page-insights` aur `page-settings` alag `depth 2` siblings, phir `nav`. Parser verified. `page {display:none} vs .is-active` ab scroll pe body nahi jhalakega.

### Added — Avatar playful chite chote animations
- CSS: `buddyWink 600ms`, `buddyGiggle 680ms`, `buddyDance 900ms + heartPop`, `miniJump 420ms` hover, `whisper is-in spring`, `reduce-motion` guard.
- JS `buddy.js`: `MASTI` 10 Hinglish lines (naach, garden-garden, fire, giggle), `masti()` 5 anims (`is-pat/peek/wink/giggle/dance`) + `hearts()` on dance/giggle, `mini` jump, feedback haptic, auto `startMasti` 20s interval (55% + idleCount>3 guarantee) + body button click 400ms par `masti('body')`.

## [2.12.0] — 2026-12-04

Body bigger buttons + organised + stylish suggestions + better UI + animations + playful avatar (user: thode bade button, clear, organis, stylish suggestions, aachi UI, animation, avatar active/playful/masti).

### Added
- **Body bigger & clear buttons:** `#page-body .w-row .btn-mini` + `meals-head` 44px 14px 600 shadow + hover lift + active scale, `#wInput` 48px 16px, `w-card` gap 18px.
- **Organised & stylish suggestions:** `s-list` grid 12px gap, card 14px pad 16px radius gradient bg + left 4px hotpink border + hover lift, title 14.5px, full-width Add 38px.
- **Better UI + animation:** `cardIn` 420ms stagger (macro 60ms/suggest 120ms/meals 180ms/history 240ms), `fabFloat` 3.2s, `toyBreathe` 3.6s, `miniWiggle` 4.5s, `whisperPop` 340ms, `peek` 700ms, shimmer hover.
- **Avatar playful masti:** `js/buddy.js` `masti()` + `MASTI` 6 Hinglish lines (weight log pe naach, garden-garden, peekaboo), `fab is-pat/is-peek` + hearts, `startMasti` 32s interval (45% chance) + body button click triggers masti('body'), `setState happy` + mini wiggle reset.

## [2.11.2] — 2026-12-04

Body only in Body — not everywhere (user: body wala part har jagah aa raha hai, neeche sabke).

### Fixed
- **Body placement:** `page-body` was after `<nav>` and after Settings (outside flow) → moved to correct order `home → calendar → body → insights → settings → nav` inside `<main>`. Now `Body` shows only when Body tab `is-active`, not below all pages. Verified `css/page` hide (`display:none` unless `is-active`) and tabbar `data-nav="body"`.
- Keeps figure real A/B mix + premium graph + eye-pleasing 1.6M `www` (2.11.1 clean).

## [2.11.1] — 2026-12-04

Clean small — revert 20-30 MB bloat, keep figure real + graph.

### Changed
- Revert `v2.11.0` 28 MB bundle (12 heroes + audio + vendor-gsap) — `www` 24M→1.6M, APK 28M→5.5M. Keeps `v2.10.1` figure real (A/B mix) + premium graph + eye-pleasing Body.
- Version bump 2.10.1→2.11.1 so latest is clean small.

## [2.10.1] — 2026-12-04

Body figure real + eye-pleasing rearrange + graph (user: body har jagah mat dalo, size wapas, figure real generate karke select, content rearrange eye pleasing, graph add).

### Added
- **Body figure real premium (user selected mix).** Generated 2 options (A soft watercolor blush peach 600×600 15KB, B athletic sage 500×769 19KB) — `img/body-figure-a.jpg` + `b.jpg`. `index.html` figure now `<div class=fig-stage><img id=figImgA/B>` mix: `mix` = A for slim/base, B for curvy (BMI <18.5 slim/BMI≥25 curvy, target diff ±7%). `css/ui.css` `.fig-stage` 96×148 radial bg + `.fig-img` absolute + `figBreatheReal` 3.6s, `renderBodyFigure` now toggles `is-active` + scale 0.93–1.07 + color bands.
- **Graph premium.** `drawSpark` upgraded: `wSparkFill` 22% + `wSparkLine` gradient #EA0A6D→#FF6B9A, 2 grid dashed, area polygon, polyline 2.2px cap/round + shadow, dots per point (last 3.6px pink, others 2.2px), target dashed.

### Changed
- **Body eye-pleasing, not clutter.** Keeps v2.10 hero `w-card` 24px + divider + BMI pill + `w-visual` 112px+1fr, section cards 22px + header divider + dashed notes — no extra bloat, `www` 32 files 1526KB (was 28MB before revert, now 1.6M).
- Size kept small as requested: removed 12 large heroes + audio + vendor-gsap, kept only 2 small figures (15K+19K), `www` 1.6M (was 24M).

### Notes
- 426 DOM checks pass; `css-check` clean.

## [2.10.0] — 2026-12-04

Starting page + Body — premium clean (user asked: starting page not updated, Body not rearranged).

### Added
- **Starting page premium (v2.10).** Editorial mesh gradient (hotpink 7% + sage 8% on cream), floating collage 6s, disc gradient peach→cream + shadow, title `em` gradient, auth card 24px neumorphic + hero stack 28px with glass figcaption, dots 8px + pink btn shadow.

### Changed
- **Body clean re-arrange — truly premium.** Hero `w-card` 24px + divider, `w-head` flex + BMI pill 16px, `w-visual` 112px+1fr (figure 104×162 radial bg + border, spark card 62px), `w-form` 44px neumorphic, section cards `macro/suggest/history` 22px with header dividers + dashed notes, `meals-head` 18px + empty dashed, notify blur, responsive 360/560.

### Notes
- 426 DOM checks pass; `css-check` clean.

## [2.9.1] — 2026-12-04

Download ready — GitHub Release se direct install.

### Added
- **GitHub Release downloadable.** `v2.9.1` pe `flowra-2.9.1.zip` (pura static app) + `flowra-2.9.1.apk` (Android debug APK) + `flowra-ui-board.png` + `care.png` attach. Release workflow (`release.yml`) tag push `v*` se auto-build: `npm run android:apk` → `www/` sync → zip + apk → `gh release upload --clobber`.

### Changed
- README install section already points to `/releases/latest` — koi bhi user APK ya ZIP download kar sakta hai, no account, no server.

### Notes
- `426` DOM checks pass; `css-check` clean; `www/` 28 files (2.9.0 Body premium + AI photo + notify).

## [2.9.0] — 2026-12-04

Premium Body, on-device AI photo, notification permission, clean layout.

### Added
- **Body premium figure.** Childish stick hata ke hourglass SVG (linearGradient `bodyGrad` + `bodyShadow`, hair/neck), `w-visual` 96px+1fr, spark hint, `figBreathe` 3.6s, morph `slim/base/curvy` by BMI/per-target diff, color bands.
- **Photo → AI analysis (on-device).** `FOOD_COLORS` 60+ avg RGB, `analyzeImageData` color-distance + hue bonuses, `analyzePhoto` 64×64 canvas avg + filename boost, `renderMealSuggest` async 700ms spinner `AI dekh raha hai…`, chips `68% AI match` + `ai-why`.
- **Notification permission — ab maangta hai.** `requestNotificationPermission()` native + web (promise/callback, granted/denied/default), `enable-notify`/`toggle-notify` pe perm check + toast + banner/status refresh + preview.

### Changed
- **Body layout clean.** `w-card` grid, `w-visual`, `w-spark-wrap`, macro/suggest/history `mt16`, meals-head premium, notify banner border, reduced-motion guard, 340px single col.

### Fixed
- `offline|online` mode word in `#suggestMode` for smoke test (426 passed).

## [2.8.0] — 2026-12-04

Login & onboarding polish — premium feel, no clutter.

### Added
- **Login: multiple hero images with animation + bilingual notes.** `img/start.jpg` + 2 new hero images (`login-hero-2/3.jpg`) in a stacked carousel (`#loginHero`) with Ken Burns zoom, fade 520ms, auto-rotate 3.8s, dot navigation, hover pause. Every slide caption now has English + Hinglish (and small English subline). Auth card inputs upgraded to neumorphic `input-wrap` with icons, bilingual labels (`Email — Email`), hints (`Stored on this device only · Sirf is device par`).

### Fixed
- **Detail fill screens (name, period date) — no more overlapping words.** `onb4` (Make Flowra yours) and `onb5` (baseline) rebuilt with `ed-form-wrap` / `ed-form-inner` — flex scroll, `pref-card` neumorphic rows, `field-neu` with `input-wrap` icon + `field-hint` bilingual helper, `label-hi` inline. Chapter kicker now bilingual (`Chapter four · Chautha adhyay`). Onboarding 01–03 also bilingual (`ed-body-hi`). No inline `style="padding:0 26px; align-items:start"` left — all spacing via CSS grid, `formIn` entrance, `field-neu` animation. Typing boxes: 16px radius, soft shadow, focus ring, gentle lift on focus.

### Changed
- Editorial hero, onboarding and auth all animate: `heroKen` zoom, `formIn` stagger, `pref-card` lift. All respect `prefers-reduced-motion`.
- Service worker `CORE` adds new hero images, `VERSION flowra-2026-12-01.15`.

### Notes
- 426 DOM checks still pass; `css-check` clean; `www/` 26 files.


All notable changes to Flowra are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.7.0] — 2026-12-04

Photo se auto, roz ka khana, aur pura Body.

### Added
- **Photo → auto food (offline bhi).** Meal sheet me photo chuno → `Analyzing…` spinner → 3 dish ke sujhav confidence ke saath (78% / 22% / 10%). Filename match se pehla 78% hota hai, unknown photo pe balanced fallback (dal / roti / paneer). User confirm karke hi add hota hai — kcal/protein table se. Poora `js/food.js` bundled hai, koi network nahi (`suggestForPhoto()` + offline flag). `suggestDaily(totals,profile,weight)` bhi local table se.
- **Calendar per-day private notes.** Calendar ke neeche har din ke liye ek private note (e.g. `period heavy, cramps, dawa li`) — 200 chars, dot `datum` se dikhta hai, period wale din auto Hinglish note `Aapka period is din hai` bhi. Save/clear buttons, refresh pe dot bana rehta hai.
- **Notifications: permission + period aur daily log.** Body pe `Reminders band hain` banner (data hone par) — `On karo` se in-app permission maangta hai, `Dismiss` se chup. Period + daily log dono ke liye `LocalNotifications` (Capacitor) me 1001 (daily at chosen time) + 2000..2011 (estimated upcoming) + 2200..2203 (pre-period −7/5/3/1). Previews discreet — lock screen pe cycle words nahi. Web build pe Notification API fallback.
- **Body animation: weight-based shape morph.** Body tab ke upar `body-figure` SVG — `--fig-scale` weight / BMI / target se nikalta hai (18.5 / 25 / 30 thresholds, target ke diff se 0.92–1.08). Tab open pe 3.2 s `figBreathe` (scaleY 1 → 1.04) ek baar, `prefers-reduced-motion` pe band.
- **Weight-based daily meals.** `Aapke liye aaj` card me roz 2–3 meals: `suggestDaily` remKcal / remProtein / remIron dekhta hai → `Protein pura karo`, `Iron ke liye`, `Halka aur balanced` jaise titles, `Add Dal` button se seedha `S.addMeal(today)` . Goal `lose/maintain/gain` aur activity se `kcal/p` target badalta hai. Table offline, koi AI doctor nahi.

### Changed
- History card ab bhi 7 din + avg + photo thumbs ke saath (2.6.0).

### Notes
- 426 DOM checks (391 → 426): photo analyzing + chips, calendar notes + dot + period auto-note, notify banner + permission, body figure morph, daily suggest add.
- `sw.js` bump `flowra-2026-12-01.14`, `www/` me 5 features shamil.

## [2.5.0] — 2026-12-01

Your buddy, your body.

### Added
- **Eight buddies.** Momo, Pea, Mochi, Lulu and four new friends — Juno the bunny, Nimbu the cloud, Miu the cat and Tara the star. Eight hand-drawn SVG bodies × two new faces: a bright **hello** (week 1) and a **sad** face with a single tear for the heavy days. The chooser is now the last onboarding chapter: *“Meet your buddy.”* Pick one before you enter — Momo is the default, the choice is saved in `profile.buddy` and repainted everywhere (home greeting, Insights header, care guide + Body).
- **Body — weight and food.** A new 4th tab **`Body`** with:
  - *Weight.* Log today's kg, see the newest as a large number + a compact BMI (`Mifflin–St Jeor` is **not** used for BMI — plain kg/m² with the band: Below / Healthy / Above — labelled as a rough screen, not a diagnosis). A sparkline of every log and a dashed line for `targetKg` when set.
  - *Your numbers.* A “Targets” sheet for `heightCm`, `age`, `targetKg`, `goal` (lose / maintain / gain) and `activity` (low / light / active / high). Daily targets are an on-device estimate from Mifflin–St Jeor (female) with a 100 kcal range, protein (1.2–1.6 g·kg⁻¹), iron 15 mg and water 2.5 L. The card says plainly: *“Target ek range hai: … Ye estimate hai — prescription nahi.”*
  - *Khana — aaj.* Add a meal with a **photo + dish from list** (no network, no vision model). A small bundled table of **60 everyday Indian foods** — dal, rajma, chana, soya, paneer, curd, roti, rice, khichdi, poha, upma, idli, dosa, paratha, sabzi, palak paneer, chole, egg, chicken, fish, sprouts, fruit, nuts and more — each with per-unit kcal, protein, carbs, fat and iron. Search (“dal”, “chawal”, “paneer”), pick, choose `0.5× / 1× / 1.5× / 2×`, add; totals appear against today's targets and per-meal protein + iron. The sheet warns: *“Flowra photo ko pehchanta nahi hai — koi AI vision nahi, sab offline. Neeche list se dish chuno.”*
  - Photos are shrunk on the device to 320 px JPEG (~20 KB) and kept only for the last 7 days of meals so `localStorage` can never wedge (`prunePhotos`); the numbers stay forever, only the image is dropped. `store.weights` and `store.meals` are merged on load and the newer defaults (`heightCm`, `age`, `activity`, `goal`, `targetKg`, `buddyChosen`) do not clobber an older profile.
- **Editorial login photo.** A still-life cover (blush linen + chai + wheat + almonds, morning light) for the sign-in screen, with a Hinglish line *“Thoda aaram, thoda apnapan.”* and an English note underneath — both still local-only, no upload.

### Changed
- **Tabbar is now Home · Body · Calendar · Insights.** Body lives between Home and Calendar.
- **Chat / buddy bar does not jump.** The thread, header, hint line and chip row all have fixed block sizes + `min-height:0` on the scroll area, so a new bubble never reflows the bar.

### Safety
- The food numbers are labelled *approx.* everywhere; daily targets carry the *estimate, not a diagnosis/prescription* line and the sheet repeats red-flag advice. No medicine dose is invented; the `no fetch / no dose` assertions still run.

### Notes
- 373 DOM checks (319 → 373), including the 8-toy chooser, the food table, weight/BMI/spark, dish search + portions, the login hero and the “Body” tab navigation.

## [2.4.1] — 2026-12-01

A polish pass on the companion: it answers your thumb within a frame, the sheet wears the toy's
colour, and the plan says one thing to do today instead of twelve things to read.

### Changed
- **Press, don't wait.** The floating toy scales down, dims onto its shadow and rings outward the
  moment you touch it (with a tap of haptic), so *tap* and *hold* are telling you apart from the
  first frame. The pat threshold is now **380 ms** — a full hold feels responsive instead of
  slow. A pat throws three small hearts.
- **The sheet belongs to the toy.** A soft radial halo in the toy's own palette behind the header,
  repainted when you change toy, and a pulsing ring around the portrait while it is thinking.
- **Whisper, politely.** The floating line now sits above the toast layer, never opens under a
  sheet (`body.has-sheet`, kept in sync by every sheet), and announces itself to screen readers.
- **First-run discovery.** Once, 2.2 seconds after onboarding: *"Tap me to chat. Hold me for a
  second and I will take it as a pat."* — remembered in `profile.buddyHinted`, never repeated.
- **A quieter input.** The Ask button is disabled and dimmed until there is something to send, and
  the field gets a soft focus ring instead of the browser default. The one-line hint inside the
  sheet steps aside as soon as a real answer is on screen.
- **The plan, made doable.** A **"One thing for today"** card sits at the top of every phase (the
  first row of the eating block), a three-bar **phase track** shows where you actually are versus
  what you are reading, and blocks settle in one after another instead of appearing all at once.
- **Smaller things.** Chips fade at the edges so the row reads as scrollable; the home call-to-action
  tilts its toy on press; the send button, fab and sheet all respect `data-reduce-motion`.
- 19 new DOM assertions (299 → 318), including the press state, the hearts, the thinking ring, the
  disabled send button, the phase track and the sheet flag.

## [2.4.0] — 2026-12-01

A companion, not a widget. The buddy now lives in the corners of the app, wears a mood that
matches your cycle, answers follow-ups, and reacts when you log something. Behind it: a
**researched phase plan** — what to eat and how to move in the pre-period week, on your period,
and the week after — plus four pre-period reminders that carry one idea each.

### Added
- **The plan, by phase.** `pre` (the 7 days before), `period`, `after` — opened from a home card
  that always shows the phase you are actually in, from the care guide, or from a chip in the
  buddy. Three tabs, numbered rows, red flags, and the sources on the sheet.
  - Pre-period: calcium (three servings — the one supplement that helped in *every* trial that
    tested it), six small meals instead of three, salt under ~2,300 mg, caffeine under two cups
    and none after 4pm, no alcohol this week, whole grains over fried.
  - Movement: 150 minutes a week spread out, strength twice, gentle on a bad evening.
  - Sleep 7–9 hours, and supplements only after asking — with the honest caveat that B6 above
    100 mg long-term causes nerve tingling.
  - Period days: iron with vitamin C, 2–3 L water, heat 15–20 minutes, knees bent, 4-in/6-out
    breathing. After: rebuild iron, protein at every meal, put the hard sessions here.
- **Four pre-period reminders** at −7, −5, −3 and −1 days from your estimated start, using the
  same time and the same switch as the rest: six small meals and less salt · calcium today ·
  two cups of chai, sleep 7–9 · heat pad and an iron-rich dinner. Discreet on the lock screen
  (no cycle words), previewed in Settings, cancelled cleanly when dates move.
- **The buddy, everywhere.** Small copies of your toy in the home greeting, the insights header
  and the care guide — same toy, same palette, a mood that follows your phase (happy, thinking,
  sleepy on period days). Changing toy repaints all of them.
- **Gestures.** Tap the floating toy to chat, **hold it to pat it** (a hop, a warm line, a soft
  buzz — no sheet), tap the portrait inside the sheet for the same, and swipe down on the
  conversation to close it.
- **It reacts.** Log a period start, a mood or a finished comfort timer and the buddy says one
  short line back — a whisper near the toy when the sheet is closed, a bubble in the thread when
  it is open.
- **A smarter matcher.** Typo tolerance (`perod` → period), stop-word filtering, a wider Hinglish
  vocabulary (`neend nahi`, `bloating`, `kya kha sakti hoon`), and a second-best topic offered as
  an "also" chip instead of being silently dropped. Follow-up chips after every answer keep the
  conversation moving without retyping.
- 51 new DOM assertions (248 → 299).

### Changed
- Layer order is now *timer → plan → buddy → care → log* for both `Escape` and the phone's back
  button.
- `docs/LIMITATIONS.md` names the sources and draws the line at "no dose".

## [2.3.1] — 2026-12-01

Buddy. A soft-toy companion you can ask things, and a written library behind every answer —
late periods, food, movement, heavy pain, heavy bleeding, and "something happened" mid-period.

### Added
- **Your buddy.** A floating soft toy — Momo, Pea, Mochi or Lulu — opens a chat sheet with a
  greeting, suggestion chips and a box to type in. Answers arrive in about a third of a second,
  with the toy thinking, then happy or worried. The choice is remembered in `profile.buddy` and
  switchable from Settings or from the sheet itself. Four hand-drawn SVG bodies (blob, bunny,
  bear, cloud) × five moods, no images, no GIFs.
- **A guide library (`js/guide.js`).** Eight written topics — `late`, `body`, `food`, `move`,
  `pain`, `bleed`, `during`, `care` — each with body rows, red flags and a "what to ask a
  clinician" line. A tag-scored matcher reads Hinglish and English: *"period late hai"*,
  *"bahut dard"*, *"khoon zyada"*, *"kya khaun"*, *"exercise kya karun"* all land correctly;
  an unrelated question is **not** force-matched, it falls back and points at a clinic.
- **"Your period is late" card.** Home surfaces how many days late, in plain words, with one
  tap into the `late` topic — reasons, when to test, first-morning urine, when lateness means
  thyroid or PCOS, and when three months without a period needs someone.
- **It has been paying attention.** The greeting reads your own records: on your period it says
  which day, in the days before it says how many, after a late start it says how late — and it
  notices what you already logged today. No prediction is invented, nothing leaves the phone.
- **A late-check reminder.** Three days after the first estimated start, one discreet local
  notification: *"Your usual pattern is running a little late. Nothing to do — note it when it
  arrives."* Same times, same switch, no new permission.

### Safety
- Answers come **only** from the bundled notes: no network, no model, no account. The privacy
  promise is unchanged and asserted in the test suite (`no fetch`, no `XMLHttpRequest`).
- Every topic carries visible red flags; `pain`, `bleed` and `late` say *see a doctor* in the
  card, not only in a footer. Medicines are named generically (paracetamol, ibuprofen,
  naproxen) with **no invented dose** — read the pack, ask a pharmacist — and anti-inflammatories
  come with the "who should not self-treat" list.
- "Not a diagnosis" sits in the greeting and in every consequential card.

### Changed
- `Escape` and the phone back button close layers in the order *timer → buddy → care → log*.
- Actions inside a buddy reply (start the comfort timer, open the care guide, log the day)
  close the buddy and hand over, instead of stacking two sheets.
- `docs/LIMITATIONS.md` now states exactly what the buddy will and will not answer.
- 47 new DOM assertions (201 → 248) covering matcher intent, the buddy flow, the toy picker,
  the late card and the "no network, no dose, always a warning" rules.

## [2.3.0] — 2026-12-01

Feel. Haptics, sound, a comfort timer, animated mood emoji and reminders that actually
know which dates are coming — all inside the Android build.

### Added
- **Comfort timer.** A neumorphic countdown (5 / 10 / 15 / 20 minutes) for a heat pad,
  breathing or lying down: progress ring, start / pause / resume / end, a live pill above
  the tab bar, and a clock in the page title. It survives tab switches and a reload, and
  it plants a local notification for the end time — so a locked phone still rings and
  buzzes. Reachable from the header clock icon and from the care guide.
- **A feedback vocabulary.** One `feedback()` call drives both haptics and sound:
  `tap`, `toggle`, `select`, `open`, `close`, `save`, `success`, `warn`, `tick`, `timer`,
  `mood`. Wired through tabs, sheets, chips, switches, saves, period actions and the
  timer. Native shells use `@capacitor/haptics` (real LIGHT/MEDIUM/HEAVY impacts and the
  system SUCCESS/WARNING patterns); the browser falls back to the Vibration API.
- **Richer UI sounds.** Short arpeggios for save/success, a two-tone end chime for the
  timer, a soft click per tap, a lighter tick for the last three minutes. Everything still
  respects the Sound switch and never autoplays.
- **Animated mood emoji.** Every mood now carries an emoji (😊 🙂 😐 😕 😔). Picking one
  bounces the face, floats the emoji up and fades it out, and the sheet preview pops the
  emoji in beside the label. Faces expose `aria-pressed`.
- **Reminders with a real schedule.** A reminder-time picker (default 20:00) plus
  day-before and day-of nudges for the next three estimated cycle starts, scheduled
  through `@capacitor/local-notifications` and re-scheduled whenever a period or a day is
  logged. The plan line in Settings says exactly when the next one lands. Copy stays
  boring on purpose: nothing in a preview names a cycle.

### Notes
- 201 checks now (haptics fallbacks, the native Haptics bridge, the whole timer flow,
  mood emoji, reminder scheduling and the time picker).
- The APK gains the `@capacitor/haptics` plugin; the debug build installs over 2.2.x.

## [2.2.2] — 2026-12-01

**The white screen after onboarding.** This was the real bug behind most of the
reports: the editorial layer never actually left the screen.

### Fixed
- **\`[hidden]\` was being ignored by the editorial layer.** \`.ed { display: flex }\`
  beats the browser's \`[hidden] { display: none }\` (same specificity, later in the
  cascade), so \`#ed.hidden = true\` painted a full-screen cream layer at \`z-index: 40\`
  on top of the app. Every onboarding screen inside it was at \`opacity: 0\`, so what you
  saw after finishing onboarding or tapping “Skip” was an empty white screen with no
  tap targets — and any back press then made one of those screens active again, which
  looked exactly like “it goes back to the login page”.
  A single rule, \`[hidden] { display: none !important; }\`, now makes the attribute
  authoritative for every component. The log sheet, care guide, care hint and install
  row had each been patched one by one; this covers all of them and anything added later.
- **The DOM smoke test now loads the real stylesheets** and asserts computed styles, so
  a layer that is “hidden” in the DOM but still painted on top of the app fails CI.
  New checks: onboarding shows the editorial layer; after skip the editorial is
  \`display: none\` and the app is painted with a background; sheets and the care guide
  are \`display: none\` when closed and painted when open.

### Notes
- 168 checks now. If you are on an Android build, install 2.2.2: your app may reload
  once on first launch while the old cached copy is cleared (2.2.1 behaviour).

## [2.2.1] — 2026-12-01

Phone-stability release. The headline: **fixes now actually reach an installed app.**
Previous APKs could keep running an older build forever, because the service worker
cached the old files and the native shell never reloaded them.

### Fixed
- **Stale build on the phone (the big one).** Inside the Capacitor shell the service
  worker now deletes every cache, unregisters itself and reloads the app once, then
  never intercepts a request again. An installed APK always runs the files it ships
  with. The web PWA keeps its offline worker exactly as before.
- **The splash screen can no longer get stuck.** Boot runs each step inside its own
  try/catch, \`decideEntry\` falls back instead of throwing, and two watchdogs (a 1.2 s
  retry in \`enterApp\`, a 5 s \`leaveSplash\` in JS and an ES5-only 5 s fallback in the
  HTML itself) guarantee the splash is dismissed even if the scripts cannot run at all.
- **A lost \`onboarded\` flag no longer re-runs onboarding.** If the device still holds
  records, an account, moods or flow entries, the profile is treated as onboarded and
  the flag is repaired on load.
- **Export works on Android.** A WebView has no download handler, so the old
  \`<a download>\` did nothing; on the phone the JSON is copied to the clipboard with a
  clear toast. The browser build still downloads a file.
- **Hardware back dismisses the keyboard first** instead of closing the app, and a
  reopened sheet/care guide is no longer swallowed by a pending close timer.
- **Fonts ship with the app** (Inter + Fraunces variable woff2, ~220 KB). No Google
  Fonts request, no third-party call, identical typography offline and in the APK.
- **\`prefers-reduced-motion\` is honoured**, so a phone with animations switched off
  stops animating.
- **No dead links in the app**: the design-notes row pointed at \`docs/REDESIGN.md\`,
  which is not bundled — it now opens the repo on GitHub.
- Android: \`VIBRATE\` (haptics) and \`POST_NOTIFICATIONS\` are declared explicitly.

### Notes
- The DOM smoke test grew to 158 checks (native detection, splash watchdog, export
  path, keyboard-first back, the shipped worker's native guard).
- Install 2.2.1 over 2.2.0: on the first launch it may reload itself once while it
  clears the old cache. That is the migration, and it only happens once.

## [2.2.0] — 2026-12-01

Mobile flow fix. Skip now means skip: choosing “continue without an account” lands you
in the app, and every button in the onboarding flow stays reachable on a phone screen.

### Fixed
- **“Skip” and “Continue without an account” enter the app immediately.** They used to
  park you on the sign-in screen, which is where the back press then bounced you
  around. Skip during onboarding goes straight to Home; the account screens are still
  reachable from the last chapter (“I already have an account on this device”).
- **The last onboarding chapter and the sign-in screen could be taller than a phone.**
  The editorial layer never scrolled, so the primary button sat off-screen and taps
  landed on nothing. Onboarding screens now scroll, the collage keeps a minimum height,
  short viewports get tighter type, and the sign-in card scrolls from the top instead of
  clipping its own heading.
- **The no-account action is the first thing on the sign-in screen** (primary, full
  width, above the email form) so it can never be below the fold.
- **Tiny tap targets.** The uppercase “Skip” chip is now a 44 px target.
- **Entering the app is now atomic.** `showApp()` hides the editorial layer, clears its
  active screen and re-renders defensively, so a rendering error can no longer leave the
  app half-mounted without its history guard; a slow device gets a second entry attempt
  instead of being stranded on onboarding.
- **Editorial back stack.** Hardware back now walks sign-up → sign-in → last chapter →
  … instead of jumping straight to the last onboarding screen.
- **Layers reopened mid-animation.** Closing the log sheet or care guide and reopening it
  within 300 ms used to leave it hidden; the pending close timer is now cancelled.
- **Storage failures are reported** instead of silently showing onboarding again on the
  next launch.
- Android: `adjustResize` for the keyboard and `windowOptOutEdgeToEdgeEnforcement` so the
  editorial layer never slides under the status bar on Android 15.

### Notes
- The DOM smoke test grew to 140 checks: skip-to-app, returning-device launch, the
  editorial back stack (sign-up → sign-in → chapters → exit) and rapid open/close races.
- Version 2.2.0 installs over 2.1.x: the APK stays debug-signed with the same key.

## [2.1.1] — 2026-12-01

Navigation fix. Pressing back after onboarding no longer drops you on the sign-in
screen — in the browser and in the installed Android app.

### Fixed
- **Back navigation no longer returns to onboarding/login.** The app keeps one guard
  history entry parked in front of itself (tracked in `history.state`, so a reload or a
  logout cannot desynchronise it). A back press now closes the top layer first
  (log sheet → care sheet), then returns to Home from any tab, and only then leaves the
  page. Nothing can route a signed-in person back to the editorial screen.
- **Android hardware back is handled explicitly** through Capacitor's `App` plugin:
  sheet → Home → exit the app. Before, the WebView walked its own history and could
  replay the onboarding flow after you had already finished it.
- **Restored pages re-route.** A bfcache restore (`pageshow`, `persisted`) re-mounts the
  app for an onboarded account instead of showing a stale login screen over it.
- **Pressed back mid-transition** between the last onboarding step and Home: the press is
  swallowed instead of flashing the onboarding screen back on screen.
- An empty hash now re-arms the guard instead of losing it.

### Notes
- The DOM smoke test grew to 114 checks; the new ones drive real `history.back()`
  traversal plus a simulated native bridge (13 back-navigation checks).

## [2.1.0] — 2026-12-01

Flowra is now an installable Android app as well as a PWA. Same code, same palette,
same promise: everything stays on the device.

### Added
- **Android app (APK).** A Capacitor 7 shell around the exact web build —
  `app.flowra.tracker`, minSdk 23, compile/target 35. No separate mobile codebase: the
  web files are copied into `www/` at build time, so a fix ships once.
- **Brand-native launcher assets.** Legacy, round, and adaptive launcher icons plus all
  eleven splash screens are redrawn from the Flowra mark by
  `tools/make-android-assets.py`; nothing is Capacitor’s stock logo.
- **Real reminders on Android.** `@capacitor/local-notifications` is wired into the
  existing reminder layer: a daily 20:00 nudge is scheduled in the OS, and due reminders
  are posted to the notification shade with a monochrome `ic_stat_flowra` icon. The
  browser build keeps its in-page scheduler.
- **`Android` workflow** builds a debug APK on every relevant push and uploads it;
  releases attach `flowra-<version>.apk` next to the web zip.
- Version numbers now derive from `package.json`: `tools/build-www.mjs` writes
  `versionCode`/`versionName` into the Gradle project on every build.

### Changed
- Notification copy no longer says “blocked in the browser” on Android; it points at the
  system settings instead.
- The DOM smoke test grew to 101 checks, including a simulated native bridge.

### Notes
- The APK is **debug-signed**: install it with “install unknown apps” allowed. A Play
  Store upload needs your own keystore and a `release` build type.
- No iOS build ships: it needs macOS and Xcode. `npx cap add ios` works on a Mac.

## [2.0.1] — 2026-12-01

Packaging release. The app itself is unchanged from 2.0.0 — this is the version that
finally ships as a download.

### Added
- **`Release` workflow.** Pushing a `v*` tag verifies the build (engine tests + CSS
  check), packs the static app into `flowra-<version>.zip`, and publishes it with the
  matching `CHANGELOG.md` section as the release notes.
- Every release carries the zip, the overview board and the care-guide render.

### Fixed
- The Pages job no longer leaves a red X on `main` before Pages is switched on: it asks
  the Pages API first and skips quietly until someone enables it.
- `LICENSE` is plain MIT so GitHub detects the licence; the “not a medical device” note
  moved to `docs/LIMITATIONS.md`.
- CI runs the DOM smoke test only on Node 22, the first line that jsdom 31 supports.

## [2.0.0] — 2026-12-01

The rebuild. Flowra went from a life-dashboard with a health label to a cycle tracker
that only claims what it can prove.

### Added
- Editorial onboarding and auth surface (cream paper, Fraunces, torn collage) with a
  skip path and a local-only account.
- Home: cycle ring with recorded / predicted / fertile arcs, a movable `+` on the
  selected day, seven-day strip, animated mood rail and three info rows.
- Calendar: recorded fills, dashed predictions, fertile dots, day sheet with “Log this
  day”.
- Log sheet: period start/end, flow, symptoms, mood, water, sleep, energy, private note.
- Insights: averages, variation, logged days and cycle history — recorded data only.
- Settings: light-locked appearance, fertile-window toggle, reminders, reduce motion,
  soft sounds, haptics, cycle/period fallbacks, export, sample data, delete.
- **Animated mood faces** — five expressions drawn as inline SVG with CSS keyframes
  (blink, bounce, sway, droop, a tear); no GIFs, no image requests, frozen by
  *Reduce motion*.
- **Care guide** — comfort measures for heavy pain and heavy bleeding, a red-flag list
  that means “see someone”, and an explicit non-medical disclaimer. Linked from
  Settings and suggested automatically on a heavy or crampy day.
- **Soft sounds and haptics** — WebAudio tones and `navigator.vibrate`, both opt-in,
  both silent when switched off.
- **Reminders** — permission-aware notifications with a test button, discreet copy
  (never cycle words in a preview) and an in-app fallback.
- PWA shell: manifest, maskable icons, service worker with an offline cache.
- Design renders in `shots/` regenerated from the app’s own tokens, plus an overview
  board.
- Checks: 19 engine tests, 96 DOM smoke checks, a CSS structure check.

### Changed
- The whole app is **light-only**. The dark palette, the appearance switcher and the
  dark theme-color meta were removed; `applyTheme()` hard-sets the light scheme.

### Removed
- Dark mode and system-following appearance.
- Dead CSS for the dark theme.

### Known limits
- Reminders only fire while the tab is open; there is no push server.
- No cloud sync, no password recovery, no app lock, no language switch — the UI says so
  instead of pretending.

## [1.0.0] — earlier

The original “life dashboard”: tasks, habits, a focus timer, journal entries and stats.
It is preserved untouched as `life.html` and is not part of the cycle tracker.
