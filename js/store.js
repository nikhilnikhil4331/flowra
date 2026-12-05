/* ============================================================
   FLOWRA — store
   Local-first persistence. One JSON document in localStorage.
   No network calls. No trackers. Export / delete is real.
   ============================================================ */
(function (global) {
  'use strict';

  const KEY = 'flowra.v2';
  const LEGACY_KEY = 'flowra.v1';
  const C = global.FlowraCycle;

  const defaults = () => ({
    version: 3,
    createdAt: new Date().toISOString(),
    profile: {
      name: 'Riley',
      cycleLength: null,
      periodLength: null,
      fertileWindow: true,
      notifications: false,
      theme: 'light',            // single palette: Flowra ships light-only
      reduceMotion: false,
      sound: true,
      haptics: true,
      buddy: 'momo',               // chosen soft toy
      buddyChosen: false,
      buddyHinted: false,
      heightCm: null,
      age: null,
      activity: 'light',           // low | light | active | high
      goal: 'maintain',            // lose | maintain | gain
      targetKg: null,
      mode: 'period',              // Clue modes: period | tracking | conceive | pregnancy | perimenopause
      modeEpisodes: [],            // [{mode, from:ISO, to:ISO|null}]
      enabledCategories: null,     // null = all visible; else array of ids user kept
      hiddenCycles: []             // ids of cycles hidden from analysis
    },
    account: null,                 // { email, hash, createdAt } — on-device only
    periods: [],
    moods: {},
    flow: {},
    symptoms: {},
    notes: {},                   // legacy per-day free text (now also in tracking.dailyNote)
    wellness: {},                  // { 'YYYY-MM-DD': { water, sleep, energy } }
    weights: {},                   // { 'YYYY-MM-DD': kg }
    meals: {},                     // { 'YYYY-MM-DD': [ { id, dish, qty, photo, at } ] }
    tracking: {},                  // { 'YYYY-MM-DD': { categoryId: [optionKeys], bbt: number, weight_log: number, sleep_hours: number, customTags: [str], dailyNote: str } }
    customTags: [],                // global list of user-created tags
    bbt: {},                       // { 'YYYY-MM-DD': temp } alias for convenience (also in tracking)
    birthControl: { method: null, details: {} },
    reminders: { enabled: false, time: '20:00', types: ['period_soon','period_due','period_late'] },
    connect: { code: null, sharedWith: [] },
    wearables: { oura: null, health: null },
    contentBookmarks: [],
    meta: { onboarded: false, seed: false }
  });

  let state = defaults();

  /* ---------------- persistence ---------------- */
  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return parsed;
    } catch (err) {
      console.warn('[flowra] could not read local data', err);
      return null;
    }
  }

  function load() {
    const data = read();
    state = data ? merge(defaults(), data) : defaults();
    // A profile that already has records must never be sent back through
    // onboarding just because the flag went missing (older build, restored
    // storage, interrupted save). Data is the stronger signal.
    if (!state.meta.onboarded) {
      const hasData = state.periods.length > 0 ||
        !!state.account ||
        Object.keys(state.moods || {}).length > 0 ||
        Object.keys(state.flow || {}).length > 0 ||
        state.meta.seed === true;
      if (hasData) { state.meta.onboarded = true; save(); }
    }
    // legacy Flowra v1 data is never touched — it stays for life.html
    if (!data && localStorage.getItem(LEGACY_KEY)) {
      state.meta.legacyFound = true;
    }
    return state;
  }

  function merge(base, data) {
    const out = { ...base, ...data };
    out.profile = { ...base.profile, ...(data.profile || {}) };
    out.meta = { ...base.meta, ...(data.meta || {}) };
    out.periods = Array.isArray(data.periods) ? data.periods : [];
    out.moods = data.moods || {};
    out.flow = data.flow || {};
    out.symptoms = data.symptoms || {};
    out.notes = data.notes || {};
    out.wellness = data.wellness || {};
    out.weights = data.weights || {};
    // canonical sync: if tracking has weight_log but weights missing, backfill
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
    // alias weights -> tracking if missing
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
    out.meals = data.meals || {};
    out.tracking = data.tracking || {};
    out.customTags = Array.isArray(data.customTags) ? data.customTags : [];
    out.bbt = data.bbt || {};
    out.birthControl = data.birthControl || { method: null, details: {} };
    if (!Array.isArray(out.profile.modeEpisodes)) out.profile.modeEpisodes = [];
    out.reminders = data.reminders || { enabled: false, time: '20:00', types: ['period_soon','period_due','period_late'] };
    // ---- reminder migration: unify detailed (reminders.time/types) and simple (profile.reminderHour/Minute, notifications) ----
    // If profile has hour/minute but reminders.time is default and profile was set, migrate to reminders
    const hasProfileTime = Number.isFinite(data.profile && data.profile.reminderHour) || Number.isFinite(data.profile && data.profile.reminderMinute);
    const profileTimeStr = (()=>{ const h=data.profile && data.profile.reminderHour, m=data.profile && data.profile.reminderMinute; if(Number.isFinite(h) || Number.isFinite(m)){ const hh=String(Number.isFinite(h)?h:20).padStart(2,'0'); const mm=String(Number.isFinite(m)?m:0).padStart(2,'0'); return hh+':'+mm; } return null; })();
    if (profileTimeStr && (!data.reminders || !data.reminders.time || data.reminders.time==='20:00')) {
      // Prefer explicit profile time if it differs from default
      const isDefaultProfile = (!hasProfileTime);
      if (!isDefaultProfile) out.reminders.time = profileTimeStr;
    }
    // If reminders.time exists but profile hour/minute missing, backfill profile
    if (out.reminders.time && (!Number.isFinite(out.profile.reminderHour) || !Number.isFinite(out.profile.reminderMinute))) {
      const [rh, rm] = out.reminders.time.split(':').map(Number);
      if (Number.isFinite(rh)) out.profile.reminderHour = rh;
      if (Number.isFinite(rm)) out.profile.reminderMinute = rm;
    } else if (out.reminders.time) {
      // Also keep them in sync: reminders.time wins
      const [rh, rm] = out.reminders.time.split(':').map(Number);
      if (Number.isFinite(rh)) out.profile.reminderHour = rh;
      if (Number.isFinite(rm)) out.profile.reminderMinute = rm;
    }
    // Sync enabled flags
    if (out.reminders.enabled && !out.profile.notifications) out.profile.notifications = true;
    if (out.profile.notifications && !out.reminders.enabled) out.reminders.enabled = true;
    // Ensure reminders.time is valid HH:MM
    if (!/^\d{2}:\d{2}$/.test(out.reminders.time||'')) out.reminders.time='20:00';
    out.connect = data.connect || { code: null, sharedWith: [] };
    out.wearables = data.wearables || { oura: null, health: null };
    out.contentBookmarks = Array.isArray(data.contentBookmarks) ? data.contentBookmarks : [];
    // migrate old moods/flow/symptoms into tracking for richer view if tracking empty
    if (Object.keys(out.tracking).length === 0 && (Object.keys(out.moods).length || Object.keys(out.flow).length || Object.keys(out.symptoms).length)) {
      const allDates = new Set([...Object.keys(out.moods), ...Object.keys(out.flow), ...Object.keys(out.symptoms), ...Object.keys(out.notes)]);
      allDates.forEach(d => {
        const t = out.tracking[d] || (out.tracking[d] = {});
        if (out.moods[d] != null) t.mood_legacy = [String(out.moods[d])];
        if (out.flow[d]) t.period_flow = [out.flow[d]];
        if (out.symptoms[d]) t._symptoms = out.symptoms[d];
      });
    }
    return out;
  }

  /* Photos are the only heavy thing in the document. Keep a week of them so the
     app can never wedge itself against the localStorage quota; the meal rows and
     their numbers stay forever, only the image is dropped. */
  function prunePhotos() {
    const days = Object.keys(state.meals).sort();
    const keep = new Set(days.slice(-7));
    let dropped = 0;
    days.forEach((d) => {
      if (keep.has(d)) return;
      (state.meals[d] || []).forEach((m) => { if (m.photo) { delete m.photo; dropped++; } });
    });
    return dropped;
  }

  function save() {
    try {
      prunePhotos();
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.warn('[flowra] could not save', err);
      return false;
    }
  }

  const get = () => state;
  function update(fn) {
    const beforeRT = state.reminders && state.reminders.time;
    const beforePh = state.profile && state.profile.reminderHour;
    const beforePm = state.profile && state.profile.reminderMinute;
    const beforeEnabled = state.reminders && state.reminders.enabled;
    const beforeNotif = state.profile && state.profile.notifications;
    fn(state);
    try{
      const afterRT = state.reminders && state.reminders.time;
      const afterPh = state.profile && state.profile.reminderHour;
      const afterPm = state.profile && state.profile.reminderMinute;
      const afterEnabled = state.reminders && state.reminders.enabled;
      const afterNotif = state.profile && state.profile.notifications;
      const rtChanged = beforeRT !== afterRT;
      const phChanged = beforePh !== afterPh || beforePm !== afterPm;
      if(rtChanged && !phChanged && /^\d{2}:\d{2}$/.test(afterRT||'')){
        const [rh, rm] = afterRT.split(':').map(Number);
        if(Number.isFinite(rh)) state.profile.reminderHour = rh;
        if(Number.isFinite(rm)) state.profile.reminderMinute = rm;
      } else if(phChanged && !rtChanged){
        const hh = Number.isFinite(afterPh) ? afterPh : 20;
        const mm = Number.isFinite(afterPm) ? afterPm : 0;
        const str = String(Math.round(hh)).padStart(2,'0')+':'+String(Math.round(mm)).padStart(2,'0');
        if(/^\d{2}:\d{2}$/.test(str)) state.reminders.time = str;
      } else if(rtChanged && phChanged){
        // both changed — if they match, nothing else; if mismatch, prefer RT (single source) and sync profile
        const [rh, rm] = (afterRT||'20:00').split(':').map(Number);
        if(Number.isFinite(rh) && Number.isFinite(rm)){
          const norm = String(rh).padStart(2,'0')+':'+String(rm).padStart(2,'0');
          const phStr = String(Number.isFinite(afterPh)?afterPh:rh).padStart(2,'0')+':'+String(Number.isFinite(afterPm)?afterPm:rm).padStart(2,'0');
          if(norm !== phStr){
            if(Number.isFinite(rh)) state.profile.reminderHour = rh;
            if(Number.isFinite(rm)) state.profile.reminderMinute = rm;
          }
        }
      } else {
        // neither explicitly changed — ensure consistency if one side invalid
        if(!/^\d{2}:\d{2}$/.test(state.reminders.time||'')){
          const hh = Number.isFinite(state.profile.reminderHour) ? state.profile.reminderHour : 20;
          const mm = Number.isFinite(state.profile.reminderMinute) ? state.profile.reminderMinute : 0;
          state.reminders.time = String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0');
        }
      }
      if(!/^\d{2}:\d{2}$/.test(state.reminders.time||'')) state.reminders.time='20:00';
      // sync enabled/notifications with change detection
      const notifChanged = beforeNotif !== afterNotif;
      const enabledChanged = beforeEnabled !== afterEnabled;
      if(notifChanged && !enabledChanged){
        state.reminders.enabled = state.profile.notifications === true;
      } else if(enabledChanged && !notifChanged){
        state.profile.notifications = state.reminders.enabled === true;
      } else if(notifChanged && enabledChanged){
        state.reminders.enabled = state.profile.notifications === true;
      } else {
        if(state.reminders.enabled !== (state.profile.notifications===true)){
          state.reminders.enabled = state.profile.notifications === true;
        }
      }
    }catch(e){}
    const ok = save();
    return ok === false ? false : state;
  }

  function reset() {
    state = defaults();
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    return state;
  }

  /* ---------------- appearance ----------------
     Flowra ships a single, deliberately warm light palette. Dark mode was
     removed on purpose, so the app never reacts to prefers-color-scheme. */
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', 'light');
    document.documentElement.style.setProperty('color-scheme', 'light');
    document.documentElement.setAttribute('data-reduce-motion', String(!!state.profile.reduceMotion));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', '#F0F0F2');
    return 'light';
  }

  /* ---------------- records ---------------- */
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function setMood(iso, value) {
    if (value == null) delete state.moods[iso];
    else state.moods[iso] = value;
    const ok=save();
    return ok;
  }

  function setFlow(iso, value) {
    if (value == null) {
      delete state.flow[iso];
      if(state.tracking[iso] && state.tracking[iso].period_flow) delete state.tracking[iso].period_flow;
      if(state.tracking[iso] && !Object.keys(state.tracking[iso]).length) delete state.tracking[iso];
    } else {
      state.flow[iso] = value;
      const day = state.tracking[iso] || (state.tracking[iso]={});
      day.period_flow = [value];
    }
    const ok=save();
    return ok;
  }

  function toggleSymptom(iso, symptom) {
    const list = state.symptoms[iso] || [];
    const next = list.includes(symptom) ? list.filter((s) => s !== symptom) : [...list, symptom];
    if (next.length) state.symptoms[iso] = next;
    else delete state.symptoms[iso];
    save();
  }

  function setNote(iso, text) {
    const clean = (text || '').trim().slice(0, 500);
    if (clean) {
      state.notes[iso] = clean;
      const day = state.tracking[iso] || (state.tracking[iso]={});
      day.dailyNote = clean;
    } else {
      delete state.notes[iso];
      if(state.tracking[iso]) { delete state.tracking[iso].dailyNote; if(!Object.keys(state.tracking[iso]).length) delete state.tracking[iso]; }
    }
    const ok=save();
    return ok;
  }

  function startPeriod(iso) {
    const exists = state.periods.find((p) => p.start === iso);
    if (exists) return exists;
    // if the previous period is still open and touching, extend instead of duplicating
    const prev = state.periods.filter((p) => p.start < iso).sort((a, b) => a.start.localeCompare(b.start)).pop();
    if (prev && !prev.end && C.diffDays(prev.start, iso) <= 1) return prev;
    const rec = { id: uid(), start: iso, end: null };
    state.periods.push(rec);
    state.periods.sort((a, b) => a.start.localeCompare(b.start));
    save();
    return rec;
  }

  function endPeriod(iso) {
    const open = state.periods.filter((p) => p.start <= iso).sort((a, b) => a.start.localeCompare(b.start)).pop();
    if (!open) return null;
    if (C.diffDays(open.start, iso) > 14) return null;
    open.end = iso;
    save();
    return open;
  }

  function subtractPeriodDates(isos) {
    if(!isos || !isos.length) return false;
    const set = new Set(isos);
    const rebuilt=[];
    let changed=false;
    state.periods.forEach(p=>{
      const s=p.start, e=p.end||p.start;
      let cur=s;
      let runStart=null;
      while(cur && cur <= e){
        if(!set.has(cur)){
          if(runStart===null) runStart=cur;
        } else {
          if(runStart!==null){
            rebuilt.push({ id: runStart===s ? p.id : uid(), start: runStart, end: C.addDays(cur,-1) });
            runStart=null;
            changed=true;
          } else {
            changed=true;
          }
        }
        if(cur===e) break;
        cur=C.addDays(cur,1);
        if(!cur) break;
      }
      if(runStart!==null){
        rebuilt.push({ id: runStart===s ? p.id : uid(), start: runStart, end: e });
      } else {
        // if whole range removed, changed already
        if(set.has(s) || set.has(e)) changed=true;
      }
    });
    if(!changed && rebuilt.length===state.periods.length) return false;
    // merge adjacent
    rebuilt.sort((a,b)=>a.start.localeCompare(b.start));
    const merged=[];
    rebuilt.forEach(p=>{
      const last=merged[merged.length-1];
      if(last && C.addDays(last.end,1)===p.start){
        last.end=p.end;
      } else merged.push({ ...p });
    });
    state.periods=merged;
    const ok=save();
    return ok;
  }

  function removePeriodFor(iso) {
    return subtractPeriodDates([iso]);
  }

  function addPeriodDates(isos) {
    if(!isos || !isos.length) return false;
    const existingSet=new Set();
    state.periods.forEach(p=>{
      let cur=p.start, end=p.end||p.start;
      while(cur && cur <= end){
        existingSet.add(cur);
        if(cur===end) break;
        cur=C.addDays(cur,1);
      }
    });
    const toAdd=[...new Set(isos)].filter(iso=>!existingSet.has(iso));
    if(!toAdd.length) return false;
    toAdd.forEach(iso=> state.periods.push({ id: uid(), start: iso, end: iso }));
    state.periods.sort((a,b)=>a.start.localeCompare(b.start));
    const merged=[];
    state.periods.forEach(p=>{
      const last=merged[merged.length-1];
      if(last && C.addDays(last.end,1)===p.start){
        last.end=p.end;
      } else merged.push({ ...p });
    });
    state.periods=merged;
    const ok=save();
    return ok;
  }

  function periodAt(iso, avgPeriod) {
    const len = avgPeriod || 5;
    return state.periods.find((p) => {
      const end = p.end || C.addDays(p.start, len - 1);
      return iso >= p.start && iso <= end;
    }) || null;
  }

  /* ---------------- clue-complete tracking ---------------- */
  function setTracking(iso, categoryId, optionKey) {
    const cat = global.FlowraCategories && global.FlowraCategories.byId(categoryId);
    const single = cat && (cat.single || cat.kind === 'number' || categoryId === 'period_flow' || categoryId === 'spotting');
    // period_flow is canonical single-select: enforce
    if (categoryId === 'period_flow') {
      const day = state.tracking[iso] || (state.tracking[iso] = {});
      // toggle off if same
      if (day[categoryId] && day[categoryId][0] === optionKey) {
        delete day[categoryId];
        delete state.flow[iso];
      } else {
        day[categoryId] = [optionKey];
        state.flow[iso] = optionKey;
      }
      if (!Object.keys(day).length) delete state.tracking[iso];
      const ok = save();
      return { value: state.flow[iso] || null, ok };
    }
    const day = state.tracking[iso] || (state.tracking[iso] = {});
    const arr = day[categoryId] || (day[categoryId] = []);
    if (single) {
      if (arr[0] === optionKey) { delete day[categoryId]; }
      else { day[categoryId] = [optionKey]; }
    } else {
      const idx = arr.indexOf(optionKey);
      if (idx >= 0) arr.splice(idx,1); else arr.push(optionKey);
      if (!arr.length) delete day[categoryId];
    }
    if (!Object.keys(day).length) delete state.tracking[iso];
    // keep legacy mirrors for non-period_flow? keep flow sync already done
    const ok = save();
    return { value: day[categoryId] || [], ok };
  }
  function setTrackingNumber(iso, categoryId, value) {
    const day = state.tracking[iso] || (state.tracking[iso] = {});
    if (value == null || value === '') delete day[categoryId]; else day[categoryId] = Number(value);
    if (!Object.keys(day).length) delete state.tracking[iso];
    if (categoryId === 'bbt' && value != null) state.bbt[iso] = Number(value);
    if (categoryId === 'bbt' && value == null) delete state.bbt[iso];
    // canonical sync for overlapping fields: weight, sleep_hours
    if (categoryId === 'weight_log' && value != null) { state.weights[iso] = Number(value); state.profile.weightKg = Number(value); }
    if (categoryId === 'weight_log' && value == null) delete state.weights[iso];
    if (categoryId === 'sleep_hours' && value != null) {
      const w = state.wellness[iso] || (state.wellness[iso] = {});
      w.sleep = Number(value);
      if (!Object.keys(w).length) delete state.wellness[iso];
    }
    if (categoryId === 'sleep_hours' && value == null && state.wellness[iso]) { delete state.wellness[iso].sleep; if(!Object.keys(state.wellness[iso]).length) delete state.wellness[iso]; }
    save();
  }
  function setDailyNote(iso, text) {
    // Unified with setNote: both write 500-char dailyNote and notes[iso]; single source
    const clean=(text||'').trim().slice(0,500);
    const day = state.tracking[iso] || (state.tracking[iso] = {});
    if (clean) { day.dailyNote = clean; state.notes[iso]=clean; }
    else { delete day.dailyNote; delete state.notes[iso]; if(!Object.keys(day).length) delete state.tracking[iso]; }
    const ok=save();
    return ok;
  }
  function addCustomTag(tag) {
    const clean=String(tag||'').trim().slice(0,24);
    if(!clean) return false;
    if(state.customTags.includes(clean)) return false;
    state.customTags.push(clean);
    save(); return true;
  }
  function toggleCustomTag(iso, tag) {
    const day = state.tracking[iso] || (state.tracking[iso] = {});
    const arr = day.customTags || (day.customTags = []);
    const i=arr.indexOf(tag);
    if(i>=0) arr.splice(i,1); else arr.push(tag);
    if(!arr.length) delete day.customTags;
    if(!Object.keys(day).length) delete state.tracking[iso];
    save();
  }
  function setBirthControl(method, details) {
    state.birthControl = { method, details: details||{} };
    save();
  }
  function visibleCategories() {
    const all = global.FlowraCategories ? global.FlowraCategories.CATEGORIES : [];
    const enabled = state.profile.enabledCategories;
    if(!enabled) return all;
    return all.filter(c=> enabled.includes(c.id));
  }
  function setEnabledCategories(ids) {
    state.profile.enabledCategories = ids && ids.length ? [...ids] : null;
    save();
  }
  function pushModeEpisode(newMode) {
    const now = C.ymd(new Date());
    const eps = state.profile.modeEpisodes || (state.profile.modeEpisodes = []);
    const last = eps[eps.length-1];
    if (last && !last.to) last.to = now;
    if (last && last.mode === newMode) return;
    eps.push({ mode: newMode, from: now, to: null });
    save();
  }
  function toggleCycleHide(cycleId) {
    const arr = state.profile.hiddenCycles || (state.profile.hiddenCycles=[]);
    const i = arr.indexOf(cycleId);
    if(i>=0) arr.splice(i,1); else arr.push(cycleId);
    save();
  }

  /* ---------------- export ---------------- */
  function exportData() {
    return {
      app: 'Flowra',
      version: 3,
      exportedAt: new Date().toISOString(),
      profile: state.profile,
      periods: state.periods,
      moods: state.moods,
      flow: state.flow,
      symptoms: state.symptoms,
      notes: state.notes,
      wellness: state.wellness,
      weights: state.weights,
      meals: state.meals,
      tracking: state.tracking,
      customTags: state.customTags,
      bbt: state.bbt,
      birthControl: state.birthControl,
      reminders: state.reminders,
      connect: state.connect,
      wearables: state.wearables,
      contentBookmarks: state.contentBookmarks,
      meta: state.meta
    };
  }

  function isNativeShell() {
    const cap = global.Capacitor;
    if (!cap) return false;
    try {
      if (typeof cap.isNativePlatform === 'function') return !!cap.isNativePlatform();
      if (typeof cap.getPlatform === 'function') return cap.getPlatform() !== 'web';
    } catch (e) { /* ignore */ }
    return false;
  }

  /* Copying beats a silent failure: an Android WebView has no download handler,
     so an <a download> tap does nothing at all on the phone. */
  function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).then(() => true).catch(() => legacyCopy(text));
      }
    } catch (e) { /* fall through */ }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand && document.execCommand('copy');
      ta.remove();
      return !!ok;
    } catch (e) {
      return false;
    }
  }

  /* Returns 'download' | 'clipboard' | false so the caller can say what happened. */
  function exportFile() {
    const json = JSON.stringify(exportData(), null, 2);
    if (isNativeShell()) {
      copyText(json).then((ok) => {
        if (global.FlowraUI && global.FlowraUI.toast) {
          global.FlowraUI.toast(ok
            ? 'Export copied — paste it into notes, mail or a file'
            : 'Export could not be copied on this device');
        }
      });
      return 'clipboard';
    }
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `flowra-export-${C.ymd(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return 'download';
  }

  function previewImport(json) {
    if (!json || typeof json !== 'object') throw new Error('Invalid file');
    if (!Array.isArray(json.periods)) throw new Error('No period records found');
    const incoming = json;
    const current = state;
    const counts = {
      periods: (incoming.periods||[]).length,
      moods: Object.keys(incoming.moods||{}).length,
      flow: Object.keys(incoming.flow||{}).length,
      symptoms: Object.keys(incoming.symptoms||{}).length,
      notes: Object.keys(incoming.notes||{}).length,
      wellness: Object.keys(incoming.wellness||{}).length,
      weights: Object.keys(incoming.weights||{}).length,
      meals: Object.keys(incoming.meals||{}).length,
      tracking: Object.keys(incoming.tracking||{}).length,
      bbt: Object.keys(incoming.bbt||{}).length
    };
    const currentCounts = {
      periods: (current.periods||[]).length,
      tracking: Object.keys(current.tracking||{}).length
    };
    const conflicts = [];
    // detect overlapping period ids
    const curIds=new Set((current.periods||[]).map(p=>p.id));
    (incoming.periods||[]).forEach(p=>{ if(curIds.has(p.id)) conflicts.push('period id '+p.id); });
    return { counts, currentCounts, conflicts, version: incoming.version||2 };
  }

  function importData(json, opts) {
    const mode = (opts && opts.mode) || 'replace'; // 'merge' or 'replace'
    if (!json || typeof json !== 'object') throw new Error('Invalid file');
    if (!Array.isArray(json.periods)) throw new Error('No period records found');
    // Validate required fields types
    const validate = previewImport(json);
    // Snapshot current for rollback
    const snapshot = JSON.parse(JSON.stringify(state));
    let next;
    if (mode === 'merge') {
      // merge: union for tracking etc, periods dedup by start
      next = merge(defaults(), {
        profile: json.profile || snapshot.profile,
        periods: [...snapshot.periods, ...(json.periods||[])].reduce((acc,p)=>{
          if(!acc.find(x=>x.start===p.start)) acc.push(p);
          return acc;
        }, []),
        moods: { ...snapshot.moods, ...(json.moods||{}) },
        flow: { ...snapshot.flow, ...(json.flow||{}) },
        symptoms: { ...snapshot.symptoms, ...(json.symptoms||{}) },
        notes: { ...snapshot.notes, ...(json.notes||{}) },
        wellness: { ...snapshot.wellness, ...(json.wellness||{}) },
        weights: { ...snapshot.weights, ...(json.weights||{}) },
        meals: { ...snapshot.meals, ...(json.meals||{}) },
        tracking: { ...snapshot.tracking, ...(json.tracking||{}) },
        customTags: [...new Set([...(snapshot.customTags||[]), ...(json.customTags||[])])],
        bbt: { ...snapshot.bbt, ...(json.bbt||{}) },
        birthControl: json.birthControl || snapshot.birthControl,
        reminders: json.reminders || snapshot.reminders,
        connect: json.connect || snapshot.connect,
        wearables: json.wearables || snapshot.wearables,
        contentBookmarks: json.contentBookmarks || snapshot.contentBookmarks,
        meta: { ...snapshot.meta, ...json.meta }
      });
    } else {
      next = merge(defaults(), {
        profile: json.profile || snapshot.profile,
        periods: json.periods,
        moods: json.moods,
        flow: json.flow,
        symptoms: json.symptoms,
        notes: json.notes,
        wellness: json.wellness,
        weights: json.weights,
        meals: json.meals,
        tracking: json.tracking,
        customTags: json.customTags,
        bbt: json.bbt,
        birthControl: json.birthControl,
        reminders: json.reminders,
        connect: json.connect,
        wearables: json.wearables,
        contentBookmarks: json.contentBookmarks,
        meta: { ...snapshot.meta, ...json.meta }
      });
    }
    // Try to write atomically
    const prev = state;
    state = next;
    const ok = save();
    if (!ok) {
      state = prev; // rollback to snapshot in memory
      throw new Error('Storage write failed — restore not applied, draft preserved');
    }
    return { state, preview: validate };
  }

  /* ---------------- local account ---------------- */
  async function hashPassword(email, password) {
    const text = `flowra::${email.toLowerCase()}::${password}`;
    if (global.crypto && global.crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    // very small fallback for non-secure contexts (file://)
    let h = 0;
    for (let i = 0; i < text.length; i++) { h = (h * 31 + text.charCodeAt(i)) | 0; }
    return 'fb' + (h >>> 0).toString(16);
  }

  async function createAccount(name, email, password) {
    const hash = await hashPassword(email, password);
    state.account = { email: email.toLowerCase(), hash, createdAt: new Date().toISOString() };
    if (name) state.profile.name = name.trim().slice(0, 24) || state.profile.name;
    save();
    return state.account;
  }

  async function verifyAccount(email, password) {
    if (!state.account) return false;
    if (state.account.email !== email.toLowerCase()) return false;
    const hash = await hashPassword(email, password);
    return hash === state.account.hash;
  }

  /* ---------------- demo data (explicitly user-triggered) ---------------- */
  function seedExample(endingDaysAgo) {
    const today = C.ymd(new Date());
    const offset = Number.isFinite(endingDaysAgo) ? endingDaysAgo : 23;
    // periods such that the current cycle day lands on `offset`
    const lengths = [29, 27, 28, 26];
    let cursor = C.addDays(today, -offset);
    const periods = [];
    for (let i = lengths.length - 1; i >= 0; i--) {
      const start = cursor;
      periods.push({ id: uid(), start, end: C.addDays(start, 4) });
      cursor = C.addDays(start, -lengths[i]);
    }
    state.periods = periods.sort((a, b) => a.start.localeCompare(b.start));
    // a few moods / symptoms for believable insights
    const moods = {};
    for (let i = 0; i < 18; i++) {
      const iso = C.addDays(today, -i);
      moods[iso] = [4, 3, 5, 3, 2, 4, 4][i % 7];
    }
    state.moods = { ...state.moods, ...moods };
    const syms = ['cramps', 'bloating', 'headache', 'fatigue', 'acne'];
    state.symptoms = {
      [C.addDays(today, -offset)]: ['cramps', 'fatigue'],
      [C.addDays(today, -offset + 1)]: ['cramps', 'headache'],
      [C.addDays(today, -offset - 1)]: ['bloating'],
      [C.addDays(today, -12)]: ['acne'],
      [C.addDays(today, -14)]: ['fatigue']
    };
    state.flow = { [C.addDays(today, -offset)]: 'heavy', [C.addDays(today, -offset + 1)]: 'medium' };
    state.meta.seed = true;
    save();
    return state;
  }

  /* ---------------- body records ---------------- */
  function setWeight(iso, kg) {
    const v = Math.round(Number(kg) * 10) / 10;
    if (!(v > 25 && v < 300)) return false;
    state.weights[iso] = v;
    state.profile.weightKg = v;
    const day = state.tracking[iso] || (state.tracking[iso]={});
    day.weight_log = v;
    const ok=save();
    if (ok===false) return false;
    return true;
  }

  function weightList() {
    return Object.keys(state.weights)
      .sort()
      .map((iso) => ({ iso, kg: state.weights[iso] }));
  }

  function latestWeight() {
    const list = weightList();
    return list.length ? list[list.length - 1] : null;
  }

  function addMeal(iso, entry) {
    const list = state.meals[iso] || (state.meals[iso] = []);
    list.push(entry);
    if (list.length > 20) list.splice(0, list.length - 20);
    save();
    return entry;
  }

  function removeMeal(iso, id) {
    const list = state.meals[iso];
    if (!list) return false;
    const before = list.length;
    state.meals[iso] = list.filter((m) => m.id !== id);
    if (!state.meals[iso].length) delete state.meals[iso];
    if (state.meals[iso] && state.meals[iso].length === before) return false;
    save();
    return true;
  }

  global.FlowraStore = {
    KEY, LEGACY_KEY,
    load, save, get, update, reset,
    applyTheme,
    setMood, setWeight, weightList, latestWeight, addMeal, removeMeal, setFlow, toggleSymptom, setNote,
    setTracking, setTrackingNumber, setDailyNote, addCustomTag, toggleCustomTag, setBirthControl, visibleCategories, setEnabledCategories, toggleCycleHide, pushModeEpisode,
    subtractPeriodDates, addPeriodDates, previewImport,
    startPeriod, endPeriod, removePeriodFor, periodAt,
    exportData, exportFile, importData, copyText, isNativeShell,
    createAccount, verifyAccount,
    seedExample, uid
  };
  if (typeof module === 'object' && module.exports) module.exports = global.FlowraStore;
})(typeof window !== 'undefined' ? window : globalThis);
