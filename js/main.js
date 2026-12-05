/* ============================================================
   FLOWRA — boot, onboarding, auth, routing
   ============================================================ */
(function (global) {
  'use strict';

  const S = global.FlowraStore;
  const C = global.FlowraCycle;
  const UI = global.FlowraUI;

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  const ONB = ['onb1', 'onb2', 'onb3', 'onb4', 'onb5'];
  let onbIndex = 0;
  let currentPage = 'home';

  /* ------------------------------------------------------------
     SPLASH → FLOW
     ------------------------------------------------------------ */
  function isNativeApp() {
    const C = global.Capacitor;
    if (!C) return false;
    try {
      if (typeof C.isNativePlatform === 'function') return !!C.isNativePlatform();
      if (typeof C.getPlatform === 'function') return C.getPlatform() !== 'web';
    } catch (e) { /* fall through */ }
    return false;
  }

  /* The installed app carries its own copy of every file, so a service worker can
     only ever hand it an older build (that is how a fix can "not arrive" on a
     phone). Retire any worker the previous install left behind, once. */
  function retireServiceWorker() {
    if (!isNativeApp() || !('serviceWorker' in navigator)) return;
    const nav = navigator.serviceWorker;
    const sweep = (nav.getRegistrations ? nav.getRegistrations() : Promise.resolve([]))
      .catch(() => [])
      .then((regs) => Promise.all(regs.map((r) => r.unregister().catch(() => false))))
      .then(() => (global.caches && caches.keys ? caches.keys() : Promise.resolve([])))
      .catch(() => [])
      .then((keys) => Promise.all((keys || []).map((k) => caches.delete(k).catch(() => false))))
      .catch(() => {});

    if (!nav.controller) return;
    let already = false;
    try { already = sessionStorage.getItem('flowra.swRetired') === '1'; } catch (e) { /* ignore */ }
    if (already) return;
    try { sessionStorage.setItem('flowra.swRetired', '1'); } catch (e) { /* ignore */ }
    // this load may have been served by the old worker: reload once, unregistered
    Promise.race([sweep, new Promise((r) => setTimeout(r, 1200))]).then(() => {
      try { location.reload(); } catch (e) { /* ignore */ }
    });
  }

  function boot() {
    const steps = [
      () => S.load(),
      () => S.applyTheme(),
      () => UI.init(),
      () => global.FlowraBuddy && global.FlowraBuddy.bind(),
      () => bindEditorial(),
      () => bindHero(),
      () => bindNav(),
      () => bindBack(),
      () => bindNativeBack()
    ];
    for (const step of steps) {
      // One broken feature must never take the whole app down with it — that is
      // how a splash screen ends up stuck on a phone forever.
      try { step(); } catch (err) { console.error('Flowra: boot step failed', err); }
    }

    const age = performance.now();
    const minSplash = 1250;
    const wait = Math.max(0, minSplash - age);
    setTimeout(leaveSplash, wait);

    retireServiceWorker();
    if (!isNativeApp() && 'serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
      });
    }
  }

  let splashLeft = false;
  function leaveSplash() {
    if (splashLeft) return;
    splashLeft = true;
    const sp = $('#splash');
    if (sp) {
      sp.classList.add('is-gone');
      setTimeout(() => { if (sp.parentNode) sp.remove(); }, 600);
    }
    try { decideEntry(); } catch (err) { console.error('Flowra: entry failed', err); }
  }

  function decideEntry() {
    const state = S.get();
    if (state.meta.onboarded) {
      try { showApp(); } catch (err) {
        console.error('Flowra: app entry failed', err);
        showEditorial('onb1');
      }
    } else {
      showEditorial('onb1');
    }
  }

  function showEditorial(screen) {
    const ed = $('#ed');
    ed.hidden = false;
    ed.classList.remove('is-leaving');
    $('#app').hidden = true;
    setScreen(screen);
  }

  /* Which editorial screen is showing, and how we got there — so a back press
     walks signup → login → baseline → … instead of jumping to the last chapter. */
  let currentEd = null;
  let edHistory = [];

  function setScreen(name, opts) {
    const o = opts || {};
    if (name !== currentEd) {
      if (currentEd && o.remember !== false && edHistory.length < 12) edHistory.push(currentEd);
      currentEd = name;
    }
    $$('.ed-screen').forEach((s) => {
      const active = s.dataset.screen === name;
      s.classList.toggle('is-active', active);
      s.classList.toggle('is-prev', false);
      s.setAttribute('aria-hidden', String(!active));
    });
    const idx = ONB.indexOf(name);
    if (idx >= 0) {
      onbIndex = idx;
      $$('.ed-screen[data-screen="' + name + '"] [data-dots] i').forEach((dot, i) => {
        dot.classList.toggle('on', i === idx);
      });
    }
    const screenEl = $(`.ed-screen[data-screen="${name}"]`);
    if (screenEl) {
      const h = screenEl.querySelector('h1');
      if (h) h.setAttribute('tabindex', '-1');
    }
    if (name === 'login') { showHero(0); startHero(); }
    window.scrollTo(0, 0);
  }

  function nextScreen() {
    if (onbIndex < ONB.length - 1) setScreen(ONB[onbIndex + 1]);
    else setScreen('login');
  }

  /* -------- login hero — multiple images with gentle auto-rotate -------- */
  let heroIdx = 0;
  let heroTimer = null;
  function showHero(n) {
    const stack = document.getElementById('loginHero');
    if (!stack) return;
    const slides = stack.querySelectorAll('.auth-hero');
    const dots = stack.querySelectorAll('#heroDots button');
    if (!slides.length) return;
    heroIdx = (n + slides.length) % slides.length;
    slides.forEach((el,i)=> el.classList.toggle('is-active', i===heroIdx));
    dots.forEach((el,i)=> el.classList.toggle('is-on', i===heroIdx));
  }
  function startHero() {
    const stack = document.getElementById('loginHero');
    if (!stack) return;
    if (heroTimer) clearInterval(heroTimer);
    heroTimer = setInterval(()=> showHero(heroIdx+1), 3800);
  }
  function bindHero() {
    const stack = document.getElementById('loginHero');
    if (!stack) return;
    stack.querySelectorAll('#heroDots button').forEach((b)=>{
      b.addEventListener('click', ()=>{
        showHero(Number(b.dataset.heroDot)||0);
        startHero();
      });
    });
    // pause on hover/focus, resume after
    stack.addEventListener('mouseenter', ()=> { if(heroTimer) clearInterval(heroTimer); });
    stack.addEventListener('mouseleave', ()=> startHero());
    startHero();
  }

  /* ------------------------------------------------------------
     EDITORIAL EVENTS
     ------------------------------------------------------------ */
  function bindEditorial() {
    const ed = $('#ed');
    ed.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;

      if (act === 'next') { nextScreen(); return; }
      // Skip means "continue without an account" — go straight into the app,
      // never park someone on a sign-in wall they did not ask for.
      if (act === 'skip-onboarding') { finishOnboarding({ withoutAccount: true }); return; }
      if (act === 'go-signup') { setScreen('signup'); return; }
      if (act === 'go-login') { setScreen('login'); return; }
      if (act === 'buddy-avatar') { chooseBuddy(btn.getAttribute('data-buddy')); return; }
      if (act === 'buddy-start') { startWithBuddy(); return; }
      if (act === 'auth-skip') { finishOnboarding({ withoutAccount: true }); return; }
      if (act === 'unknown-data') {
        const d = $('#onbLastPeriod'); const len = $('#onbCycleLen');
        if (d) d.value = ''; if (len) len.value = '';
        finishOnboarding({ irregular: true });
        return;
      }
      if (act === 'finish-onboarding') { finishOnboarding({}); return; }
      if (act === 'forgot') {
        e.preventDefault();
        UI.toast('This build keeps accounts on your device only — there is no server to reset.');
        return;
      }
    });

    // onboarding preference switches
    const swF = $('#onbFertile'), swD = $('#onbDiscreet');
    [swF, swD].forEach((sw) => {
      if (!sw) return;
      sw.addEventListener('click', () => {
        const on = sw.getAttribute('aria-checked') === 'true';
        sw.setAttribute('aria-checked', String(!on));
      });
    });

    $('#loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = $('#loginEmail').value.trim();
      const pass = $('#loginPass').value;
      const err = $('#loginError');
      err.classList.add('is-hidden');

      if (!email || !pass) {
        err.textContent = 'Enter your email and password.';
        err.classList.remove('is-hidden');
        return;
      }
      const state = S.get();
      if (!state.account) {
        err.textContent = 'No local account on this device yet. Create one, or continue without an account.';
        err.classList.remove('is-hidden');
        return;
      }
      const ok = await S.verifyAccount(email, pass);
      if (!ok) {
        err.textContent = 'That email and password do not match the account on this device.';
        err.classList.remove('is-hidden');
        return;
      }
      finishOnboarding({});
    });

    $('#signupForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('#signupName').value.trim();
      const email = $('#signupEmail').value.trim();
      const pass = $('#signupPass').value;
      const err = $('#signupError');
      err.classList.add('is-hidden');

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        err.textContent = 'That email address does not look right.';
        err.classList.remove('is-hidden');
        return;
      }
      if (pass.length < 8) {
        err.textContent = 'Use at least 8 characters for the password.';
        err.classList.remove('is-hidden');
        return;
      }
      await S.createAccount(name, email, pass);
      finishOnboarding({});
    });
  }

  /* ------------------------------------------------------------
     FINISH ONBOARDING
     ------------------------------------------------------------ */
  function finishOnboarding(opts) {
    const o = opts || {};
    const nameEl = $('#onbName');
    const dateEl = $('#onbLastPeriod');
    const lenEl = $('#onbCycleLen');
    const fertileEl = $('#onbFertile');
    const discreetEl = $('#onbDiscreet');

    S.update((s) => {
      if (!o.withoutAccount) {
        if (nameEl && nameEl.value.trim()) s.profile.name = nameEl.value.trim().slice(0, 24);
      }
      if (fertileEl) s.profile.fertileWindow = fertileEl.getAttribute('aria-checked') === 'true';
      if (discreetEl) s.profile.notifications = discreetEl.getAttribute('aria-checked') === 'true';

      if (!o.irregular && lenEl && lenEl.value) {
        const n = Number(lenEl.value);
        if (n >= C.MIN_CYCLE && n <= C.MAX_CYCLE) s.profile.cycleLength = n;
      }
      if (!o.irregular && dateEl && dateEl.value) {
        const start = dateEl.value;
        if (C.parseISO(start) && start <= C.ymd(new Date())) {
          const exists = s.periods.some((p) => p.start === start);
          if (!exists) s.periods.push({ id: S.uid(), start, end: null });
          s.periods.sort((a, b) => a.start.localeCompare(b.start));
        }
      }
      s.meta.onboarded = true;
    });

    // If the WebView refuses to persist (storage blocked), say so instead of
    // silently showing onboarding again on the next launch.
    if (S.save && S.save() === false) {
      UI.toast('This device is blocking local storage — Flowra works, but may not remember you.');
    }

    // One last beat: meet the buddy. The friendly face that will answer from now on.
    // Skipping onboarding ("without an account") lands straight in the app with the
    // default toy — there is no extra gate before the home screen. A full onboarding
    // or an explicit sign-up does get the chooser, so she can pick before she arrives.
    if (!o.withoutAccount && $('.ed-screen[data-screen="buddy"]')) {
      setScreen('buddy');
      renderBuddyChooser();
      return;
    }
    transitionToApp();
  }

  /* ---------------- meet your buddy ---------------- */
  let buddyPick = null;

  function renderBuddyChooser() {
    const B = global.FlowraBuddy;
    const grid = $('#onbAvatars');
    if (!B || !grid) return;
    buddyPick = buddyPick || S.get().profile.buddy || 'momo';
    if (!B.TOYS[buddyPick]) buddyPick = 'momo';
    grid.innerHTML = (B.ORDER || Object.keys(B.TOYS)).map((id) => `
      <button class="avatar-tile ${id === buddyPick ? 'is-on' : ''}" data-act="buddy-avatar" data-buddy="${id}"
        aria-pressed="${id === buddyPick}" aria-label="${B.TOYS[id].name}">
        ${B.svg(id, 40, id === buddyPick ? 'hello' : 'idle')}
        <span>${B.TOYS[id].name}</span>
      </button>`).join('');
    const preview = $('#onbBuddyPreview');
    if (preview) preview.innerHTML = B.svg(buddyPick, 132, 'hello');
    const line = $('#onbBuddyLine');
    if (line) line.textContent = `${B.TOYS[buddyPick].name} · ${B.TOYS[buddyPick].role}`;
    const start = $('#onbBuddyStart');
    if (start) {
      start.innerHTML = `Start with ${B.TOYS[buddyPick].name} <svg width="15" height="15"><use href="#i-chev-r"/></svg>`;
    }
  }

  function chooseBuddy(id) {
    const B = global.FlowraBuddy;
    if (!B || !B.TOYS[id]) return;
    buddyPick = id;
    S.update((st) => { st.profile.buddy = id; st.profile.buddyChosen = true; });
    if (B.setToy) B.setToy(id, true);
    renderBuddyChooser();
    if (UI.feedback) UI.feedback('select');
  }

  function startWithBuddy() {
    chooseBuddy(buddyPick || 'momo');
    S.update((st) => { st.profile.buddyChosen = true; });
    if (UI.feedback) UI.feedback('success');
    transitionToApp();
  }

  function transitionToApp() {
    const ed = $('#ed');
    ed.classList.add('is-leaving');
    let entered = false;
    const enter = () => {
      if (entered) return;
      entered = true;
      ed.hidden = true;
      ed.classList.remove('is-leaving');
      showApp();
    };
    setTimeout(enter, 380);
    // A slow device or a throttled timer must never strand someone on the
    // editorial screen — enter anyway, at the latest, a beat later.
    setTimeout(enter, 1200);
  }

  function showApp() {
    // The app owns the screen from here: the editorial layer cannot be left
    // mounted behind it, and no screen may stay "active" to pop back later.
    const ed = $('#ed');
    if (ed) {
      ed.hidden = true;
      ed.classList.remove('is-leaving');
    }
    $$('.ed-screen').forEach((scr) => {
      scr.classList.remove('is-active');
      scr.setAttribute('aria-hidden', 'true');
    });
    $('#app').hidden = false;
    // Rendering must never be able to block the navigation itself, otherwise a
    // single bad record leaves the app half-mounted with no guard entry.
    try {
      UI.renderAll();
    } catch (err) {
      console.error('Flowra: render failed', err);
    }
    go(location.hash ? location.hash.slice(1) : 'home');
    pushGuard();
    try { maybeRemind(); } catch (err) { /* reminders are optional */ }
  }

  /* In-app reminder: no push server exists in this build, so the nudge
     happens when you open the app — still discreet, still your data. */
  function maybeRemind() {
    const state = S.get();
    if (!state.profile.notifications) return;
    const today = C.ymd(new Date());
    const info = C.dayInfo(today, state.periods, state.profile);
    const days = info.daysToNextPeriod;
    if (days == null || days < 0 || days > 2) return;
    const when = days === 0 ? 'today' : days === 1 ? 'tomorrow' : 'in 2 days';
    setTimeout(() => {
      UI.toast(`Period expected ${when} — log it whenever you are ready.`);
    }, 1100);
  }

  /* ------------------------------------------------------------
     NAVIGATION
     ------------------------------------------------------------ */
  const PAGES = ['home', 'body', 'calendar', 'insights', 'learn', 'settings'];

  /* ------------------------------------------------------------
     BACK BUTTON

     Tabs are replaceState, so the only history entry is the page load. On Android
     (and after a bfcache restore in a browser) a back press could therefore land
     on the onboarding/login screen even though the person is signed in — and the
     forward button did nothing. This keeps one guard entry in front of the app and
     decides what a back press means: close the top layer, go home, then leave.
     ------------------------------------------------------------ */
  /* The guard entry is whatever history entry carries our state object, so a
     reload, a logout and a bfcache restore can never leave us guessing whether
     it is still there — history.state is the single source of truth. */
  const GUARD = 'app';

  function inApp() {
    const app = $('#app');
    return !!app && !app.hidden;
  }

  function guardState() {
    try {
      return !!(history.state && history.state.flowra === GUARD);
    } catch (e) {
      return false;
    }
  }

  /* Keeps an entry parked in front of the app so a back press is ours to handle
     and the onboarding/login screen can never come back from the dead. */
  function pushGuard() {
    if (!inApp() || guardState()) return;
    try {
      history.pushState({ flowra: GUARD }, '', '#' + (currentPage || 'home'));
    } catch (e) { /* some file:// contexts refuse — the app still works */ }
  }

  /* Returns true when the back press belongs to the app (sheet, tab, guard). */
  function handleAppBack() {
    if (!inApp()) return false;
    // hardware back with a field focused = dismiss the keyboard, not the app
    const focus = document.activeElement;
    if (focus && /^(INPUT|TEXTAREA|SELECT)$/.test(focus.tagName)) {
      try { focus.blur(); } catch (e) { /* ignore */ }
      return true;
    }
    if (UI.closeTopLayer && UI.closeTopLayer()) { pushGuard(); return true; }
    if (currentPage !== 'home') { go('home'); pushGuard(); return true; }
    return false; // on home: let the platform have it
  }

  let webBackBound = false;
  let nativeBackBound = false;

  function bindBack() {
    if (webBackBound) return;
    webBackBound = true;
    window.addEventListener('popstate', () => {
      if (!inApp()) return;
      // This press consumed the guard entry; re-arm it after we act.
      if (UI.closeTopLayer && UI.closeTopLayer()) { pushGuard(); return; }
      if (currentPage !== 'home') { go('home'); pushGuard(); return; }
      // On home: the next press leaves the page instead of trapping the person.
    });

    // Coming back to the app (task switcher, screen unlock) must land in the app,
    // not on a stale editorial screen.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      if (!S.get().meta.onboarded) return;
      if (inApp()) return;
      const ed = $('#ed');
      if (ed && ed.classList.contains('is-leaving')) return;
      showApp();
    });

    // A restored page (bfcache) keeps the old DOM — including the login screen —
    // unless we re-route it. This is the "back drops me on login" fix.
    window.addEventListener('pageshow', (e) => {
      if (!e.persisted) return;
      UI.closeTopLayer && UI.closeTopLayer();
      if (S.get().meta.onboarded) {
        $('#ed').hidden = true;
        $('#ed').classList.remove('is-leaving');
        showApp();
      } else {
        $('#app').hidden = true;
        showEditorial('onb1');
      }
    });

  }

  /* Capacitor: take over the hardware back button explicitly. Without this the
     WebView walks its own history and can end up on the onboarding screen. */
  function bindNativeBack() {
    if (nativeBackBound) return;
    const App = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.App;
    if (!App || typeof App.addListener !== 'function') return;
    nativeBackBound = true;
    App.addListener('backButton', () => {
      if (handleAppBack()) return;
      if (!inApp() && onboardingBack()) return;
      if (typeof App.exitApp === 'function') App.exitApp();
    });
  }

  function onboardingBack() {
    if (inApp()) return false;
    // Mid-transition into the app: swallow the press instead of flashing back
    // onto the last onboarding screen.
    const ed = $('#ed');
    if (ed && ed.classList.contains('is-leaving')) return true;
    if (currentEd === 'login' || currentEd === 'signup') {
      const prev = edHistory.pop();
      if (prev) { setScreen(prev, { remember: false }); return true; }
      if (currentEd === 'signup') { setScreen('login', { remember: false }); return true; }
    }
    if (currentEd === 'buddy') { setScreen('onb5', { remember: false }); return true; }
    if (onbIndex > 0) { setScreen(ONB[onbIndex - 1], { remember: false }); return true; }
    return false;
  }

  function go(page) {
    if (!PAGES.includes(page)) page = 'home';
    currentPage = page;
    $$('.page').forEach((p) => p.classList.toggle('is-active', p.id === 'page-' + page));
    $$('.tab').forEach((t) => {
      const on = t.dataset.nav === page;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-current', on ? 'page' : 'false');
    });
    const tabbar = $('.tabbar');
    if (tabbar) tabbar.style.visibility = page === 'settings' ? 'hidden' : '';
    try { history.replaceState(guardState() ? { flowra: GUARD } : history.state, '', '#' + page); } catch (e) { /* ignore */ }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (page === 'calendar') UI.renderCalendar();
    if (page === 'body' && UI.renderBody) UI.renderBody();
    if (page === 'insights') UI.renderAll();
    if (UI.sound) UI.sound('page');
    if (UI.haptic) UI.haptic('open');
  }

  function bindNav() {
    const tabbar = $('.tabbar');
    if (!tabbar) return;
    tabbar.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-nav]');
      if (tab) go(tab.dataset.nav);
    });
    window.addEventListener('hashchange', () => {
      const page = location.hash.slice(1);
      if (!page && inApp()) { pushGuard(); history.replaceState({ flowra: GUARD }, '', '#' + currentPage); return; }
      go(page || 'home');
    });
  }

  function restart() {
    edHistory = [];
    currentEd = null;
    $('#app').hidden = true;
    const ed = $('#ed');
    ed.hidden = false;
    ed.classList.remove('is-leaving');
    setScreen('onb1');
    window.scrollTo(0, 0);
  }

  global.FlowraApp = {
    renderBuddyChooser, chooseBuddy, startWithBuddy,
    go, restart, showApp,
    handleAppBack, onboardingBack, bindBack, bindNativeBack,
    get screen() { return currentEd; },
    get page() { return currentPage; },
    get hasGuard() { return guardState(); }
  };

  global.FlowraBoot = { leaveSplash, isNativeApp, retireServiceWorker };

  // Absolute last resort: if a script error stops boot before the splash is
  // dismissed, drop it anyway so the person is never staring at a stuck logo.
  setTimeout(() => { if (!splashLeft) leaveSplash(); }, 5000);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
