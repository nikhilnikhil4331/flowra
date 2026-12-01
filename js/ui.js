/* ============================================================
   FLOWRA — UI layer
   Renders the app, owns the view state, wires every control.
   ============================================================ */
(function (global) {
  'use strict';

  const C = global.FlowraCycle;
  const S = global.FlowraStore;

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const pad = (n) => String(n).padStart(2, '0');
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const MOODS = {
    5: { key: 'verygood', label: 'Very good' },
    4: { key: 'good', label: 'Good' },
    3: { key: 'neutral', label: 'Neutral' },
    2: { key: 'low', label: 'Low' },
    1: { key: 'verylow', label: 'Very low' }
  };

  const FLOW = [
    { key: 'light', label: 'Light' },
    { key: 'medium', label: 'Medium' },
    { key: 'heavy', label: 'Heavy' },
    { key: 'spotting', label: 'Spotting' }
  ];

  const SYMPTOMS = [
    { key: 'cramps', label: 'Cramps' },
    { key: 'bloating', label: 'Bloating' },
    { key: 'headache', label: 'Headache' },
    { key: 'acne', label: 'Acne' },
    { key: 'backpain', label: 'Back pain' },
    { key: 'fatigue', label: 'Fatigue' },
    { key: 'tender', label: 'Breast tenderness' },
    { key: 'sleep', label: 'Poor sleep' },
    { key: 'energy', label: 'Low energy' }
  ];

  const view = {
    page: 'home',
    selected: C.ymd(new Date()),
    calYear: new Date().getFullYear(),
    calMonth: new Date().getMonth(),
    sheetDate: null,
    sheetDraft: null,
    openHistoryRow: null
  };

  let els = {};

  /* =========================================================
     BOOT
     ========================================================= */
  function init() {
    els = {
      app: $('#app'),
      greeting: $('#greeting'),
      weekStrip: $('#weekStrip'),
      ringPlus: $('#ringPlus'),
      ringPredict: $('#ringPredict'),
      ringCenter: $('#ringCenter'),
      cycleDay: $('#cycleDay'),
      phaseLabel: $('#phaseLabel'),
      segPeriod: $('#segPeriod'),
      segFertile: $('#segFertile'),
      segPredicted: $('#segPredicted'),
      moodTrack: $('#moodTrack'),
      moodFill: $('#moodFill'),
      moodThumb: $('#moodThumb'),
      moodFaces: $('#moodFaces'),
      moodLabel: $('#moodLabelShort'),
      infoRows: $('#infoRows'),
      histList: $('#histList'),
      histRange: $('#histRange'),
      calGrid: $('#calGrid'),
      calMonth: $('#calMonth'),
      dayTitle: $('#dayTitle'),
      dayDetail: $('#dayDetail'),
      sheet: $('#sheet'),
      scrim: $('#scrim'),
      toastWrap: $('#toastWrap')
    };

    bindGlobal();
    bindSheet();
    bindMood();
    renderAll();
  }

  /* =========================================================
     HELPERS
     ========================================================= */
  const store = () => S.get();
  const profile = () => store().profile;
  const stats = () => C.stats(store().periods, profile());
  const infoFor = (iso) => C.dayInfo(iso || view.selected, store().periods, profile());
  const isToday = (iso) => iso === C.ymd(new Date());
  const pretty = (iso, opts) => {
    const d = C.parseISO(iso);
    if (!d) return '';
    return d.toLocaleDateString(undefined, opts || { weekday: 'long', day: 'numeric', month: 'long' });
  };
  const shortDate = (iso) => {
    const d = C.parseISO(iso);
    if (!d) return '';
    return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  };
  const shortRange = (a, b) => {
    const A = C.parseISO(a), B = C.parseISO(b);
    if (!A) return '';
    const f = (d) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    return B && b !== a ? `${f(A)} – ${f(B)}` : f(A);
  };

  function haptic(ms) {
    if (navigator.vibrate) { try { navigator.vibrate(ms || 8); } catch (e) { /* ignore */ } }
  }

  /* =========================================================
     TOAST
     ========================================================= */
  function toast(message, opts) {
    const o = opts || {};
    const el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.innerHTML = `<span class="t-ico"><svg width="12" height="12"><use href="#i-check"/></svg></span>
      <span>${escapeHtml(message)}</span>`;
    if (o.action) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = o.action;
      b.addEventListener('click', () => {
        o.onAction && o.onAction();
        close();
      });
      el.appendChild(b);
    }
    els.toastWrap.appendChild(el);
    const timer = setTimeout(close, o.duration || 3600);
    function close() {
      clearTimeout(timer);
      el.classList.add('out');
      setTimeout(() => el.remove(), 240);
    }
    return close;
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  /* =========================================================
     HOME — header + week strip
     ========================================================= */
  function renderGreeting() {
    const h = new Date().getHours();
    const part = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    const name = (profile().name || '').trim();
    els.greeting.innerHTML = name ? `${part}, <b>${escapeHtml(name)}</b>` : part;
  }

  function renderWeekStrip() {
    const sel = C.parseISO(view.selected);
    const dow = (sel.getDay() + 6) % 7;            // Monday = 0
    const monday = C.addDays(view.selected, -dow);
    let html = '';
    for (let i = 0; i < 7; i++) {
      const iso = C.addDays(monday, i);
      const d = C.parseISO(iso);
      const cls = ['day-cell'];
      if (i === 5) cls.push('is-sat');
      if (i === 6) cls.push('is-weekend');
      if (iso === view.selected) cls.push('is-selected');
      if (isToday(iso)) cls.push('is-today');
      if (store().moods[iso] || store().notes[iso] || store().symptoms[iso]) cls.push('has-data');
      html += `<button class="${cls.join(' ')}" role="tab" aria-selected="${iso === view.selected}"
                 data-date="${iso}" aria-label="${escapeHtml(pretty(iso, { weekday: 'long', day: 'numeric', month: 'long' }))}">
                 <span class="dow">${DOW[i]}</span>
                 <span class="dom num">${d.getDate()}</span>
               </button>`;
    }
    els.weekStrip.innerHTML = html;
  }

  /* =========================================================
     HOME — cycle ring
     ========================================================= */
  const RING = { c: 2 * Math.PI * 104, r: 104, cx: 130, cy: 130, box: 260 };

  function arc(circleEl, startDay, dayCount, cycleLength) {
    if (!dayCount || !cycleLength) {
      circleEl.setAttribute('stroke-dasharray', `0 ${RING.c}`);
      circleEl.setAttribute('opacity', '0');
      return;
    }
    const len = Math.max(2, (dayCount / cycleLength) * RING.c);
    const offset = -((startDay - 1) / cycleLength) * RING.c;
    circleEl.setAttribute('stroke-dasharray', `${len} ${RING.c - len}`);
    circleEl.setAttribute('stroke-dashoffset', String(offset));
    circleEl.setAttribute('opacity', '1');
  }

  function polar(day, length) {
    const theta = ((day - 1) / length) * Math.PI * 2 - Math.PI / 2;
    return {
      x: RING.cx + RING.r * Math.cos(theta),
      y: RING.cy + RING.r * Math.sin(theta)
    };
  }

  function renderRing() {
    const st = stats();
    const info = infoFor(view.selected);
    const hasData = st.hasData;

    // --- centre numbers
    const bump = () => {
      els.cycleDay.classList.add('is-bumping');
      setTimeout(() => els.cycleDay.classList.remove('is-bumping'), 200);
    };
    const nextDayText = info.cycleDay ? String(info.cycleDay) : '–';
    if (els.cycleDay.textContent !== nextDayText) bump();
    els.cycleDay.textContent = nextDayText;

    let phase = info.phaseLabel;
    if (info.phase === 'menstrual' && info.cycleDay && st.avgPeriod) phase = `Period · day ${info.cycleDay}`;
    if (!hasData) phase = 'Log your first period';
    if (info.isLate) phase = 'Period is late';
    els.phaseLabel.textContent = phase;

    // --- segments  (coral = recorded period days, pink = estimated fertile window)
    const cycle = info.cycleStart ? { start: info.cycleStart, length: info.cycleLength || st.avgCycle } : null;

    if (cycle) {
      const periodDays = Math.max(1, Math.min(st.avgPeriod, cycle.length - 1));
      arc(els.segPeriod, 1, periodDays, cycle.length);

      if (profile().fertileWindow !== false && info.fertileStart) {
        const startDay = C.diffDays(info.cycleStart, info.fertileStart) + 1;
        if (startDay > 0) arc(els.segFertile, startDay, 7, cycle.length);
        else arc(els.segFertile, 0, 0, 1);
      } else {
        arc(els.segFertile, 0, 0, 1);
      }
      arc(els.segPredicted, 0, 0, 1);   // reserved for future projections
    } else {
      arc(els.segPeriod, 0, 0, 0);
      arc(els.segFertile, 0, 0, 0);
      arc(els.segPredicted, 0, 0, 0);
    }

    // --- plus button position
    let pos;
    if (info.cycleDay && cycle) {
      pos = polar(info.cycleDay, cycle.length);
    } else {
      pos = polar(1, 12);
    }
    els.ringPlus.style.left = `${(pos.x / 260) * 100}%`;
    els.ringPlus.style.top = `${(pos.y / 260) * 100}%`;

    els.ringPredict.classList.add('is-hidden');

    els.ringCenter.setAttribute('aria-label',
      hasData ? `Cycle day ${info.cycleDay || 'unknown'}, ${phase}` : 'No cycle data yet');
  }

  /* =========================================================
     HOME — mood slider
     ========================================================= */
  function moodValue(iso) {
    return store().moods[iso] || null;
  }

  function renderMood() {
    const iso = view.selected;
    const v = moodValue(iso);
    const shown = v || 4;
    const pct = ((shown - 1) / 4) * 100;
    els.moodFill.style.height = `${Math.max(4, pct)}%`;
    els.moodThumb.style.bottom = `${pct}%`;
    els.moodThumb.style.opacity = v ? '1' : '.55';
    els.moodTrack.setAttribute('aria-valuenow', String(shown));
    els.moodTrack.setAttribute('aria-valuetext', v ? MOODS[shown].label : 'No mood logged');
    els.moodLabel.textContent = v ? `Mood · ${MOODS[v].label}` : 'Mood Log';
    $$('.face', els.moodFaces).forEach((b) => {
      b.classList.toggle('is-on', Number(b.dataset.mood) === v);
    });
  }

  function setMoodFromPointer(clientY) {
    const rect = els.moodTrack.getBoundingClientRect();
    const ratio = 1 - (clientY - rect.top) / rect.height;
    const value = C.clamp(1 + Math.round(ratio * 4), 1, 5);
    if (moodValue(view.selected) !== value) {
      S.setMood(view.selected, value);
      haptic(6);
      renderMood();
      renderCalendar();
      renderWeekStrip();
    }
  }

  function bindMood() {
    const track = els.moodTrack;
    let dragging = false;

    track.addEventListener('pointerdown', (e) => {
      dragging = true;
      track.classList.add('is-dragging');
      track.setPointerCapture(e.pointerId);
      setMoodFromPointer(e.clientY);
    });
    track.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      setMoodFromPointer(e.clientY);
    });
    const stop = () => { dragging = false; track.classList.remove('is-dragging'); };
    track.addEventListener('pointerup', stop);
    track.addEventListener('pointercancel', stop);

    track.addEventListener('keydown', (e) => {
      const current = moodValue(view.selected) || 4;
      let next = current;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') next = Math.min(5, current + 1);
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') next = Math.max(1, current - 1);
      else if (e.key === 'Home') next = 1;
      else if (e.key === 'End') next = 5;
      else return;
      e.preventDefault();
      S.setMood(view.selected, next);
      renderMood();
      haptic(5);
    });

    els.moodFaces.addEventListener('click', (e) => {
      const b = e.target.closest('.face');
      if (!b) return;
      const value = Number(b.dataset.mood);
      S.setMood(view.selected, moodValue(view.selected) === value ? null : value);
      renderMood();
      renderWeekStrip();
      haptic(6);
    });
  }

  /* =========================================================
     HOME — info rows + history
     ========================================================= */
  function renderInfoRows() {
    const st = stats();
    const info = infoFor(view.selected);
    const conf = st.confidence;
    const est = conf === 'none' ? '' : ' <span class="est">est.</span>';

    const phaseRow = $('#rowPhase');
    if (!st.hasData) {
      phaseRow.innerHTML = `Cycle phase: <b>no data yet</b>`;
    } else if (info.phase === 'late') {
      phaseRow.innerHTML = `Cycle phase: <b>period late by ${Math.max(0, (info.cycleDay || 0) - st.avgCycle)} days</b>`;
    } else {
      phaseRow.innerHTML = `Cycle phase: <b>${escapeHtml(info.phaseLabel.toLowerCase())}</b>${est}`;
    }

    const nextRow = $('#rowNext');
    if (!st.hasData) {
      nextRow.innerHTML = `Next period: <b>log a start date</b>`;
    } else if (info.daysToNextPeriod == null) {
      nextRow.innerHTML = `Next period: <b>unknown</b>`;
    } else if (info.daysToNextPeriod === 0) {
      nextRow.innerHTML = `Next period: <b>expected today</b>${est}`;
    } else if (info.daysToNextPeriod < 0) {
      nextRow.innerHTML = `Next period: <b>${Math.abs(info.daysToNextPeriod)} days late</b>${est}`;
    } else {
      nextRow.innerHTML = `Next period: <b>in ${info.daysToNextPeriod} days</b>${est}`;
    }

    const fertRow = $('#rowFertile');
    if (profile().fertileWindow === false) {
      fertRow.innerHTML = `Fertile window: <b>hidden</b>`;
    } else if (!st.hasData) {
      fertRow.innerHTML = `Fertile window: <b>needs one cycle</b>`;
    } else if (info.fertile) {
      fertRow.innerHTML = `Fertile window: <b>open now</b>${est}`;
    } else if (info.daysToFertile != null) {
      fertRow.innerHTML = `Fertile window: <b>in ${info.daysToFertile} days</b>${est}`;
    } else {
      fertRow.innerHTML = `Fertile window: <b>—</b>`;
    }
  }

  function renderHistory() {
    const st = stats();
    const list = els.histList;
    const periods = [...st.periods].slice(-6).reverse();

    if (!periods.length) {
      list.innerHTML = `<div class="empty">
        <strong>No cycles yet</strong>
        <span>Your history appears after the first period you log.</span>
        <button class="btn-mini accent" data-act="open-sheet">Log today</button>
      </div>`;
      els.histRange.textContent = 'Empty';
      return;
    }

    els.histRange.textContent = `${periods.length} recorded`;

    list.innerHTML = periods.map((p, i) => {
      const end = p.end || C.addDays(p.start, st.avgPeriod - 1);
      const length = i === 0 && !p.end ? null : C.diffDays(p.start, end) + 1;
      const gapToPrev = (() => {
        const idx = st.periods.findIndex((x) => x.start === p.start);
        const prev = st.periods[idx - 1];
        return prev ? C.diffDays(prev.start, p.start) : null;
      })();

      // bar geometry — scale relative to 35 days
      const scale = 35;
      const trackPct = (n) => `${Math.min(100, (n / scale) * 100)}%`;
      const periodPct = trackPct(length || st.avgPeriod);
      const cycleLen = gapToPrev || st.avgCycle;
      const fertileStartDay = Math.max(1, cycleLen - C.LUTEAL - 5);
      const fertileLeft = ((fertileStartDay - 1) / scale) * 100;
      const fertileWidth = (7 / scale) * 100;
      const open = view.openHistoryRow === p.start;

      return `<div class="hist-row-wrap">
        <button class="hist-row ${open ? 'is-open' : ''}" data-hist="${p.start}" aria-expanded="${open}">
          <span class="hist-track" aria-hidden="true">
            <span class="hist-bar period" style="left:0;width:${periodPct}"></span>
            ${profile().fertileWindow !== false
              ? `<span class="hist-bar fertile" style="left:${fertileLeft.toFixed(1)}%;width:${fertileWidth.toFixed(1)}%"></span>` : ''}
          </span>
          <span class="hist-info">
            <span class="hist-days num">${gapToPrev ? `${gapToPrev} days` : `${length || st.avgPeriod} days`}</span>
            <span class="hist-range">${escapeHtml(shortRange(p.start, end))}</span>
          </span>
        </button>
        ${open ? `<div class="hist-detail">
            <div class="kv"><span>Period</span><b>${escapeHtml(shortRange(p.start, end))}</b></div>
            <div class="kv"><span>Bleeding days</span><b>${length || st.avgPeriod} recorded</b></div>
            <div class="kv"><span>Cycle length</span><b>${gapToPrev ? gapToPrev + ' days' : 'in progress'}</b></div>
            <div class="kv"><span>Source</span><b>${p.end ? 'recorded' : 'open — add an end date'}</b></div>
          </div>` : ''}
      </div>`;
    }).join('');
  }

  /* =========================================================
     CALENDAR
     ========================================================= */
  function renderCalendarHeader() {
    els.calMonth.innerHTML = `${MONTHS[view.calMonth]} <span>${view.calYear}</span>`;
  }

  function renderCalendar() {
    if (!els.calGrid) return;
    renderCalendarHeader();

    const { days } = C.monthStates(view.calYear, view.calMonth, store().periods, profile());
    const first = new Date(view.calYear, view.calMonth, 1);
    const lead = (first.getDay() + 6) % 7;             // Monday-first grid

    let html = '';
    for (let i = 0; i < lead; i++) {
      const d = new Date(view.calYear, view.calMonth, 1 - (lead - i));
      html += `<div class="cal-cell is-out" aria-hidden="true"><span class="n num">${d.getDate()}</span></div>`;
    }

    days.forEach((d) => {
      const cls = ['cal-cell'];
      if (d.recordedPeriod) cls.push('is-period');
      else if (d.predicted) cls.push('is-predicted');
      if (d.fertile && !d.recordedPeriod) cls.push('is-fertile');
      if (d.iso === C.ymd(new Date())) cls.push('is-today');
      if (d.iso === view.selected) cls.push('is-selected');

      const hasData = store().moods[d.iso] || store().notes[d.iso] || (store().symptoms[d.iso] || []).length;
      html += `<button class="${cls.join(' ')}" data-date="${d.iso}" role="gridcell"
        aria-label="${escapeHtml(pretty(d.iso))}${d.recordedPeriod ? ', period' : d.predicted ? ', predicted period' : ''}${d.fertile ? ', estimated fertile' : ''}">
        ${hasData ? '<span class="datum"></span>' : ''}
        <span class="n num">${d.day}</span>
      </button>`;
    });

    const total = lead + days.length;
    for (let i = total; i % 7 !== 0; i++) {
      const d = new Date(view.calYear, view.calMonth + 1, i - total + 1);
      html += `<div class="cal-cell is-out" aria-hidden="true"><span class="n num">${d.getDate()}</span></div>`;
    }

    els.calGrid.innerHTML = html;
    renderDayDetail();
  }

  function renderDayDetail() {
    const iso = view.selected;
    const info = infoFor(iso);
    const st = stats();
    const mood = store().moods[iso];
    const flow = store().flow[iso];
    const syms = store().symptoms[iso] || [];
    const note = store().notes[iso];

    els.dayTitle.textContent = pretty(iso);

    const bits = [];
    if (info.recordedPeriod) bits.push('<b>Recorded period day</b>');
    else if (info.predicted) bits.push('Predicted period day <span class="pill-est">estimate</span>');
    if (info.fertile) bits.push('Estimated fertile window <span class="pill-est">estimate</span>');
    if (info.cycleDay) bits.push(`Cycle day ${info.cycleDay}`);
    if (mood) bits.push(`Mood: ${MOODS[mood].label}`);
    if (flow) bits.push(`Flow: ${flow}`);
    if (syms.length) bits.push(`${syms.length} symptom${syms.length > 1 ? 's' : ''}`);
    const w = store().wellness[iso] || {};
    if (w.water) bits.push(`${w.water} glass${w.water > 1 ? 'es' : ''} of water`);
    if (w.sleep) bits.push(`${w.sleep}h sleep`);
    if (w.energy) bits.push(`${w.energy} energy`);
    if (note) bits.push('Private note');

    if (!bits.length) {
      els.dayDetail.innerHTML = st.hasData
        ? 'Nothing logged for this day yet.'
        : 'No cycle data yet — log a period start to build your timeline.';
    } else {
      els.dayDetail.innerHTML = bits.join(' · ');
    }
  }

  /* =========================================================
     INSIGHTS
     ========================================================= */
  function renderInsights() {
    const st = stats();
    const grid = $('#statGrid');
    if (!grid) return;

    const variation = st.gaps.length > 1 ? `${st.variation} days` : '—';
    grid.innerHTML = `
      <div class="stat-card">
        <span class="k">Average cycle</span>
        <span class="v num">${st.completeCycles ? st.avgCycle : (profile().cycleLength || '—')}<small> ${st.completeCycles ? 'days' : ''}</small></span>
        <span class="sub">${st.completeCycles ? `from ${st.completeCycles} complete cycle${st.completeCycles > 1 ? 's' : ''}` : 'needs 2 period starts'}</span>
      </div>
      <div class="stat-card">
        <span class="k">Average period</span>
        <span class="v num">${st.periodLens.length ? st.avgPeriod : '—'}<small> ${st.periodLens.length ? 'days' : ''}</small></span>
        <span class="sub">${st.periodLens.length ? `from ${st.periodLens.length} logged period${st.periodLens.length > 1 ? 's' : ''}` : 'add an end date'}</span>
      </div>
      <div class="stat-card">
        <span class="k">Variation</span>
        <span class="v num">${variation}</span>
        <span class="sub">${st.gaps.length > 1 ? 'difference between shortest and longest' : 'needs 3 cycles'}</span>
      </div>
      <div class="stat-card">
        <span class="k">Logged</span>
        <span class="v num">${st.count}<small> periods</small></span>
        <span class="sub">${Object.keys(store().moods).length} mood entries</span>
      </div>`;

    // cycle length bars
    const chart = $('#cycleChart');
    if (!st.gaps.length) {
      chart.innerHTML = `<div class="empty"><strong>Not enough cycles yet</strong><span>Log two period starts and your cycle lengths appear here.</span></div>`;
      $('#cycleChartNote').textContent = 'Flowra never invents a cycle length — it waits for your data.';
    } else {
      const max = Math.max(40, ...st.gaps);
      chart.innerHTML = st.gaps.map((g, i) => `
        <div class="bar-row coral">
          <div class="lbl"><span>Cycle ${i + 1}</span><b class="num">${g} days</b></div>
          <div class="track"><div class="fill" style="width:${(g / max) * 100}%"></div></div>
        </div>`).join('');
      $('#cycleChartNote').textContent = `Shortest ${st.minCycle} · longest ${st.maxCycle} · median ${st.medianCycle} days.`;
    }

    // wellness — only from days that actually have wellness entries
    const wEl = $('#wellnessChart');
    if (wEl) {
      const keys = Object.keys(store().wellness).sort();
      const recent = keys.slice(-14);
      if (!recent.length) {
        wEl.innerHTML = `<div class="empty"><strong>No wellness entries yet</strong><span>Water, sleep and energy live in the daily log sheet — they appear here once you use them.</span></div>`;
        $('#wellnessNote').textContent = 'Flowra reports only what you record; nothing is estimated.';
      } else {
        const rows = recent.map((iso) => {
          const w = store().wellness[iso] || {};
          const bits = [];
          if (w.water) bits.push(`${w.water} glasses`);
          if (w.sleep) bits.push(`${w.sleep}h sleep`);
          if (w.energy) bits.push(`${w.energy} energy`);
          return `<div class="bar-row">
            <div class="lbl"><span>${shortDate(iso)}</span><b>${bits.join(' · ')}</b></div>
          </div>`;
        }).join('');
        const withWater = recent.map((iso) => (store().wellness[iso] || {}).water || 0).filter(Boolean);
        const withSleep = recent.map((iso) => (store().wellness[iso] || {}).sleep || 0).filter(Boolean);
        const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
        $('#wellnessNote').textContent =
          `${recent.length} day${recent.length > 1 ? 's' : ''} logged` +
          (withWater.length ? ` · water averages ${avg(withWater)} glasses` : '') +
          (withSleep.length ? ` · sleep averages ${avg(withSleep)} hours` : '') + '.';
        wEl.innerHTML = rows;
      }
    }

    // symptoms
    const counts = {};
    Object.values(store().symptoms).forEach((list) => (list || []).forEach((s) => {
      counts[s] = (counts[s] || 0) + 1;
    }));
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const symChart = $('#symptomChart');
    if (!sorted.length) {
      symChart.innerHTML = `<div class="empty"><strong>No symptoms logged</strong><span>Add symptoms from any day's sheet and they appear here.</span></div>`;
      $('#symptomNote').textContent = '';
    } else {
      const max = sorted[0][1];
      symChart.innerHTML = sorted.map(([key, n]) => {
        const label = (SYMPTOMS.find((s) => s.key === key) || { label: key }).label;
        return `<div class="bar-row">
          <div class="lbl"><span>${escapeHtml(label)}</span><b class="num">${n}×</b></div>
          <div class="track"><div class="fill" style="width:${(n / max) * 100}%"></div></div>
        </div>`;
      }).join('');
      $('#symptomNote').textContent = 'Counted from every day you tagged — not a diagnosis.';
    }

    // moods
    const moodCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    Object.values(store().moods).forEach((v) => { if (moodCounts[v] != null) moodCounts[v] += 1; });
    const totalMoods = Object.values(moodCounts).reduce((a, b) => a + b, 0);
    const moodChart = $('#moodChart');
    if (!totalMoods) {
      moodChart.innerHTML = `<div class="empty"><strong>No moods logged</strong><span>Use the slider on the home screen.</span></div>`;
      $('#moodNote').textContent = '';
    } else {
      const max = Math.max(...Object.values(moodCounts));
      moodChart.innerHTML = [5, 4, 3, 2, 1].map((v) => `
        <div class="bar-row">
          <div class="lbl"><span>${MOODS[v].label}</span><b class="num">${moodCounts[v]}</b></div>
          <div class="track"><div class="fill" style="width:${(moodCounts[v] / max) * 100}%"></div></div>
        </div>`).join('');
      $('#moodNote').textContent = `${totalMoods} entries recorded. Mood is self-reported — not a clinical measure.`;
    }
  }

  /* =========================================================
     SETTINGS
     ========================================================= */
  function renderSettings() {
    const p = profile();
    $('#profileName').textContent = (p.name || 'You').trim() || 'You';
    $('#avatarLg').textContent = ((p.name || 'Y').trim()[0] || 'Y').toUpperCase();
    $('#profileMode').textContent = store().account
      ? `Local account · ${store().account.email}`
      : 'Local-only · no account';

    $$('#themeSeg button').forEach((b) => {
      const on = b.dataset.themeOpt === (p.theme || 'system');
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', String(on));
    });
    $('#swFertile').setAttribute('aria-checked', String(p.fertileWindow !== false));
    $('#swNotify').setAttribute('aria-checked', String(!!p.notifications));
    $('#swMotion').setAttribute('aria-checked', String(!!p.reduceMotion));
    $('#setCycleLen').value = p.cycleLength || '';
    $('#setPeriodLen').value = p.periodLength || '';
  }

  /* =========================================================
     RENDER ALL
     ========================================================= */
  function renderAll() {
    renderGreeting();
    renderWeekStrip();
    renderRing();
    renderMood();
    renderInfoRows();
    renderHistory();
    renderCalendar();
    renderInsights();
    renderSettings();
  }

  /* =========================================================
     SHEET
     ========================================================= */
  function openSheet(iso) {
    view.sheetDate = iso || view.selected;
    const date = view.sheetDate;
    const st = stats();
    const rec = S.periodAt(date, st.avgPeriod);

    view.sheetDraft = {
      flow: store().flow[date] || null,
      symptoms: [...(store().symptoms[date] || [])],
      mood: store().moods[date] || null,
      note: store().notes[date] || '',
      water: (store().wellness[date] || {}).water || 0,
      sleep: (store().wellness[date] || {}).sleep ?? null,
      energy: (store().wellness[date] || {}).energy || null
    };

    $('#sheetTitle').textContent = isToday(date) ? 'Today' : pretty(date, { day: 'numeric', month: 'long' });
    $('#sheetSub').textContent = rec
      ? (rec.end ? `Recorded period · ${shortRange(rec.start, rec.end)}` : 'Period in progress — add an end date')
      : (profile().fertileWindow !== false && infoFor(date).fertile
        ? 'Estimated fertile window — log what you notice'
        : 'Log what you noticed');

    renderSheetPeriod(rec);
    renderSheetChips();
    renderSheetWellness();
    $('#sheetNote').value = view.sheetDraft.note;

    els.sheet.hidden = false;
    els.scrim.classList.add('is-open');
    requestAnimationFrame(() => els.sheet.classList.add('is-open'));
    document.body.style.overflow = 'hidden';

    // focus handling: the app behind the sheet is inert while it is open
    view.lastFocus = document.activeElement;
    const appEl = document.getElementById('app');
    if (appEl) appEl.setAttribute('inert', '');
    const first = els.sheet.querySelector('.sheet-close');
    if (first) first.focus({ preventScroll: true });
  }

  function closeSheet() {
    els.sheet.classList.remove('is-open');
    els.scrim.classList.remove('is-open');
    document.body.style.overflow = '';
    const appEl = document.getElementById('app');
    if (appEl) appEl.removeAttribute('inert');
    if (view.lastFocus && document.contains(view.lastFocus)) {
      try { view.lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
    view.lastFocus = null;
    setTimeout(() => { els.sheet.hidden = true; }, 300);
  }

  function renderSheetPeriod(rec) {
    const box = $('#periodActions');
    const date = view.sheetDate;
    const st = stats();
    const open = rec && !rec.end;

    let html = '';
    if (!rec) {
      html += `<button class="btn-mini accent" data-sheet-act="start-period">
        <svg width="14" height="14"><use href="#i-droplet"/></svg> Period started</button>`;
      const before = store().periods.filter((p) => !p.end && p.start < date);
      if (before.length) {
        html += `<button class="btn-mini" data-sheet-act="end-period">Period ended</button>`;
      }
    } else {
      if (open) {
        html += `<button class="btn-mini accent" data-sheet-act="end-period">Period ended today</button>`;
      } else {
        html += `<span class="pill-est">Recorded ${shortRange(rec.start, rec.end)}</span>`;
      }
      html += `<button class="btn-mini" data-sheet-act="remove-period">Remove</button>`;
    }
    box.innerHTML = html;
  }

  function renderSheetChips() {
    const d = view.sheetDraft;
    $('#flowRow').innerHTML = FLOW.map((f) => `
      <button class="chip ${d.flow === f.key ? 'is-on' : ''}" data-flow="${f.key}">
        <svg width="14" height="14"><use href="#i-droplet"/></svg>${f.label}
      </button>`).join('');

    $('#symptomRow').innerHTML = SYMPTOMS.map((s) => `
      <button class="chip ${d.symptoms.includes(s.key) ? 'is-on' : ''}" data-symptom="${s.key}">
        ${s.label}
      </button>`).join('');

    $('#moodRow').innerHTML = [5, 4, 3, 2, 1].map((v) => `
      <button class="chip ${d.mood === v ? 'is-on' : ''}" data-sheet-mood="${v}">
        <svg width="15" height="15"><use href="#f${v}"/></svg>${MOODS[v].label}
      </button>`).join('');
  }

  const ENERGY = [
    { key: 'low', label: 'Low' },
    { key: 'steady', label: 'Steady' },
    { key: 'high', label: 'High' }
  ];

  function renderSheetWellness() {
    const d = view.sheetDraft;
    const box = $('#wellnessRow');
    const sleepVal = d.sleep == null ? '' : String(d.sleep);
    box.innerHTML = `
      <div class="well-item">
        <span class="well-k">Water</span>
        <div class="stepper" role="group" aria-label="Glasses of water">
          <button type="button" data-water="-1" aria-label="One glass less" ${d.water ? '' : 'disabled'}>
            <svg width="13" height="13"><use href="#i-minus"/></svg>
          </button>
          <span class="well-v num" id="waterCount">${d.water}</span>
          <button type="button" data-water="1" aria-label="One glass more" ${d.water >= 12 ? 'disabled' : ''}>
            <svg width="13" height="13"><use href="#i-plus"/></svg>
          </button>
        </div>
      </div>
      <div class="well-item">
        <span class="well-k">Sleep</span>
        <label class="sleep-field">
          <input id="sleepInput" type="number" inputmode="decimal" min="0" max="16" step="0.5"
                 value="${sleepVal}" placeholder="—" aria-label="Hours of sleep">
          <span>h</span>
        </label>
      </div>
      <div class="well-item">
        <span class="well-k">Energy</span>
        <div class="chip-row" id="energyRow">
          ${ENERGY.map((e) => `<button type="button" class="chip chip-xs ${d.energy === e.key ? 'is-on' : ''}" data-energy="${e.key}">${e.label}</button>`).join('')}
        </div>
      </div>`;
  }

  function saveSheet() {
    const date = view.sheetDate;
    const d = view.sheetDraft;
    S.update((s) => {
      if (d.flow) s.flow[date] = d.flow; else delete s.flow[date];
      if (d.symptoms.length) s.symptoms[date] = [...d.symptoms]; else delete s.symptoms[date];
      if (d.mood) s.moods[date] = d.mood; else delete s.moods[date];
      if (d.note.trim()) s.notes[date] = d.note.trim().slice(0, 500); else delete s.notes[date];

      const w = {};
      if (d.water > 0) w.water = d.water;
      if (d.sleep != null && d.sleep > 0) w.sleep = d.sleep;
      if (d.energy) w.energy = d.energy;
      if (Object.keys(w).length) s.wellness[date] = w; else delete s.wellness[date];
    });
    closeSheet();
    renderAll();
    haptic(12);
    toast('Saved to your day');
  }

  function clearDay() {
    const date = view.sheetDate;
    const before = {
      flow: store().flow[date],
      symptoms: store().symptoms[date],
      mood: store().moods[date],
      note: store().notes[date],
      wellness: store().wellness[date]
    };
    S.update((s) => {
      delete s.flow[date]; delete s.symptoms[date]; delete s.moods[date]; delete s.notes[date];
      delete s.wellness[date];
    });
    view.sheetDraft = { flow: null, symptoms: [], mood: null, note: '', water: 0, sleep: null, energy: null };
    renderSheetChips();
    $('#sheetNote').value = '';
    renderAll();
    toast('Day cleared', {
      action: 'Undo',
      onAction: () => {
        S.update((s) => {
          if (before.flow) s.flow[date] = before.flow;
          if (before.symptoms) s.symptoms[date] = before.symptoms;
          if (before.mood) s.moods[date] = before.mood;
          if (before.note) s.notes[date] = before.note;
        });
        renderAll();
      }
    });
  }

  function bindSheet() {
    els.scrim.addEventListener('click', closeSheet);

    $('#flowRow').addEventListener('click', (e) => {
      const b = e.target.closest('[data-flow]');
      if (!b) return;
      const key = b.dataset.flow;
      view.sheetDraft.flow = view.sheetDraft.flow === key ? null : key;
      renderSheetChips();
      haptic(5);
    });

    $('#symptomRow').addEventListener('click', (e) => {
      const b = e.target.closest('[data-symptom]');
      if (!b) return;
      const key = b.dataset.symptom;
      const list = view.sheetDraft.symptoms;
      const i = list.indexOf(key);
      if (i >= 0) list.splice(i, 1); else list.push(key);
      renderSheetChips();
      haptic(5);
    });

    $('#moodRow').addEventListener('click', (e) => {
      const b = e.target.closest('[data-sheet-mood]');
      if (!b) return;
      const v = Number(b.dataset.sheetMood);
      view.sheetDraft.mood = view.sheetDraft.mood === v ? null : v;
      renderSheetChips();
    });

    $('#sheetNote').addEventListener('input', (e) => { view.sheetDraft.note = e.target.value; });

    $('#wellnessRow').addEventListener('click', (e) => {
      const step = e.target.closest('[data-water]');
      if (step) {
        const d = view.sheetDraft;
        d.water = C.clamp(d.water + Number(step.dataset.water), 0, 12);
        renderSheetWellness();
        haptic(4);
        return;
      }
      const energy = e.target.closest('[data-energy]');
      if (energy) {
        const d = view.sheetDraft;
        d.energy = d.energy === energy.dataset.energy ? null : energy.dataset.energy;
        renderSheetWellness();
        return;
      }
    });

    $('#wellnessRow').addEventListener('input', (e) => {
      if (e.target.id !== 'sleepInput') return;
      const raw = e.target.value.trim();
      const n = raw === '' ? null : Number(raw);
      view.sheetDraft.sleep = (n == null || Number.isNaN(n)) ? null : C.clamp(n, 0, 16);
    });

    $('#periodActions').addEventListener('click', (e) => {
      const b = e.target.closest('[data-sheet-act]');
      if (!b) return;
      const act = b.dataset.sheetAct;
      const date = view.sheetDate;
      const st = stats();
      if (act === 'start-period') {
        S.startPeriod(date);
        renderAll();
        renderSheetPeriod(S.periodAt(date, st.avgPeriod));
        toast('Period start recorded', {
          action: 'Undo',
          onAction: () => { S.update((s) => { s.periods = s.periods.filter((p) => p.start !== date); }); renderAll(); closeSheet(); }
        });
      } else if (act === 'end-period') {
        S.endPeriod(date);
        renderAll();
        renderSheetPeriod(S.periodAt(date, st.avgPeriod));
        toast('Period end recorded');
      } else if (act === 'remove-period') {
        const snapshot = JSON.parse(JSON.stringify(S.get().periods));
        S.removePeriodFor(date);
        renderAll();
        renderSheetPeriod(S.periodAt(date, st.avgPeriod));
        toast('Period removed', {
          action: 'Undo',
          onAction: () => { S.update((s) => { s.periods = snapshot; }); renderAll(); closeSheet(); }
        });
      }
    });

    // bottom-sheet drag to dismiss
    const grab = $('#sheetGrab');
    let startY = 0, delta = 0, dragging = false;
    grab.addEventListener('pointerdown', (e) => {
      dragging = true; startY = e.clientY; delta = 0;
      els.sheet.classList.add('is-dragging');
      grab.setPointerCapture(e.pointerId);
    });
    grab.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      delta = Math.max(0, e.clientY - startY);
      els.sheet.style.transform = `translate(-50%, ${delta}px)`;
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      els.sheet.classList.remove('is-dragging');
      els.sheet.style.transform = '';
      if (delta > 90) closeSheet();
    };
    grab.addEventListener('pointerup', endDrag);
    grab.addEventListener('pointercancel', endDrag);
  }

  /* =========================================================
     GLOBAL EVENTS
     ========================================================= */
  function bindGlobal() {
    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-act]');
      if (t) {
        const act = t.dataset.act;
        if (act === 'open-sheet') { openSheet(view.selected); return; }
        if (act === 'close-sheet') { closeSheet(); return; }
        if (act === 'save-sheet') { saveSheet(); return; }
        if (act === 'clear-day') { clearDay(); return; }
        if (act === 'open-settings') { global.FlowraApp.go('settings'); return; }
        if (act === 'back-home') { global.FlowraApp.go('home'); return; }
        if (act === 'cal-prev') { shiftMonth(-1); return; }
        if (act === 'cal-next') { shiftMonth(1); return; }
        if (act === 'cal-today') {
          const now = new Date();
          view.selected = C.ymd(now);
          view.calYear = now.getFullYear();
          view.calMonth = now.getMonth();
          syncView();
          return;
        }
        if (act === 'export') { S.exportFile(); toast('Export ready'); return; }
        if (act === 'toggle-fertile') {
          S.update((s) => { s.profile.fertileWindow = !(s.profile.fertileWindow !== false); });
          renderAll(); return;
        }
        if (act === 'toggle-notify') {
          const next = !profile().notifications;
          S.update((s) => { s.profile.notifications = next; });
          if (next && 'Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().catch(() => {});
          }
          renderSettings();
          toast(next ? 'Reminders on — previews stay discreet' : 'Reminders off');
          return;
        }
        if (act === 'toggle-motion') {
          S.update((s) => { s.profile.reduceMotion = !s.profile.reduceMotion; });
          S.applyTheme(); renderSettings(); return;
        }
        if (act === 'delete-data') { confirmDelete(); return; }
        if (act === 'load-demo') {
          S.seedExample(23);
          view.selected = C.ymd(new Date());
          renderAll();
          toast('Example data loaded — clear it any time');
          return;
        }
      }

      const dayBtn = e.target.closest('[data-date]');
      if (dayBtn) {
        const iso = dayBtn.dataset.date;
        if (iso) { view.selected = iso; syncView(); }
        return;
      }

      const hist = e.target.closest('[data-hist]');
      if (hist) {
        const key = hist.dataset.hist;
        view.openHistoryRow = view.openHistoryRow === key ? null : key;
        renderHistory();
        return;
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (els.sheet.classList.contains('is-open')) closeSheet();
      }
    });

    const cycleLen = $('#setCycleLen');
    const periodLen = $('#setPeriodLen');
    const commit = () => {
      S.update((s) => {
        s.profile.cycleLength = cycleLen.value ? C.clamp(Number(cycleLen.value), C.MIN_CYCLE, C.MAX_CYCLE) : null;
        s.profile.periodLength = periodLen.value ? C.clamp(Number(periodLen.value), 1, 12) : null;
      });
      renderAll();
      toast('Cycle settings saved');
    };
    cycleLen.addEventListener('change', commit);
    periodLen.addEventListener('change', commit);

    $('#themeSeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-theme-opt]');
      if (!b) return;
      S.update((s) => { s.profile.theme = b.dataset.themeOpt; });
      S.applyTheme(b.dataset.themeOpt);
      renderSettings();
    });

    // swipe between calendar months
    let touchX = null, touchY = null;
    const grid = els.calGrid;
    grid.addEventListener('touchstart', (e) => {
      touchX = e.touches[0].clientX; touchY = e.touches[0].clientY;
    }, { passive: true });
    grid.addEventListener('touchend', (e) => {
      if (touchX == null) return;
      const dx = e.changedTouches[0].clientX - touchX;
      const dy = e.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) shiftMonth(dx > 0 ? -1 : 1);
      touchX = touchY = null;
    }, { passive: true });
  }

  function shiftMonth(dir) {
    const d = new Date(view.calYear, view.calMonth + dir, 1);
    view.calYear = d.getFullYear();
    view.calMonth = d.getMonth();
    const grid = $('#calGrid');
    if (grid) {
      grid.classList.remove('is-fwd', 'is-back');
      void grid.offsetWidth;                       // restart the keyframes
      grid.classList.add(dir > 0 ? 'is-fwd' : 'is-back');
    }
    renderCalendar();
    haptic(6);
  }

  function syncView() {
    renderWeekStrip();
    renderRing();
    renderMood();
    renderInfoRows();
    renderHistory();
    renderCalendar();
  }

  function confirmDelete() {
    const ok = window.confirm('Delete every record on this device? This cannot be undone.');
    if (!ok) return;
    S.reset();
    global.FlowraApp.restart();
  }

  /* =========================================================
     EXPORTS
     ========================================================= */
  global.FlowraUI = {
    init, renderAll, syncView, openSheet, closeSheet, toast,
    view, MOODS, FLOW, SYMPTOMS, renderRing, renderCalendar
  };
})(typeof window !== 'undefined' ? window : globalThis);
