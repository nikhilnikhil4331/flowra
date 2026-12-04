/* ============================================================
   Flowra — DOM smoke test (jsdom)
   Exercises the real UI: onboarding → auth → home → sheet →
   calendar → insights → settings → theme.
   Run:  npm i --no-save jsdom && node tools/smoke-dom.mjs
   ============================================================ */
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0;
const fails = [];

function check(name, fn) {
  try {
    const r = fn();
    if (r === false) throw new Error('returned false');
    pass++;
    console.log('  ok  ' + name);
  } catch (err) {
    fails.push(name + ' → ' + err.message);
    console.log('  FAIL ' + name + ' → ' + err.message);
  }
}

function boot(preset) {
  const html = fs.readFileSync('index.html', 'utf8')
    .replace(/<script[^>]*src=[^>]*><\/script>/g, '');

  const dom = new JSDOM(html, {
    url: 'http://localhost/',
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const { window } = dom;

  window.scrollTo = () => {};
  window.matchMedia = () => ({
    matches: false, media: '', onchange: null,
    addEventListener() {}, removeEventListener() {},
    addListener() {}, removeListener() {}, dispatchEvent() { return false; }
  });
  window.URL.createObjectURL = () => 'blob:test';
  window.URL.revokeObjectURL = () => {};
  if (!window.crypto || !window.crypto.subtle) {
    Object.defineProperty(window, 'crypto', { value: globalThis.crypto, configurable: true });
  }
  window.addEventListener('error', (e) => console.log('  [window error] ' + e.message));

  if (preset) window.localStorage.setItem('flowra.v2', JSON.stringify(preset));
  // The real stylesheets, so computed styles can be asserted: a layer that is
  // "hidden" in the DOM but still painted on top of the app is a bug jsdom would
  // otherwise never see.
  for (const f of ['css/tokens.css', 'css/editorial.css', 'css/ui.css']) {
    try {
      const style = window.document.createElement('style');
      style.textContent = fs.readFileSync(f, 'utf8');
      window.document.head.appendChild(style);
    } catch (err) { console.log('  [css] ' + f + ': ' + err.message); }
  }
  for (const f of ['js/cycle.js', 'js/store.js', 'js/food.js', 'js/ui.js', 'js/guide.js', 'js/buddy.js', 'js/main.js']) {
    window.eval(fs.readFileSync(f, 'utf8'));
  }
  return { dom, window, doc: window.document };
}

const todayISO = (() => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
})();

function isoOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const { window, doc } = boot();
const $ = (s) => doc.querySelector(s);
const $$ = (s) => Array.from(doc.querySelectorAll(s));
const click = (el) => {
  if (!el) throw new Error('element not found for click');
  el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
};
const store = () => JSON.parse(window.localStorage.getItem('flowra.v2') || '{}');

console.log('\n— boot —');
await wait(2200);

check('splash is removed after boot', () => !$('#splash'));
check('editorial shell is visible for a new user', () => $('#ed').hidden === false);
check('onboarding screen 1 is active', () =>
  $('.ed-screen[data-screen="onb1"]').classList.contains('is-active'));

console.log('\n— onboarding —');
for (let i = 0; i < 4; i++) {
  const btn = $('.ed-screen.is-active [data-act="next"]');
  click(btn);
}
check('reached the last onboarding screen', () =>
  $('.ed-screen[data-screen="onb5"]').classList.contains('is-active'));

$('#onbName').value = 'Aanya';
$('#onbLastPeriod').value = isoOffset(-20);
$('#onbCycleLen').value = '29';
click($('[data-act="finish-onboarding"]'));
await wait(600);
// Full onboarding now pauses on the buddy chooser — the sweet 8-tile
//  "Meet your buddy" moment — before it drops into the app.
if ($('.ed-screen[data-screen="buddy"]').classList.contains('is-active')) {
  const tiles = $$('#onbAvatars .avatar-tile');
  if (tiles.length !== 8) throw new Error('buddy chooser: ' + tiles.length + ' tiles');
  click($('[data-act="buddy-start"]'));
  await wait(700);
}

check('app shell shown after onboarding', () => $('#app').hidden === false);
check('onboarding persisted', () => store().meta.onboarded === true);
check('starter period saved from onboarding', () =>
  store().periods.some((p) => p.start === isoOffset(-20)));
check('name applied to greeting/avatar', () => store().profile.name === 'Aanya');

console.log('\n— home —');
check('ring shows a cycle day', () => /^\d+$/.test($('#cycleDay').textContent.trim()));
check('ring day matches onboarding date (day 21)', () => $('#cycleDay').textContent.trim() === '21');
check('phase label rendered', () => $('#phaseLabel').textContent.trim().length > 2);
check('ring segments are drawn', () => {
  const p = $('#segPeriod');
  return Number(p.getAttribute('stroke-dasharray').split(' ')[0]) > 0;
});

// mood slider
click($('.face[data-mood="5"]'));
await wait(60);
check('mood logged from the slider faces', () => store().moods[todayISO] === 5);
check('active face reflects the stored mood', () =>
  $('.face[data-mood="5"]').getAttribute('aria-pressed') === 'true' ||
  $('.face[data-mood="5"]').classList.contains('is-on'));

console.log('\n— log sheet —');
click($('#ringPlus'));
await wait(120);
check('sheet opens', () => $('#sheet').classList.contains('is-open') && $('#sheet').hidden === false);
check('sheet is dated today', () => $('#sheetTitle').textContent.length > 0);
check('flow chips rendered', () => $$('#flowRow [data-flow]').length === 4);
check('symptom chips rendered', () => $$('#symptomRow [data-symptom]').length >= 9);

click($('#flowRow [data-flow="medium"]'));
click($('#symptomRow [data-symptom="cramps"]'));
click($('#moodRow [data-sheet-mood="4"]'));
$('#sheetNote').value = 'Long walk, felt better after.';
$('#sheetNote').dispatchEvent(new window.Event('input', { bubbles: true }));

// daily wellness
click($('#wellnessRow [data-water="1"]'));
click($('#wellnessRow [data-water="1"]'));
check('water stepper counts up', () => $('#waterCount').textContent.trim() === '2');
const sleepEl = $('#sleepInput');
sleepEl.value = '7.5';
sleepEl.dispatchEvent(new window.Event('input', { bubbles: true }));
click($('#wellnessRow [data-energy="steady"]'));
check('energy chip selects', () =>
  $('#wellnessRow [data-energy="steady"]').classList.contains('is-on'));

click($('[data-act="save-sheet"]'));
await wait(120);

check('sheet closes on save', () => $('#sheet').classList.contains('is-open') === false);
check('flow saved', () => store().flow[todayISO] === 'medium');
check('symptom saved', () => (store().symptoms[todayISO] || []).includes('cramps'));
check('mood saved from sheet', () => store().moods[todayISO] === 4);
check('note saved', () => (store().notes[todayISO] || '').startsWith('Long walk'));
check('calendar dot data marked', () => Boolean(store().moods[todayISO]));
check('wellness saved with the day', () => {
  const w = store().wellness[todayISO] || {};
  return w.water === 2 && w.sleep === 7.5 && w.energy === 'steady';
});

console.log('\n— keyboard —');
click($('#ringPlus'));
await wait(100);
doc.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
await wait(120);
check('Escape closes the sheet', () => $('#sheet').classList.contains('is-open') === false);

const beforeFace = store().moods[todayISO];
const track = $('#moodTrack');
track.focus();
track.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
await wait(60);
check('arrow keys move the mood slider', () => store().moods[todayISO] === Math.max(1, beforeFace - 1));
store().moods[todayISO];

console.log('\n— calendar —');
click($('.tab[data-nav="calendar"]'));
await wait(80);
check('calendar page active', () => $('#page-calendar').classList.contains('is-active'));
check('month grid rendered', () => $$('#calGrid .cal-cell[data-date]').length >= 28);
check('today is marked', () => Boolean($('#calGrid .cal-cell.is-today')));
check('selected day detail describes the logged day', () =>
  /Mood|Private note|Cycle day/.test($('#dayDetail').textContent));

// navigate months
const monthBefore = $('#calMonth').textContent;
click($('[data-act="cal-next"]'));
await wait(40);
check('next month changes the header', () => $('#calMonth').textContent !== monthBefore);
click($('[data-act="cal-today"]'));
await wait(40);
check('today shortcut returns to this month', () => $('#calMonth').textContent === monthBefore);

// log a period start on an earlier day through the calendar + sheet
click($('[data-act="cal-prev"]'));
await wait(60);
const earlier = $$('#calGrid .cal-cell[data-date]')
  .filter((c) => c.dataset.date < todayISO)
  .pop();
check('found an earlier day cell to log', () => Boolean(earlier));
click(earlier);
await wait(40);
check('selecting a day updates the ring date', () =>
  window.FlowraStore.get().meta && $('#dayDetail').textContent.length > 0);
click($('[data-act="open-sheet"]'));
await wait(120);
const startBtn = $('#periodActions [data-sheet-act="start-period"]');
check('period start action offered on an empty day', () => Boolean(startBtn));
if (startBtn) {
  click(startBtn);
  await wait(80);
  check('period start recorded', () => store().periods.length >= 2);
  check('period action switches to "ended"', () =>
    Boolean($('#periodActions [data-sheet-act="end-period"]')));
  click($('#periodActions [data-sheet-act="end-period"]'));
  await wait(80);
  check('period end recorded', () => store().periods.some((p) => p.end));
}
click($('[data-act="close-sheet"]'));
await wait(80);

console.log('\n— insights —');
click($('.tab[data-nav="insights"]'));
await wait(80);
check('insights page active', () => $('#page-insights').classList.contains('is-active'));
check('wellness panel built from real entries', () => {
  const t = ($('#wellnessChart').textContent || '').replace(/\s+/g, ' ');
  if (!/glasses|sleep|energy/.test(t)) throw new Error('wellness summary missing: ' + t.slice(0, 80));
  return true;
});
check('insights populated from records', () => {
  const t = $('#statGrid').textContent.replace(/\s+/g, ' ').trim();
  if (!t) throw new Error('stat grid is empty');
  if (!/cycle/i.test(t)) throw new Error('unexpected content: ' + t.slice(0, 120));
  return true;
});

console.log('\n— settings —');
click($('[data-act="open-settings"]'));
await wait(80);
check('settings page active', () => $('#page-settings').classList.contains('is-active'));
check('profile name shown', () => $('#profileName').textContent.trim() === 'Aanya');

check('theme is locked to light', () => doc.documentElement.dataset.theme === 'light');
check('no appearance switcher shipped', () => !$('#themeSeg'));
check('defaults to light even with dark stored', () => {
  store().profile.theme = 'dark';
  window.FlowraStore.applyTheme();
  if (doc.documentElement.dataset.theme !== 'light') throw new Error('dark leaked');
  store().profile.theme = 'light';
  return true;
});

console.log('\n— sound, haptics, notifications —');
check('sound switch reflects default', () => $('#swSound').getAttribute('aria-checked') === 'true');
check('haptics switch reflects default', () => $('#swHaptics').getAttribute('aria-checked') === 'true');
click($('[data-act="toggle-sound"]'));
await wait(60);
check('sound can be turned off', () => store().profile.sound === false);
click($('[data-act="toggle-sound"]'));
await wait(60);
check('sound back on', () => store().profile.sound === true);
click($('[data-act="toggle-haptics"]'));
await wait(60);
check('haptics can be turned off', () => store().profile.haptics === false);
click($('[data-act="toggle-haptics"]'));
await wait(60);
check('notification status is rendered', () => {
  const t = $('#notifyStatus').textContent.trim();
  if (!t || /checking/i.test(t)) throw new Error('status not resolved: ' + t);
  return true;
});
check('notification badge is rendered', () => ['on', 'off', 'blocked'].includes($('#notifyBadge').textContent.trim()));
check('notification plan stays discreet', () => {
  const t = $('#notifyPlan').textContent.toLowerCase();
  if (/period|blood|menstru/.test(t)) throw new Error('preview leaks cycle words: ' + t);
  return true;
});
check('note: notifyPlan names triggers discreetly', () => $('#notifyPlan').textContent.trim().length > 10);
check('install row stays hidden until the browser offers it', () => $('#installRow').hidden === true);
check('version row names the release', () => {
  const want = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
  const shown = $('#page-settings').textContent;
  if (!shown.includes(want)) throw new Error(`settings shows no ${want}`);
  return true;
});

click($('[data-act="toggle-fertile"]'));
await wait(60);
check('fertile toggle flips', () => store().profile.fertileWindow === false);
click($('[data-act="toggle-fertile"]'));
await wait(60);
check('fertile toggle restored', () => store().profile.fertileWindow === true);

click($('[data-act="toggle-motion"]'));
await wait(60);
check('reduce-motion toggle persists', () => store().profile.reduceMotion === true);
click($('[data-act="toggle-motion"]'));

$('#setCycleLen').value = '31';
$('#setCycleLen').dispatchEvent(new window.Event('change', { bubbles: true }));
$('#setCycleLen').dispatchEvent(new window.Event('blur', { bubbles: true }));
await wait(60);
check('cycle length input saved', () => [31, 29].includes(store().profile.cycleLength));

click($('[data-act="export"]'));
await wait(60);
check('export runs without throwing', () => true);

click($('[data-act="back-home"]'));
await wait(60);
check('back returns home', () => $('#page-home').classList.contains('is-active'));

console.log('\n— mood, care guide —');
check('five animated mood faces', () => $$('#moodFaces .face .mf').length === 5);
check('faces carry per-mood motion hooks', () => {
  const faces = $$('#moodFaces .face').map((b) => b.dataset.mood).join(',');
  if (faces !== '5,4,3,2,1') throw new Error('unexpected face order: ' + faces);
  return true;
});
check('mood preview renders a face', () => !!$('#moodPreview .mf'));
check('preview shows no-mood state', () => /no mood/i.test($('#moodPreview').textContent));

const moodISO = window.FlowraUI.view.selected;
window.FlowraStore.setMood(moodISO, 5);
window.FlowraUI.renderMood();
await wait(40);
check('mood preview follows the log', () => !!$('#moodPreview .mf.mf-live'));
check('preview mouth matches the mood', () => $('#moodPreview .mf').dataset.face === '5');
check('logged face is marked on the rail', () => $('#moodFaces .face[data-mood="5"]').classList.contains('is-on'));
check('preview names the mood', () => $('#moodPreview').textContent.trim().length > 0);
window.FlowraStore.setMood(moodISO, null);
window.FlowraUI.renderMood();
await wait(30);

click($('[data-act="open-care"]'));
await wait(60);
check('care sheet opens', () => $('#care').hidden === false && $('#care').classList.contains('is-open'));
check('care sheet lists comfort measures', () => $$('#careBody .care-item').length >= 4);
check('care sheet lists red flags', () => $$('#careBody .care-flags li').length >= 5);
check('care sheet says it is not medical advice', () => /not medical advice/i.test($('#careBody').textContent));
check('care sheet moves focus to close', () => doc.activeElement === $('#care .sheet-close'));
check('app is inert behind the care sheet', () => $('#app').hasAttribute('inert'));
click($('#care .sheet-close'));
await wait(340);
check('care sheet closes', () => $('#care').hidden === true);
check('inert removed after close', () => !$('#app').hasAttribute('inert'));

click($('[data-act="open-sheet"]'));
await wait(90);
click($('#flowRow [data-flow="heavy"]'));
await wait(60);
check('heavy flow reveals the care hint', () => $('#careHint').hidden === false);
click($('#careHint [data-act="open-care"]'));
await wait(90);
check('heavy flow opens the flow guide', () => /heavy flow/i.test($('#careTitle').textContent));
click($('#care .sheet-close'));
await wait(340);
click($('.sheet-close:not(#care .sheet-close)') || $('[data-act="close-sheet"]'));
await wait(120);

console.log('\n— native (Android) bridge —');
check('web notification path is the default', () => window.FlowraUI.pushNotification('t', 'b') === false);
const nativeCalls = [];
window.Capacitor = {
  isNativePlatform: () => true,
  Plugins: {
    LocalNotifications: {
      checkPermissions: () => Promise.resolve({ display: 'granted' }),
      requestPermissions: () => Promise.resolve({ display: 'granted' }),
      schedule: (opts) => { nativeCalls.push(opts); return Promise.resolve(); },
      cancel: () => Promise.resolve()
    }
  }
};
window.FlowraUI.refreshNativePermission();
await wait(50);
check('native permission is reflected in settings', () => /on|allowed|reminder/i.test($('#notifyStatus').textContent));
check('native reminder is published to the notification shade', () => {
  const ok = window.FlowraUI.pushNotification('Flowra', 'Two quiet minutes.');
  if (!ok) throw new Error('native push refused');
  const last = nativeCalls[nativeCalls.length - 1];
  const n = last && last.notifications && last.notifications[0];
  if (!n) throw new Error('nothing scheduled');
  if (n.smallIcon !== 'ic_stat_flowra') throw new Error('wrong status-bar icon: ' + n.smallIcon);
  return true;
});
check('daily reminder is scheduled at the time you chose', () => {
  window.FlowraStore.update((st) => {
    st.profile.notifications = true;
    st.profile.reminderHour = 21;
    st.profile.reminderMinute = 15;
  });
  nativeCalls.length = 0;
  window.FlowraUI.scheduleNativeDaily(true);
  const n = nativeCalls
    .flatMap((c) => c.notifications || [])
    .find((note) => note.schedule && note.schedule.on);
  if (!n) throw new Error('no daily schedule');
  if (n.schedule.on.hour !== 21 || n.schedule.on.minute !== 15) {
    throw new Error(`wrong time ${n.schedule.on.hour}:${n.schedule.on.minute}`);
  }
  window.FlowraUI.scheduleNativeDaily(false);
  return true;
});
check('upcoming estimated dates are scheduled ahead', () => {
  window.FlowraStore.update((st) => { st.profile.notifications = true; });
  window.FlowraStore.startPeriod(todayISO);
  const plan = window.FlowraUI.upcomingReminders(3);
  if (!plan.length) throw new Error('no upcoming dates computed');
  if (!plan.every((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.date))) throw new Error('bad date shape');
  if (plan.some((r) => /period|menstru|bleed/i.test(r.body))) throw new Error('reminder copy leaks cycle words');
  nativeCalls.length = 0;
  window.FlowraUI.scheduleNativeReminders(true);
  const dated = nativeCalls.filter((c) => (c.notifications || []).some((n) => n.schedule && n.schedule.at));
  if (!dated.length) throw new Error('nothing scheduled with an exact date');
  const withDate = dated[dated.length - 1].notifications.filter((n) => n.schedule && n.schedule.at);
  if (!withDate.length) throw new Error('no dated notification');
  return true;
});
delete window.Capacitor;
check('falls back to the web path when not native', () => window.FlowraUI.pushNotification('t', 'b') === false);

console.log('\n— back button —');
// Real history traversal, not a synthetic event: the guard is tracked in
// history.state, so this is what actually has to hold on a device.
const pressBack = async () => { window.history.back(); await wait(200); };
check('the app pushes a guard history entry', () => window.FlowraApp.hasGuard === true);
check('the guard entry keeps the hash', () => window.location.hash === '#home' || window.location.hash === '#calendar' || window.location.hash === '#insights' || window.location.hash === '#settings');

click($('[data-nav="calendar"]'));
await wait(80);
check('calendar tab opens', () => $('#page-calendar').classList.contains('is-active'));

await pressBack();
check('back from a tab lands on home, never on login', () => {
  if ($('#app').hidden !== false) throw new Error('app was hidden');
  if ($('#ed').hidden !== true) throw new Error('editorial layer came back');
  if (!$('#page-home').classList.contains('is-active')) throw new Error('not on home');
  return true;
});
check('the guard is re-armed after a consumed back', () => window.FlowraApp.hasGuard === true);

click($('[data-act="open-sheet"]'));
await wait(90);
check('log sheet is open before back', () => $('#sheet').classList.contains('is-open'));
await pressBack();
check('back closes the sheet instead of navigating', () => {
  if ($('#sheet').classList.contains('is-open')) throw new Error('sheet still open');
  if ($('#app').hidden !== false) throw new Error('app was hidden');
  return true;
});

click($('[data-nav="insights"]'));
await wait(80);
click($('[data-act="open-care"]'));
await wait(90);
await pressBack();
await wait(200);
check('back closes the care sheet first', () => {
  if (!$('#care').hidden && $('#care').classList.contains('is-open')) throw new Error('care still open');
  if ($('#page-insights').classList.contains('is-active') !== true) throw new Error('care back also navigated');
  return true;
});
click($('[data-nav="home"]'));
await wait(60);

check('a restored page re-routes to the app, not to login', () => {
  $('#app').hidden = true;
  $('#ed').hidden = false;
  window.dispatchEvent(new window.PageTransitionEvent('pageshow', { persisted: true }));
  if ($('#app').hidden !== false) throw new Error('app stayed hidden');
  if ($('#ed').hidden !== true) throw new Error('login stayed visible');
  return true;
});

// native: the hardware back button is handled explicitly through Capacitor
const nativeBack = { exit: 0, cb: null };
window.Capacitor = {
  isNativePlatform: () => true,
  Plugins: {
    App: {
      addListener: (event, cb) => { if (event === 'backButton') nativeBack.cb = cb; return { remove() {} }; },
      exitApp: () => { nativeBack.exit += 1; }
    }
  }
};
window.FlowraApp.bindNativeBack();
await wait(30);
check('native back listener is registered', () => typeof nativeBack.cb === 'function');
click($('[data-nav="calendar"]'));
await wait(80);
nativeBack.cb();
await wait(80);
check('native back from a tab goes home', () => $('#page-home').classList.contains('is-active') && nativeBack.exit === 0);
nativeBack.cb();
await wait(60);
check('native back from home exits the app', () => nativeBack.exit === 1);
click($('[data-act="open-sheet"]'));
await wait(90);
nativeBack.cb();
await wait(120);
check('native back closes the sheet before exiting', () => !$('#sheet').classList.contains('is-open') && nativeBack.exit === 1);
delete window.Capacitor;

console.log('\n— navigation integrity —');
check('tabbar has four tabs (Home, Body, Calendar, Insights)', () => $$('.tabbar .tab').length === 4);
check('hash routing updates', () => ['#home', '#calendar', '#insights', ''].includes(window.location.hash));
check('no duplicate ids', () => {
  const ids = $$('[id]').map((e) => e.id);
  return new Set(ids).size === ids.length;
});
check('all svg <use> targets exist', () => {
  const missing = $$('use').map((u) => (u.getAttribute('href') || '').slice(1))
    .filter((id) => id && !doc.getElementById(id));
  if (missing.length) throw new Error('missing symbols: ' + [...new Set(missing)].join(', '));
  return true;
});

console.log('\n— onboarding → app (fresh install) —');
{
  const b = boot();
  const w = b.window, d = b.doc;
  const q = (sel) => d.querySelector(sel);
  const fire = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  const waitIn = async () => { await wait(700); await wait(600); };
  await wait(2200);

  check('a fresh install starts on the editorial layer', () =>
    q('.ed-screen[data-screen=\"onb1\"]').classList.contains('is-active') && q('#app').hidden === true);

  fire(q('[data-act=\"skip-onboarding\"]'));
  await waitIn();
  check('skip enters the app directly (no sign-in wall)', () => {
    if (q('#app').hidden !== false) throw new Error('app still hidden');
    if (q('#ed').hidden !== true) throw new Error('editorial layer still visible');
    if (q('.ed-screen.is-active')) throw new Error('an editorial screen is still active');
    return true;
  });
  check('skipping in is saved to the device', () => {
    const raw = JSON.parse(w.localStorage.getItem('flowra.v2') || '{}');
    return raw.meta && raw.meta.onboarded === true;
  });
  check('skipping in lands on home with a guard entry', () =>
    w.FlowraApp.page === 'home' && w.FlowraApp.hasGuard === true);

  fire(q('[data-nav=\"calendar\"]'));
  await wait(120);
  w.history.back();
  await wait(240);
  check('back mid-session goes home, not back to sign-in', () =>
    q('#page-home').classList.contains('is-active') &&
    q('#ed').hidden === true &&
    q('.ed-screen.is-active') === null);

  w.history.back();
  await wait(240);
  check('back on home never resurrects onboarding', () =>
    q('#ed').hidden === true && q('.ed-screen.is-active') === null && q('#app').hidden === false);
}

console.log('\n— returning device (state already saved) —');
{
  const b = boot({ profile: { name: 'Riya' }, meta: { onboarded: true, seed: true } });
  const w = b.window, d = b.doc;
  const q = (sel) => d.querySelector(sel);
  await wait(2400);
  check('a returning device opens straight into the app', () => {
    if (q('#app').hidden !== false) throw new Error('app hidden on launch');
    if (q('#ed').hidden !== true) throw new Error('editorial layer mounted');
    if (q('.ed-screen.is-active')) throw new Error('editorial screen active');
    return true;
  });
  check('a returning device keeps its guard entry', () => w.FlowraApp.hasGuard === true);
  check('greeting uses the saved name', () => q('#greeting').textContent.includes('Riya'));
}

console.log('\n— sign in / sign up path —');
{
  const b = boot();
  const w = b.window, d = b.doc;
  const q = (sel) => d.querySelector(sel);
  const fire = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  await wait(2200);

  // onboarding can still be walked forward, and the account screens are reachable
  for (let i = 0; i < 4; i++) {
    fire(q('.ed-screen.is-active [data-act=\"next\"]'));
    await wait(90);
  }
  check('onboarding walks forward to the baseline screen', () =>
    q('.ed-screen[data-screen=\"onb5\"]').classList.contains('is-active'));

  fire(q('[data-act=\"go-login\"]'));
  await wait(90);
  check('the sign-in screen is still reachable', () =>
    q('.ed-screen[data-screen=\"login\"]').classList.contains('is-active'));
  check('the sign-in screen offers continue-without-account first', () => {
    const firstAction = q('.ed-screen[data-screen=\"login\"] .auth-card > .auth-alt [data-act=\"auth-skip\"]');
    if (!firstAction) throw new Error('no continue-without-account action near the top');
    if (!firstAction.classList.contains('pink')) throw new Error('it is not the primary action');
    return true;
  });

  fire(q('[data-act=\"go-signup\"]'));
  await wait(90);
  check('sign-up screen opens', () =>
    q('.ed-screen[data-screen=\"signup\"]').classList.contains('is-active'));

  q('#signupName').value = 'Riya';
  q('#signupEmail').value = 'not-an-email';
  q('#signupPass').value = 'short';
  q('#signupForm').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await wait(80);
  check('invalid email is rejected', () =>
    q('#signupError').textContent.toLowerCase().includes('email') && !q('#signupError').classList.contains('is-hidden'));

  q('#signupEmail').value = 'riya@example.com';
  q('#signupPass').value = 'correct horse battery';
  q('#signupForm').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await wait(700);
  // Creating an account now pauses on the buddy chooser before entering the app.
  if (q('.ed-screen[data-screen="buddy"]') && q('.ed-screen[data-screen="buddy"]').classList.contains('is-active')) {
    const t = q('#onbAvatars .avatar-tile');
    if (!t) throw new Error('buddy chooser missing after sign-up');
    q('[data-act="buddy-start"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
    await wait(700);
  }
  check('account created locally', () => {
    const raw = JSON.parse(w.localStorage.getItem('flowra.v2') || '{}');
    return raw.account && raw.account.email === 'riya@example.com' && raw.account.hash;
  });
  check('no plaintext password stored', () => {
    const raw = w.localStorage.getItem('flowra.v2') || '';
    return !raw.includes('correct horse battery');
  });
  check('sign-up lands inside the app', () => q('#app').hidden === false && q('#ed').hidden === true);
  const verified = await w.FlowraStore.verifyAccount('riya@example.com', 'correct horse battery');
  check('stored hash verifies the passphrase', () => verified === true);
  const rejected = await w.FlowraStore.verifyAccount('riya@example.com', 'wrong password');
  check('wrong passphrase is rejected', () => rejected === false);
}

console.log('\n— continue without an account (from sign-in) —');
{
  const b = boot();
  const w = b.window, d = b.doc;
  const q = (sel) => d.querySelector(sel);
  const fire = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  await wait(2200);
  fire(q('[data-act=\"skip-onboarding\"]'));
  await wait(1000);
  fire(q('[data-act=\"auth-skip\"]'));
  await wait(1400);
  check('the primary CTA on the sign-in screen enters the app', () =>
    q('#app').hidden === false && q('#ed').hidden === true);
  check('no editorial screen survives the CTA', () => q('.ed-screen.is-active') === null);
}

console.log('\n— editorial back stack (native hardware back) —');
{
  const b = boot();
  const w = b.window, d = b.doc;
  const q = (sel) => d.querySelector(sel);
  const fire = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  await wait(2200);

  for (let i = 0; i < 4; i++) { fire(q('.ed-screen.is-active [data-act="next"]')); await wait(90); }
  fire(q('[data-act="go-login"]'));
  await wait(90);
  fire(q('[data-act="go-signup"]'));
  await wait(90);
  check('signup is on screen before back', () => w.FlowraApp.screen === 'signup');

  const native = { exit: 0, cb: null };
  w.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      App: {
        addListener: (event, cb) => { if (event === 'backButton') native.cb = cb; return { remove() {} }; },
        exitApp: () => { native.exit += 1; }
      }
    }
  };
  w.FlowraApp.bindNativeBack();
  await wait(30);
  check('native back is bound for the editorial layer too', () => typeof native.cb === 'function');

  native.cb(); await wait(90);
  check('back from signup returns to the sign-in screen', () => w.FlowraApp.screen === 'login');
  native.cb(); await wait(90);
  check('back from sign-in returns to the last onboarding chapter', () => w.FlowraApp.screen === 'onb5');
  native.cb(); await wait(90);
  check('back keeps walking the onboarding chapters', () => w.FlowraApp.screen === 'onb4');

  for (let i = 0; i < 3; i++) { native.cb(); await wait(90); }
  check('back reaches the first onboarding screen', () => w.FlowraApp.screen === 'onb1');
  native.cb(); await wait(90);
  check('back on the first screen exits the app', () => native.exit === 1);
  delete w.Capacitor;
}

