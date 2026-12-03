/* ============================================================
   FLOWRA — Buddy
   A soft-toy companion that answers from Flowra's own guide
   library. Everything happens on the device: no network, no
   model, no account. It is a friendly librarian, not a doctor.
   ============================================================ */
(function (global) {
  'use strict';

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  /* ---------------------------------------------------------
     The toys. Four soft characters, each with four moods.
     --------------------------------------------------------- */
  const TOYS = {
    momo:  { name: 'Momo',  role: 'Soft and steady',   body: '#F7C6D9', shade: '#EFA7C3', accent: '#B9C7A3' },
    pea:   { name: 'Pea',   role: 'Quiet listener',    body: '#D3E3C6', shade: '#B0C79C', accent: '#8FAE7C' },
    mochi: { name: 'Mochi', role: 'Warm hug',          body: '#F4E0C9', shade: '#E6C6A2', accent: '#D9A97E' },
    lulu:  { name: 'Lulu',  role: 'Sleepy friend',     body: '#DFD5F3', shade: '#C4B5E6', accent: '#A996D6' }
  };
  const ORDER = ['momo', 'pea', 'mochi', 'lulu'];

  function face(state) {
    // eyes + mouth per mood
    if (state === 'sleepy') {
      return `<path d="M44 56q5 4 10 0" stroke="#4A3F44" stroke-width="2.6" fill="none" stroke-linecap="round"/>
              <path d="M66 56q5 4 10 0" stroke="#4A3F44" stroke-width="2.6" fill="none" stroke-linecap="round"/>
              <path d="M54 68q6 3 12 0" stroke="#4A3F44" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    }
    if (state === 'think') {
      return `<circle cx="49" cy="54" r="3.1" fill="#4A3F44"/><circle cx="71" cy="54" r="3.1" fill="#4A3F44"/>
              <circle cx="49" cy="52" r="1" fill="#fff" opacity=".9"/><circle cx="71" cy="52" r="1" fill="#fff" opacity=".9"/>
              <path d="M55 68q5 2 10 0" stroke="#4A3F44" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    }
    if (state === 'worry') {
      return `<circle cx="49" cy="55" r="3" fill="#4A3F44"/><circle cx="71" cy="55" r="3" fill="#4A3F44"/>
              <path d="M44 47q5-3 9 0" stroke="#4A3F44" stroke-width="2.2" fill="none" stroke-linecap="round"/>
              <path d="M67 47q5-3 9 0" stroke="#4A3F44" stroke-width="2.2" fill="none" stroke-linecap="round"/>
              <path d="M54 69q6-4 12 0" stroke="#4A3F44" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    }
    if (state === 'happy') {
      return `<path d="M44 55q5-6 10 0" stroke="#4A3F44" stroke-width="2.6" fill="none" stroke-linecap="round"/>
              <path d="M66 55q5-6 10 0" stroke="#4A3F44" stroke-width="2.6" fill="none" stroke-linecap="round"/>
              <path d="M52 66q8 9 16 0" stroke="#4A3F44" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
    }
    return `<circle cx="49" cy="55" r="3.2" fill="#4A3F44"/><circle cx="71" cy="55" r="3.2" fill="#4A3F44"/>
            <circle cx="48" cy="53" r="1" fill="#fff" opacity=".85"/><circle cx="70" cy="53" r="1" fill="#fff" opacity=".85"/>
            <path d="M53 66q7 6 14 0" stroke="#4A3F44" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  }

  function shape(kind, toy, state) {
    const body = toy.body;
    const shade = toy.shade;
    const blush = `<ellipse cx="40" cy="64" rx="6" ry="3.6" fill="#F58DAE" opacity=".45"/>
                   <ellipse cx="80" cy="64" rx="6" ry="3.6" fill="#F58DAE" opacity=".45"/>`;

    if (kind === 'bunny') {
      return `<g class="toy-ears">
          <ellipse cx="46" cy="24" rx="8.5" ry="19" fill="${shade}" transform="rotate(-9 46 24)"/>
          <ellipse cx="74" cy="24" rx="8.5" ry="19" fill="${shade}" transform="rotate(9 74 24)"/>
          <ellipse cx="46" cy="25" rx="4" ry="12" fill="#F6D9E2" transform="rotate(-9 46 25)"/>
          <ellipse cx="74" cy="25" rx="4" ry="12" fill="#F6D9E2" transform="rotate(9 74 25)"/>
        </g>
        <ellipse cx="60" cy="72" rx="34" ry="32" fill="${body}"/>
        <ellipse cx="52" cy="58" rx="16" ry="12" fill="#fff" opacity=".35"/>`;
    }
    if (kind === 'bear') {
      return `<g class="toy-ears">
          <circle cx="34" cy="40" r="12" fill="${shade}"/><circle cx="86" cy="40" r="12" fill="${shade}"/>
          <circle cx="34" cy="40" r="6" fill="#F6DCC4"/><circle cx="86" cy="40" r="6" fill="#F6DCC4"/>
        </g>
        <ellipse cx="60" cy="72" rx="33" ry="31" fill="${body}"/>
        <ellipse cx="60" cy="82" rx="17" ry="12" fill="#FBF0E3"/>
        <ellipse cx="52" cy="58" rx="15" ry="11" fill="#fff" opacity=".35"/>`;
    }
    if (kind === 'cloud') {
      return `<g class="toy-puffs">
          <circle cx="38" cy="62" r="16" fill="${body}"/><circle cx="84" cy="62" r="16" fill="${body}"/>
          <circle cx="61" cy="48" r="20" fill="${body}"/><circle cx="61" cy="72" r="19" fill="${body}"/>
        </g>
        <ellipse cx="52" cy="56" rx="13" ry="9" fill="#fff" opacity=".4"/>`;
    }
    // blob (momo)
    return `<ellipse cx="60" cy="70" rx="34" ry="31" fill="${body}"/>
      <ellipse cx="51" cy="57" rx="15" ry="11" fill="#fff" opacity=".4"/>
      <g class="toy-sprout">
        <path d="M60 39v-9" stroke="${toy.accent}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M60 32c-6-1-9-5-9-9 5 0 9 3 9 9z" fill="${toy.accent}"/>
        <path d="M60 32c6-1 9-5 9-9-5 0-9 3-9 9z" fill="${toy.accent}" opacity=".75"/>
      </g>`;
  }

  function buddySVG(id, size, state) {
    const kind = id || 'momo';
    const toy = TOYS[kind] || TOYS.momo;
    const mood = state || 'idle';
    return `<svg class="toy toy-${esc(kind)} is-${esc(mood)}" viewBox="0 0 120 120" width="${size}" height="${size}"
      role="img" aria-label="${esc(toy.name)} the Flowra buddy" focusable="false">
      <g class="toy-body">${shape(kind, toy, mood)}</g>
      <g class="toy-face">${face(mood)}${blushSafe(mood)}</g>
    </svg>`;
  }

  function blushSafe() {
    return `<ellipse cx="41" cy="64" rx="5.5" ry="3.4" fill="#F58DAE" opacity=".4"/>
            <ellipse cx="79" cy="64" rx="5.5" ry="3.4" fill="#F58DAE" opacity=".4"/>`;
  }

  /* ---------------------------------------------------------
     State
     --------------------------------------------------------- */
  const buddy = {
    id: 'momo',
    state: 'idle',
    open: false,
    lastTopic: null,
    greeted: false
  };

  function store() { return global.FlowraStore; }
  function ui() { return global.FlowraUI; }

  function profile() {
    const s = store() && store().get();
    return (s && s.profile) || {};
  }

  function chosenId() {
    const saved = profile().buddy;
    return TOYS[saved] ? saved : 'momo';
  }

  function setToy(id, quiet) {
    if (!TOYS[id]) return;
    buddy.id = id;
    if (store()) store().update((s) => { s.profile.buddy = id; });
    paint();
    renderPicker();
    if (!quiet && ui()) {
      ui().feedback && ui().feedback('select');
      ui().toast && ui().toast(`${TOYS[id].name} is your buddy now`);
    }
  }

  /* ---------------------------------------------------------
     Rendering
     --------------------------------------------------------- */
  function paint() {
    const fab = $('#buddyFabAvatar');
    if (fab) fab.innerHTML = buddySVG(buddy.id, 34, buddy.open ? 'happy' : 'idle');
    const portrait = $('#buddyPortrait');
    if (portrait) portrait.innerHTML = buddySVG(buddy.id, 76, buddy.state);
    const name = $('#buddyTitle');
    if (name) name.textContent = TOYS[buddy.id].name;
    const role = $('#buddyRole');
    if (role) role.textContent = `${TOYS[buddy.id].role} · answers on this device`;
  }

  function setState(state, revertMs) {
    buddy.state = state;
    paint();
    if (revertMs) {
      global.setTimeout(() => {
        if (buddy.state === state) { buddy.state = 'idle'; paint(); }
      }, revertMs);
    }
  }

  function bubble(html, kind) {
    const el = document.createElement('div');
    el.className = `buddy-msg is-${kind || 'buddy'}`;
    el.innerHTML = html;
    const box = $('#buddyThread');
    if (box) {
      box.appendChild(el);
      box.scrollTop = box.scrollHeight;
    }
    return el;
  }

  function greeting() {
    const g = global.FlowraGuide;
    if (!g) return;
    let line = `Hi, I'm ${TOYS[buddy.id].name}. I explain what is happening and what usually helps — all from Flowra's own notes, on this phone.`;
    const hour = new Date().getHours();
    if (hour < 11) line = `Morning. I'm ${TOYS[buddy.id].name}. Ask me anything about today — I keep it simple.`;
    else if (hour > 21) line = `Late one? I'm ${TOYS[buddy.id].name}. I can keep this short so you can sleep.`;
    bubble(`<p>${esc(line)}</p>
      <p class="buddy-small">Not a doctor and not a chatbot online — if something feels wrong, please call a clinician.</p>`, 'buddy');
    const context = contextLine();
    if (context) bubble(`<p>${esc(context)}</p>`, 'buddy');
  }

  /* One line of "I have been paying attention" — from her own records only. */
  function contextLine() {
    const st = store() && store().get();
    const C = global.FlowraCycle;
    if (!st || !C || !st.meta || !st.meta.onboarded) return null;
    let info;
    try { info = C.dayInfo(C.ymd(new Date()), st.periods, st.profile); } catch (e) { return null; }
    if (!info || !info.hasData) return null;
    const today = C.ymd(new Date());
    const last = st.periods.slice().sort((a, b) => String(a.start).localeCompare(String(b.start))).pop();
    const gap = last ? Math.round((new Date(today + 'T00:00:00') - new Date(last.start + 'T00:00:00')) / 86400000) : null;
    const cycle = Number((st.profile && st.profile.cycleLength)) || 28;
    if (gap != null && gap - cycle >= 1 && !info.recordedPeriod) {
      const late = gap - cycle;
      return `Your period is ${late === 1 ? 'a day' : late + ' days'} past its usual date. Ask me “period late hai” — I will explain what can shift a cycle, and when a test is worth it.`;
    }
    if (info.recordedPeriod) return `You are on day ${info.cycleDay} of this period. I can help with pain, heavy flow, or food that keeps your iron up.`;
    const logged = (st.symptoms && st.symptoms[today]) || (st.flow && st.flow[today] ? ['flow'] : null);
    if (logged && logged.length) return `You already logged something today — thank you, that is the part that makes this useful. Day ${info.cycleDay}, ${String(info.phaseLabel || '').toLowerCase()}.`;
    return `Day ${info.cycleDay}, ${String(info.phaseLabel || '').toLowerCase()}. ${
      typeof info.daysToNextPeriod === 'number' && info.daysToNextPeriod > 0
        ? `About ${info.daysToNextPeriod} days until your next estimated start.` : ''}`.trim();
  }

  function chips() {
    const g = global.FlowraGuide;
    const box = $('#buddyChips');
    if (!g || !box) return;
    box.innerHTML = g.SUGGESTIONS.map((s) =>
      `<button class="buddy-chip" data-buddy-topic="${esc(s.topic)}">${esc(s.label)}</button>`
    ).join('');
  }

  function renderPicker() {
    const box = $('#buddyPicker');
    if (!box) return;
    box.innerHTML = ORDER.map((id) => `
      <button class="toy-pick ${id === buddy.id ? 'is-on' : ''}" data-buddy-pick="${id}" aria-pressed="${id === buddy.id}" aria-label="${esc(TOYS[id].name)}">
        ${buddySVG(id, 46, id === buddy.id ? 'happy' : 'idle')}
        <span>${esc(TOYS[id].name)}</span>
      </button>`).join('');
  }

  /* ---------------------------------------------------------
     Answering
     --------------------------------------------------------- */
  function answer(topicId) {
    const g = global.FlowraGuide;
    if (!g) return;
    const topic = g.TOPICS[topicId];
    if (!topic) return;
    buddy.lastTopic = topicId;

    bubble(authorCard(topic, topicId), 'buddy');
    setState(topic.flags && topic.flags.length > 2 ? 'worry' : 'happy', 2600);
    if (ui()) {
      ui().feedback && ui().feedback(topicId === 'pain' || topicId === 'bleed' ? 'warn' : 'select');
    }
  }

  function authorCard(topic, topicId) {
    const g = global.FlowraGuide;
    const rows = topic.body.map((row) =>
      `<li><strong>${esc(row[0])}</strong> ${esc(row[1])}</li>`).join('');
    const flags = (topic.flags || []).map((f) => `<li>${esc(f)}</li>`).join('');
    return `
      <div class="buddy-card">
        <div class="buddy-card-head">
          <span class="buddy-card-ico"><svg width="15" height="15"><use href="#${esc(topic.icon)}"/></svg></span>
          <div><strong>${esc(topic.title)}</strong><small>${esc(topic.sub || '')}</small></div>
        </div>
        <p class="buddy-opener">${esc(g.opener(topicId))}</p>
        <ul class="buddy-list">${rows}</ul>
        ${flags ? `<div class="buddy-flags"><strong>Get seen, sooner rather than later</strong><ul>${flags}</ul></div>` : ''}
        <p class="buddy-note">${esc(topic.ask || 'General information, not medical advice.')}</p>
        <div class="buddy-actions">
          <button class="btn-mini" data-act="open-timer">Comfort timer</button>
          <button class="btn-mini" data-act="open-care">Care guide</button>
          ${topicId === 'late' || topicId === 'pain' ? '<button class="btn-mini" data-act="open-sheet">Log today</button>' : ''}
        </div>
      </div>`;
  }

  /* tapping a suggestion shows it as your question, then answers it */
  function askTopic(topicId) {
    const g = global.FlowraGuide;
    const topic = g && g.TOPICS[topicId];
    if (!topic) return;
    const label = (g.SUGGESTIONS.find((s) => s.topic === topicId) || {}).label || topic.title;
    bubble(`<p>${esc(label)}</p>`, 'me');
    const done = typing();
    setState('think');
    global.setTimeout(() => {
      done();
      answer(topicId);
    }, 300);
  }

  function typing() {
    const el = bubble('<span class="dot"></span><span class="dot"></span><span class="dot"></span>', 'typing');
    return () => el.remove();
  }

  function ask(query) {
    const text = String(query || '').trim();
    if (!text) return;
    bubble(`<p>${esc(text)}</p>`, 'me');
    setState('think');
    const done = typing();
    global.setTimeout(() => {
      done();
      const g = global.FlowraGuide;
      const topicId = g ? g.matchTopic(text) : null;
      if (topicId) {
        answer(topicId);
      } else {
        setState('worry', 2200);
        bubble(`<p>I did not find that in my notes. I can help with: period late, pain, heavy bleeding, food, movement, what your body is doing, or “something happened”.</p>
          <p class="buddy-small">If it feels urgent, please call a clinician instead of asking me.</p>`, 'buddy');
        if (ui()) ui().feedback && ui().feedback('warn');
      }
    }, 320);
  }

  /* ---------------------------------------------------------
     Open / close
     --------------------------------------------------------- */
  function open(topicId) {
    const sheet = $('#buddy');
    if (!sheet) return;
    buddy.open = true;
    paint();
    sheet.hidden = false;
    const appEl = $('#app');
    if (appEl) appEl.setAttribute('inert', '');
    global.requestAnimationFrame(() => sheet.classList.add('is-open'));
    document.body.style.overflow = 'hidden';
    if (!buddy.greeted) {
      buddy.greeted = true;
      greeting();
    }
    chips();
    if (topicId) global.setTimeout(() => askTopic(topicId), 160);
    if (ui()) {
      ui().feedback && ui().feedback('open');
      ui().sound && ui().sound('pop');
    }
    const input = $('#buddyAsk');
    if (input) global.setTimeout(() => { try { input.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 260);
  }

  function close() {
    const sheet = $('#buddy');
    if (!sheet) return;
    buddy.open = false;
    sheet.classList.remove('is-open');
    const appEl = $('#app');
    if (appEl) appEl.removeAttribute('inert');
    document.body.style.overflow = '';
    buddyCloseTimer && global.clearTimeout(buddyCloseTimer);
    buddyCloseTimer = global.setTimeout(() => { sheet.hidden = true; buddyCloseTimer = null; }, 300);
    paint();
    if (ui()) ui().feedback && ui().feedback('close');
  }
  let buddyCloseTimer = null;

  const isOpen = () => {
    const sheet = $('#buddy');
    return !!(sheet && !sheet.hidden && sheet.classList.contains('is-open'));
  };

  /* ---------------------------------------------------------
     Wiring
     --------------------------------------------------------- */
  function bind() {
    buddy.id = chosenId();
    paint();
    renderPicker();
    chips();

    const sheet = $('#buddy');
    if (sheet) {
      sheet.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-buddy-topic]');
        if (chip) { askTopic(chip.dataset.buddyTopic); return; }
        // actions inside a reply (timer, care guide, log) hand over to the app
        if (e.target.closest('[data-act]')) { close(); return; }
        if (e.target.closest('.sheet-grab')) { close(); }
      });
    }

    const picker = $('#buddyPicker');
    if (picker) {
      picker.addEventListener('click', (e) => {
        const b = e.target.closest('[data-buddy-pick]');
        if (b) setToy(b.dataset.buddyPick);
      });
    }

    const form = $('#buddyForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = $('#buddyAsk');
        const value = input ? input.value : '';
        if (input) input.value = '';
        ask(value);
      });
    }
  }

  global.FlowraBuddy = {
    bind, open, close, ask, askTopic, answer, setToy, paint, renderPicker,
    isOpen, TOYS, buddy,
    svg: buddySVG,
    get id() { return buddy.id; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
