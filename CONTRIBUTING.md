# Contributing to Flowra

Thanks for looking. Flowra is a small, deliberately boring static app: no build step, no
framework, no server. That makes contributing easy — and makes a few rules matter.

## Run it

```bash
git clone https://github.com/nikhilnikhil4331/flowra.git
cd flowra
npm run serve            # http://localhost:5173 — plain static files
```

There is nothing to compile. Edit `index.html`, `css/*.css` or `js/*.js` and reload.

## Check it

```bash
npm test                 # 19 cycle-engine tests, zero dependencies
npm run lint:css         # balanced braces, no orphan declarations
npm install              # only jsdom — needs Node 22.22+ (jsdom 31 drops Node 20)
npm run test:dom         # 96 checks against the real markup in a simulated DOM
npm run check            # all three
```

`npm run test:dom` boots the real `index.html` in jsdom, walks onboarding → home →
log sheet → calendar → insights → settings, and asserts the IDs, icons and `data-act`
handlers all resolve. If you add a control, add an assertion for it there.

## House rules

1. **Light only.** The build ships one palette. Do not reintroduce a dark theme, a
   prefers-color-scheme branch, or an appearance switcher.
2. **No invented data.** Anything the app shows is either recorded or explicitly
   labelled `est.` Predictions are dashed, never filled.
3. **Health copy stays honest.** The care guide lists comfort measures and red flags and
   ends with “not medical advice / not a diagnosis”. Do not add certainty the app
   cannot have.
4. **Tokens before values.** Colours, shadows and motion come from `css/tokens.css`.
   A new hex value in `css/ui.css` needs a reason.
5. **Motion is optional.** Every animation must stop under
   `[data-reduce-motion="true"]`.
6. **No trackers, no network calls.** The app must work fully offline and store nothing
   off-device.

## Renders

`shots/*.png` are design renders, not screenshots — no browser runs in the design
sandbox. They are generated from the same tokens:

```bash
python3 -m venv /tmp/.pdfenv && /tmp/.pdfenv/bin/pip install pillow fonttools brotli
/tmp/.pdfenv/bin/python tools/mockups/screens.py all
/tmp/.pdfenv/bin/python tools/mockups/board.py
```

If you change a screen, regenerate its render in the same pull request.

## Commits and pull requests

- Conventional-ish subject lines: `feat:`, `fix:`, `docs:`, `chore:`, `refactor:`.
- One topic per pull request; explain *why* in the body, not only what.
- Update `CHANGELOG.md` under `## [Unreleased]` for anything a user would notice.
- CI must be green: tests, CSS check and the DOM smoke test all run on every push.