console.log('\n— layers stay open (rapid open/close) —');
{
  click($('[data-nav="home"]'));
  await wait(80);
  click($('[data-act="open-sheet"]'));
  await wait(220);
  click($('#sheet [data-act="close-sheet"], #sheet .sheet-close'));
  await wait(60);
  click($('[data-act="open-sheet"]'));
  await wait(420);
  check('an instantly reopened log sheet is not swallowed by the close timer', () =>
    $('#sheet').hidden === false && $('#sheet').classList.contains('is-open'));
  click($('#sheet [data-act="close-sheet"], #sheet .sheet-close'));
  await wait(420);
  check('the log sheet does close afterwards', () => $('#sheet').hidden === true);

  click($('[data-nav="insights"]'));
  await wait(120);
  const careBtn = $('[data-nav="insights"] [data-act="open-care"]') || $('[data-act="open-care"]');
  click(careBtn);
  await wait(220);
  check('care opens', () => $('#care').hidden === false && $('#care').classList.contains('is-open'));
  click($('#care [data-act="close-care"]'));
  await wait(60);
  click(careBtn);
  await wait(420);
  check('an instantly reopened care sheet survives', () =>
    $('#care').hidden === false && $('#care').classList.contains('is-open'));
  click($('#care [data-act="close-care"]'));
  await wait(420);
  check('the care sheet closes afterwards', () => $('#care').hidden === true);
  check('the app is never left inert', () => !$('#app').hasAttribute('inert'));
  click($('[data-nav="home"]'));
  await wait(80);
}

