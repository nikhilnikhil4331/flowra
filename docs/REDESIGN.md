# Flowra 2.0 — the rebuild, in plain terms

This document records what the previous build was, what this one is, and — importantly
— what could and could not be verified while building it.

## 1. What existed before

The repository started as a "life dashboard": six pages of tasks, habits, a focus
timer, journal entries and a stats page. It worked, but it was a productivity app with
a health label on it. Its own analysis (`REPORT.md`, `Flowra-Report.pdf`) scored it
0/10 on the thing it was claiming to be: a cycle tracker.

That build is preserved untouched as **`life.html`** (plus `css/style.css`,
`js/app.js`). It is reachable from *Settings → Life & routines*. Nothing was deleted,
nothing was silently rewritten; the new app lives at `index.html`.

## 2. What this build is

Two visual worlds, one brand:

| | Reference 01 — editorial | Reference 02 — soft UI |
|---|---|---|
| Where | splash, onboarding, auth | every screen after you enter |
| Palette | cream `#E5E1D7`, sage `#CDCEB3`, peach `#FBE1CF`, ink `#3B3B33` | `#F0F0F2` base, `#F8F8FA` raised, coral `#FF6B70`, blossom `#F59ACB`, hot pink `#F52C87` |
| Type | Fraunces (display) + sans body | Inter, tabular numerals |
| Shape | paper grain, torn collage, thin rings | raised/sunken neumorphic surfaces, pill controls |

The transition between them is deliberate: paper → app, warm → calm, editorial →
instrument.

### Home composition (the part that must not drift)

```
greeting + bold "Today"            outlined round profile button
7-day strip                        weekend coral, Saturday blossom, today dot
┌───────────────────────┬─────┐
│  ring (~78%)          │ mood│     ring: recessed track, raised outer ring,
│  day number + phase   │ 22% │     coral period arc, blossom fertile arc,
└───────────────────────┴─────┘     moving round "+" on the selected day
3 icon info rows                   phase (est.) · next period · today's log
cycle history                      recessed bars, coral period + pink fertile
floating capsule tab bar           Home / Calendar / Insights, active expands
```

No extra dashboard cards were added to Home. The profile, privacy, reminders and
settings live behind the top-right control. Wellness logging lives where it belongs —
inside the day sheet and Insights — not as a second dashboard.

## 3. What changed technically

- **Modular vanilla JS.** `cycle.js` (pure engine), `store.js` (persistence),
  `ui.js` (rendering), `main.js` (boot/onboarding/auth/routing). Plain `<script>`
  globals rather than ES modules so the app also runs from `file://` and inside a
  sandboxed iframe without a build step.
- **A real engine.** `cycle.js` computes cycle statistics from recorded period gaps
  only: gaps below 18 or above 60 days are ignored, the average falls back to the
  profile length, then to 28 days, and the source (`default` / `profile` / `recorded`)
  is tracked so the UI can label estimates honestly. Fertile windows are only shown
  when there is data to anchor them, and are always marked "estimate".
- **Local-first storage.** One JSON document under `flowra.v2`; the old `flowra.v1`
  key is never touched.
- **PWA.** Manifest, generated icons (SVG source + 192/512/maskable/apple PNGs),
  offline service worker, safe-area-aware layout.
- **Accessibility pass.** Colour tokens were re-derived for contrast: secondary text
  is ≥ 5.3:1, tertiary labels ≥ 4.7:1 on the base surface, coral/blossom text uses
  darker "ink" variants (`#C13F46`, `#A93E82`) while the bright hues stay for fills,
  and solid buttons/tabs use `#E01A78` so white labels clear 4.5:1. Every animation is
  disabled by `prefers-reduced-motion` and by the in-app "Reduce motion" switch.

## 4. Motion

Eighteen named animations, all between 120 ms and 350 ms, all interruptible:

`pageIn`, `detailIn`, `toastIn`, `toastOut`, `sheetUp`, `chipPop`, `slideFwd`,
`slideBack`, `ringIn`, `facePop`, `statRise`, `dotPop`, `splashMark`, `splashOut`,
`draw`, `fadeUp`, `discIn`, `artIn`.

