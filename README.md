# Flowra

**A calm, private cycle tracker.** Neumorphic app shell, editorial onboarding, and every
record kept on your own device — no account, no server, no tracking.

[![CI](https://github.com/nikhilnikhil4331/flowra/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/nikhilnikhil4331/flowra/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-3B3B33.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-2.8.0-EA0A6D.svg)](CHANGELOG.md)
[![Installable PWA](https://img.shields.io/badge/PWA-installable-F0F0F2.svg)](manifest.webmanifest)

![Flowra screens](shots/flowra-ui-board.png)

Eight screens, one light palette: onboarding, baseline, today, calendar, log sheet, care
guide, insights, profile. *(These are design renders produced from the app's own tokens,
not browser screenshots — see [docs/REDESIGN.md](docs/REDESIGN.md).)*

Flowra 2.0 replaced the previous "life dashboard" build with a menstrual-cycle and
wellness app. The old app is **not deleted** — it still ships as `life.html` and is
linked from *Settings → Life & routines*.

## What it does

- **Today** — a cycle ring that shows recorded days filled, predicted days dashed and
  fertile days as dots, a seven-day strip, an animated mood rail and three info rows.
  Nothing is ever filled in on your behalf.
- **Log** — period start/end, flow, symptoms, mood, water, sleep, energy and a private
  note, in one bottom sheet.
- **Calendar** — the same honesty at month scale; tap a day to read or log it.
- **Insights** — averages, variation and cycle history, only from what you recorded.
- **Care guide** — what helps on a heavy-pain or heavy-bleeding day, plus the red flags
  that mean "see someone". Comfort information, never a diagnosis.
- **Your buddy** — a soft-toy companion (four toys, five moods, hand-drawn SVG) that answers
  questions about late periods, food, movement, pain, bleeding and "something happened".
  Every answer comes from a written library bundled in the app: no network, no model, no
  account. Red flags are always on screen, medicine names never come with invented doses,
  and an unrelated question falls back to "please ask a clinician" instead of guessing.
- **A plan, by phase** — pre-period week, period days, and the week after: what to eat, how to
  move, what to leave out, with the sources named. A home card always shows the phase you are
  actually in, from your own records. Four pre-period reminders carry one idea each.
- **A companion, not a widget** — the toy appears in the corners of the app in a mood that follows
  your cycle, can be patted by holding it, and answers with follow-up chips. It reacts when you
  log a period, a mood or finish a comfort timer.
- **"Running late"** — home says how many days late, one tap explains what can shift a cycle
  and when to test, and a discreet notification arrives three days after the estimated start.
- **Comfort timer** — a 5/10/15/20-minute countdown for a heat pad, breathing or resting.
  Progress ring, pause/resume, a live pill above the tab bar, a clock in the page title,
  and a phone notification at the end so a locked screen still rings.
- **Feel** — soft neumorphic surfaces; one feedback vocabulary for sound *and* haptics
  (`tap`, `toggle`, `save`, `success`, `warn`, `tick`, `timer`…), both switchable. Native
  builds use `@capacitor/haptics` for real LIGHT/MEDIUM/HEAVY impacts and the system
  success/warning patterns; the browser falls back to the Vibration API.
- **Mood** — five animated faces drawn as inline SVG plus an emoji each (😊 🙂 😐 😕 😔)
  that bounces and floats up when you pick one. No GIFs, no image requests.
- **Reminders** — a time you choose, a nudge the evening before and on the day of the next
  three estimated cycle starts, scheduled through the OS. Previews never say what it is.

## Install it on a phone

![Flowra for Android](shots/android-app.png)

**Android APK** — grab `flowra-<version>.apk` from the
[latest release](https://github.com/nikhilnikhil4331/flowra/releases/latest), open it on
the phone, allow "install unknown apps" when asked, and install. It is the same app as
the web build, wrapped in a Capacitor shell (debug-signed, so not a Play Store upload).

**iPhone / no APK** — open the hosted site and use *Add to Home Screen*; the PWA path
below works everywhere.

## Install it like an app

Flowra is a standard PWA: no build step, no package manager needed to run it.

```bash
git clone https://github.com/nikhilnikhil4331/flowra.git
cd flowra
python3 -m http.server 5173     # or: npm run serve
# open http://localhost:5173
```

Prefer a download? Every release on the
[releases page](https://github.com/nikhilnikhil4331/flowra/releases/latest) carries
`flowra-<version>.zip` — unzip it, serve the folder, install.

Then use the browser's **Install app / Add to Home Screen**. The manifest, maskable
icons and a service-worker cache are already in place, so it opens offline afterwards.

`http(s)://` is required for the service worker and manifest; everything else also works
from `file://`, where the worker is skipped and account hashing falls back to a
non-crypto hash.

## Build the Android app

The native project lives in `android/` and holds **no UI of its own** — it loads the same
`index.html`, CSS and JS. `www/` is generated from those files so the shell never drifts.

```bash
npm install
npm run android:sync     # build www/ + copy it into the native project
npm run android:apk      # needs JDK 21 + Android SDK 35 → android/app/build/outputs/apk/debug/
npm run android:open     # or open the project in Android Studio
```

`npm run build:www` also writes `versionCode`/`versionName` from `package.json`, so the
APK version can never drift from the release. Launcher icons and the eleven splash
screens are generated from the mark:

```bash
/tmp/.pdfenv/bin/python tools/make-android-assets.py
```

CI builds the APK on every push that touches the app and attaches it to releases
(`.github/workflows/android.yml`, `.github/workflows/release.yml`).

## Verify it

```bash
npm test              # 19 cycle-engine tests, zero dependencies
npm run lint:css      # balanced CSS, no orphan declarations
npm install           # jsdom, only for the DOM test (Node 22.22+)
npm run test:dom      # 391 checks against the real markup
npm run check         # all three
```

The DOM smoke test boots the real `index.html` in jsdom and walks onboarding → skip
straight into the app → home → mood rail → log sheet (flow, symptoms, mood, water, sleep, energy, note) → save
→ calendar navigation and period start/end → insights → settings (light lock, sounds,
haptics, notification state) → the animated faces → the care guide, opened both from
Settings and from the heavy-day hint. It also drives back navigation with real
`history.back()` traversal and a simulated Capacitor bridge, plus a returning-device
launch and rapid open/close races. CI runs the engine tests and the CSS check on
Node 20 and 22, and the DOM smoke test on Node 22 (jsdom 31 requires 22.22+).

## Privacy

- One JSON document in `localStorage` under `flowra.v2`. The previous app's `flowra.v1`
  document is never read or written.
- Accounts are optional and local only: email + salted SHA-256 hash via WebCrypto. No
  server, no password reset, no sync in this build.
- Export: *Settings → Export my data* writes a plain JSON file. *Delete all records*
  wipes the device copy.
- No analytics, no third-party scripts at all: Inter and Fraunces ship in `fonts/`,
  so the app looks the same offline and inside the APK.

## Project layout

```
flowra/
├── index.html               the app: splash, onboarding, auth, home, calendar, insights, settings
├── life.html                the previous Flowra (tasks, habits, focus timer, journal) — kept as-is
├── android/                 Capacitor shell (no UI of its own) — builds the APK
├── capacitor.config.json    appId app.flowra.tracker, webDir www/
├── manifest.webmanifest     PWA manifest
├── sw.js                    offline cache (shell + assets)
├── icons/                   app icons (SVG source + PNG exports, incl. maskable)
├── fonts/                   Inter + Fraunces variable woff2, bundled (no CDN)
├── css/
│   ├── tokens.css           palette, surfaces, shadows, type, motion
│   ├── editorial.css        splash / onboarding / auth (paper, sage, serif)
│   ├── ui.css               app UI, component library, motion, responsive rules
│   └── style.css            legacy styles for life.html
├── js/
│   ├── cycle.js             cycle engine — no DOM, unit tested
│   ├── store.js             local-first persistence + local account
│   ├── ui.js                rendering, interaction, sheets, toasts, sound, care guide
│   ├── guide.js             the written library the buddy answers from (8 topics)
│   ├── buddy.js             soft-toy companion: 4 toys, 5 moods, chat sheet
│   ├── main.js              boot, onboarding machine, auth, routing
│   └── app.js               legacy logic for life.html
├── tests/cycle.test.mjs     19 engine tests (node --test, no dependencies)
├── tools/
│   ├── smoke-dom.mjs        391-check DOM smoke test (needs jsdom)
│   ├── build-www.mjs        builds www/ for the Android shell + syncs the version
│   ├── make-android-assets.py  launcher icons, splash screens, status-bar icon
│   ├── css-check.mjs        structural CSS check
│   ├── mockups/             render generators for shots/*.png
│   └── make_report_pdf.py   generator for the old Flowra-Report.pdf
├── shots/                   design renders + overview board
├── docs/
│   ├── REDESIGN.md          what changed, why, and what was verified
│   ├── LIMITATIONS.md       honest list of gaps and medical/safety boundaries
│   └── COMPONENTS.md        component library reference
├── .github/                 CI, Pages deploy, issue and PR templates, dependabot
├── CHANGELOG.md             what shipped, per version
├── CONTRIBUTING.md          run, check, and the house rules
└── SECURITY.md              what is stored and what is out of scope
```

## Deploy

`.github/workflows/pages.yml` publishes the static site to GitHub Pages on every push to
`main`. One human step is needed once: **Settings → Pages → Source: GitHub Actions**.
Until that is done the job detects it and skips quietly instead of failing; after that,
every push to `main` goes live at `https://nikhilnikhil4331.github.io/flowra/`.

Any static host works the same way — the repo root *is* the site. On Vercel: import the
repository, framework preset **Other**, no build command, output directory `/`.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md). Short version: light palette only, no invented
data, health copy stays non-medical, motion respects *Reduce motion*, and
`npm run check` must pass.

## Safety

Flowra is a personal tracker, not a diagnostic tool or a contraceptive. Predictions are
estimates from your own records and are labelled as such. The care guide is comfort
information and says so on screen. See [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## License

[MIT](LICENSE) © 2026 Flowra contributors. Not medical advice, not a medical device.