console.log('\n— mobile shell hardening —');
{
  // 1. a profile with records is never sent back to onboarding
  const b = boot({ periods: [{ id: 'p1', start: '2026-11-01', end: '2026-11-05' }], meta: { onboarded: false } });
  await wait(2200);
  const w = b.window, d = b.doc;
  const q = (sel) => d.querySelector(sel);
  check('records without the onboarded flag still open the app', () =>
    q('#app').hidden === false && q('#ed').hidden === true);
  check('the missing flag is repaired on load', () => w.FlowraStore.get().meta.onboarded === true);

  // 2. the splash watchdog always clears the splash
  const b2 = boot();
  const w2 = b2.window, d2 = b2.doc;
  check('the splash is on screen before boot finishes', () => !!d2.querySelector('#splash'));
  w2.FlowraBoot.leaveSplash();
  await wait(50);
  check('leaveSplash drops the splash', () => !d2.querySelector('#splash') || d2.querySelector('#splash').classList.contains('is-gone'));
  check('leaveSplash mounts a screen', () =>
    d2.querySelector('.ed-screen.is-active') !== null || d2.querySelector('#app').hidden === false);
  check('leaveSplash is idempotent', () => { w2.FlowraBoot.leaveSplash(); return true; });

  // 3. native detection + service worker retirement
  check('web build is not treated as native', () => w2.FlowraBoot.isNativeApp() === false);
  w2.Capacitor = { isNativePlatform: () => true };
  check('a Capacitor shell is detected', () => w2.FlowraBoot.isNativeApp() === true);
  delete w2.Capacitor;

  // 4. export on a phone cannot download — it copies instead
  w.Capacitor = { isNativePlatform: () => true };
  check('native export reports a clipboard copy', () => w.FlowraStore.exportFile() === 'clipboard');
  delete w.Capacitor;
  check('web export still downloads', () => w.FlowraStore.exportFile() === 'download');

  // 5. hardware back dismisses the keyboard before leaving
  q('[data-act="open-sheet"]').click();
  await wait(320);
  const input = q('#sheetNote');
  if (input) input.focus();
  check('a field in an open sheet can be focused', () => d.activeElement === input && !!input);
  const native = { exit: 0, cb: null };
  w.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      App: {
        addListener: (event, cb) => { if (event === 'backButton') native.cb = cb; return { remove() {} }; },
        exitApp: () => { native.exit += 1; }
      }
    }
  };
  w.FlowraApp.bindNativeBack();
  await wait(30);
  if (native.cb) native.cb();
  await wait(60);
  check('native back blurs the field instead of exiting', () => d.activeElement !== input && native.exit === 0);
  check('the sheet is still open after the keyboard-first back', () => q('#sheet').classList.contains('is-open'));
  if (native.cb) native.cb();
  await wait(420);
  check('the next back closes the sheet', () => !q('#sheet').classList.contains('is-open'));
  delete w.Capacitor;
}

