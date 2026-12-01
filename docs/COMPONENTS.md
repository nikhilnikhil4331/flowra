# Component library

Everything below already exists in `css/tokens.css`, `css/ui.css` and `css/editorial.css`.
Copy the markup, not the styles — the tokens do the theming. Flowra ships one light palette.

## Foundations

```css
/* surfaces */
--bg: #F0F0F2;  --raised: #F8F8FA;  --sunken: #ECECEF;  --bg-deep: #E9E9EC;
/* accents */
--coral: #FF6B70;  --blossom: #F59ACB;  --hotpink: #F52C87;
--coral-ink: #C13F46; --blossom-ink: #A93E82; --hotpink-ink: #C42077;  /* text-safe */
--hotpink-fill: #E01A78;                                               /* white text on it */
/* elevation */
--el-raised:    7px 7px 15px var(--sh-dark), -7px -7px 15px var(--sh-light);
--el-raised-sm: 4px 4px 9px  var(--sh-dark), -4px -4px 9px  var(--sh-light);
--el-sunken:    inset 5px 5px 10px var(--sh-dark), inset -5px -5px 10px var(--sh-light);
/* motion */
--t-fast: 140ms; --t-base: 240ms; --t-slow: 320ms;
--e-out: cubic-bezier(.22,1,.36,1); --e-spring: cubic-bezier(.34,1.46,.64,1);
```

Rule of thumb: **raised = interactive, sunken = container or selected state.** Pressing
a raised control swaps its shadow for the sunken one.

## Buttons

```html
<button class="btn-wide">Save</button>                        <!-- primary pill, 50px -->
<button class="btn-mini accent">Log this day</button>          <!-- small filled -->
<button class="btn-mini">Today</button>                        <!-- small raised -->
<button class="btn-quiet danger">Delete</button>               <!-- quiet, destructive -->
<button class="icon-btn-round" aria-label="Profile">…</button> <!-- 44px round -->
```

## Chips (recessed when selected)

```html
<button class="chip is-on" data-flow="heavy">
  <svg width="14" height="14"><use href="#i-droplet"/></svg>Heavy
</button>
<button class="chip chip-xs" data-energy="steady">Steady</button>
```

## Switch, static pill, stepper

```html
<span class="switch" role="switch" aria-checked="true"></span>

<!-- Appearance is not a control any more: the build is light-only -->
<div class="set-row">
  <div class="lbl"><strong>Appearance</strong><small>Soft light, always</small></div>
  <span class="pill-est">Light</span>
</div>

<div class="stepper" role="group" aria-label="Glasses of water">
  <button data-water="-1" aria-label="One glass less"><svg><use href="#i-minus"/></svg></button>
  <span class="well-v num">2</span>
  <button data-water="1" aria-label="One more"><svg><use href="#i-plus"/></svg></button>
</div>
```

## Ring

The ring is one SVG (`viewBox="0 0 260 260"`, track radius 104, circumference
653.4). Segments are drawn by setting `stroke-dasharray` on the three circles:

```
dash = (days / cycleLength) * 653.4
```

```html
<div class="ring-wrap">
  <svg class="ring-svg" viewBox="0 0 260 260">
    <circle class="ring-track" cx="130" cy="130" r="104"/>
    <g transform="rotate(-90 130 130)">
      <circle class="ring-seg seg-period"  id="segPeriod"  cx="130" cy="130" r="104"/>
      <circle class="ring-seg seg-fertile" id="segFertile" cx="130" cy="130" r="104"/>
    </g>
  </svg>
  <div class="ring-center">
    <span class="ring-day-label">Day</span>
    <span class="ring-day num" id="cycleDay">12</span>
    <span class="ring-phase" id="phaseLabel">Follicular · est.</span>
  </div>
  <button class="ring-plus" id="ringPlus" aria-label="Log this day">+</button>
</div>
```

