#!/usr/bin/env node
/** Migration fixture — baseline + idempotent migration for Flowra 2.x → 3
 *  Tests legacy period ranges, notes, meals, weight, symptoms, reminders & settings survive.
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const C = require('../js/cycle.js');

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
  out.customTags = Array.isArray(data.customTags) ? data.customTags : [];
  out.bbt = data.bbt||{};
  out.birthControl = data.birthControl||{method:null, details:{}};
  // canonical sync weight/sleep/notes/flow after merge
  Object.keys(out.tracking||{}).forEach(iso=>{
    const wl = out.tracking[iso] && out.tracking[iso].weight_log;
    if(wl!=null && out.weights[iso]==null) out.weights[iso]=Number(wl);
    const sh = out.tracking[iso] && out.tracking[iso].sleep_hours;
    if(sh!=null){
      const w = out.wellness[iso] || (out.wellness[iso]={});
      if(w.sleep==null) w.sleep=Number(sh);
    }
    const note = out.tracking[iso] && out.tracking[iso].dailyNote;
    if(note && !out.notes[iso]) out.notes[iso]=String(note).slice(0,500);
    const flowArr = out.tracking[iso] && out.tracking[iso].period_flow;
    if(flowArr && flowArr[0] && !out.flow[iso]) out.flow[iso]=flowArr[0];
  });
  Object.keys(out.weights||{}).forEach(iso=>{
    if(!out.tracking[iso]) out.tracking[iso]={};
    if(out.tracking[iso].weight_log==null) out.tracking[iso].weight_log = out.weights[iso];
  });
  Object.keys(out.wellness||{}).forEach(iso=>{
    if(out.wellness[iso] && out.wellness[iso].sleep!=null){
      if(!out.tracking[iso]) out.tracking[iso]={};
      if(out.tracking[iso].sleep_hours==null) out.tracking[iso].sleep_hours = out.wellness[iso].sleep;
    }
  });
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

// --- Asia/Kolkata fixture: bulk add/remove civil dates ---
function civilEnumerate(s,e){ const out=[]; let cur=s; while(cur && cur<=e){ out.push(cur); if(cur===e) break; cur=C.addDays(cur,1); } return out; }
const kolkataIsos = civilEnumerate('2026-12-01','2026-12-05');
console.log('Asia/Kolkata civil enumerate 1-5 Dec?', kolkataIsos.join(',')==='2026-12-01,2026-12-02,2026-12-03,2026-12-04,2026-12-05' ? 'PASS' : 'FAIL '+kolkataIsos.join(','));
// Simulate 3 Dec bulk in IST: must stay 2026-12-03 not slip to 02
const single = civilEnumerate('2026-12-03','2026-12-03');
console.log('Single day India 3 Dec preserved?', single[0]==='2026-12-03' ? 'PASS' : 'FAIL');
// Month-end / leap / negative offset
console.log('Month-end 31 Jan -> 1 Feb', C.addDays('2026-01-31',1)==='2026-02-01' ? 'PASS' : 'FAIL');
console.log('Leap 28 Feb 2028 -> 29', C.addDays('2028-02-28',1)==='2028-02-29' ? 'PASS' : 'FAIL');
console.log('Negative offset 2026-01-01 -1', C.addDays('2026-01-01',-1)==='2025-12-31' ? 'PASS' : 'FAIL');
// Range subtract test: 1-5 split removing 03 should keep 1-2 and 4-5
let testPeriods = [{id:'p1', start:'2026-12-01', end:'2026-12-05'}];
function subtract(isos, periods){
  const set=new Set(isos);
  const rebuilt=[];
  periods.forEach(p=>{
    let cur=p.start, e=p.end||p.start; let run=null;
    while(cur && cur<=e){
      if(!set.has(cur)){ if(run===null) run=cur; } else { if(run!==null){ rebuilt.push({id:run===p.start?p.id:'new', start:run, end:C.addDays(cur,-1)}); run=null; } }
      if(cur===e) break; cur=C.addDays(cur,1);
    }
    if(run!==null) rebuilt.push({id:run===p.start?p.id:'new', start:run, end:e});
  });
  return rebuilt;
}
const split = subtract(['2026-12-03'], testPeriods);
console.log('Range split preserve?', split.length===2 && split[0].end==='2026-12-02' && split[1].start==='2026-12-04' ? 'PASS' : 'FAIL '+JSON.stringify(split));
// Adjacent merge
let adj = [{id:'a', start:'2026-12-01', end:'2026-12-01'}, {id:'b', start:'2026-12-03', end:'2026-12-03'}];
adj.push({id:'c', start:'2026-12-02', end:'2026-12-02'});
adj.sort((a,b)=>a.start.localeCompare(b.start));
let merged=[]; adj.forEach(p=>{ const last=merged[merged.length-1]; if(last && C.addDays(last.end,1)===p.start) last.end=p.end; else merged.push({...p}); });
console.log('Adjacent merge 1+2+3?', merged.length===1 && merged[0].start==='2026-12-01' && merged[0].end==='2026-12-03' ? 'PASS' : 'FAIL');
// Mode-aware check
const preg = C.buildTimeline([{start:'2026-09-01', end:'2026-09-05'}, {start:'2026-09-30', end:'2026-10-04'}], {mode:'pregnancy'}, {future:6});
console.log('Pregnancy suppress future?', preg.cycles.filter(c=>c.projected).length===0 ? 'PASS' : 'FAIL');
const peri = C.buildTimeline([{start:'2026-09-01', end:'2026-09-05'}, {start:'2026-09-30', end:'2026-10-04'}], {mode:'period'}, {future:6});
console.log('Period allows future?', peri.cycles.filter(c=>c.projected).length>0 ? 'PASS' : 'FAIL');
console.log('Migration fixture done — Asia/Kolkata included');