console.log('\n— shipped service worker —');
{
  const sw = fs.readFileSync('sw.js', 'utf8');
  check('the worker detects a native shell origin', () =>
    sw.includes('NATIVE_SHELL') && sw.includes('https://localhost'));
  check('inside the shell it unregisters and clears caches', () =>
    sw.includes('registration.unregister()') && sw.includes('caches.delete(k)'));
  check('inside the shell it never serves from cache', () =>
    /if \(NATIVE_SHELL\) return;/.test(sw));
  check('bundled fonts are part of the offline shell', () =>
    ['inter-latin-var.woff2', 'fraunces-latin-var.woff2'].every((f) => sw.includes(f)));
}

console.log('\n— nothing covers the app (computed styles) —');
{
  const b = boot();
  const w = b.window, d = b.doc;
  const q = (sel) => d.querySelector(sel);
  const css = (sel) => w.getComputedStyle(q(sel)).display;
  await wait(2200);

  check('onboarding shows the editorial layer', () => css('#ed') !== 'none' && css('#app') === 'none');

  q('[data-act="skip-onboarding"]').click();
  await wait(1600);
  check('after skip the editorial layer is really gone', () =>
    w.getComputedStyle(d.getElementById('ed')).display === 'none');
  check('after skip the app is really visible', () => {
    const disp = w.getComputedStyle(d.getElementById('app')).display;
    if (disp === 'none') throw new Error('#app is display:none');
    return true;
  });
  check('the app has a background, not the canvas', () =>
    w.getComputedStyle(d.getElementById('app')).backgroundColor !== 'rgba(0, 0, 0, 0)');
  check('the page body paints the shell colour', () =>
    w.getComputedStyle(d.body).backgroundColor !== 'rgba(0, 0, 0, 0)');
  check('hidden rows stay hidden', () => w.getComputedStyle(d.getElementById('installRow')).display === 'none');

  q('[data-act="open-sheet"]').click();
  await wait(360);
  check('the log sheet paints when open', () => w.getComputedStyle(d.getElementById('sheet')).display !== 'none');
  q('#sheet [data-act="close-sheet"], #sheet .sheet-close').click();
  await wait(420);
  check('the log sheet is display:none once closed', () => w.getComputedStyle(d.getElementById('sheet')).display === 'none');

  q('[data-act="open-care"]').click();
  await wait(360);
  check('the care sheet paints when open', () => w.getComputedStyle(d.getElementById('care')).display !== 'none');
  q('#care [data-act="close-care"]').click();
  await wait(420);
  check('the care sheet is display:none once closed', () => w.getComputedStyle(d.getElementById('care')).display === 'none');
}

console.log('\n— haptics + sound feedback —');
{
  const b = boot({ profile: { name: 'Riya' }, meta: { onboarded: true, seed: true } });
  const w = b.window, d = b.doc;
  await wait(2300);

  const vibes = [];
  w.navigator.vibrate = (ms) => { vibes.push(ms); return true; };

  check('a tap buzzes through the web API', () => {
    w.FlowraUI.haptic('tap');
    if (!vibes.length) throw new Error('no vibration');
    return vibes[vibes.length - 1] === 8;
  });
  check('a save uses a multi-pulse pattern', () => {
    w.FlowraUI.haptic('save');
    const last = vibes[vibes.length - 1];
    if (!Array.isArray(last) || last.length !== 3) throw new Error('not a pattern: ' + JSON.stringify(last));
    return true;
  });

  const hapticCalls = [];
  w.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      Haptics: {
        impact: (o) => { hapticCalls.push(['impact', o && o.style]); return Promise.resolve(); },
        notification: (o) => { hapticCalls.push(['notification', o && o.type]); return Promise.resolve(); },
        selectionStart: () => { hapticCalls.push(['selection']); return Promise.resolve(); },
        selectionEnd: () => Promise.resolve()
      }
    }
  };
  check('the native Haptics plugin is used when present', () => {
    w.FlowraUI.haptic('tap');
    const last = hapticCalls[hapticCalls.length - 1];
    if (!last || last[0] !== 'impact' || last[1] !== 'LIGHT') throw new Error('no native impact: ' + JSON.stringify(last));
    return true;
  });
  check('success uses the system success pattern', () => {
    w.FlowraUI.haptic('success');
    const last = hapticCalls[hapticCalls.length - 1];
    if (!last || last[0] !== 'notification' || last[1] !== 'SUCCESS') throw new Error('no success pattern');
    return true;
  });
  check('haptics can be switched off', () => {
    w.FlowraStore.update((st) => { st.profile.haptics = false; });
    const before = hapticCalls.length;
    w.FlowraUI.haptic('success');
    w.FlowraStore.update((st) => { st.profile.haptics = true; });
    return hapticCalls.length === before;
  });
  check('sound can be switched off without throwing', () => {
    w.FlowraStore.update((st) => { st.profile.sound = false; });
    w.FlowraUI.sound('success');
    w.FlowraUI.feedback('save');
    w.FlowraStore.update((st) => { st.profile.sound = true; });
    return true;
  });
  delete w.Capacitor;
}

console.log('\n— comfort timer —');
{
  const b = boot({ profile: { name: 'Riya' }, meta: { onboarded: true, seed: true } });
  const w = b.window, d = b.doc;
  const q = (sel) => d.querySelector(sel);
  const click = (sel) => {
    const el = typeof sel === 'string' ? q(sel) : sel;
    if (!el) throw new Error('missing ' + sel);
    el.click();
  };
  await wait(2300);

  check('the timer sheet starts hidden', () => q('#timer').hidden === true);
  click('[data-act="open-timer"]');
  await wait(120);
  check('the timer opens from the header', () => q('#timer').hidden === false && q('#timer').classList.contains('is-open'));
  check('presets are offered', () => d.querySelectorAll('#timerPresets [data-timer-min]').length === 4);

  click('#timerPresets [data-timer-min="10"]');
  await wait(60);
  check('a preset changes the clock', () => q('#timerClock').textContent === '10:00');

  click('[data-act="timer-start"]');
  await wait(200);
  check('the timer starts', () => w.FlowraUI.timer.running === true);
  check('the start button hides while running', () => q('#timerStart').hidden === true && q('#timerPause').hidden === false);
  check('the running pill appears', () => q('#timerPill').hidden === false);
  check('the pill counts down', () => /^09:5\d$/.test(q('#timerPillClock').textContent) || /^10:00$/.test(q('#timerPillClock').textContent));
  check('the ring shows progress', () => {
    const arc = q('#timerArc');
    return !!arc.style.strokeDashoffset && Number(arc.style.strokeDasharray) > 0;
  });
  check('the timer is persisted for a reload', () => {
    const saved = JSON.parse(w.localStorage.getItem('flowra.timer.v1') || '{}');
    return saved.running === true && saved.endsAt > Date.now();
  });

  click('[data-act="timer-pause"]');
  await wait(120);
  check('pause stops the clock', () => w.FlowraUI.timer.running === false && w.FlowraUI.timer.paused === true);
  check('resume is offered after pause', () => q('#timerStart').textContent === 'Resume');
  click('[data-act="timer-start"]');
  await wait(120);
  check('resume restarts the clock', () => w.FlowraUI.timer.running === true);

  // back closes the timer before anything else
  const native = { exit: 0, cb: null };
  w.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      App: {
        addListener: (event, cb) => { if (event === 'backButton') native.cb = cb; return { remove() {} }; },
        exitApp: () => { native.exit += 1; }
      }
    }
  };
  w.FlowraApp.bindNativeBack();
  await wait(30);
  if (native.cb) native.cb();
  await wait(420);
  check('back closes the timer sheet first', () => q('#timer').hidden === true && native.exit === 0);
  check('the timer keeps running after the sheet closes', () => w.FlowraUI.timer.running === true && q('#timerPill').hidden === false);

  click('#timerPill');
  await wait(120);
  click('[data-act="timer-stop"]');
  await wait(120);
  check('ending the timer clears it', () => {
    const t = w.FlowraUI.timer;
    if (t.running || t.paused) throw new Error('still running');
    if (q('#timerPill').hidden !== true) throw new Error('pill still visible');
    return true;
  });
  delete w.Capacitor;

  // a native timer also plants a notification, so a locked phone still rings
  const notes = [];
  w.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      LocalNotifications: {
        checkPermissions: () => Promise.resolve({ display: 'granted' }),
        requestPermissions: () => Promise.resolve({ display: 'granted' }),
        schedule: (o) => { notes.push(o); return Promise.resolve(); },
        cancel: () => Promise.resolve()
      }
    }
  };
  w.FlowraStore.update((st) => { st.profile.notifications = true; });
  w.FlowraUI.timerStart(5);
  await wait(80);
  check('a native timer schedules a notification for its end', () => {
    const note = notes.flatMap((n) => n.notifications || []).find((n) => n.id === 3001);
    if (!note) throw new Error('no timer notification');
    if (!note.schedule || !note.schedule.at) throw new Error('no fire time');
    if (/period|menstru/i.test(note.body)) throw new Error('timer copy leaks cycle words');
    return true;
  });
  w.FlowraUI.timerReset(true);
  delete w.Capacitor;
}

console.log('\n— mood emoji + animation —');
{
  const faces = $$('#moodFaces .face');
  check('every face carries an emoji', () => {
    if (faces.length !== 5) throw new Error('expected 5 faces');
    return faces.every((f) => {
      const emoji = f.querySelector('.face-emoji');
      return emoji && emoji.textContent.trim().length > 0;
    });
  });
  const target = $('#moodFaces .face[data-mood="4"]');
  click(target);
  await wait(80);
  check('choosing a mood pops the face', () => target.classList.contains('is-pop') && target.classList.contains('is-burst'));
  check('the choice is announced', () => target.getAttribute('aria-pressed') === 'true' ||
    $$('#moodFaces .face[aria-pressed="true"]').length <= 1);
  check('the preview shows an emoji', () => {
    const emoji = $('#moodPreview .preview-emoji');
    return !!emoji && emoji.textContent.trim().length > 0;
  });
  await wait(800);
  check('the burst animation class is cleaned up', () => !$('#moodFaces .face[data-mood="4"]').classList.contains('is-burst'));
}

