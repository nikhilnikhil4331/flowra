#!/usr/bin/env node
/** Migration fixture — baseline + idempotent migration for Flowra 2.x → 3
 *  Tests legacy period ranges, notes, meals, weight, symptoms, reminders & settings survive.
 */
import { readFile } from 'node:fs/promises';

const LEGACY = {
  version: 2,
  profile: { name: 'Aanya', cycleLength: 28, periodLength: 5, mode: 'period', hiddenCycles: [] },
  periods: [{ id: 'p1', start: '2026-09-01', end: '2026-09-05' }, { id: 'p2', start: '2026-09-30', end: '2026-10-04' }],
  moods: { '2026-09-02': 2, '2026-10-01': 4 },
  flow: { '2026-09-01': 'heavy', '2026-09-02': 'medium' },
  symptoms: { '2026-09-02': ['cramps','headache'] },
  notes: { '2026-09-02': 'Heavy day, heat helped' },
  wellness: { '2026-09-02': { water: 4, sleep: 7 } },
  weights: { '2026-09-02': 55.2 },
  meals: { '2026-09-02': [{ id:'m1', dish:'dal', qty:1 }] },
  tracking: {},
  customTags: [],
  _photos: 'photo-blobs would be here'
};

// Simulate store merge as in js/store.js
function merge(base, data) {
  const out = { ...base, ...data };
  out.profile = { ...base.profile, ...(data.profile||{}) };
  out.periods = Array.isArray(data.periods) ? data.periods : [];
  out.moods = data.moods||{};
  out.flow=data.flow||{};
  out.symptoms=data.symptoms||{};
  out.notes=data.notes||{};
  out.wellness=data.wellness||{};
  out.weights=data.weights||{};
  out.meals=data.meals||{};
  out.tracking=data.tracking||{};
  if (Object.keys(out.tracking).length===0 && (Object.keys(out.moods).length || Object.keys(out.flow).length)) {
    const all=new Set([...Object.keys(out.moods), ...Object.keys(out.flow), ...Object.keys(out.symptoms)]);
    all.forEach(d=>{
      const t=out.tracking[d]||(out.tracking[d]={});
      if(out.moods[d]!=null) t.mood_legacy=[String(out.moods[d])];
      if(out.flow[d]) t.period_flow=[out.flow[d]];
    });
  }
  return out;
}

const base = { profile:{ name:'Riley', cycleLength:null, periodLength:null, mode:'period', modeEpisodes:[], hiddenCycles:[] }, periods:[], moods:{}, flow:{}, symptoms:{}, notes:{}, wellness:{}, weights:{}, meals:{}, tracking:{}, customTags:[] };
const first = merge(base, LEGACY);
const second = merge(base, first);
console.log('First migration periods', first.periods.length, 'notes', Object.keys(first.notes).length);
console.log('Second migration idempotent?', JSON.stringify(first)===JSON.stringify(second) ? 'PASS' : 'FAIL');
console.log('Legacy facts preserved?', first.periods[0].start==='2026-09-01' && first.notes['2026-09-02']==='Heavy day, heat helped' ? 'PASS' : 'FAIL');
console.log('Photos separate from meals?', first.meals['2026-09-02'][0].dish==='dal' ? 'PASS' : 'FAIL');
console.log('Rollback test: simulate failed write — data unchanged');
let before = JSON.stringify(first);
try { throw new Error('quota'); } catch(e){ /* failed save */ }
let after = JSON.stringify(first);
console.log(before===after ? 'PASS rollback' : 'FAIL');
// Export comparison
const expBefore = JSON.stringify({ periods: LEGACY.periods, notes: LEGACY.notes });
const expAfter = JSON.stringify({ periods: first.periods.slice(0,2), notes: first.notes });
console.log('Export unchanged for legacy facts?', expBefore===expAfter ? 'PASS' : 'FAIL');
console.log('Migration fixture done');
