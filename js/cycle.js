/* ============================================================
   FLOWRA — cycle engine
   Pure functions only. No DOM, no storage.
   Predictions are estimates, never medical facts.
   ============================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FlowraCycle = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DAY = 86400000;
  const MIN_CYCLE = 18;
  const MAX_CYCLE = 60;
  const DEFAULT_CYCLE = 28;
  const DEFAULT_PERIOD = 5;
  const LUTEAL = 14;          // assumed luteal phase length for estimates
  const FERTILE_BEFORE = 5;   // fertile window: ovulation - 5 …
  const FERTILE_AFTER = 1;    // … ovulation + 1

  /* ---------- date helpers ---------- */
  const pad = (n) => String(n).padStart(2, '0');

  function ymd(date) {
    const d = date instanceof Date ? date : new Date(date);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function parseISO(s) {
    if (!s) return null;
    const [y, m, d] = String(s).split('-').map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
  }
  function addDays(iso, n) {
    const d = parseISO(iso);
    if (!d) return null;
    d.setDate(d.getDate() + n);
    return ymd(d);
  }
  function diffDays(a, b) {
    const A = parseISO(a), B = parseISO(b);
    if (!A || !B) return 0;
    return Math.round((B - A) / DAY);
  }
  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

  /* ---------- period records ---------- */
  /** sort + drop invalid + collapse duplicates/overlaps */
  function normalisePeriods(periods) {
    const clean = (periods || [])
      .filter((p) => p && p.start && parseISO(p.start))
      .map((p) => ({
        id: p.id || p.start,
        start: p.start,
        end: p.end && parseISO(p.end) && diffDays(p.start, p.end) >= 0 ? p.end : null
      }))
      .sort((a, b) => a.start.localeCompare(b.start));

    const out = [];
    for (const p of clean) {
      const last = out[out.length - 1];
      if (last && diffDays(last.start, p.start) === 0) {
        if (p.end && (!last.end || p.end > last.end)) last.end = p.end;
        continue;
      }
      out.push({ ...p });
    }
    return out;
  }

  /** cycle starts, cycle lengths (from start-to-start gaps), period lengths */
  function isForecastAllowed(mode) {
    // Shared mode rule: pregnancy and tracking suppress bleeding/fertile forecasts
    if (mode === 'pregnancy') return false;
    if (mode === 'tracking') return false;
    return true;
  }

  function stats(periods, profile) {
    const list = normalisePeriods(periods);
    const prof = profile || {};
    const hidden = new Set((prof.hiddenCycles||[]));
    const visible = hidden.size ? list.filter(p=> !hidden.has(p.id)) : list;
    const starts = visible.map((p) => p.start);
    const gaps = [];
    for (let i = 1; i < starts.length; i++) {
      const g = diffDays(starts[i - 1], starts[i]);
      if (g >= MIN_CYCLE && g <= MAX_CYCLE) gaps.push(g);
    }
    const periodLens = visible
      .filter((p) => p.end)
      .map((p) => diffDays(p.start, p.end) + 1)
      .filter((n) => n >= 1 && n <= 14);

    const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
    const median = (arr) => {
      if (!arr.length) return 0;
      const s = [...arr].sort((a, b) => a - b);
      const m = Math.floor(s.length / 2);
      return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
    };

    const avgCycle = gaps.length ? Math.round(avg(gaps)) : (Number(prof.cycleLength) || DEFAULT_CYCLE);
    const avgPeriod = periodLens.length ? Math.round(avg(periodLens)) : (Number(prof.periodLength) || DEFAULT_PERIOD);
    const variation = gaps.length > 1 ? Math.max(...gaps) - Math.min(...gaps) : 0;

    let source = 'default';
    if (gaps.length) source = 'recorded';
    else if (Number(prof.cycleLength)) source = 'profile';

    let confidence = 'none';
    if (gaps.length >= 3 && variation <= 7) confidence = 'high';
    else if (gaps.length >= 2) confidence = 'medium';
    else if (gaps.length === 1 || Number(prof.cycleLength)) confidence = 'low';

    return {
      periods: list,
      visible,
      allPeriods: list,
      rawPeriods: list,
      starts,
      gaps,
      periodLens,
      count: visible.length,
      totalCount: list.length,
      completeCycles: gaps.length,
      avgCycle: clamp(avgCycle, MIN_CYCLE, MAX_CYCLE),
      avgPeriod: clamp(avgPeriod, 1, 12),
      variation,
      minCycle: gaps.length ? Math.min(...gaps) : 0,
      maxCycle: gaps.length ? Math.max(...gaps) : 0,
      medianCycle: gaps.length ? Math.round(median(gaps)) : 0,
      source,
      confidence,
      lastStart: starts[starts.length - 1] || null,
      hasData: visible.length > 0,
      hiddenCount: list.length - visible.length,
      hasHidden: list.length !== visible.length
    };
  }

  /* ---------- cycle windows ---------- */
  function makeCycle(startISO, length, periodLength, opts) {
    const o = opts || {};
    const len = clamp(length, MIN_CYCLE, MAX_CYCLE);
    const pLen = clamp(periodLength, 1, 12);
    const ovulationOffset = clamp(len - LUTEAL, 8, len - 6);

    const periodStart = startISO;
    const periodEnd = addDays(startISO, pLen - 1);
    const predictedEnd = o.recorded ? (o.recordedEnd || null) : periodEnd;
    const ovulation = addDays(startISO, ovulationOffset);
    const fertileStart = addDays(ovulation, -FERTILE_BEFORE);
    const fertileEnd = addDays(ovulation, FERTILE_AFTER);

    return {
      index: o.index || 0,
      start: startISO,
      end: addDays(startISO, len - 1),
      length: len,
      periodStart,
      periodEnd: predictedEnd || periodEnd,
      recorded: !!o.recorded,
      ovulation,
      ovulationOffset,
      fertileStart,
      fertileEnd
    };
  }

  /** recorded cycles + a few projected ones — mode-aware */
  function buildTimeline(periods, profile, opts) {
    const s = stats(periods, profile);
    const o = opts || {};
    const mode = (profile && profile.mode) || (o.mode) || 'period';
    const allowForecast = isForecastAllowed(mode);
    let future = Number.isFinite(o.future) ? o.future : 6;
    if (!allowForecast) future = 0;
    const cycles = [];

    if (!s.hasData) {
      // no records at all → nothing recorded, nothing predicted
      return { stats: s, cycles, hasData: false };
    }

    const list = s.visible && s.visible.length ? s.visible : s.periods;
    // Use visible periods for analysis timeline (hidden excluded)
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const next = list[i + 1];
      const length = next ? diffDays(p.start, next.start) : s.avgCycle;
      const periodLen = p.end ? diffDays(p.start, p.end) + 1 : s.avgPeriod;
      const c = makeCycle(p.start, length, periodLen, {
        index: i, recorded: true, recordedEnd: p.end
      });
      c.periodEndRecorded = p.end || null;
      cycles.push(c);
    }

    // projected cycles after the last record
    let cursor = cycles[cycles.length - 1].end;
    for (let i = 1; i <= future; i++) {
      const start = addDays(cursor, 1);
      if (!start) break;
      const c = makeCycle(start, s.avgCycle, s.avgPeriod, {
        index: cycles.length, recorded: false
      });
      c.projected = true;
      cycles.push(c);
      cursor = c.end;
    }
    return { stats: s, cycles, hasData: true };
  }

  /* ---------- per-day lookup ---------- */
  const PHASE_LABEL = {
    menstrual: 'Menstruation',
    follicular: 'Follicular phase',
    fertile: 'Fertile window',
    luteal: 'Luteal phase',
    late: 'Period is late',
    unknown: 'No cycle data yet'
  };

  function dayInfo(dateISO, periods, profile, opts) {
    const prof = profile || {};
    const o = opts || {};
    const allowForecast = isForecastAllowed(prof.mode || 'period');
    const t = buildTimeline(periods, prof, o);
    const today = dateISO || ymd(new Date());
    const refToday = o.refToday || ymd(new Date());
    const s = t.stats;

    const base = {
      date: today,
      hasData: t.hasData,
      confidence: s.confidence,
      cycleDay: null,
      cycleLength: s.avgCycle,
      phase: 'unknown',
      phaseLabel: PHASE_LABEL.unknown,
      recordedPeriod: false,
      predictedPeriod: false,
      fertile: false,
      isLate: false,
      cycleStart: null,
      nextPeriodStart: null,
      daysToNextPeriod: null,
      fertileStart: null,
      daysToFertile: null,
      fertileEnabled: prof.fertileWindow !== false,
      avgCycle: s.avgCycle,
      avgPeriod: s.avgPeriod
    };
    if (!t.hasData) return base;

    // recorded period check (authoritative)
    const rec = s.periods.find((p) => {
      const end = p.end || addDays(p.start, s.avgPeriod - 1);
      return today >= p.start && today <= end;
    });
    if (rec) {
      base.recordedPeriod = true;
      base.predictedPeriod = false;
    }

    const cycle = t.cycles.find((c) => today >= c.start && today <= c.end) || null;
    const nextCycle = t.cycles.find((c) => c.start > today) || null;

    if (cycle) {
      base.cycleStart = cycle.start;
      base.cycleDay = diffDays(cycle.start, today) + 1;
      base.cycleLength = cycle.length;
      base.nextPeriodStart = addDays(cycle.start, cycle.length);

      base.predictedPeriod = allowForecast && !base.recordedPeriod && isWithin(today, cycle.periodStart, cycle.periodEnd);

      if (base.recordedPeriod) {
        base.phase = 'menstrual';
        base.phaseLabel = PHASE_LABEL.menstrual;
      } else if (allowForecast && prof.fertileWindow !== false && isWithin(today, cycle.fertileStart, cycle.fertileEnd)) {
        base.phase = 'fertile';
        base.phaseLabel = PHASE_LABEL.fertile;
      } else if (today < cycle.fertileStart) {
        base.phase = 'follicular';
        base.phaseLabel = PHASE_LABEL.follicular;
      } else {
        base.phase = 'luteal';
        base.phaseLabel = PHASE_LABEL.luteal;
      }

      base.fertile = allowForecast && prof.fertileWindow !== false && isWithin(today, cycle.fertileStart, cycle.fertileEnd);
      base.fertileStart = cycle.fertileStart;

      // a projected cycle that already should have started, but never did → late
      if (!cycle.recorded && cycle.start <= refToday && today >= cycle.start && today <= refToday && !base.recordedPeriod) {
        base.isLate = true;
        base.phase = 'late';
        base.phaseLabel = PHASE_LABEL.late;
      }

      if (base.fertile && !base.isLate) {
        base.daysToFertile = 0;
      } else {
        const upcoming = t.cycles.find((c) => c.fertileStart > today);
        base.daysToFertile = upcoming ? diffDays(today, upcoming.fertileStart) : null;
      }
      base.daysToNextPeriod = diffDays(today, base.nextPeriodStart);
    } else {
      // beyond all known cycles (e.g. long gap) → late / unknown
      const last = t.cycles[t.cycles.length - 1];
      const daysSince = last ? diffDays(last.start, today) : null;
      if (last && last.recorded && daysSince != null) {
        base.cycleStart = last.start;
        base.cycleDay = daysSince + 1;
        base.isLate = today <= refToday && daysSince + 1 > s.avgCycle + 3;
        base.phase = base.isLate ? 'late' : 'unknown';
        base.phaseLabel = base.isLate ? PHASE_LABEL.late : PHASE_LABEL.unknown;
        base.nextPeriodStart = addDays(last.start, s.avgCycle);
        base.daysToNextPeriod = diffDays(today, base.nextPeriodStart);
      }
    }

    if (nextCycle && base.nextPeriodStart == null) base.nextPeriodStart = nextCycle.start;
    return base;
  }

  function isWithin(dateISO, startISO, endISO) {
    if (!startISO || !endISO) return false;
    return dateISO >= startISO && dateISO <= endISO;
  }

  /* ---------- calendar helpers ---------- */
  /** every day state for a month — used by the calendar grid — mode-aware */
  function monthStates(year, monthIndex, periods, profile) {
    const allowForecast = isForecastAllowed(profile && profile.mode || 'period');
    const t = buildTimeline(periods, profile, { future: allowForecast ? 4 : 0 });
    const s = t.stats;
    const out = [];
    const first = new Date(year, monthIndex, 1);
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

    for (let d = 1; d <= daysInMonth; d++) {
      const iso = ymd(new Date(year, monthIndex, d));
      const rec = s.periods.find((p) => {
        const end = p.end || addDays(p.start, s.avgPeriod - 1);
        return iso >= p.start && iso <= end;
      });
      const cycle = t.cycles.find((c) => iso >= c.start && iso <= c.end) || null;
      const predicted = allowForecast && !rec && cycle && isWithin(iso, cycle.periodStart, cycle.periodEnd);
      const fertile = !allowForecast ? false : (profile && profile.fertileWindow === false) ? false
        : !!cycle && isWithin(iso, cycle.fertileStart, cycle.fertileEnd);
      out.push({
        iso,
        day: d,
        recordedPeriod: !!rec,
        predicted: !!predicted && !rec,
        fertile,
        cycleDay: cycle ? diffDays(cycle.start, iso) + 1 : null
      });
    }
    return { days: out, first, stats: s };
  }

  /** relative phrasing used across the UI */
  function relativeDays(days) {
    if (days == null) return 'unknown';
    if (days === 0) return 'today';
    if (days === 1) return 'tomorrow';
    if (days === -1) return 'yesterday';
    if (days > 0) return `in ${days} days`;
    return `${Math.abs(days)} days ago`;
  }

  return {
    DAY, MIN_CYCLE, MAX_CYCLE, DEFAULT_CYCLE, DEFAULT_PERIOD, LUTEAL,
    ymd, parseISO, addDays, diffDays, clamp, isForecastAllowed,
    normalisePeriods, stats, makeCycle, buildTimeline,
    dayInfo, monthStates, relativeDays, isWithin,
    PHASE_LABEL
  };
});
