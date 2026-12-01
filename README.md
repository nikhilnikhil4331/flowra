# Flowra

**Focus, tasks and habits — all in one flow.**

A calm, local-first productivity app. Zero dependencies, zero build step, works by opening a file.

![status](https://img.shields.io/badge/build-none-brightgreen) ![deps](https://img.shields.io/badge/dependencies-0-blue) ![size](https://img.shields.io/badge/size-88KB-informational)

---

## ✨ Features

| Page | What it does |
|---|---|
| **Dashboard** | 4 KPI cards, 7-day focus/task chart, today's focus list, habit quick-check, daily quote |
| **Tasks** | Create, edit, delete, complete · priority · category · due dates with overdue detection · filter · sort · live search |
| **Focus Timer** | Pomodoro 25 / 5 / 15 · SVG progress ring · task linking · session history · chime · keyboard control |
| **Habits** | Emoji habits with daily goals · check-in / undo · per-habit streaks · global streak ring · perfect-day confetti |
| **Journal** | Daily mood + entry · per-date history · timestamps |
| **Settings** | Dark / light theme · reduce motion · your name · JSON export & import · reset data |

Plus: global keyboard shortcuts, toast feedback, hash routing, full mobile support, `prefers-reduced-motion` support.

---

## 🚀 Run

No install, no build.

```bash
python3 -m http.server 5173
# open http://localhost:5173
```

Or simply open `index.html` in a browser.

---

## ⌨️ Shortcuts

| Key | Action |
|---|---|
| `1` … `6` | Switch pages |
| `N` | New task |
| `Space` | Start / pause timer (on Focus page) |
| `Esc` | Close dialog / menu |

---

## 🗂 Project structure

```
index.html                  semantic markup · 6 pages · 2 modals
css/style.css               tokens → layout → components → animations → responsive
js/app.js                   state · router · timer · charts · confetti · storage
REPORT.md                   full design & technical analysis (markdown)
Flowra-Report.pdf           the same report as a designed 18-page PDF
tools/make_report_pdf.py    regenerates the PDF (reportlab)
```

## 📄 Report

`Flowra-Report.pdf` — 18 pages, 11 sections: audit of the before-state, what was
built, the full design system (type, colour, spacing, 14 animations), an honest
UX review with 15 prioritized weaknesses, technical audit, bugs fixed, P0–P3
roadmap, 4-week sprint plan, scorecard and verdict. Bookmarks included.

Regenerate it with:

```bash
pip install reportlab fonttools
FONTS_DIR=/path/to/ttf-fonts python tools/make_report_pdf.py Flowra-Report.pdf
```

---

## 💾 Your data

Everything is stored in your browser's `localStorage` — nothing leaves your device.
Use **Settings → Export JSON** for backups, **Import JSON** to restore.

> Backend sync (accounts, multi-device) is the next milestone — see `REPORT.md` → Roadmap → P0.

---

## 🎨 Design system

- **Type:** Plus Jakarta Sans (display) + Inter (body)
- **Brand gradient:** `#6D5DF6` → `#00C2A8`
- **Accents:** amber `#FFB020` (streaks), pink `#FF5C8A` (celebration), red `#FF4D5E` (danger)
- **Scale:** 4px spacing · 4-step radius ladder · 3-level shadow + violet glow
- **Themes:** dark (default) and light, both tuned separately
- **Motion:** 140ms micro-interactions, 260–520ms transitions, bounce easing reserved for achievements only

Full breakdown: [`REPORT.md`](./REPORT.md)
