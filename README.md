# Flowra

A calm, private cycle tracker. Neumorphic app shell, editorial onboarding, all data
on your device.

Flowra 2.0 replaced the previous "life dashboard" build with a menstrual-cycle and
wellness app. The old app is **not deleted** — it still ships as `life.html` and is
linked from *Settings → Life & routines*.

```
flowra/
├── index.html               new app: splash, onboarding, auth, home, calendar, insights, settings
├── life.html                the previous Flowra (tasks, habits, focus timer, journal) — kept as-is
├── manifest.webmanifest     PWA manifest
├── sw.js                    offline cache (shell + assets)
├── icons/                   app icons (SVG source + PNG exports)
├── css/
│   ├── tokens.css           palette, surfaces, shadows, type, motion, reduced motion
│   ├── editorial.css        splash / onboarding / auth (paper, sage, serif)
│   ├── ui.css               app UI, component library, motion library, responsive rules
│   └── style.css            legacy styles for life.html
├── js/
│   ├── cycle.js             cycle engine — no DOM, unit tested
│   ├── store.js             local-first persistence + local account
│   ├── ui.js                rendering, interaction, sheets, toasts
│   ├── main.js              boot, onboarding machine, auth, routing
│   └── app.js               legacy logic for life.html
├── tests/cycle.test.mjs     19 engine tests (node --test, no dependencies)
├── tools/
│   ├── smoke-dom.mjs        67-check DOM smoke test (optional, needs jsdom)
│   └── make_report_pdf.py   generator for the old Flowra-Report.pdf
├── docs/
│   ├── REDESIGN.md          what changed, why, and what was verified
│   ├── LIMITATIONS.md       honest list of gaps and medical/safety boundaries
│   └── COMPONENTS.md        component library reference
├── REPORT.md                earlier written analysis (kept for reference)
└── Flowra-Report.pdf        earlier 18-page report (kept for reference)
```

## Run it

No build step, no dependencies, no CDN.

```bash
cd flowra
python3 -m http.server 5173
# open http://localhost:5173
```

The service worker and manifest need `http(s)://`. Everything else also works from
`file://`; in that mode the service worker is skipped and account hashing falls back
to a non-crypto hash.

## Tests

```bash
node --test tests/cycle.test.mjs     # 19 engine tests, zero dependencies
npm i --no-save jsdom
node tools/smoke-dom.mjs             # 94 UI checks in a simulated DOM
node tools/css-check.mjs             # balanced CSS + no orphan declarations
```

The DOM smoke test drives the real UI: onboarding → auth skip → home → mood slider →
log sheet (flow, symptoms, mood, water, sleep, energy, note) → save → calendar month
navigation and period start/end → insights → settings (light lock, sound, haptics,
notifications) → the animated mood faces → the care guide, opened from both Settings
and the heavy-day hint in the log sheet.

## Data

- One JSON document in `localStorage` under `flowra.v2`. The previous app's
  `flowra.v1` document is never read or written by the new app.
- Accounts (optional) are local only: email + salted SHA-256 hash via WebCrypto.
  There is no server, no password reset, and no sync in this build.
- Export: settings → *Export my data* produces a plain JSON file.
- Delete: settings → *Delete all records* wipes the document from the device.

## Using it

1. Onboarding asks for an optional last period date and cycle length; "I don't know /
   irregular" is a first-class answer.
2. Home shows the ring for the selected day, a 7-day strip, the mood slider and
   three info rows.
3. The `+` on the ring opens the log sheet: period start/end, flow, symptoms, mood,
   water, sleep, energy, private note.
4. Calendar: recorded days are filled, predicted days are dashed outlines, fertile
   estimates are blossom dots; tap a day to read or log it.
5. Insights only ever reports what is recorded — averages appear once real gaps exist.
6. Mood is a five-face rail that animates in place (SVG + CSS, no GIF) and previews your
   pick in the sheet; *Reduce motion* freezes it.
7. *What helps when it hurts* (Settings, or the hint that appears on a heavy or crampy
   day) is a short comfort guide with a red-flag list — clearly labelled as information,
   not medical advice.
8. Reminders, soft sounds and haptics are opt-in switches; notifications show the real
   browser permission state and a test button instead of a promise.

## Safety

Flowra is a personal tracker, not a diagnostic tool or a contraceptive. Predictions
are estimates from your own records and are labelled as such. See
[docs/LIMITATIONS.md](docs/LIMITATIONS.md).
