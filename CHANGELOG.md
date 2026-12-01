# Changelog

All notable changes to Flowra are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