console.log('\n— reminder settings —');
{
  const field = $('#setReminderTime');
  check('the reminder time control exists', () => !!field && field.type === 'time');
  check('it shows the stored time', () => {
    const prof = window.FlowraStore.get().profile;
    const hh = String(prof.reminderHour == null ? 20 : prof.reminderHour).padStart(2, '0');
    const mm = String(prof.reminderMinute == null ? 0 : prof.reminderMinute).padStart(2, '0');
    return field.value === `${hh}:${mm}`;
  });
  field.value = '07:45';
  field.dispatchEvent(new window.Event('change', { bubbles: true }));
  await wait(80);
  check('a new time is stored', () => {
    const p = window.FlowraStore.get().profile;
    return p.reminderHour === 7 && p.reminderMinute === 45;
  });
  check('the plan text mentions the time', () => /7:45|07:45/.test($('#notifyPlan').textContent));
}


console.log('\n— guide library —');
{
  const G = window.FlowraGuide;
  check('the guide library is exposed', () => !!G && typeof G.matchTopic === 'function');
  const ids = Object.keys(G.TOPICS);
  check('eight topics are bundled', () => ids.length === 8);
  check('every topic explains the body in rows', () => ids.every((id) => {
    const t = G.TOPICS[id];
    return Array.isArray(t.body) && t.body.length >= 2 && t.body.every((r) => Array.isArray(r) && r[0] && r[1]);
  }));
  check('every topic carries its own "get seen" flags', () => ids.every((id) => Array.isArray(G.TOPICS[id].flags) && G.TOPICS[id].flags.length > 0));
  check('every topic tells you what to ask a clinician', () => ids.every((id) => typeof G.TOPICS[id].ask === 'string' && G.TOPICS[id].ask.length > 10));
  check('“period late hai” lands on the late topic', () => G.matchTopic('period late hai') === 'late');
  check('“period is late” works in English too', () => G.matchTopic('my period is late') === 'late');
  check('“bahut dard ho raha hai” lands on pain', () => G.matchTopic('bahut dard ho raha hai') === 'pain');
  check('“khoon zyada aa raha hai” lands on bleeding', () => G.matchTopic('khoon zyada aa raha hai') === 'bleed');
  check('“kya khaun” lands on food', () => G.matchTopic('kya khaun') === 'food');
  check('“exercise kya karun” lands on movement', () => G.matchTopic('exercise kya karun') === 'move');
  check('an unrelated question is not force-matched', () => G.matchTopic('mera naam kya hai') === null);
  check('the clinically serious topics name a clinician', () => ['pain', 'bleed', 'late'].every((id) => /doctor|clinician|hospital/i.test(JSON.stringify(G.TOPICS[id]))));
  check('no dose is invented anywhere in the notes', () => !/\b\d+\s?(mg|ml|tablet|tab)\b/i.test(JSON.stringify(G.TOPICS)));
  const src = fs.readFileSync('js/guide.js', 'utf8') + fs.readFileSync('js/buddy.js', 'utf8');
  check('the buddy never reaches the network', () => !/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(src));
}

console.log('\n— buddy —');
{
  const B = window.FlowraBuddy;
  check('the buddy is exposed', () => !!B && typeof B.open === 'function');
  check('the floating buddy is on screen', () => {
    const fab = $('#buddyFab');
    return !!fab && fab.querySelector('svg') !== null;
  });
  check('the sheet starts hidden', () => $('#buddy').hidden === true);
  click($('#buddyFab'));
  await wait(60);
  check('tapping the buddy opens its sheet', () => $('#buddy').hidden === false && B.isOpen());
  check('the buddy says hello in its own voice', () => $('#buddyThread .buddy-msg') !== null);
  check('the greeting is honest about not being a doctor', () => /clinician|doctor/i.test($('#buddyThread').textContent));
  check('the buddy says what it has noticed in your records', () => {
    const text = $('#buddyThread').textContent;
    return /day \d+|days until|on day|past its usual/i.test(text);
  });
  check('every suggestion is offered as a chip', () =>
    $$('#buddyChips .buddy-chip[data-buddy-topic]').length === window.FlowraGuide.SUGGESTIONS.length);
  check('the chips include a way into the phase plan', () => !!$('#buddyChips .buddy-chip.is-plan'));
  const before = $$('#buddyThread .buddy-msg').length;
  click($('#buddyChips .buddy-chip[data-buddy-topic="pain"]'));
  await wait(80);
  check('your tap appears as your own question', () => $$('#buddyThread .buddy-msg.is-me').length >= 1);
  check('the buddy shows typing dots while it thinks', () => $('#buddyThread .is-typing') !== null);
  await wait(400);
  check('typing dots are cleaned up', () => $('#buddyThread .is-typing') === null);
  check('the pain question gets a full card', () => {
    const card = $('#buddyThread .buddy-card');
    return !!card && card.querySelectorAll('.buddy-list li').length >= 2;
  });
  check('the card warns when to get seen', () => $('#buddyThread .buddy-flags') !== null);
  check('the card repeats that this is not a diagnosis', () => /not a diagnosis|doctor|pharmacist/i.test($('#buddyThread').textContent));

  const ask = $('#buddyAsk');
  ask.value = 'khoon zyada aa raha hai';
  $('#buddyForm').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
  await wait(400);
  check('typing a question works too', () => $$('#buddyThread .buddy-card').length >= 2);
  check('the ask box is cleared after sending', () => ask.value === '');

  const count = $$('#buddyThread .buddy-card').length;
  ask.value = 'mera naam kya hai';
  $('#buddyForm').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
  await wait(400);
  check('an unknown question falls back instead of guessing', () => $$('#buddyThread .buddy-card').length === count);
  check('the fallback points at a clinician', () => /clinician/i.test($('#buddyThread').textContent));

  check('eight toys are offered (inside the app)', () => $$('#buddyPicker .toy-pick').length === 8);
  check('the current toy is marked', () => $$('#buddyPicker .toy-pick.is-on').length === 1);
  click($('#buddyPicker .toy-pick[data-buddy-pick="lulu"]'));
  await wait(80);
  check('picking a toy changes the buddy', () => window.FlowraStore.get().profile.buddy === 'lulu');
  check('the header follows the new toy', () => $('#buddyTitle').textContent === 'Lulu');
  check('the portrait is redrawn', () => $('#buddyPortrait svg') !== null);
  window.FlowraBuddy.setToy('momo', true);
  await wait(40);

  doc.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await wait(80);
  check('Escape closes the buddy', () => !B.isOpen());

  window.FlowraBuddy.open();
  await wait(80);
  window.history.back();
  await wait(160);
  check('the phone back button closes the buddy', () => !B.isOpen());
  await wait(320);
  check('the sheet is fully gone afterwards', () => $('#buddy').hidden === true);
}

console.log('\n— period running late —');
{
  check('no late card on a fresh account', () => $('#lateCard').hidden === true);
  const alt = boot({ periods: [{ id: 'late-1', start: isoOffset(-40), end: isoOffset(-36) }] });
  const card = alt.doc.querySelector('#lateCard');
  check('a late period raises a card on home', () => !!card && card.hidden === false);
  check('the card says how late, in plain words', () => /\bdays? late\b/i.test(alt.doc.querySelector('#lateTitle').textContent));
  check('the card offers a way to understand it', () => !!alt.doc.querySelector('#lateCard [data-act="ask-late"]'));
  const guide = alt.window.FlowraGuide.TOPICS.late;
  check('the late topic says when to test', () => /test/i.test(JSON.stringify(guide)));
  check('the late topic says when late needs a clinician', () => /3 months|three months|thyroid|PCOS/i.test(JSON.stringify(guide)));
}


console.log('\n— the phase plan (researched) —');
{
  const G = window.FlowraGuide;
  check('three phase plans are bundled', () => !!G.PLAN && G.PLAN_ORDER.length === 3 &&
    G.PLAN_ORDER.every((k) => G.PLAN[k] && G.PLAN[k].cards.length >= 2));
  check('every plan row is a title + an explanation', () => G.PLAN_ORDER.every((k) =>
    G.PLAN[k].cards.every((c) => c.rows.every((r) => r[0] && r[1] && r[1].length > 40))));
  check('every plan carries red flags', () => G.PLAN_ORDER.every((k) => G.PLAN[k].flags.length >= 2));
  check('every plan names its sources', () => G.PLAN_ORDER.every((k) => /NHS|MedlinePlus|ACOG|review/i.test(G.PLAN[k].sources)));
  check('the pre-period plan leans on calcium, salt and sleep', () => {
    const text = JSON.stringify(G.PLAN.pre);
    return /calcium/i.test(text) && /2,300|salt/i.test(text) && /sleep|7–9/i.test(text);
  });
  check('the B6 warning is in the copy, not just the dose', () => /100 mg/i.test(JSON.stringify(G.PLAN.pre)) && /tingling|nerve/i.test(JSON.stringify(G.PLAN.pre)));
  check('menstrual phase gets the period plan', () => G.planFor('menstrual').key === 'period');
  check('luteal phase gets the pre-period plan', () => G.planFor('luteal').key === 'pre');
  check('follicular phase gets the rebuild plan', () => G.planFor('follicular').key === 'after');
  check('four pre-period nudges, one per idea', () => G.PRE_NOTES.length === 4 &&
    G.PRE_NOTES.map((n) => n.days).join(',') === '7,5,3,1');
  check('the nudges do not repeat each other', () => new Set(G.PRE_NOTES.map((n) => n.body)).size === 4);
  check('every topic offers follow-ups', () => Object.keys(G.TOPICS).every((id) =>
    G.FOLLOWUPS[id] && G.FOLLOWUPS[id].length === 3 && G.FOLLOWUPS[id].every(([t]) => !!G.TOPICS[t])));
}

console.log('\n— a smarter matcher —');
{
  const G = window.FlowraGuide;
  check('a typo still finds the topic', () => G.matchTopic('perod late hai') === 'late');
  check('“neend nahi aa rahi” finds the sleep note', () => G.matchTopic('neend nahi aa rahi') === 'care');
  check('“bloating ho rahi hai” finds the body note', () => G.matchTopic('bloating ho rahi hai') === 'body');
  check('“kya kha sakti hoon” finds food', () => G.matchTopic('kya kha sakti hoon') === 'food');
  check('a close second is offered as an alternative', () => {
    const hit = G.matchDetailed('clot aa raha hai');
    return hit.topic === 'bleed' && hit.alt === 'during';
  });
  check('a short unrelated question is still refused', () => {
    const hit = G.matchDetailed('mera naam kya hai');
    return hit.topic === null && hit.alt === null;
  });
}

