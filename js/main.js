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
  function boot() {
    S.load();
    S.applyTheme();
    UI.init();
    bindEditorial();
    bindNav();

    const age = performance.now();
    const minSplash = 1250;
    const wait = Math.max(0, minSplash - age);

    setTimeout(() => {
      $('#splash').classList.add('is-gone');
      setTimeout(() => { const sp = $('#splash'); if (sp) sp.remove(); }, 600);
      decideEntry();
    }, wait);

    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
      });
    }
  }

  function decideEntry() {
    const state = S.get();
    if (state.meta.onboarded) {
      showApp();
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

  function setScreen(name) {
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
    window.scrollTo(0, 0);
  }

  function nextScreen() {
    if (onbIndex < ONB.length - 1) setScreen(ONB[onbIndex + 1]);
    else setScreen('login');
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
      if (act === 'skip-onboarding') { setScreen('login'); return; }
      if (act === 'go-signup') { setScreen('signup'); return; }
      if (act === 'go-login') { setScreen('login'); return; }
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

    transitionToApp();
  }

  function transitionToApp() {
    const ed = $('#ed');
    ed.classList.add('is-leaving');
    setTimeout(() => {
      ed.hidden = true;
      ed.classList.remove('is-leaving');
      showApp();
    }, 380);
  }

  function showApp() {
    $('#app').hidden = false;
    UI.renderAll();
    go(location.hash ? location.hash.slice(1) : 'home');
    maybeRemind();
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
  const PAGES = ['home', 'calendar', 'insights', 'settings'];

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
    history.replaceState(null, '', '#' + page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (page === 'calendar') UI.renderCalendar();
    if (page === 'insights') UI.renderAll();
    if (UI.sound) UI.sound('page');
    if (UI.haptic) UI.haptic(5);
  }

  function bindNav() {
    const tabbar = $('.tabbar');
    if (!tabbar) return;
    tabbar.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-nav]');
      if (tab) go(tab.dataset.nav);
    });
    window.addEventListener('hashchange', () => go(location.hash.slice(1) || 'home'));
  }

  function restart() {
    $('#app').hidden = true;
    const ed = $('#ed');
    ed.hidden = false;
    ed.classList.remove('is-leaving');
    setScreen('onb1');
    window.scrollTo(0, 0);
  }

  global.FlowraApp = { go, restart, showApp };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
