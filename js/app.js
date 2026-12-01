/* ==========================================================
   FLOWRA — app.js
   Vanilla JS · local-first · no dependencies
   ========================================================== */
(() => {
  'use strict';

  /* ---------------- CONSTANTS ---------------- */
  const STORE_KEY = 'flowra.v1';
  const DAY = 86400000;
  const MODES = {
    focus: { mins: 25, label: 'Ready to focus?', btn: '▶ Start focus' },
    short: { mins: 5, label: 'Short break', btn: '▶ Start break' },
    long:  { mins: 15, label: 'Long break', btn: '▶ Start break' }
  };
  const QUOTES = [
    ['Flow is the state where time disappears and you become one with the task.', 'Flowra'],
    ['You do not rise to the level of your goals. You fall to the level of your systems.', 'James Clear'],
    ['It is not that we have a short time to live, but that we waste a lot of it.', 'Seneca'],
    ['Amateurs sit and wait for inspiration. The rest of us just get up and go to work.', 'Stephen King'],
    ['Small daily improvements are the key to staggering long-term results.', 'Robin Sharma'],
    ['The mind is like water. When it is turbulent, it is difficult to see. When it is calm, everything becomes clear.', 'Prasad Mahes'],
    ['Focus is a matter of deciding what things you are not going to do.', 'John Carmack'],
    ['What you do every day matters more than what you do once in a while.', 'Gretchen Rubin']
  ];
  const PAGE_META = {
    dashboard: ['Good morning', 'Here is your flow at a glance'],
    tasks: ['Tasks', 'Plan it out, then get into flow'],
    focus: ['Focus Timer', 'Deep work, one block at a time'],
    habits: ['Habits', 'Consistency beats intensity'],
    journal: ['Journal', 'Reflect to keep moving forward'],
    settings: ['Settings', 'Tune Flowra to your rhythm']
  };

  /* ---------------- HELPERS ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pad = n => String(n).padStart(2, '0');
  const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (d, n) => new Date(d.getTime() + n * DAY);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

  /* ---------------- STATE ---------------- */
  const defaults = () => ({
    tasks: [], habits: [], sessions: [], journal: {},
    settings: { theme: 'dark', name: '', reduceMotion: false, sound: true },
    timer: { mode: 'focus', sessionCount: 1, linkedTask: '' }
  });
  let state = defaults();
  let ui = { page: 'dashboard', filter: 'all', sort: 'new', search: '', editingTask: null };

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        state = { ...defaults(), ...parsed, settings: { ...defaults().settings, ...(parsed.settings || {}) } };
      }
    } catch (err) {
      console.warn('Flowra: could not read saved data', err);
      state = defaults();
    }
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
    catch (err) { console.warn('Flowra: could not save', err); toast('Storage is full — export a backup', 'bad'); }
  }

  /* ---------------- TOAST ---------------- */
  let toastTimer = null;
  function toast(msg, kind = 'good') {
    const wrap = $('#toastWrap');
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.innerHTML = `<span>${kind === 'good' ? '✓' : '!'}</span> ${esc(msg)}`;
    wrap.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 2600);
  }

  /* ---------------- SOUND (WebAudio, no assets) ---------------- */
  function chime(kind = 'done') {
    if (!state.settings.sound) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const notes = kind === 'done' ? [523.25, 659.25, 783.99, 1046.5] : [880, 1174.66];
      notes.forEach((f, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        o.connect(g); g.connect(ctx.destination);
        const t = ctx.currentTime + i * 0.13;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
        o.start(t); o.stop(t + 0.5);
      });
      setTimeout(() => ctx.close(), 1600);
    } catch (_) { /* audio is a bonus, never fatal */ }
  }

  /* ---------------- CONFETTI ---------------- */
  function confetti(count = 110) {
    if (state.settings.reduceMotion) return;
    const cv = $('#confettiCanvas'); const ctx = cv.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cv.classList.add('on');
    const colors = ['#6D5DF6', '#00C2A8', '#FFB020', '#FF5C8A', '#8B7CFF'];
    const parts = Array.from({ length: count }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 220,
      y: innerHeight * 0.34,
      vx: (Math.random() - 0.5) * 11,
      vy: Math.random() * -13 - 4,
      g: 0.32 + Math.random() * 0.2,
      s: 4 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      c: colors[Math.floor(Math.random() * colors.length)],
      life: 1
    }));
    let frame = 0;
    (function draw() {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      let alive = false;
      parts.forEach(p => {
        p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= 0.995; p.rot += p.vr;
        if (p.y < innerHeight + 60) alive = true;
        if (p.y > innerHeight * 0.72) p.life -= 0.012;
        ctx.save();
        ctx.globalAlpha = clamp(p.life, 0, 1);
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 1.6);
        ctx.restore();
      });
      frame++;
      if (alive && frame < 260) requestAnimationFrame(draw);
      else { ctx.clearRect(0, 0, innerWidth, innerHeight); cv.classList.remove('on'); }
    })();
  }

  /* ---------------- DERIVED DATA ---------------- */
  const activeHabits = () => state.habits;
  const habitCount = (h, date = ymd()) => (h.history && h.history[date]) || 0;
  const habitDone = (h, date = ymd()) => habitCount(h, date) >= (h.goal || 1);

  function dayActive(date) {
    return state.habits.some(h => habitDone(h, date));
  }
  function streak() {
    if (!state.habits.length) return 0;
    let n = 0;
    const today = new Date();
    if (!dayActive(ymd(today))) {
      if (!dayActive(ymd(addDays(today, -1)))) return 0;
      n = 0;
    }
    for (let i = 0; i < 400; i++) {
      const d = ymd(addDays(today, -i));
      if (dayActive(d)) n++; else if (i > 0) break;
    }
    return n;
  }
  function bestStreak() {
    if (!state.habits.length) return 0;
    const all = new Set();
    state.habits.forEach(h => Object.keys(h.history || {}).forEach(d => { if (habitDone(h, d)) all.add(d); }));
    const sorted = [...all].sort();
    let best = 0, run = 0, prev = null;
    sorted.forEach(d => {
      run = prev && (new Date(d) - new Date(prev)) === DAY ? run + 1 : 1;
      best = Math.max(best, run); prev = d;
    });
    return best;
  }
  function focusMinutesOn(date) {
    return state.sessions.filter(s => s.type === 'focus' && ymd(new Date(s.at)) === date)
      .reduce((a, s) => a + s.minutes, 0);
  }
  function tasksDoneOn(date) {
    return state.tasks.filter(t => t.done && t.completedAt && ymd(new Date(t.completedAt)) === date).length;
  }
  function habitsPctToday() {
    const hs = activeHabits();
    if (!hs.length) return 0;
    return Math.round(hs.filter(h => habitDone(h)).length / hs.length * 100);
  }
  function dueLabel(t) {
    if (!t.due) return null;
    const due = new Date(t.due + 'T00:00:00');
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const diff = Math.round((due - today) / DAY);
    if (diff < 0) return { text: diff === -1 ? 'Overdue · yesterday' : `Overdue · ${Math.abs(diff)}d`, cls: 'overdue' };
    if (diff === 0) return { text: 'Due today', cls: 'due' };
    if (diff === 1) return { text: 'Due tomorrow', cls: 'due' };
    if (diff <= 7) return { text: `Due in ${diff}d`, cls: 'due' };
    return { text: due.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), cls: 'cat' };
  }

  /* ---------------- ROUTER ---------------- */
  function goto(page) {
    if (!PAGE_META[page]) page = 'dashboard';
    ui.page = page;
    $$('.page').forEach(p => p.classList.toggle('active', p.id === `page-${page}`));
    $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === page));
    const [title, sub] = PAGE_META[page];
    const hour = new Date().getHours();
    const greet = page === 'dashboard'
      ? `${hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'}${state.settings.name ? ', ' + state.settings.name : ''}`
      : title;
    $('#pageTitle').textContent = greet;
    $('#pageSubtitle').textContent = page === 'dashboard' ? new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + sub : sub;
    closeSidebar();
    if (page === 'dashboard') drawChartIfVisible();
    window.scrollTo({ top: 0, behavior: state.settings.reduceMotion ? 'auto' : 'smooth' });
    history.replaceState(null, '', '#' + page);
  }

  /* ---------------- SIDEBAR ---------------- */
  const openSidebar = () => { $('#sidebar').classList.add('open'); $('#scrim').classList.add('on'); };
  const closeSidebar = () => { $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('on'); };

  /* ---------------- THEME ---------------- */
  function applyTheme() {
    const t = state.settings.theme;
    document.documentElement.dataset.theme = t;
    $('#themeIcon').textContent = t === 'dark' ? '☀️' : '🌙';
    $('#themeLabel').textContent = t === 'dark' ? 'Light mode' : 'Dark mode';
    $('#settingsTheme').textContent = t === 'dark' ? '☀️ Light' : '🌙 Dark';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = t === 'dark' ? '#0B0E1A' : '#F6F7FC';
    document.documentElement.classList.toggle('reduce-motion', !!state.settings.reduceMotion);
    if (ui.page === 'dashboard') renderChart();
  }
  function toggleTheme() {
    state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
    save(); applyTheme();
    toast(state.settings.theme === 'dark' ? 'Dark mode on 🌙' : 'Light mode on ☀️');
  }

  /* ---------------- STATS ---------------- */
  function renderStats() {
    const today = ymd();
    const doneTasks = tasksDoneOn(today);
    const focusMin = focusMinutesOn(today);
    const goalFocus = 120, goalTasks = 5;
    $('#statTasks').textContent = doneTasks;
    $('#statFocus').textContent = focusMin >= 60 ? `${(focusMin / 60).toFixed(1).replace('.0', '')}h` : `${focusMin}m`;
    $('#statHabits').textContent = habitsPctToday() + '%';
    const st = streak();
    $('#statStreak').textContent = st;

    $('#barTasks').style.width = clamp(doneTasks / goalTasks * 100, 0, 100) + '%';
    $('#barFocus').style.width = clamp(focusMin / goalFocus * 100, 0, 100) + '%';
    $('#barHabits').style.width = habitsPctToday() + '%';
    $('#barStreak').style.width = clamp(st / 30 * 100, 0, 100) + '%';

    const yd = ymd(addDays(new Date(), -1));
    const dT = doneTasks - tasksDoneOn(yd), dF = focusMin - focusMinutesOn(yd);
    $('#deltaTasks').textContent = dT === 0 ? 'same as yesterday' : dT > 0 ? `+${dT} vs yesterday` : `${dT} vs yesterday`;
    $('#deltaFocus').textContent = dF === 0 ? 'same as yesterday' : dF > 0 ? `+${dF}m vs yesterday` : `${dF}m vs yesterday`;
    const hPct = habitsPctToday();
    $('#deltaHabits').textContent = hPct === 100 ? 'all done 🎉' : hPct >= 50 ? 'good progress' : 'keep going';

    $('#streakDays').textContent = st;
    $('#streakRing').style.strokeDashoffset = String(213.6 - 213.6 * clamp(st / 30, 0, 1));
    $('#streakText').textContent = !state.habits.length
      ? 'Add a habit to start your streak 🔥'
      : st === 0 ? 'Complete a habit today to start your streak 🔥'
      : `${st}-day streak — best is ${bestStreak()} days 🔥`;

    $('#taskBadge').textContent = state.tasks.filter(t => !t.done).length;
    $('#habitBadge').textContent = state.habits.filter(h => !habitDone(h)).length;
    $('#todayFocusMin').textContent = `${focusMin} min`;
    $('#sessionCount').textContent = state.timer.sessionCount || 1;
    $('#statStreak').parentElement.querySelector('.stat-delta').textContent = `best ${bestStreak()}`;
  }

  /* ---------------- CHART ---------------- */
  function weekSeries() {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = addDays(new Date(), -i);
      const key = ymd(d);
      out.push({
        key,
        label: d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 3),
        focus: focusMinutesOn(key),
        tasks: tasksDoneOn(key),
        isToday: key === ymd()
      });
    }
    return out;
  }
  function renderChart() {
    const cv = $('#weekChart');
    if (!cv || !cv.offsetParent) return;
    const data = weekSeries();
    const total = data.reduce((a, d) => a + d.focus, 0);
    $('#weekTotal').textContent = `${total} min total`;

    const dpr = window.devicePixelRatio || 1;
    const cssW = cv.clientWidth || 500;
    const cssH = 220;
    cv.style.height = cssH + 'px';
    cv.width = cssW * dpr; cv.height = cssH * dpr;
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const styles = getComputedStyle(document.documentElement);
    const gridC = styles.getPropertyValue('--border').trim() || 'rgba(255,255,255,.08)';
    const textC = styles.getPropertyValue('--text-3').trim() || '#888';
    const violet = '#6D5DF6', teal = '#00C2A8';

    const padL = 34, padR = 10, padT = 16, padB = 30;
    const w = cssW - padL - padR, h = cssH - padT - padB;
    const maxFocus = Math.max(60, ...data.map(d => d.focus));
    const maxTasks = Math.max(4, ...data.map(d => d.tasks));
    const niceMax = Math.ceil(maxFocus / 30) * 30;

    // grid
    ctx.font = '11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) {
      const y = padT + h - (h * i / 4);
      ctx.strokeStyle = gridC; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padL, y + .5); ctx.lineTo(cssW - padR, y + .5); ctx.stroke();
      ctx.fillStyle = textC;
      ctx.fillText(String(Math.round(niceMax * i / 4)), padL - 8, y);
    }

    const bandW = w / data.length;
    const barW = Math.min(26, bandW * 0.34);

    data.forEach((d, i) => {
      const cx = padL + bandW * i + bandW / 2;
      // focus bar
      const fh = Math.max(d.focus > 0 ? 4 : 0, (d.focus / niceMax) * h);
      const fx = cx - barW - 2;
      const grad = ctx.createLinearGradient(0, padT + h - fh, 0, padT + h);
      grad.addColorStop(0, d.isToday ? '#8B7CFF' : violet);
      grad.addColorStop(1, 'rgba(109,93,246,.28)');
      ctx.fillStyle = grad;
      roundRect(ctx, fx, padT + h - fh, barW, fh, 6);
      // tasks bar
      const th = Math.max(d.tasks > 0 ? 4 : 0, (d.tasks / maxTasks) * h * 0.8);
      ctx.fillStyle = d.isToday ? teal : 'rgba(0,194,168,.55)';
      roundRect(ctx, cx + 2, padT + h - th, barW, th, 6);
      // day label
      ctx.fillStyle = d.isToday ? (styles.getPropertyValue('--text').trim() || '#fff') : textC;
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.font = `${d.isToday ? '700' : '500'} 11px Inter, system-ui, sans-serif`;
      ctx.fillText(d.label, cx, padT + h + 10);
    });

    // trend line for focus
    ctx.beginPath();
    data.forEach((d, i) => {
      const cx = padL + bandW * i + bandW / 2;
      const y = padT + h - (d.focus / niceMax) * h;
      i ? ctx.lineTo(cx, y) : ctx.moveTo(cx, y);
    });
    ctx.strokeStyle = 'rgba(139,124,255,.5)'; ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
  }
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath(); ctx.fill();
  }
  const drawChartIfVisible = () => requestAnimationFrame(renderChart);

  /* ---------------- TASKS ---------------- */
  function visibleTasks() {
    let list = [...state.tasks];
    if (ui.filter === 'active') list = list.filter(t => !t.done);
    if (ui.filter === 'done') list = list.filter(t => t.done);
    if (ui.search) {
      const q = ui.search.toLowerCase();
      list = list.filter(t => (t.title + ' ' + (t.notes || '') + ' ' + t.category + ' ' + t.priority).toLowerCase().includes(q));
    }
    const prio = { high: 0, medium: 1, low: 2 };
    if (ui.sort === 'priority') list.sort((a, b) => prio[a.priority] - prio[b.priority] || b.createdAt - a.createdAt);
    else if (ui.sort === 'due') list.sort((a, b) => (a.due || '9999') .localeCompare(b.due || '9999'));
    else list.sort((a, b) => b.createdAt - a.createdAt);
    return list.sort((a, b) => Number(a.done) - Number(b.done));
  }

  function taskHTML(t) {
    const due = dueLabel(t);
    return `<li class="task ${t.done ? 'done' : ''}" data-id="${t.id}">
      <button class="task-check" data-act="toggle" aria-label="${t.done ? 'Mark as not done' : 'Mark as done'}" aria-pressed="${t.done}">✓</button>
      <div class="task-body">
        <div class="task-title">${esc(t.title)}</div>
        ${t.notes ? `<div class="task-notes">${esc(t.notes)}</div>` : ''}
        <div class="task-meta">
          <span class="tag ${t.priority}">${t.priority}</span>
          <span class="tag cat">${esc(t.category)}</span>
          ${due ? `<span class="tag ${due.cls}">${due.text}</span>` : ''}
          ${t.focusMin ? `<span class="tag focus-min">◎ ${t.focusMin}m focused</span>` : ''}
        </div>
      </div>
      <div class="task-actions">
        <button class="icon-btn" data-act="focus" title="Focus on this">◎</button>
        <button class="icon-btn" data-act="edit" title="Edit">✎</button>
        <button class="icon-btn" data-act="del" title="Delete">🗑</button>
      </div>
    </li>`;
  }

  function renderTasks() {
    const list = visibleTasks();
    const box = $('#taskList');
    box.innerHTML = list.map(taskHTML).join('');
    $('#taskEmpty').hidden = list.length > 0;
    if (ui.filter === 'all' && !list.length) {
      $('#taskEmpty strong').textContent = ui.search ? 'No matches' : 'No tasks yet';
      $('#taskEmpty p').textContent = ui.search ? 'Try a different search word.' : 'Add your first task and get into flow.';
    }
    renderToday();
    renderStats();
  }

  function renderToday() {
    const list = state.tasks.filter(t => !t.done).sort((a, b) => {
      const p = { high: 0, medium: 1, low: 2 };
      return p[a.priority] - p[b.priority] || (a.due || '9999').localeCompare(b.due || '9999');
    }).slice(0, 5);
    $('#todayList').innerHTML = list.map(t => {
      const due = dueLabel(t);
      return `<li class="mini-item" data-id="${t.id}">
        <button class="task-check" data-act="toggle" aria-label="Complete task">✓</button>
        <strong>${esc(t.title)}</strong>
        <small>${due ? esc(due.text) : esc(t.category)}</small>
      </li>`;
    }).join('');
    $('#todayEmpty').hidden = list.length > 0;
    $('#todayList').hidden = list.length === 0;
  }

  function addTask(data) {
    state.tasks.unshift({
      id: uid(), title: data.title.trim(), notes: (data.notes || '').trim(),
      priority: data.priority, category: data.category, due: data.due || '',
      done: false, createdAt: Date.now(), completedAt: null, focusMin: 0
    });
    save(); renderTasks(); renderFocusTaskSelect();
    toast('Task added ✓');
  }
  function updateTask(id, patch) {
    const t = state.tasks.find(x => x.id === id); if (!t) return;
    Object.assign(t, patch); save(); renderTasks(); renderFocusTaskSelect();
  }
  function toggleTask(id) {
    const t = state.tasks.find(x => x.id === id); if (!t) return;
    t.done = !t.done;
    t.completedAt = t.done ? Date.now() : null;
    save(); renderTasks();
    if (t.done) { chime('done'); if (state.tasks.length && state.tasks.every(x => x.done)) confetti(140); toast('Nice — task complete ✓'); }
  }
  function deleteTask(id) {
    state.tasks = state.tasks.filter(t => t.id !== id);
    save(); renderTasks(); renderFocusTaskSelect(); toast('Task deleted');
  }

  function openTaskModal(task = null) {
    ui.editingTask = task ? task.id : null;
    $('#taskModalTitle').textContent = task ? 'Edit task' : 'New task';
    $('#fTitle').value = task ? task.title : '';
    $('#fNotes').value = task ? task.notes || '' : '';
    $('#fPriority').value = task ? task.priority : 'medium';
    $('#fCategory').value = task ? task.category : 'Work';
    $('#fDue').value = task ? task.due || '' : ymd();
    openModal('taskModal');
    setTimeout(() => $('#fTitle').focus(), 60);
  }

  /* ---------------- HABITS ---------------- */
  function habitStreak(h) {
    let n = 0;
    const today = new Date();
    const startOffset = habitDone(h) ? 0 : 1;
    if (!habitDone(h, ymd(addDays(today, -startOffset)))) return 0;
    for (let i = startOffset; i < 400; i++) {
      if (habitDone(h, ymd(addDays(today, -i)))) n++; else break;
    }
    return n;
  }
  function renderHabits() {
    const grid = $('#habitGrid');
    grid.innerHTML = state.habits.map(h => {
      const count = habitCount(h), goal = h.goal || 1;
      const done = count >= goal;
      const dots = Array.from({ length: goal }, (_, i) => `<i class="${i < count ? 'on' : ''}"></i>`).join('');
      return `<article class="habit-card ${done ? 'complete' : ''}" data-id="${h.id}">
        <div class="habit-top">
          <span class="habit-emoji">${esc(h.icon || '🌱')}</span>
          <button class="icon-btn" data-act="delHabit" aria-label="Delete habit">🗑</button>
        </div>
        <h4>${esc(h.name)}</h4>
        <span class="habit-streak">🔥 ${habitStreak(h)} day streak · ${count}/${goal} today</span>
        <div class="habit-dots">${dots}</div>
        <div class="habit-foot">
          <button class="btn ${done ? 'btn-ghost' : 'btn-primary'} btn-sm" data-act="checkHabit">${done ? '✓ Done today' : '+ Check in'}</button>
          ${done ? '<button class="btn btn-ghost btn-sm" data-act="undoHabit">Undo</button>' : ''}
        </div>
      </article>`;
    }).join('');
    $('#habitEmpty').hidden = state.habits.length > 0;
    renderHabitMini(); renderStats();
  }
  function renderHabitMini() {
    $('#habitMini').innerHTML = state.habits.map(h => {
      const done = habitDone(h);
      return `<li class="mini-item" data-id="${h.id}" data-act="checkMini">
        <span class="task-check" style="${done ? 'background:linear-gradient(140deg,var(--violet),var(--teal));border-color:transparent;color:#fff' : ''}">✓</span>
        <strong style="${done ? 'text-decoration:line-through;color:var(--text-3)' : ''}">${esc(h.icon || '🌱')} ${esc(h.name)}</strong>
        <small>${habitCount(h)}/${h.goal || 1}</small>
      </li>`;
    }).join('');
    $('#habitMini').hidden = false;
    if (!state.habits.length) $('#habitMini').innerHTML = '<li class="hint" style="padding:8px">No habits yet — add one to build your streak.</li>';
  }
  function checkHabit(id, delta = 1) {
    const h = state.habits.find(x => x.id === id); if (!h) return;
    h.history = h.history || {};
    const today = ymd();
    const goal = h.goal || 1;
    const prev = habitCount(h);
    if (delta > 0 && prev >= goal) { toast('Already done today ✓'); return; }
    h.history[today] = clamp(prev + delta, 0, goal);
    save(); renderHabits(); renderStats();
    if (h.history[today] >= goal && prev < goal) {
      chime('done');
      if (state.habits.every(x => habitDone(x))) { confetti(120); toast('All habits done — perfect day! 🎉'); }
      else toast('Habit checked ✓');
    }
  }
  function deleteHabit(id) {
    state.habits = state.habits.filter(h => h.id !== id);
    save(); renderHabits(); toast('Habit removed');
  }

  /* ---------------- FOCUS ---------------- */
  let timer = { seconds: MODES.focus.mins * 60, total: MODES.focus.mins * 60, running: false, tick: null };

  function setMode(mode) {
    stopTimer();
    state.timer.mode = mode;
    timer = { seconds: MODES[mode].mins * 60, total: MODES[mode].mins * 60, running: false, tick: null };
    $$('#timerModes button').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
    $('#timerToggle').textContent = MODES[mode].btn;
    $('#timerLabel').textContent = MODES[mode].label;
    paintTimer();
  }
  function paintTimer() {
    const m = Math.floor(timer.seconds / 60), s = timer.seconds % 60;
    $('#timerText').textContent = `${pad(m)}:${pad(s)}`;
    const p = 1 - timer.seconds / timer.total;
    $('#timerRing').style.strokeDashoffset = String(615.7 * (1 - p));
    $('#timerRing').style.stroke = state.timer.mode === 'focus' ? 'var(--violet)' : 'var(--teal)';
    $('.timer-ring-wrap').classList.toggle('running', timer.running);
    document.title = timer.running ? `${pad(m)}:${pad(s)} · Flowra` : 'Flowra — Focus, Tasks & Habits in Flow';
  }
  function startTimer() {
    if (timer.running) { pauseTimer(); return; }
    timer.running = true;
    $('#timerToggle').textContent = '⏸ Pause';
    $('#timerLabel').textContent = state.timer.mode === 'focus' ? 'Stay in flow…' : 'Rest your mind…';
    timer.tick = setInterval(() => {
      timer.seconds--;
      if (timer.seconds <= 0) { finishTimer(); return; }
      paintTimer();
    }, 1000);
    paintTimer();
  }
  function pauseTimer() {
    timer.running = false;
    clearInterval(timer.tick); timer.tick = null;
    $('#timerToggle').textContent = state.timer.mode === 'focus' ? '▶ Resume focus' : '▶ Resume break';
    $('#timerLabel').textContent = 'Paused';
    paintTimer();
  }
  function stopTimer() { clearInterval(timer.tick); timer.tick = null; timer.running = false; }
  function resetTimer() {
    stopTimer();
    timer.seconds = timer.total;
    $('#timerToggle').textContent = MODES[state.timer.mode].btn;
    $('#timerLabel').textContent = MODES[state.timer.mode].label;
    paintTimer(); toast('Timer reset');
  }
  function finishTimer() {
    stopTimer(); paintTimer();
    chime('done');
    const mode = state.timer.mode;
    const mins = MODES[mode].mins;
    state.sessions.unshift({ id: uid(), type: mode, minutes: mins, taskId: state.timer.linkedTask || '', at: Date.now() });
    state.sessions = state.sessions.slice(0, 60);
    if (mode === 'focus') {
      const t = state.tasks.find(x => x.id === state.timer.linkedTask);
      if (t) t.focusMin = (t.focusMin || 0) + mins;
      state.timer.sessionCount = (state.timer.sessionCount || 1) + 1;
      confetti(120);
      toast(`Focus block complete — ${mins} minutes ✓`);
    } else {
      toast('Break is over — ready for another round?');
    }
    save();
    setMode(mode);
    renderStats(); renderSessions(); renderTasks(); renderFocusTaskSelect();
  }
  function renderSessions() {
    const box = $('#sessionList');
    const list = state.sessions.slice(0, 6);
    $('#sessionEmpty').hidden = list.length > 0;
    box.hidden = list.length === 0;
    box.innerHTML = list.map(s => {
      const t = state.tasks.find(x => x.id === s.taskId);
      const when = new Date(s.at);
      const isToday = ymd(when) === ymd();
      return `<li class="mini-item">
        <span class="stat-ico ${s.type === 'focus' ? 'violet' : 'teal'}" style="width:26px;height:26px;font-size:11px;border-radius:8px">${s.type === 'focus' ? '◎' : '☕'}</span>
        <strong>${s.type === 'focus' ? `Focus · ${s.minutes}m` : `Break · ${s.minutes}m`}</strong>
        <small>${t ? esc(t.title.slice(0, 18)) : isToday ? when.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : when.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</small>
      </li>`;
    }).join('');
  }
  function renderFocusTaskSelect() {
    const sel = $('#focusTaskSelect');
    const open = state.tasks.filter(t => !t.done);
    const opts = ['<option value="">— No task —</option>', ...open.map(t => `<option value="${t.id}">${esc(t.title)}</option>`)];
    sel.innerHTML = opts.join('');
    sel.value = open.some(t => t.id === state.timer.linkedTask) ? state.timer.linkedTask : '';
  }

  /* ---------------- JOURNAL ---------------- */
  function renderJournal() {
    const today = ymd();
    const entry = state.journal[today] || { mood: '', text: '' };
    $('#journalDate').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    $('#journalText').value = entry.text || '';
    $$('#moodRow button').forEach(b => b.classList.toggle('active', b.dataset.mood === entry.mood));
    $('#moodChip').textContent = entry.mood ? `Feeling ${entry.mood}` : 'How do you feel?';
    $('#journalSaved').textContent = entry.updatedAt ? `Saved ${new Date(entry.updatedAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}` : 'Not saved yet';
    const keys = Object.keys(state.journal).filter(k => (state.journal[k].text || '').trim()).sort().reverse();
    $('#journalEmpty').hidden = keys.length > 0;
    $('#journalList').hidden = keys.length === 0;
    $('#journalList').innerHTML = keys.slice(0, 20).map(k => {
      const e = state.journal[k];
      return `<li class="journal-item"><div class="journal-item-head"><span>${new Date(k + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })} ${e.mood || ''}</span><span>${new Date(e.updatedAt || Date.now()).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span></div><p>${esc(e.text)}</p></li>`;
    }).join('');
  }

  /* ---------------- MODAL ---------------- */
  function openModal(id) { const m = $('#' + id); m.hidden = false; document.body.style.overflow = 'hidden'; }
  function closeModal(id) { const m = $('#' + id); if (m) m.hidden = true; document.body.style.overflow = ''; }
  function closeAllModals() { $$('.modal-backdrop').forEach(m => m.hidden = true); document.body.style.overflow = ''; }

  /* ---------------- SEARCH ---------------- */
  function handleSearch(q) {
    ui.search = q.trim();
    if (ui.search && ui.page !== 'tasks') goto('tasks');
    renderTasks();
  }

  /* ---------------- RENDER ALL ---------------- */
  function renderAll() {
    applyTheme(); renderStats(); renderTasks(); renderHabits();
    renderSessions(); renderFocusTaskSelect(); renderJournal(); renderChart();
    $('#nameInput').value = state.settings.name || '';
    $('#reduceMotion').checked = !!state.settings.reduceMotion;
    $('#timerSound').checked = state.settings.sound !== false;
    $('#avatar').textContent = (state.settings.name || 'N').trim().charAt(0).toUpperCase() || 'N';
    $('#quoteText').textContent = QUOTES[0][0];
    $('#quoteAuthor').textContent = '— ' + QUOTES[0][1];
  }

  /* ---------------- EVENTS ---------------- */
  function bind() {
    // nav
    $('#mainNav').addEventListener('click', e => {
      const b = e.target.closest('.nav-item'); if (b) goto(b.dataset.page);
    });
    document.addEventListener('click', e => {
      const g = e.target.closest('[data-goto]');
      if (g) { goto(g.dataset.goto); }
    });
    $('#menuBtn').addEventListener('click', openSidebar);
    $('#sidebarClose').addEventListener('click', closeSidebar);
    $('#scrim').addEventListener('click', closeSidebar);
    $$('[data-close]').forEach(b => b.addEventListener('click', () => closeModal(b.dataset.close)));
    $$('.modal-backdrop').forEach(m => m.addEventListener('click', e => { if (e.target === m) closeAllModals(); }));

    // theme
    $('#themeToggle').addEventListener('click', toggleTheme);
    $('#settingsTheme').addEventListener('click', toggleTheme);

    // tasks
    $('#quickAddBtn').addEventListener('click', () => openTaskModal());
    $('#addTaskBtn').addEventListener('click', () => openTaskModal());
    $('#emptyAddBtn').addEventListener('click', () => openTaskModal());
    $('#taskFilter').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('#taskFilter button').forEach(x => x.classList.toggle('active', x === b));
      ui.filter = b.dataset.filter; renderTasks();
    });
    $('#taskSort').addEventListener('change', e => { ui.sort = e.target.value; renderTasks(); });
    $('#globalSearch').addEventListener('input', e => handleSearch(e.target.value));

    $('#taskForm').addEventListener('submit', e => {
      e.preventDefault();
      const data = {
        title: $('#fTitle').value, notes: $('#fNotes').value,
        priority: $('#fPriority').value, category: $('#fCategory').value, due: $('#fDue').value
      };
      if (!data.title.trim()) return;
      if (ui.editingTask) { updateTask(ui.editingTask, data); toast('Task updated ✓'); }
      else addTask(data);
      closeModal('taskModal'); e.target.reset();
    });

    $('#taskList').addEventListener('click', e => {
      const card = e.target.closest('.task'); if (!card) return;
      const btn = e.target.closest('[data-act]');
      const id = card.dataset.id;
      const act = btn ? btn.dataset.act : 'toggle';
      if (act === 'toggle') toggleTask(id);
      else if (act === 'del') deleteTask(id);
      else if (act === 'edit') openTaskModal(state.tasks.find(t => t.id === id));
      else if (act === 'focus') {
        state.timer.linkedTask = id; save();
        renderFocusTaskSelect(); goto('focus'); setMode('focus'); toast('Task linked — start your focus block ◎');
      }
    });
    $('#todayList').addEventListener('click', e => {
      const item = e.target.closest('.mini-item'); if (!item) return;
      toggleTask(item.dataset.id);
    });

    // habits
    $('#addHabitBtn').addEventListener('click', () => openModal('habitModal'));
    $('#emptyHabitBtn').addEventListener('click', () => openModal('habitModal'));
    $('#habitForm').addEventListener('submit', e => {
      e.preventDefault();
      const name = $('#hName').value.trim(); if (!name) return;
      state.habits.push({ id: uid(), name, icon: $('#hIcon').value.trim() || '🌱', goal: Number($('#hGoal').value), history: {}, createdAt: Date.now() });
      save(); renderHabits(); renderStats(); closeModal('habitModal');
      e.target.reset(); $('#hIcon').value = '🌱';
      toast('Habit created 🌱');
    });
    $('#habitGrid').addEventListener('click', e => {
      const card = e.target.closest('.habit-card'); if (!card) return;
      const act = (e.target.closest('[data-act]') || {}).dataset?.act || 'checkHabit';
      const id = card.dataset.id;
      if (act === 'checkHabit') checkHabit(id, 1);
      else if (act === 'undoHabit') checkHabit(id, -1);
      else if (act === 'delHabit') { if (confirm('Delete this habit? Its history will be removed.')) deleteHabit(id); }
    });
    $('#habitMini').addEventListener('click', e => {
      const item = e.target.closest('.mini-item'); if (item) checkHabit(item.dataset.id, 1);
    });

    // timer
    $('#timerModes').addEventListener('click', e => {
      const b = e.target.closest('button'); if (b) setMode(b.dataset.mode);
    });
    $('#timerToggle').addEventListener('click', startTimer);
    $('#timerReset').addEventListener('click', resetTimer);
    $('#timerSound').addEventListener('change', e => { state.settings.sound = e.target.checked; save(); });
    $('#focusTaskSelect').addEventListener('change', e => { state.timer.linkedTask = e.target.value; save(); });

    // journal
    $('#moodRow').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const today = ymd();
      const entry = state.journal[today] || { text: '' };
      entry.mood = entry.mood === b.dataset.mood ? '' : b.dataset.mood;
      entry.updatedAt = Date.now();
      state.journal[today] = entry;
      save(); renderJournal();
    });
    $('#saveJournal').addEventListener('click', () => {
      const today = ymd();
      const text = $('#journalText').value.trim();
      if (!text) { toast('Write something first ✎', 'bad'); return; }
      state.journal[today] = { ...(state.journal[today] || {}), text, updatedAt: Date.now() };
      save(); renderJournal(); toast('Journal saved ✓');
    });

    // settings
    $('#reduceMotion').addEventListener('change', e => {
      state.settings.reduceMotion = e.target.checked; save(); applyTheme();
      toast(e.target.checked ? 'Motion reduced' : 'Motion restored');
    });
    $('#nameInput').addEventListener('change', e => {
      state.settings.name = e.target.value.trim(); save();
      $('#avatar').textContent = (state.settings.name || 'N').charAt(0).toUpperCase();
      if (ui.page === 'dashboard') goto('dashboard');
      toast('Name saved');
    });
    $('#exportBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `flowra-backup-${ymd()}.json`;
      a.click(); URL.revokeObjectURL(a.href);
      toast('Backup exported ⬇');
    });
    $('#importFile').addEventListener('change', e => {
      const file = e.target.files[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result);
          if (!data || typeof data !== 'object') throw new Error('bad file');
          state = { ...defaults(), ...data, settings: { ...defaults().settings, ...(data.settings || {}) } };
          save(); renderAll(); setMode(state.timer.mode || 'focus'); toast('Backup imported ✓');
        } catch (err) { toast('Could not read that file', 'bad'); }
      };
      reader.readAsText(file); e.target.value = '';
    });
    $('#clearDoneBtn').addEventListener('click', () => {
      const n = state.tasks.filter(t => t.done).length;
      if (!n) { toast('No completed tasks', 'bad'); return; }
      if (!confirm(`Remove ${n} completed task(s)?`)) return;
      state.tasks = state.tasks.filter(t => !t.done);
      save(); renderTasks(); toast('Completed tasks cleared');
    });
    $('#resetBtn').addEventListener('click', () => {
      if (!confirm('Reset ALL Flowra data? This cannot be undone.')) return;
      localStorage.removeItem(STORE_KEY);
      state = defaults(); ui.editingTask = null;
      renderAll(); setMode('focus'); goto('dashboard');
      toast('All data reset');
    });

    // quotes
    $('#newQuote').addEventListener('click', () => {
      const q = QUOTES[Math.floor(Math.random() * QUOTES.length)];
      $('#quoteText').textContent = q[0];
      $('#quoteAuthor').textContent = '— ' + q[1];
    });
    $('#avatar').addEventListener('click', () => goto('settings'));

    // keyboard
    document.addEventListener('keydown', e => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
      if (e.key === 'Escape') { closeAllModals(); closeSidebar(); return; }
      if (typing) return;
      const pages = ['dashboard', 'tasks', 'focus', 'habits', 'journal', 'settings'];
      if (/^[1-6]$/.test(e.key)) { goto(pages[Number(e.key) - 1]); return; }
      if (e.key.toLowerCase() === 'n') { e.preventDefault(); openTaskModal(); return; }
      if (e.code === 'Space' && ui.page === 'focus') { e.preventDefault(); startTimer(); }
    });

    // window
    let rz;
    window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(renderChart, 160); });
    window.addEventListener('hashchange', () => goto(location.hash.slice(1) || 'dashboard'));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) { renderStats(); renderChart(); }
    });
  }

  /* ---------------- BOOT ---------------- */
  function init() {
    load();
    bind();
    setMode(state.timer.mode || 'focus');
    renderAll();
    goto((location.hash || '#dashboard').slice(1));
    // seed a friendly first-run experience
    if (!state.tasks.length && !state.habits.length && !localStorage.getItem(STORE_KEY + '.seeded')) {
      state.tasks = [
        { id: uid(), title: 'Plan my day in Flowra', notes: 'Pick 3 things that move the needle.', priority: 'high', category: 'Personal', due: ymd(), done: false, createdAt: Date.now() - 3000, completedAt: null, focusMin: 0 },
        { id: uid(), title: 'Finish the project draft', notes: 'One focus block of 25 minutes.', priority: 'medium', category: 'Work', due: ymd(), done: false, createdAt: Date.now() - 2000, completedAt: null, focusMin: 0 }
      ];
      state.habits = [
        { id: uid(), name: 'Drink 8 glasses of water', icon: '💧', goal: 1, history: {}, createdAt: Date.now() },
        { id: uid(), name: 'Read 10 pages', icon: '📖', goal: 1, history: {}, createdAt: Date.now() }
      ];
      localStorage.setItem(STORE_KEY + '.seeded', '1');
      save(); renderAll();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