No infinite decorative loops. (The earlier skeleton shimmer was removed — nothing
used it, and an endless animation is exactly what the brief ruled out.)

## 5. What was verified — and what was not

Verified in this repository:

- `node --test tests/cycle.test.mjs` — 19 tests covering date maths across month and
  leap-year boundaries, record normalisation, cycle statistics, gap filtering, phase
  detection, fertile-window bounds, late detection, and month grids.
- `node tools/smoke-dom.mjs` — 67 checks in jsdom driving the actual UI: onboarding
  steps, auth skip, ring rendering, mood logging, the full log sheet (including water,
  sleep, energy), calendar navigation and period start/end, insights, settings,
  theme switching, Escape-to-close, keyboard mood control, duplicate-ID and
  sprite-reference integrity.
- Static checks: no undefined CSS custom properties, balanced CSS, every `id` that JS
  queries exists in the HTML, every `data-act` in the HTML has a handler, every
  `<use href>` resolves to a sprite symbol.
- Contrast ratios computed for every text token against its surfaces.

### Renders in `shots/`

`shots/*.png` are **design renders**, not browser screenshots. Each screen is drawn by
`tools/mockups/screens.py` from the same tokens, spacing and type scale as
`css/tokens.css` / `css/ui.css` (Inter + Fraunces, 390 × 844 at 2×). They exist because
no browser could run in the build sandbox — Chromium ships as an npm binary, but the
container is missing the NSS/GTK/GBM shared libraries it needs. Open the app itself for
the real thing; use these for review and for the before/after record.

The set is eight screens, all light: `onboarding-1`, `onboarding-5`, `home`,
`calendar`, `log-sheet`, `care`, `insights`, `settings`, plus the overview board
`flowra-ui-board.png`. There is no dark render any more — the app is light-only.

Regenerate with:

```bash
python3 -m venv /tmp/.pdfenv && /tmp/.pdfenv/bin/pip install pillow fonttools brotli
/tmp/.pdfenv/bin/python tools/mockups/screens.py all     # individual screens
/tmp/.pdfenv/bin/python tools/mockups/board.py           # one overview board
```

**Not verified:** pixel-level comparison against reference 02. The build environment
had no browser (no Chromium, Chrome or Firefox, and the browser-download hosts are
blocked), so no screenshots were rendered and no overlay diff was made. Anyone
claiming otherwise would be guessing. To do it properly, run the app and compare
side-by-side, or add a Playwright job in a CI runner that has browsers:

```js
// screenshots.spec.js (needs `npx playwright install`)
import { test, expect } from '@playwright/test';
test('home at 390x844', async ({ page }) => {
  await page.goto('http://localhost:5173');
  await page.evaluate(() => localStorage.setItem('flowra.v2',
    JSON.stringify({ meta: { onboarded: true }, periods: [{ id: 'a', start: '2026-11-10' }] })));
  await page.reload();
  await expect(page).toHaveScreenshot('home.png', { maxDiffPixelRatio: 0.02 });
});
```

## 6. Decisions worth knowing

- **Hot pink is a fill, not a body-text colour.** `#F52C87` stays on gradients, bars,
  switches and the active tab; text uses `#C42077`/`#E01A78` so it stays readable.
- **Predicted vs recorded is never blurred.** Recorded period days are filled; predicted
  days are dashed outlines; fertile estimates are dots; the ring labels fertility as
  "est." Nothing is filled in on your behalf.
- **No ovulation day is ever named.** The engine works with a fertile *window* only.
- **One palette, light only.** The dark theme and the appearance switch were removed:
  the app hard-sets `data-theme="light"` and `color-scheme: light`. The editorial
  onboarding surface stays cream because it is paper, not a theme.
- **Language.** The interface ships in English. Hindi/Hinglish copy exists in the
  earlier report but is not wired into the UI; the Settings row says so instead of
  pretending.
