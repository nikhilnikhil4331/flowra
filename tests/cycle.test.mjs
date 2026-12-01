/* ============================================================
   Flowra — cycle engine tests
   Run:  node --test tests/
   ============================================================ */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const C = require('../js/cycle.js');

const P = (start, end) => ({ id: start, start, end });

/* ---------------- date maths ---------------- */
test('date helpers cross month and year boundaries', () => {
  assert.equal(C.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(C.addDays('2026-01-01', -1), '2025-12-31');
  assert.equal(C.diffDays('2026-01-01', '2026-03-01'), 59);
  assert.equal(C.diffDays('2026-03-01', '2026-01-01'), -59);
});

test('date helpers handle leap years', () => {
  assert.equal(C.addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(C.addDays('2028-02-29', 1), '2028-03-01');
  assert.equal(C.diffDays('2028-02-01', '2028-03-01'), 29);
});

test('relative day phrasing', () => {
  assert.equal(C.relativeDays(0), 'today');
  assert.equal(C.relativeDays(1), 'tomorrow');
  assert.equal(C.relativeDays(-1), 'yesterday');
  assert.equal(C.relativeDays(4), 'in 4 days');
  assert.equal(C.relativeDays(-3), '3 days ago');
  assert.equal(C.relativeDays(null), 'unknown');
});

/* ---------------- records ---------------- */
test('normalisePeriods sorts, drops invalid and merges duplicates', () => {
  const out = C.normalisePeriods([
    P('2026-05-01', '2026-05-04'),
    { id: 'bad', start: 'not-a-date', end: null },
    P('2026-04-01', '2026-04-05'),
    P('2026-05-01', '2026-05-06'),
    P('2026-06-01', '2026-05-30')   // end before start → end dropped
  ]);
  assert.equal(out.length, 3);
  assert.deepEqual(out.map((p) => p.start), ['2026-04-01', '2026-05-01', '2026-06-01']);
  assert.equal(out[1].end, '2026-05-06');   // merged, longest end kept
  assert.equal(out[2].end, null);
});

/* ---------------- stats ---------------- */
test('no records → no invented data', () => {
  const s = C.stats([], {});
  assert.equal(s.hasData, false);
  assert.equal(s.count, 0);
  assert.equal(s.confidence, 'none');
  assert.equal(s.avgCycle, C.DEFAULT_CYCLE);   // fallback number, but source says default
  assert.equal(s.source, 'default');
});

test('profile cycle length is used only as a fallback', () => {
  const s = C.stats([P('2026-11-10', '2026-11-14')], { cycleLength: 31 });
  assert.equal(s.completeCycles, 0);
  assert.equal(s.source, 'profile');
  assert.equal(s.avgCycle, 31);
  assert.equal(s.confidence, 'low');
});

test('recorded gaps override the profile value', () => {
  const periods = [P('2026-08-01', '2026-08-05'), P('2026-08-30', '2026-09-03'), P('2026-09-27', '2026-10-01')];
  const s = C.stats(periods, { cycleLength: 40 });
  assert.equal(s.gaps.length, 2);
  assert.equal(s.avgCycle, 29);   // (29 + 28) / 2 = 28.5 → rounded
  assert.equal(s.source, 'recorded');
  assert.equal(s.avgPeriod, 5);
  assert.equal(s.confidence, 'medium');
});

test('impossible gaps are ignored', () => {
  const periods = [P('2026-01-01'), P('2026-03-15'), P('2026-04-12')]; // 73-day gap then 28
  const s = C.stats(periods, {});
  assert.deepEqual(s.gaps, [28]);
  assert.equal(s.avgCycle, 28);
});

test('variation and median are computed from recorded gaps', () => {
  const periods = ['2026-01-01', '2026-01-30', '2026-02-26', '2026-03-26'].map((d) => P(d));
  const s = C.stats(periods, {});
  assert.deepEqual(s.gaps, [29, 27, 28]);
  assert.equal(s.variation, 2);
  assert.equal(s.medianCycle, 28);
});

/* ---------------- day info ---------------- */
const cycle = [
  P('2026-09-05', '2026-09-09'),
  P('2026-10-03', '2026-10-07'),
  P('2026-10-31', '2026-11-04')
];

test('cycle day counts from the last period start', () => {
  const info = C.dayInfo('2026-11-10', cycle, {});
  assert.equal(info.cycleStart, '2026-10-31');
  assert.equal(info.cycleDay, 11);
  assert.equal(info.hasData, true);
});

test('recorded period days are authoritative', () => {
  const inside = C.dayInfo('2026-11-02', cycle, {});
  assert.equal(inside.recordedPeriod, true);
  assert.equal(inside.phase, 'menstrual');

  const outside = C.dayInfo('2026-11-12', cycle, {});
  assert.equal(outside.recordedPeriod, false);
});

test('fertile window is a 7-day estimate after the period', () => {
  const days = [];
  for (let d = 1; d <= 28; d++) {
    const iso = C.addDays('2026-10-31', d - 1);
    const info = C.dayInfo(iso, cycle, {});
    if (info.fertile) days.push(d);
  }
  assert.equal(days.length, 7);
  assert.ok(days[0] > 7, 'fertile window should not sit inside the period');
  assert.ok(days[days.length - 1] < 24, 'fertile window should end before the next period');
});

test('fertile window can be turned off', () => {
  const info = C.dayInfo('2026-11-12', cycle, { fertileWindow: false });
  assert.equal(info.fertile, false);
  assert.equal(info.phase === 'fertile', false);
});

test('dates before the first record have no cycle day', () => {
  const info = C.dayInfo('2026-01-01', cycle, {});
  assert.equal(info.cycleDay, null);
  assert.equal(info.hasData, true);
});

test('a late period is flagged once the predicted start has passed', () => {
  const info = C.dayInfo('2026-12-20', cycle, {}, { refToday: '2026-12-20' });
  assert.equal(info.isLate, true);
  assert.equal(info.phase, 'late');
  assert.equal(info.phaseLabel, C.PHASE_LABEL.late);
});

test('future dates are never labelled late', () => {
  const info = C.dayInfo('2027-03-01', cycle, {}, { refToday: '2026-12-01' });
  assert.equal(info.isLate, false);
});

test('predicted period days appear for projected cycles', () => {
  const info = C.dayInfo('2026-11-28', cycle, {});   // next cycle starts 11-28
  assert.equal(info.recordedPeriod, false);
  assert.equal(info.predictedPeriod, true);
});

/* ---------------- calendar ---------------- */
test('monthStates flags recorded, predicted and fertile days', () => {
  const { days } = C.monthStates(2026, 10, cycle, {});   // November 2026
  const byDay = Object.fromEntries(days.map((d) => [d.day, d]));
  assert.equal(days.length, 30);
  assert.equal(byDay[1].recordedPeriod, true);
  assert.equal(byDay[4].recordedPeriod, true);
  assert.equal(byDay[5].recordedPeriod, false);
  assert.equal(byDay[28].predicted, true);
  const fertileCount = days.filter((d) => d.fertile).length;
  assert.ok(fertileCount > 0 && fertileCount <= 14);
});

test('monthStates respects an empty dataset', () => {
  const { days } = C.monthStates(2026, 10, [], {});
  assert.equal(days.length, 30);
  assert.equal(days.some((d) => d.recordedPeriod || d.predicted), false);
  assert.equal(days.some((d) => d.fertile), false);
});
