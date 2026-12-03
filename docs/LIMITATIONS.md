# Limitations — read this before judging the build

Written to be accurate rather than flattering.

## Medical / safety boundaries (by design, not by omission)

- Flowra does **not** diagnose anything, and it never will in this form.
- It does not state a chance of pregnancy, a "safe" day, or a fixed ovulation day.
  Fertility is shown only as an estimated window, labelled *est.*, drawn from your own
  recorded cycles.
- It is **not** a contraceptive and says so in Settings.
- It gives **no dose**. The buddy may name what people commonly take (paracetamol,
  ibuprofen, naproxen) together with "read the pack, never exceed the daily maximum printed
  on it, ask a pharmacist" — and lists who should not self-treat. That is the limit of it.
- The buddy is a **librarian, not a model**: it matches your words against eight bundled
  topics and prints the matching note. It never generates text, never calls the network,
  and an unrelated question is answered with "I did not find that in my notes" plus a
  pointer to a clinician. There is no chat history on any server because there is no server.
- Prescription-only medicines (for example tranexamic acid for heavy bleeding) are described
  as "only through a doctor" — never as something to buy.
- Late periods are flagged as "late", measured from your last recorded start. If data is thin,
  the app says "not enough data" instead of inventing a number.
- The phase plan repeats what public guidance says (NHS, MedlinePlus, ACOG patient education,
  and a 2024 systematic review of 31 PMS nutrition trials) and names those sources on the sheet.
  Where a figure is quoted — calcium ~1,200 mg, vitamin B6 50–100 mg, magnesium ~200–400 mg,
  sodium under ~2,300 mg — it is a guideline figure from that literature, not a prescription,
  and the B6 nerve-tingling caution is printed beside it.
- If anything feels off, the app points to a clinician. Every consequential card repeats that
  it is not a diagnosis.

## Feature gaps in this build

| Area | Status |
|---|---|
| Cycle tracking, log sheet, calendar, insights | Working |
| Water / sleep / energy / mood / symptoms / notes | Working (in the day sheet) |
| Local account (email + password) | Working, on-device only |
| Cloud sync | **Not implemented.** No Supabase project is wired in; the store is local-first and single-device. |
| Password recovery | **Not possible** by design — no server, so the login screen says so instead of faking an email |
| Push notifications | **No server, by design.** The web build shows reminders in-page; the Android build schedules them locally (a daily nudge at your chosen time, plus day-before and day-of notes for the next three estimated cycles) so they fire with the app closed. Nothing is sent to a push service, and no preview ever names a cycle. |
| App lock / PIN | **Not implemented.** It is not offered as a dead toggle. |
| Language switch | English only. The Settings row states this rather than shipping an empty picker. |
| Routines, focus timer, journal | Live in the preserved `life.html` (Settings → Life & routines), not merged into the new app |
| Native wrapping | Android ships as a Capacitor APK (debug-signed, see below). iOS is not built — it needs macOS. |

## Verification gaps

- **No rendered screenshots.** The build environment had no browser and blocked the
  hosts that serve one. All layout verification was static (tokens, structure,
  computed contrast, DOM behaviour). Visual comparison against reference 02 still
  needs a human eye or a CI job with Playwright.
- **jsdom is not a browser.** The 201 UI checks prove wiring, state, rendering and
  navigation (including real `history.back()` traversal), not
  pixel output. jsdom does not implement layout, so "does it overflow" is checked by
  reasoning and CSS rules, not measurement.
- **No real-device pass.** Safe-area insets, iOS scroll bounce, Android back gesture
  and PWA install flows were written defensively (`env(safe-area-inset-*)`,
  `100dvh`, `overscroll-behavior`) but not tested on hardware. The back handling is
  covered in jsdom with real history traversal and a simulated Capacitor bridge; a
  hardware back press on a physical phone is still the final proof.

## The Android build

- **Debug-signed.** The APK in each release is signed with the standard Android debug
  key, so it installs after allowing "unknown apps" but cannot be uploaded to Play. A
  store release needs your own keystore, a `release` build type and your own signing
  config — deliberately not committed here.
- **One platform.** No iOS build: it needs macOS and Xcode. `npx cap add ios` on a Mac
  should produce the same shell from the same `www/`.
- **Reminders are the OS's, the rest is the WebView's.** A daily 20:00 local notification
  is scheduled through `@capacitor/local-notifications`; the context-aware reminders
  ("tomorrow is the day you usually note") still depend on the app being opened, because
  they need the cycle engine to run.
- **The download cannot be verified from the build sandbox.** CI proves the APK compiles
  and uploads it; nobody has installed the artifact on a physical phone yet.

## Known rough edges

- **Reminders only fire while Flowra is open.** `checkReminders()` polls every five
  minutes in the page and on `visibilitychange`; there is no push server and no service
  worker notification, so a closed tab cannot wake you. Notifications also need the
  browser's permission — the Settings row shows the real state instead of pretending.
- **Sound and haptics are best-effort.** Tones come from a WebAudio oscillator created
  on the first gesture (iOS needs that gesture); `navigator.vibrate` does not exist on
  iOS Safari at all, and desktop browsers ignore it. Both switches are respected, and
  with them off nothing is played or vibrated.
- **The care guide is comfort information, not clinical advice.** It lists measures
  people commonly use and the red flags that mean "see someone", and says so on screen.
  It cannot diagnose, and it is not a substitute for a clinician.
- The mood slider is vertical on the home column only; the sheet uses chips. That is
  intentional duplication of the same data, not two sources of truth (both write to
  `moods[date]`).
- Cycle history shows up to the last six periods; there is no "show all" view yet.
- `sw.js` caches aggressively with a version string. Bump `VERSION` when shipping so
  clients pick up new assets.
- The old app (`life.html`) has its own storage key and its own reduced-motion
  handling; it was not refactored, only preserved.

## Licensing note

The MIT licence covers the code. It does not make Flowra a medical device or a source of
medical advice: the app is a personal tracker, its predictions are estimates from your own
records, and the care guide is general comfort information with an explicit escalation
list. See the top of this file.