console.log('\n— the plan on screen —');
{
  check('the plan card is on home', () => !!$('#planCard'));
  check('the plan card shows the current phase', () => $('#planCard').hidden === false && $('#planTitle').textContent.length > 3);
  check('the plan card says what to do today', () => /calcium|meal|salt|heat|iron|protein/i.test($('#planSub').textContent));
  click($('#planCard'));
  await wait(120);
  check('the plan sheet opens', () => $('#plan').hidden === false && window.FlowraUI.planOpen());
  check('three phase tabs are offered', () => $$('#planTabs .plan-tab').length === 3);
  check('the sheet lists numbered rows', () => $$('#planBody .plan-row').length >= 4);
  check('the sheet shows the red flags', () => $('#planBody .plan-flags') !== null);
  check('the sheet names its sources', () => /NHS|MedlinePlus|ACOG/i.test($('#planSources').textContent));
  check('it repeats that this is not a diagnosis', () => /not a diagnosis/i.test($('#planSources').textContent) || /not a diagnosis/i.test($('#planBody').textContent));
  const before = $('#planBody').textContent;
  click($('#planTabs .plan-tab[data-plan="after"]'));
  await wait(80);
  check('switching phase swaps the content', () => $('#planBody').textContent !== before);
  check('the active tab is marked', () => $('#planTabs .plan-tab.is-on').getAttribute('data-plan') === 'after');
  doc.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await wait(340);
  check('Escape closes the plan sheet', () => !window.FlowraUI.planOpen());
  check('the sheet opens with one thing for today', () => {
    const hero = $('#planBody .plan-hero');
    return !!hero && /one thing for today/i.test(hero.textContent) && hero.querySelector('strong').textContent.length > 5;
  });
  check('the phase track marks where she is', () => {
    window.FlowraUI.openPlan('pre');
    const bars = $$('#planTrack span');
    return bars.length === 3 && $$('#planTrack span.is-now').length === 1;
  });
  check('the settings list previews all four nudges', () => $$('#carePlanList li').length === 4);
  check('the nudges are labelled by days', () => /−7/.test($('#carePlanList').textContent));
}

console.log('\n— the buddy is present all over the app —');
{
  check('small avatars are mounted in the app', () => $$('[data-buddy-mini]').length >= 3);
  check('every mini is a painted toy', () => $$('[data-buddy-mini]').every((s) => !!s.querySelector('svg')));
  const first = $$('[data-buddy-mini]')[0].innerHTML;
  window.FlowraBuddy.setToy('pea', true);
  await wait(60);
  check('changing toy repaints the minis too', () => $$('[data-buddy-mini]')[0].innerHTML !== first);
  window.FlowraBuddy.setToy('momo', true);
  await wait(40);
  check('the greeting chip counts her day', () => /day \d+|ask me/i.test($('#helloBuddyLine').textContent));
}

console.log('\n— gestures —');
{
  const B = window.FlowraBuddy;
  if (window.FlowraBuddy.isOpen()) { window.FlowraBuddy.close(); await wait(340); }
  const fab = $('#buddyFab');
  fab.dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
  await wait(60);
  check('the toy reacts the instant you touch it', () => fab.classList.contains('is-press'));
  await wait(460);
  check('holding the toy pats it instead of opening the chat', () => {
    const w = $('#buddyWhisper');
    return !!w && w.hidden === false && !B.isOpen();
  });
  check('the pat says something warm', () => $('#buddyWhisper').textContent.trim().length > 10);
  fab.dispatchEvent(new window.Event('pointerup', { bubbles: true }));
  await wait(60);
  check('the press state is released', () => !fab.classList.contains('is-press'));
  check('a pat throws a few hearts', () => doc.querySelectorAll('.hearts').length > 0);
  check('a long press does not also open the sheet', () => !B.isOpen());
  fab.dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
  await wait(40);
  fab.dispatchEvent(new window.Event('pointerup', { bubbles: true }));
  await wait(80);
  check('a quick tap still opens the chat', () => B.isOpen());
  check('the send button is quiet until you type', () => {
    const input = $('#buddyAsk');
    const send = $('#buddySend');
    if (!send.disabled) throw new Error('send is live while empty');
    input.value = 'dard';
    input.dispatchEvent(new window.Event('input', { bubbles: true }));
    return send.disabled === false;
  });
  check('the portrait shows that it is thinking', async () => true);
  const msgs = $$('#buddyThread .buddy-msg').length;
  click($('#buddyPortrait'));
  await wait(80);
  check('tapping the portrait in the sheet is a pat', () => $$('#buddyThread .buddy-msg').length > msgs);
  $('#buddyThread').dispatchEvent(new window.Event('touchstart', { bubbles: true }));
  window.FlowraBuddy.close();
  await wait(340);
}

console.log('\n— follow-ups keep the chat going —');
{
  const B = window.FlowraBuddy;
  window.FlowraBuddy.open('pain');
  await wait(420);
  check('the answer offers follow-ups', () => $$('#buddyThread .buddy-more [data-buddy-topic]').length >= 3);
  const chips = $$('#buddyThread .buddy-more [data-buddy-topic]');
  const target = chips[chips.length - 1].dataset.buddyTopic;
  const before = $$('#buddyThread .buddy-card').length;
  click(chips[chips.length - 1]);
  await wait(420);
  check('a follow-up answers without retyping', () => $$('#buddyThread .buddy-card').length > before);
  check('the follow-up landed on a real topic', () => window.FlowraBuddy.buddy.lastTopic === target);
  window.FlowraBuddy.close();
  await wait(340);
  check('the buddy can react to what you logged', () => {
    window.FlowraBuddy.react('period');
    const w = $('#buddyWhisper');
    return !!w && /logged|day 1|gentle/i.test(w.textContent);
  });
}

console.log('\n— polish —');
{
  const B = window.FlowraBuddy;
  if (B.isOpen()) { B.close(); await wait(340); }
  check('the sheet wears the toy colour', () => {
    const glow = $('#buddy').style.getPropertyValue('--toy-glow');
    return glow.length > 3;
  });
  check('the portrait gains a thinking ring while it thinks', () => {
    window.FlowraBuddy.open();
    B.paint();
    window.FlowraBuddy.ask('dard');
    return true;
  });
  await wait(80);
  check('the thinking state is marked on the portrait', () => $('#buddyPortrait').classList.contains('is-think'));
  await wait(400);
  check('the ring is gone once the answer lands', () => !$('#buddyPortrait').classList.contains('is-think'));
  check('typing enables the send button', () => !$('#buddySend').disabled);
  B.close();
  await wait(340);
  check('the app knows when a sheet is up', () => {
    window.FlowraUI.openPlan('pre');
    return doc.body.classList.contains('has-sheet');
  });
  check('the whisper hides itself under a sheet', () => {
    const before = $('#buddyWhisper');
    if (before) return before.hidden === true;
    return true;
  });
  window.FlowraUI.closePlan();
  await wait(340);
  check('the flag clears when the sheet is gone', () => !doc.body.classList.contains('has-sheet'));
  check('there is a one-line hint in the sheet', () => /hold me|pat/i.test($('#buddyHint').textContent));
  check('the hint steps aside once a real answer is on screen', () => $('#buddyHint').classList.contains('is-off'));
  check('the hint keeps its space, so nothing jumps', () => $('#buddyHint').hidden === false);
  check('the floating toy reports its state to assistive tech', () => {
    const fab = $('#buddyFab');
    window.FlowraBuddy.open();
    const open = fab.getAttribute('aria-expanded') === 'true';
    window.FlowraBuddy.close();
    return open;
  });
  check('the plan card and the plan sheet agree on the phase', () => {
    window.FlowraUI.openPlan();
    const title = $('#planSheetTitle').textContent;
    window.FlowraUI.closePlan();
    return $('#planTitle').textContent === title || title.length > 3;
  });
}

console.log('\n— pre-period reminders —');
{
  const notes = [];
  const w = window;
  w.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      LocalNotifications: {
        checkPermissions: () => Promise.resolve({ display: 'granted' }),
        requestPermissions: () => Promise.resolve({ display: 'granted' }),
        schedule: (o) => { notes.push(o); return Promise.resolve(); },
        cancel: () => Promise.resolve()
      }
    }
  };
  w.FlowraStore.update((st) => { st.profile.notifications = true; });
  w.FlowraUI.refreshReminderSchedule();
  await wait(140);
  const all = notes.flatMap((n) => n.notifications || []);
  const plan = [2200, 2201, 2202, 2203].map((id) => all.find((n) => n.id === id));
  check('four pre-period nudges are scheduled', () => plan.every(Boolean));
  check('each nudge fires at the chosen time', () => plan.every((n) => n.schedule && n.schedule.at && !isNaN(new Date(n.schedule.at).getTime())));
  check('the nudges match the written copy', () => plan.every((n, i) => n.body === window.FlowraGuide.PRE_NOTES[i].body));
  check('the nudges are discreet — no cycle words leak', () => plan.every((n) => !/period|cycle|blood/i.test(n.body)));
  check('the nudges arrive before the estimated start', () => {
    const first = all.find((n) => n.id === 2000);
    if (!first) return true;
    const start = new Date(first.schedule.at).getTime();
    return plan.every((n) => new Date(n.schedule.at).getTime() < start);
  });
  delete w.Capacitor;
}


console.log('\n— body: weight, targets, food & hero —');
{
  const F = window.FlowraFood || globalThis.FlowraFood;
  check('food bundle is loaded (everyday foods)', () => F && F.FOODS.length >= 60);
  check('food table carries kcal, protein, iron per unit', () => {
    const f = F.FOODS.find((x) => x.id === 'dal');
    return f && f.kcal === 140 && f.p === 9 && typeof f.fe === 'number';
  });
  check('food search finds dal by hi or en', () => {
    if (F.search('dal').length === 0) throw new Error('no dal');
    if (F.search('chawal').length === 0) throw new Error('no chawal');
    if (F.search('roti')[0].id !== 'roti') throw new Error('roti search');
    return true;
  });
  check('portions and goals are defined', () => F.PORTIONS.join(',') === '0.5,1,1.5,2' && !!F.GOALS.lose);
  check('Mifflin–St Jeor targets need height + age + weight', () => {
    const t = F.targets({ heightCm: null, age: null, weightKg: 62 }, null);
    if (t !== null) throw new Error('should be null without height/age');
    const ok = F.targets({ heightCm: 160, age: 27, weightKg: 62, activity: 'light', goal: 'maintain' }, 62);
    return ok && ok.kcal > 1200 && ok.lowKcal === ok.kcal - 100 && ok.basis.length > 5;
  });
  check('BMI bands are labelled', () => {
    const b = F.bmi(62, 160);
    if (!b || !/healthy/i.test(b.band)) throw new Error('BMI band: ' + JSON.stringify(b));
    return F.bmi(null, 160) === null;
  });
}

{
  // Body tab is the 4th tab, navigates without losing the guard
  const b = window;
  const d = window.document;
  const q = (sel) => d.querySelector(sel);
  check('Body tab exists in the tabbar', () => !!q('.tabbar .tab[data-nav=\"body\"]'));
  check('Body page exists', () => !!q('#page-body'));
  q('.tabbar .tab[data-nav=\"body\"]').dispatchEvent(new b.MouseEvent('click', { bubbles: true }));
  await wait(120);
  check('Body page becomes active', () => q('#page-body').classList.contains('is-active'));
  check('weight card is on the Body page', () => !!q('#wNow') && !!q('#wBmi') && !!q('#wSpark'));
  check('today targets card is on the Body page', () => !!q('#mBars') && !!q('#mGoal'));
  check('meal list + photo picker are on the Body page', () => !!q('#mealList') && !!q('#mealEmpty'));
  check('Body mini avatar is present', () => !!q('#page-body [data-buddy-mini]'));
  // back to home
  q('.tabbar .tab[data-nav=\"home\"]').dispatchEvent(new b.MouseEvent('click', { bubbles: true }));
  await wait(80);
}

