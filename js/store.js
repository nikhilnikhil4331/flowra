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
    version: 2,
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
      targetKg: null
    },
    account: null,                 // { email, hash, createdAt } — on-device only
    periods: [],
    moods: {},
    flow: {},
    symptoms: {},
    notes: {},
    wellness: {},                  // { 'YYYY-MM-DD': { water, sleep, energy } }
    weights: {},                   // { 'YYYY-MM-DD': kg }
    meals: {},                     // { 'YYYY-MM-DD': [ { id, dish, qty, photo, at } ] }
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
    out.meals = data.meals || {};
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
    fn(state);
    save();
    return state;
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
    save();
  }

  function setFlow(iso, value) {
    if (value == null) delete state.flow[iso];
    else state.flow[iso] = value;
    save();
  }

  function toggleSymptom(iso, symptom) {
    const list = state.symptoms[iso] || [];
    const next = list.includes(symptom) ? list.filter((s) => s !== symptom) : [...list, symptom];
    if (next.length) state.symptoms[iso] = next;
    else delete state.symptoms[iso];
    save();
  }

  function setNote(iso, text) {
    const clean = (text || '').trim();
    if (clean) state.notes[iso] = clean.slice(0, 500);
    else delete state.notes[iso];
    save();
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

  function removePeriodFor(iso) {
    const before = state.periods.length;
    state.periods = state.periods.filter((p) => {
      const end = p.end || p.start;
      return !(iso >= p.start && iso <= end);
    });
    if (state.periods.length !== before) save();
    return before !== state.periods.length;
  }

  function periodAt(iso, avgPeriod) {
    const len = avgPeriod || 5;
    return state.periods.find((p) => {
      const end = p.end || C.addDays(p.start, len - 1);
      return iso >= p.start && iso <= end;
    }) || null;
  }

  /* ---------------- export ---------------- */
  function exportData() {
    return {
      app: 'Flowra',
      version: 2,
      exportedAt: new Date().toISOString(),
      profile: state.profile,
      periods: state.periods,
      moods: state.moods,
      flow: state.flow,
      symptoms: state.symptoms,
      notes: state.notes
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

  function importData(json) {
    if (!json || typeof json !== 'object') throw new Error('Invalid file');
    if (!Array.isArray(json.periods)) throw new Error('No period records found');
    state = merge(defaults(), {
      profile: json.profile,
      periods: json.periods,
      moods: json.moods,
      flow: json.flow,
      symptoms: json.symptoms,
      notes: json.notes,
      meta: { ...state.meta }
    });
    save();
    return state;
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
    state.profile.weightKg = v;              // "current" is simply the newest log
    if (save() === false) return false;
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
    startPeriod, endPeriod, removePeriodFor, periodAt,
    exportData, exportFile, importData, copyText, isNativeShell,
    createAccount, verifyAccount,
    seedExample, uid
  };
})(typeof window !== 'undefined' ? window : globalThis);