The "+" is positioned from the same maths: `x = cx + r·cos(θ)`, `y = cy + r·sin(θ)`,
`θ = 2π·(day-1)/cycleLength - π/2`, expressed in percent of the 260 box.

## Mood slider (vertical)

Track = sunken 26px pill, fill = blossom→hot pink gradient, thumb = glossy gradient
circle positioned by `bottom: pct%`. Faces are outlined SVGs in a column to the right.
Keyboard: ↑/→ and ↓/← step the value; `aria-valuenow` / `aria-valuetext` are kept in
sync.

## Bars, stat cards, panels

```html
<div class="hist-row"><div class="hist-track">
  <span class="hist-bar period" style="left:0%;width:32%"></span>
  <span class="hist-bar fertile" style="left:52%;width:24%"></span>
</div></div>

<div class="stat-card"><span class="k">Average cycle</span>
  <span class="v num">29<small> days</small></span>
  <span class="sub">from 3 complete cycles</span></div>

<section class="panel"><h3>Cycle length</h3>…</section>
```

## Log sheet

`#sheet` + `#scrim`, `role="dialog"`, `aria-modal="true"`. Opens by adding `.is-open`
(transform transition 340 ms), the app behind it gets `inert`, focus moves to the close
button, Escape and scrim-click close it, and a downward drag past 90 px dismisses it.
Sections are `.field-label` + `.chip-row`, with `.mini-actions` for period start/end.

## Editorial layer

```html
<section class="ed-screen is-active" data-screen="onb1">
  <div class="ed-top"><div class="ed-brand"><span class="dot"></span>flowra</div>
    <button class="ed-skip">Skip</button></div>
  <div class="stage"><div class="collage">
    <div class="disc"></div><div class="ring-thin"></div>
    <svg class="art">…grayscale cut-out…</svg>
    <div class="torn"></div><span class="caption">Est. 2026</span>
  </div></div>
  <div class="ed-copy">
    <p class="ed-kicker">Chapter one</p>
    <h1 class="ed-title">Every body has its own <em>rhythm.</em></h1>
    <p class="ed-body">…</p>
    <div class="ed-foot"><div class="dots"><i class="on"></i><i></i>…</div>
      <button class="btn-ed pink">Begin</button></div>
  </div>
</section>
```

## Do not

- Do not add card shadows to plain text blocks "for depth" — depth means interaction.
- Do not use `--hotpink` for body text; use `--hotpink-ink`.
- Do not animate anything longer than 350 ms or in an infinite loop.
- Do not use `box-shadow` inset *and* raise on the same control; pick a state.

## Animated mood face

Five expressions, one inline SVG, no GIF and no image request. `data-face` picks the
idle motion (bounce, sway, droop) and `.mf-live` marks a logged day.

```html
<button class="face" data-mood="5" aria-label="Very good">
  <svg class="mf mf-live" data-face="5" viewBox="0 0 48 48" width="22" height="22">
    <circle class="mf-ring" cx="24" cy="24" r="20"/>
    <g class="mf-head">
      <g class="mf-eyes"><ellipse class="mf-eye" cx="17.6" cy="20" rx="2" ry="2.6"/>…</g>
      <g transform="translate(24 31)"><path class="mf-mouth" d="M-9.5 -1.5 Q0 10 9.5 -1.5"/></g>
    </g>
  </svg>
</button>
```

`js/ui.js` builds these with `faceSVG(mood, size)`; `renderFaces()` fills the rail and
`renderMoodPreview()` fills the sheet panel. `[data-reduce-motion="true"]` freezes
every face.

## Care hint and care sheet

```html
<div class="care-hint" id="careHint" hidden>
  <div><strong>A heavy day?</strong><small id="careHintText">…</small></div>
  <button class="btn-mini" data-act="open-care">What helps</button>
</div>
```

Opens `#care` (a `.sheet` dialog) with `.care-item` rows for comfort measures,
`.care-flags` for the escalation list, and `.care-note` for the non-medical
disclaimer. Focus moves to the close button, `#app` goes `inert`, Esc closes.