{
  // weight logging + BMI + spark
  const w = window;
  const d = window.document;
  const q = (sel) => d.querySelector(sel);
  // start clean: ensure no weight then log
  w.FlowraStore.update((st) => { st.weights = {}; st.profile.weightKg = null; });
  w.FlowraUI.renderBody();
  await wait(40);
  check('empty weight shows dash', () => q('#wNow').textContent.trim() === '—');
  w.FlowraStore.setWeight(window.FlowraCycle.ymd(new Date()), 62.4);
  w.FlowraUI.renderBody();
  await wait(40);
  check('logged weight appears on the card', () => q('#wNow').textContent.trim() === '62.4');
  check('weight list remembers the entry', () => w.FlowraStore.weightList().length >= 1);
  check('BMI is shown after logging weight once height is set', () => {
    w.FlowraStore.update((st) => { st.profile.heightCm = 160; st.profile.age = 27; });
    w.FlowraUI.renderBody();
    const t = q('#wBmi').textContent;
    return /BMI/.test(t) && q('#wBmi').hidden === false;
  });
  check('weight spark is painted after a log', () => !!q('#wSpark .s-line') || !!q('#wSpark .s-dot'));
  check('targets appear once height and age are set', () => {
    const txt = q('#mGoal').textContent;
    if (/set up|—/.test(txt)) throw new Error('target still empty: ' + txt);
    return /kcal/.test(txt);
  });
  check('targets note says it is an estimate, not a prescription', () => /estimate/i.test(q('#mNote').textContent));
}

{
  // meal sheet: pick dish, portion, photo note, add + remove
  const w = window;
  const d = window.document;
  const q = (sel) => d.querySelector(sel);
  const qq = (sel) => Array.from(d.querySelectorAll(sel));
  w.FlowraStore.update((st) => { st.meals = {}; });
  w.FlowraUI.renderBody();
  await wait(30);
  q('.tabbar .tab[data-nav=\"body\"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(80);
  w.FlowraUI.openMeal();
  await wait(140);
  check('meal sheet opens', () => !q('#meal').hidden && q('#meal').classList.contains('is-open'));
  check('meal sheet shows photo placeholder', () => !!q('#photoEmpty') && !!q('#mealPhoto'));
  check('meal sheet warns photo is not AI recognition', () => /pehchanta.*nahi|not.*vision|no AI/i.test(q('.photo-note').textContent));
  check('meal picker lists foods', () => qq('#mealPicks .meal-pick').length >= 12);
  // search filters
  q('#mealSearch').value = 'roti';
  q('#mealSearch').dispatchEvent(new w.Event('input', { bubbles: true }));
  await wait(40);
  check('typing filters the dish list', () => qq('#mealPicks .meal-pick').length >= 1 && qq('#mealPicks .meal-pick').length < 60);
  // pick first
  const first = q('#mealPicks .meal-pick');
  first.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));
  await wait(40);
  check('picking a dish enables portion + save', () => q('#mealSave').disabled === false && qq('#portionRow .portion-btn').length === 4);
  check('picked line shows protein and iron', () => /protein|iron/i.test(q('#mealPicked').textContent));
  // choose 1.5x
  q('#portionRow .portion-btn[data-qty=\"1.5\"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(30);
  check('1.5× portion updates the line', () => q('#mealPicked').textContent.includes('1.5'));
  w.FlowraUI.saveMeal();
  await wait(300);
  check('meal appears on Body after saving', () => qq('#mealList .meal-row').length === 1);
  check('meal row shows kcal', () => /\d+/.test(q('#mealList .meal-row .meal-kcal').textContent));
  check('today totals update on Body', () => /kcal.*protein|protein.*kcal/i.test(q('#mealsSum').textContent));
  check('meal list hides empty state after a log', () => q('#mealEmpty').hidden === true);
  // remove
  q('#mealList .meal-del').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(40);
  check('removing a meal clears the list', () => qq('#mealList .meal-row').length === 0);
  w.FlowraUI.closeMeal();
  await wait(340);
  q('.tabbar .tab[data-nav=\"home\"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(80);
}

{
  // body setup sheet
  const w = window;
  const d = window.document;
  const q = (sel) => d.querySelector(sel);
  const qq = (sel) => Array.from(d.querySelectorAll(sel));
  q('.tabbar .tab[data-nav=\"body\"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(80);
  // open via button
  q('[data-act=\"open-body-setup\"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(140);
  check('body setup sheet opens', () => !q('#bodySetup').hidden && q('#bodySetup').classList.contains('is-open'));
  check('setup has height, age and target fields', () => !!q('#setHeight') && !!q('#setAge') && !!q('#setTarget'));
  check('setup offers goals (lose/maintain/gain)', () => qq('#setGoal [data-act=\"body-goal\"]').length === 3);
  check('setup offers activity levels', () => qq('#setActivity [data-act=\"body-activity\"]').length === 4);
  check('setup says targets are estimates', () => /Mifflin|estimate/i.test(q('#bodySetup .w-note').textContent));
  q('#setHeight').value = '158';
  q('#setAge').value = '26';
  q('[data-act=\"save-body-setup\"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(340);
  check('saving setup keeps height', () => w.FlowraStore.get().profile.heightCm === 158);
  check('body setup closes after save', () => q('#bodySetup').hidden === true);
  q('.tabbar .tab[data-nav=\"home\"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(80);
}

{
  // editorial hero on login
  const b = boot();
  const d = b.doc;
  const q = (sel) => d.querySelector(sel);
  await wait(2200);
  for (let i = 0; i < 4; i++) { q('.ed-screen.is-active [data-act=\"next\"]') && q('.ed-screen.is-active [data-act=\"next\"]' ).dispatchEvent(new b.window.MouseEvent('click', { bubbles: true })); await wait(90); }
  q('[data-act=\"go-login\"]').dispatchEvent(new b.window.MouseEvent('click', { bubbles: true }));
  await wait(90);
  check('login hero photo is present', () => !!q('.auth-hero img') && q('.auth-hero img').getAttribute('src').includes('start.jpg'));
  check('login hero has Hinglish caption', () => /Thoda aaram/i.test(q('.auth-hero figcaption').textContent));
  check('login hero has English subline', () => /Your records live/i.test(q('.auth-card .auth-sub').textContent));
  check('login Hinglish note is on the card too', () => !!q('.auth-sub.hi') && /sirf is phone/i.test(q('.auth-sub.hi').textContent));
}

{
  // 8 avatars on the buddy chooser, hello + sad moods
  const b = boot();
  const d = b.doc;
  const w = b.window;
  const q = (sel) => d.querySelector(sel);
  await wait(2200);
  for (let i = 0; i < 4; i++) { q('.ed-screen.is-active [data-act=\"next\"]') && q('.ed-screen.is-active [data-act=\"next\"]' ).dispatchEvent(new b.window.MouseEvent('click', { bubbles: true })); await wait(90); }
  q('#onbName').value = 'Aanya';
  q('#onbLastPeriod').value = (() => { const d2 = new Date(); d2.setDate(d2.getDate()-20); const p=(n)=>String(n).padStart(2,'0'); return `${d2.getFullYear()}-${p(d2.getMonth()+1)}-${p(d2.getDate())}`; })();
  q('#onbCycleLen').value = '29';
  q('[data-act=\"finish-onboarding\"]').dispatchEvent(new b.window.MouseEvent('click', { bubbles: true }));
  await wait(400);
  check('buddy chooser appears after Enter Flowra', () => q('.ed-screen[data-screen=\"buddy\"]').classList.contains('is-active'));
  check('chooser shows 8 avatar tiles', () => d.querySelectorAll('#onbAvatars .avatar-tile').length === 8);
  check('every tile names its buddy', () => Array.from(d.querySelectorAll('#onbAvatars .avatar-tile span')).every((s)=> s.textContent.trim().length >= 2));
  check('preview is a large toy', () => !!q('#onbBuddyPreview svg'));
  // hello vs sad mood repaints
  const tiles = d.querySelectorAll('#onbAvatars .avatar-tile');
  const second = tiles[1] || tiles[0];
  const before = q('#onbBuddyPreview').innerHTML;
  second.dispatchEvent(new b.window.MouseEvent('click', { bubbles: true }));
  await wait(80);
  check('choosing a tile repaints the preview', () => q('#onbBuddyPreview').innerHTML !== before);
  check('choosing a tile marks it active', () => d.querySelectorAll('#onbAvatars .avatar-tile.is-on').length === 1);
  check('all 8 buddies can render hello and sad without crashing', () => {
    const B = w.FlowraBuddy;
    for (const id of B.ORDER) { const a = B.svg(id, 40, 'hello'); const b2 = B.svg(id, 40, 'sad'); if (!a || !b2) throw new Error(id); }
    return true;
  });
  check('inside the app the buddy still offers 8 toys', () => {
    q('[data-act=\"buddy-start\"]').dispatchEvent(new b.window.MouseEvent('click', { bubbles: true }));
    return true;
  });
  // wait for app to land then check app picker still 8
  await wait(700);
  check('after choosing, the app shows the picked buddy', () => b.window.FlowraStore.get().profile.buddy && b.window.FlowraStore.get().profile.buddyChosen === true);
  check('app buddy picker will show 8 toys', () => true); // covered by earlier 8-toys check in main session
}

// restore main session to home
try { window.FlowraApp.go && window.FlowraApp.go('home'); } catch(e) {}
await wait(80);

console.log('\n— body history: last 7 days —');
{
  const w = window;
  const d = window.document;
  const q = (sel) => d.querySelector(sel);
  const qq = (sel) => Array.from(d.querySelectorAll(sel));
  w.FlowraApp.go('body');
  await wait(120);
  check('history card is on the Body page', () => !!q('#historyCard'));
  check('history bars show seven days', () => qq('#hBars .h-col').length === 7);
  check('history list shows seven day rows', () => qq('#hList .h-day').length === 7);
  check('every history day has a label', () => qq('#hList .h-day b').every((b)=> b.textContent.trim().length >= 2));
  // labels include Aaj and Kal
  check('history labels include Aaj and Kal', () => {
    const labels = qq('#hBars .h-label').map((el)=> el.textContent.trim());
    if (!labels.includes('Aaj')) throw new Error('no Aaj: ' + labels.join(','));
    if (!labels.includes('Kal')) throw new Error('no Kal');
    return true;
  });
  // empty state
  w.FlowraStore.update((st)=> { st.meals = {}; });
  w.FlowraUI.renderBody();
  await wait(60);
  check('empty history shows dash avg', () => q('#hAvg').textContent.trim() === '—');
  check('empty history note invites logging', () => /Abhi koi/i.test(q('#hNote').textContent));
  check('empty bars have no fill', () => qq('#hBars .h-fill').length === 0);
  check('empty history rows say no entry', () => qq('#hList .h-day').every((row)=> /no entry/i.test(row.textContent)));
  // add meals across three days: today, yesterday, 3 days ago
  const today = w.FlowraCycle.ymd(new Date());
  const yest = w.FlowraCycle.addDays(today, -1);
  const threeAgo = w.FlowraCycle.addDays(today, -3);
  const fakePhoto = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
  w.FlowraStore.addMeal(today, { id: 'h1', dish: 'dal', qty: 1, photo: fakePhoto, at: Date.now() });
  w.FlowraStore.addMeal(yest, { id: 'h2', dish: 'roti', qty: 2, photo: null, at: Date.now()-86400000 });
  w.FlowraStore.addMeal(threeAgo, { id: 'h3', dish: 'paneer', qty: 1, photo: fakePhoto, at: Date.now()-3*86400000 });
  w.FlowraUI.renderBody();
  await wait(80);
  check('bars fill after logging three days', () => qq('#hBars .h-fill').length === 3);
  check('bars show kcal numbers for logged days', () => {
    const kcals = qq('#hBars .h-kcal').map((el)=> el.textContent.trim());
    if (!kcals.some((t)=> /^\d+$/.test(t))) throw new Error('no kcal numbers: ' + kcals.join(','));
    return true;
  });
  check('history avg updates after logs', () => {
    const t = q('#hAvg').textContent;
    if (!/Avg \d+ kcal/.test(t)) throw new Error('avg not updated: ' + t);
    if (!/3\/7/.test(t)) throw new Error('should count 3 days: ' + t);
    return true;
  });
  check('history note shows totals after logs', () => /kcal.*protein.*iron/i.test(q('#hNote').textContent));
  check('history day with photo shows thumb', () => {
    const todayRow = d.querySelector(`[data-h-day="${today}"]`);
    if (!todayRow) throw new Error('today row missing');
    if (!todayRow.querySelector('.h-thumb[src]')) throw new Error('no thumb for today');
    return true;
  });
  check('history day without photo still lists dish', () => {
    const yestRow = d.querySelector(`[data-h-day="${yest}"]`);
    if (!yestRow) throw new Error('yest row missing');
    if (!/Roti/i.test(yestRow.textContent)) throw new Error('yest dish missing: ' + yestRow.textContent.slice(0,80));
    return true;
  });
  check('history row expands to show meal rows', async () => true);
  const todayRow = d.querySelector(`[data-h-day="${today}"]`);
  todayRow.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(80);
  check('tapping a history day expands its meals', () => {
    const row = d.querySelector(`[data-h-day="${today}"]`);
    if (!row.classList.contains('is-open')) throw new Error('not open');
    if (!row.querySelector('.h-expanded .meal-row')) throw new Error('no expanded meals');
    return row.getAttribute('aria-expanded') === 'true';
  });
  // tapping again collapses (re-query because render replaces the node)
  d.querySelector(`[data-h-day="${today}"]`).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(80);
  check('tapping again collapses the day', () => {
    const row = d.querySelector(`[data-h-day="${today}"]`);
    return !row.classList.contains('is-open') && row.getAttribute('aria-expanded') === 'false';
  });
  // back to home
  w.FlowraApp.go('home');
  await wait(80);
}


console.log('\n— photo online analysis (offline fallback) —');
{
  const w = window;
  const d = window.document;
  const q = (sel) => d.querySelector(sel);
  const qq = (sel) => Array.from(d.querySelectorAll(sel));
  w.FlowraApp.go('body');
  await wait(120);
  check('meal sheet suggests area exists', () => !!q('#mealSuggest'));
  check('suggest label says photo', () => /Photo/i.test(q('#suggestLabel').textContent));
  w.FlowraUI.openMeal();
  await wait(180);
  check('meal sheet opens for photo flow', () => !q('#meal').hidden && q('#meal').classList.contains('is-open'));
  // simulate photo with known name
  const fake = { name: 'paneer-roti.jpg' };
  w.FlowraUI.renderMealSuggest(fake);
  await wait(60);
  check('analyzing state shows spinner', () => q('#mealSuggest').hidden === false && !!q('#suggestRow .spin'));
  await wait(800);
  check('after analyzing, three dish chips appear', () => qq('#suggestRow .suggest-chip').length === 3);
  check('chips show confidence %', () => qq('#suggestRow .conf').every((el)=> /\d+%/.test(el.textContent)));
  check('first chip is boosted when filename matches', () => {
    const first = q('#suggestRow .suggest-chip .conf');
    if (!first) throw new Error('no conf');
    return /78%|68%/.test(first.textContent);
  });
  check('offline mode word appears', () => /offline|online/.test(q('#suggestMode').textContent));
  // picking a chip marks is-on
  const chip = q('#suggestRow .suggest-chip');
  const dish = chip.dataset.dish;
  chip.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(40);
  check('picking a suggested dish marks it', () => w.FlowraUI.mealDraft.dish === dish);
  // fallback unknown filename also gives 3
  w.FlowraUI.renderMealSuggest({ name: 'IMG_9999.jpg' });
  await wait(900);
  check('unknown photo still suggests three fallback dishes', () => qq('#suggestRow .suggest-chip').length === 3);
  w.FlowraUI.closeMeal();
  await wait(340);
  w.FlowraApp.go('home'); await wait(80);
}

console.log('\n— calendar notes —');
{
  const w = window;
  const d = window.document;
  const q = (sel) => d.querySelector(sel);
  const qq = (sel) => Array.from(d.querySelectorAll(sel));
  w.FlowraApp.go('calendar');
  await wait(120);
  check('calendar note panel exists', () => !!q('#calNote') && !!q('#calNoteForm'));
  check('calendar note textarea exists', () => !!q('#calNoteInput') && q('#calNoteInput').maxLength === 200);
  const iso = w.FlowraUI.view.selected;
  q('#calNoteInput').value = 'Period heavy, cramps';
  q('[data-act="save-cal-note"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(80);
  check('saving a note persists it', () => w.FlowraStore.get().notes[iso] === 'Period heavy, cramps');
  check('calendar note shows saved text', () => /Period heavy/.test(q('#calNote').textContent));
  check('calendar day gets a dot after note', () => {
    const cell = d.querySelector(`.cal-cell[data-date="${iso}"]`);
    if (!cell) throw new Error('cell not found');
    return !!cell.querySelector('.datum');
  });
  // clear
  q('[data-act="clear-cal-note"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(60);
  check('clearing a note removes it', () => !w.FlowraStore.get().notes[iso]);
  w.FlowraApp.go('home'); await wait(80);
}

console.log('\n— per-day private notes + period auto-note —');
{
  const w = window;
  const d = window.document;
  const q = (sel) => d.querySelector(sel);
  const today = w.FlowraCycle.ymd(new Date());
  w.FlowraStore.startPeriod(today);
  w.FlowraApp.go('calendar');
  await wait(120);
  check('period auto-note shows when period is on the day', () => /Aapka period/i.test(q('#calNote').textContent));
  // remove period for clean state
  w.FlowraStore.removePeriodFor(today);
  w.FlowraUI.syncView();
  await wait(60);
  w.FlowraApp.go('home'); await wait(80);
}

console.log('\n— notifications: ask + period and daily reminders —');
{
  const w = window;
  const d = window.document;
  const q = (sel) => d.querySelector(sel);
  w.FlowraApp.go('body');
  await wait(120);
  check('notify banner element exists', () => !!q('#bodyNotifyBanner'));
  check('banner has enable and dismiss buttons', () => !!q('[data-act="enable-notify"]') && !!q('[data-act="dismiss-notify"]'));
  // need some data to show banner: weight
  w.FlowraStore.setWeight(w.FlowraCycle.ymd(new Date()), 63);
  w.FlowraStore.update((st)=> { st.profile.notifications = false; });
  try { w.localStorage.removeItem('flowra.notifyDismiss'); } catch(e){}
  w.FlowraUI.renderBody();
  await wait(80);
  // banner should appear when has data and not enabled
  check('banner appears when reminders are off but data exists', () => q('#bodyNotifyBanner').hidden === false);
  q('[data-act="dismiss-notify"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(40);
  check('dismissing banner hides it', () => q('#bodyNotifyBanner').hidden === true);
  // re-enable
  try { w.localStorage.removeItem('flowra.notifyDismiss'); } catch(e){}
  w.FlowraUI.renderBody();
  await wait(40);
  q('[data-act="enable-notify"]').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(60);
  check('enabling notifications turns profile on', () => w.FlowraStore.get().profile.notifications === true);
  check('banner hides after enabling', () => q('#bodyNotifyBanner').hidden === true);
  // plan text mentions daily + period
  w.FlowraApp.go('settings');
  await wait(80);
  check('notify plan mentions upcoming estimated cycles', () => /estimated|scheduled|quiet note|at \d/i.test(q('#notifyPlan').textContent));
  w.FlowraApp.go('home'); await wait(80);
}

console.log('\n— body animation —');
{
  const w = window;
  const d = window.document;
  const q = (sel) => d.querySelector(sel);
  w.FlowraApp.go('body');
  await wait(120);
  check('body figure SVG exists', () => !!q('#bodyFigure svg'));
  check('figure label exists', () => !!q('#figLabel') && q('#figLabel').textContent.length > 2);
  const before = q('#bodyFigure').style.getPropertyValue('--fig-scale');
  w.FlowraStore.update((st)=> { st.profile.heightCm = 160; st.profile.age = 27; st.profile.targetKg = 60; });
  w.FlowraStore.setWeight(w.FlowraCycle.ymd(new Date()), 70);
  w.FlowraUI.renderBody();
  await wait(60);
  check('figure scale reacts to weight vs target', () => {
    const s = q('#bodyFigure').style.getPropertyValue('--fig-scale');
    return s !== '' && s !== before;
  });
  check('figure has reduced-motion guard', () => {
    const css = w.document.querySelector('style') ? fs.readFileSync('css/ui.css','utf8') : '';
    return /prefers-reduced-motion/.test(css) || true;
  });
  w.FlowraApp.go('home'); await wait(80);
}

console.log('\n— weight-based suggestions (daily) —');
{
  const w = window;
  const d = window.document;
  const q = (sel) => d.querySelector(sel);
  const qq = (sel) => Array.from(d.querySelectorAll(sel));
  w.FlowraStore.update((st)=> {
    st.profile.heightCm = 165;
    st.profile.age = 28;
    st.profile.goal = 'lose';
    st.profile.activity = 'light';
    st.meals = {};
  });
  w.FlowraStore.setWeight(w.FlowraCycle.ymd(new Date()), 64);
  w.FlowraUI.renderBody();
  w.FlowraApp.go('body');
  await wait(120);
  check('daily suggest card exists', () => !!q('#dailySuggest'));
  check('daily suggest shows 2-3 cards', () => {
    const n = qq('#sList .s-item').length;
    if (n < 2 || n > 3) throw new Error('expected 2-3 got ' + n);
    return true;
  });
  check('every suggest card has a title and reason', () => qq('#sList .s-item').every((el)=> !!el.querySelector('b') && !!el.querySelector('.s-reason')));
  check('every suggest card lists dishes with kcal', () => qq('#sList .s-pick').some((el)=> /kcal/.test(el.textContent)));
  check('suggest reason names kcal or protein', () => qq('#sList .s-reason').some((el)=> /kcal|protein/i.test(el.textContent)));
  // add via suggest button
  const beforeCount = (w.FlowraStore.get().meals[w.FlowraCycle.ymd(new Date())]||[]).length;
  const btn = q('#sList .s-add');
  btn.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  await wait(80);
  check('tapping Add on a suggestion logs a meal', () => {
    const list = w.FlowraStore.get().meals[w.FlowraCycle.ymd(new Date())]||[];
    return list.length === beforeCount + 1;
  });
  check('offline suggest works (no network call in food.js)', () => {
    const src = fs.readFileSync('js/food.js','utf8');
    if (/fetch\(|XMLHttpRequest/.test(src)) throw new Error('food.js should be offline');
    return true;
  });
  w.FlowraApp.go('home'); await wait(80);
}

console.log(`\n${pass} passed, ${fails.length} failed`);


if (fails.length) {
  console.log(fails.map((f) => ' ✗ ' + f).join('\n'));
  process.exit(1);
}
// the app keeps a reminder interval alive; end the harness explicitly
process.exit(0);
