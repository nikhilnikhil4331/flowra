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
    lulu:  { name: 'Lulu',  role: 'Sleepy friend',     body: '#DFD5F3', shade: '#C4B5E6', accent: '#A996D6' },
    bunny: { name: 'Juno',  role: 'Gentle helper',     body: '#F3DCCB', shade: '#E4C2A9', accent: '#C98B6B' },
    cloud: { name: 'Nimbu', role: 'Calm company',      body: '#DCE8F2', shade: '#BFD4E6', accent: '#8FB0C9' },
    cat:   { name: 'Miu',   role: 'Curious friend',    body: '#F6D5B8', shade: '#E8B98F', accent: '#C98F5E' },
    star:  { name: 'Tara',  role: 'Bright and warm',   body: '#FBEBB5', shade: '#F2D98A', accent: '#D9B44A' }
  };
  const ORDER = ['momo', 'pea', 'mochi', 'lulu', 'bunny', 'cloud', 'cat', 'star'];

  function face(state) {
    if (state === 'hello') {
      return `<path d="M44 56q5-4 10 0" stroke="#4A3F44" stroke-width="2.6" fill="none" stroke-linecap="round"/>
              <path d="M66 56q5-4 10 0" stroke="#4A3F44" stroke-width="2.6" fill="none" stroke-linecap="round"/>
              <path d="M52 67q8 7 16 0" stroke="#4A3F44" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    }
    if (state === 'sad') {
      return `<path d="M44 52q5 4 10 0" stroke="#4A3F44" stroke-width="2.6" fill="none" stroke-linecap="round"/>
              <path d="M66 52q5 4 10 0" stroke="#4A3F44" stroke-width="2.6" fill="none" stroke-linecap="round"/>
              <path d="M53 70q7-5 14 0" stroke="#4A3F44" stroke-width="2.4" fill="none" stroke-linecap="round"/>
              <ellipse cx="45" cy="61" rx="2.2" ry="3" fill="#8FBFE0" opacity=".9"/>`;
    }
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
    if (kind === 'cat') {
      return `<g class="toy-ears">
          <path d="M34 44l2-16 15 9z" fill="${shade}"/><path d="M86 44l-2-16-15 9z" fill="${shade}"/>
          <path d="M38 42l1-9 8 5z" fill="#F8D9C6"/><path d="M82 42l-1-9-8 5z" fill="#F8D9C6"/>
        </g>
        <ellipse cx="60" cy="72" rx="33" ry="31" fill="${body}"/>
        <ellipse cx="60" cy="84" rx="13" ry="9" fill="#FBEADF"/>
        <ellipse cx="52" cy="58" rx="15" ry="11" fill="#fff" opacity=".35"/>
        <g stroke="${toy.accent}" stroke-width="1.6" opacity=".7" stroke-linecap="round">
          <path d="M24 66h9M24 72h9M87 66h9M87 72h9"/>
        </g>`;
    }
    if (kind === 'star') {
      return `<path d="M60 34l9.2 19.4 21.4 2.9-15.7 14.8 3.9 21.1L60 82.6 40.2 92.2l3.9-21.1L28.4 56.3l21.4-2.9z"
          fill="${body}" stroke="${shade}" stroke-width="1.4" stroke-linejoin="round"/>
        <ellipse cx="50" cy="58" rx="12" ry="8" fill="#fff" opacity=".4"/>`;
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
     Where she is in her cycle — read from her own records only.
     --------------------------------------------------------- */
  function phase() {
    const st = store() && store().get();
    const C = global.FlowraCycle;
    if (!st || !C || !st.meta || !st.meta.onboarded) return null;
    let info;
    try { info = C.dayInfo(C.ymd(new Date()), st.periods, st.profile); } catch (e) { return null; }
    if (!info || !info.hasData) return null;
    return info;
  }

  /* the mood the little avatars wear around the app */
  function moodForPhase(info) {
    if (!info) return 'idle';
    if (info.isLate) return 'think';
    if (info.recordedPeriod) return 'sleepy';
    if (info.phase === 'luteal') return 'idle';
    return 'hello';                 // fresh week, bright face
  }

  /* ---------------------------------------------------------
     Minis — the same toy, small, in the corners of the app.
     --------------------------------------------------------- */
  function mountMinis() {
    const info = phase();
    const mood = moodForPhase(info);
    $$('[data-buddy-mini]').forEach((slot) => {
      const size = Number(slot.dataset.size) || 28;
      const m = slot.dataset.mood || mood;
      slot.innerHTML = buddySVG(buddy.id, size, m);
      slot.classList.add('buddy-mini');
    });
  }

  /* A short line near the floating buddy, without opening anything. */
  let whisperTimer = null;
  function whisper(text, kind) {
    if (!text) return;
    let el = $('#buddyWhisper');
    if (!el) {
      el = document.createElement('div');
      el.id = 'buddyWhisper';
      el.className = 'buddy-whisper';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.className = `buddy-whisper is-${kind || 'soft'} is-in`;
    el.innerHTML = `<span class="buddy-whisper-ico">${buddySVG(buddy.id, 26, 'happy')}</span><p>${esc(text)}</p>`;
    el.hidden = false;
    whisperTimer && global.clearTimeout(whisperTimer);
    whisperTimer = global.setTimeout(() => {
      el.classList.remove('is-in');
      global.setTimeout(() => { if (!el.classList.contains('is-in')) el.hidden = true; }, 260);
    }, 5200);
    if (ui() && ui().feedback) ui().feedback(kind === 'warn' ? 'warn' : 'select');
  }

  function hideWhisper() {
    const el = $('#buddyWhisper');
    if (!el) return;
    el.classList.remove('is-in');
    el.hidden = true;
  }

  /* "I noticed" — the app tells the buddy what just happened. */
  const REACTIONS = {
    period: 'Logged. Day 1 — I will keep the next few days gentle: heat, iron, water.',
    mood: 'Mood noted. Thank you — that one is easy to skip and it matters most.',
    timer: 'Time is up. Sit up slowly, drink some water.',
    saved: 'Saved. Your pattern is getting clearer every day.',
    late: 'Still nothing? That is okay. Ask me "period late hai" whenever you want to think it through.',
    water: 'Water logged. Good — most of the dizziness on heavy days is just that.'
  };

  function react(kind, line) {
    const text = line || REACTIONS[kind];
    if (!text) return;
    if (isOpen()) bubble(`<p>${esc(text)}</p>`, 'buddy');
    else whisper(text, kind === 'late' ? 'warn' : 'soft');
    setState(kind === 'mood' || kind === 'saved' ? 'happy' : 'idle', 1800);
  }

  /* three little hearts drift up from the toy */
  function hearts(from) {
    if (!from) return;
    if (document.documentElement.getAttribute('data-reduce-motion') === 'true') return;
    const box = from.getBoundingClientRect();
    ['♥', '·', '♥'].forEach((ch, i) => {
      const el = document.createElement('span');
      el.className = 'hearts';
      el.textContent = ch;
      el.style.left = `${box.left + 10 + i * 14}px`;
      el.style.bottom = `${global.innerHeight - box.top + 4}px`;
      el.style.animationDelay = `${i * 90}ms`;
      document.body.appendChild(el);
      global.setTimeout(() => el.remove(), 1700);
    });
  }

  /* a pat: hop, blush, one warm line */
  const PATS = [
    'That tickles. I am here.',
    'Pat received. Whatever today is, you are doing fine.',
    'I like this job. Ask me anything whenever you are ready.',
    'Still here. Still on your side.',
    'You do not have to explain anything. Just say what hurts.'
  ];
  function pat() {
    setState('happy', 1400);
    const fab = $('#buddyFab');
    if (fab) {
      fab.classList.add('is-pat');
      global.setTimeout(() => fab.classList.remove('is-pat'), 700);
      hearts(fab);
    }
    if (ui() && ui().feedback) ui().feedback('success');
    const line = PATS[Math.floor(Math.random() * PATS.length)];
    if (isOpen()) bubble(`<p>${esc(line)}</p>`, 'buddy');
    else whisper(line, 'hug');
  }

  /* playful masti — avatar does wink, peek, dance with user — chite chote animations */
  const MASTI = [
    'Arre wah! Aaj ka weight log kiya — mai toh naach rahi hu 💃',
    'Hehe, mera dil garden-garden ho gaya aapke log se 🌸',
    'Oooh, koi mujhe yaad kar raha hai? *peekaboo* 👀',
    'Masti time! Ek wink toh banta hai 😉',
    'Aapke bina mai bore ho jaati — thoda gappe karein?',
    'Yay! Ek aur din ka data — hum toh team hai 🤝',
    'Aaj kuch khaas lag rahi ho — body section fire hai 🔥',
    'Dheere dheere, roz thoda — mai yahin hu saath mai 💜',
    '*giggle* pakda gaya! Chalo ek dance ho jaye?',
    'Aankh maari? Nahi nahi, pyaar se dekha bas 😏✨'
  ];
  function masti(kind){
    const fab = $('#buddyFab');
    if(!fab) return;
    const anims = ['is-pat','is-peek','is-wink','is-giggle','is-dance'];
    const anim = anims[Math.floor(Math.random()*anims.length)];
    // avoid stacking
    fab.classList.remove('is-pat','is-peek','is-wink','is-giggle','is-dance');
    void fab.offsetWidth;
    fab.classList.add(anim);
    const dur = anim==='is-dance'? 920 : anim==='is-giggle'? 700 : 620;
    global.setTimeout(()=> fab.classList.remove(anim), dur);
    if(anim==='is-dance' || anim==='is-giggle') hearts(fab);
    // chite chote: sometimes whisper, sometimes just dance
    const showLine = kind==='body' ? Math.random()<0.7 : Math.random()<0.45;
    if(showLine && !isOpen()){
      const line = MASTI[Math.floor(Math.random()*MASTI.length)];
      whisper(line, 'soft');
    } else if(kind==='body' && !isOpen() && Math.random()<0.3){
      whisper('Aaj ka body log mast hai — keep it up! ✨', 'soft');
    }
    setState('happy', 1400);
    // mini buddies also react — little jump
    $$('[data-buddy-mini]').forEach((el)=>{
      el.style.animation='none';
      void el.offsetWidth;
      el.style.animation='';
      el.classList.add('is-jump');
      global.setTimeout(()=> el.classList.remove('is-jump'), 500);
    });
    if(ui() && ui().feedback) ui().feedback('select');
  }
  // auto masti — chite chote har 18-26s me ek chhoti harkat
  let mastiTimer=null;
  function startMasti(){
    if(mastiTimer) global.clearInterval(mastiTimer);
    let idleCount=0;
    mastiTimer = global.setInterval(()=>{
      if(isOpen()) return;
      if(document.hidden) return;
      idleCount++;
      // every tick ~20s, 55% chance + ensure at least once per minute
      if(Math.random()<0.55 || idleCount>3){
        idleCount=0;
        masti();
      }
    }, 20000);
  }

    /* ---------------------------------------------------------
     Rendering
     --------------------------------------------------------- */
  function paint() {
    const fab = $('#buddyFabAvatar');
    if (fab) fab.innerHTML = buddySVG(buddy.id, 34, buddy.open ? 'happy' : 'idle');
    const portrait = $('#buddyPortrait');
    if (portrait) {
      portrait.innerHTML = buddySVG(buddy.id, 76, buddy.state);
      portrait.classList.toggle('is-think', buddy.state === 'think');
    }
    // the sheet's soft light takes the toy's colour
    const sheet = $('#buddy');
    if (sheet) {
      const toy = TOYS[buddy.id] || TOYS.momo;
      sheet.style.setProperty('--toy-glow', toy.body + '99');
    }
    const name = $('#buddyTitle');
    if (name) name.textContent = TOYS[buddy.id].name;
    const role = $('#buddyRole');
    if (role) role.textContent = `${TOYS[buddy.id].role} · answers on this device`;
    mountMinis();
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
    ).join('') +
      '<button class="buddy-chip is-plan" data-act="open-plan"><svg width="12" height="12" style="margin-right:5px"><use href="#i-leaf"/></svg>This week\'s plan</button>';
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
  function answer(topicId, alt) {
    const g = global.FlowraGuide;
    if (!g) return;
    const topic = g.TOPICS[topicId];
    if (!topic) return;
    buddy.lastTopic = topicId;
    const hint = $('#buddyHint');
    if (hint) hint.classList.add('is-off');

    bubble(authorCard(topic, topicId, alt), 'buddy');
    setState(topic.flags && topic.flags.length > 2 ? 'worry' : 'happy', 2600);
    if (ui()) {
      ui().feedback && ui().feedback(topicId === 'pain' || topicId === 'bleed' ? 'warn' : 'select');
    }
  }

  /* one line that ties the answer to where she actually is */
  function phaseLine(topicId) {
    const info = phase();
    if (!info) return '';
    const label = String(info.phaseLabel || '').toLowerCase();
    if (topicId === 'late' && info.isLate) return 'You are late by your own dates right now — so this is the page for today.';
    if (!label) return '';
    if ((topicId === 'food' || topicId === 'move' || topicId === 'body') && info.phase === 'luteal') {
      return `Day ${info.cycleDay} — you are in the pre-period week, which is exactly when food and sleep move the needle most.`;
    }
    if ((topicId === 'pain' || topicId === 'bleed') && info.recordedPeriod) {
      return `Day ${info.cycleDay} of this period.`;
    }
    if (info.phase === 'follicular' && topicId === 'move') {
      return `Day ${info.cycleDay} — the good week for the harder sessions.`;
    }
    return '';
  }

  function authorCard(topic, topicId, alt) {
    const g = global.FlowraGuide;
    const rows = topic.body.map((row) =>
      `<li><strong>${esc(row[0])}</strong> ${esc(row[1])}</li>`).join('');
    const flags = (topic.flags || []).map((f) => `<li>${esc(f)}</li>`).join('');
    const line = phaseLine(topicId);
    const more = (g.FOLLOWUPS[topicId] || []).slice(0, 3).map(([id, label]) =>
      `<button class="buddy-chip buddy-chip-sm" data-buddy-topic="${esc(id)}">${esc(label)}</button>`).join('');
    const altChip = alt && g.TOPICS[alt]
      ? `<button class="buddy-chip buddy-chip-sm is-alt" data-buddy-topic="${esc(alt)}">Also: ${esc(g.TOPICS[alt].title.toLowerCase())}</button>`
      : '';
    return `
      <div class="buddy-card">
        <div class="buddy-card-head">
          <span class="buddy-card-ico"><svg width="15" height="15"><use href="#${esc(topic.icon)}"/></svg></span>
          <div><strong>${esc(topic.title)}</strong><small>${esc(topic.sub || '')}</small></div>
        </div>
        <p class="buddy-opener">${esc(g.opener(topicId))}</p>
        ${line ? `<p class="buddy-mine">${esc(line)}</p>` : ''}
        <ul class="buddy-list">${rows}</ul>
        ${flags ? `<div class="buddy-flags"><strong>Get seen, sooner rather than later</strong><ul>${flags}</ul></div>` : ''}
        <p class="buddy-note">${esc(topic.ask || 'General information, not medical advice.')}</p>
        ${(more || altChip) ? `<div class="buddy-more">${more}${altChip}</div>` : ''}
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
      const hit = g && g.matchDetailed ? g.matchDetailed(text) : { topic: g ? g.matchTopic(text) : null };
      const topicId = hit && hit.topic;
      if (topicId) {
        answer(topicId, hit.alt);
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
    const fabBtn = $('#buddyFab');
    if (fabBtn) fabBtn.setAttribute('aria-expanded', 'true');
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
    hideWhisper();
    if (ui()) {
      ui().feedback && ui().feedback('open');
      ui().sound && ui().sound('pop');
      ui().syncSheetFlag && ui().syncSheetFlag();
    }
    const input = $('#buddyAsk');
    if (input) global.setTimeout(() => { try { input.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 260);
  }

  function close() {
    const sheet = $('#buddy');
    if (!sheet) return;
    buddy.open = false;
    sheet.classList.remove('is-open');
    const fabBtn = $('#buddyFab');
    if (fabBtn) fabBtn.setAttribute('aria-expanded', 'false');
    const appEl = $('#app');
    if (appEl) appEl.removeAttribute('inert');
    document.body.style.overflow = '';
    buddyCloseTimer && global.clearTimeout(buddyCloseTimer);
    buddyCloseTimer = global.setTimeout(() => { sheet.hidden = true; buddyCloseTimer = null; }, 300);
    paint();
    if (ui()) {
      ui().feedback && ui().feedback('close');
      ui().syncSheetFlag && ui().syncSheetFlag();
    }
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
    mountMinis();

    /* the floating buddy: tap opens, hold is a pat */
    const fab = $('#buddyFab');
    if (fab) {
      let downAt = 0;
      let held = null;
      const start = () => {
        downAt = Date.now();
        fab.classList.add('is-press');
        if (ui() && ui().haptic) ui().haptic('tap');
        held = global.setTimeout(() => {
          held = null;
          fab.classList.remove('is-press');
          pat();
        }, 380);
      };
      const end = () => {
        fab.classList.remove('is-press');
        if (held) { global.clearTimeout(held); held = null; }
        const took = Date.now() - downAt;
        if (took < 340) open();
        downAt = 0;
      };
      fab.addEventListener('pointerdown', start, { passive: true });
      fab.addEventListener('pointerup', end, { passive: true });
      fab.addEventListener('pointerleave', () => { if (held) { global.clearTimeout(held); held = null; } }, { passive: true });
      fab.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    /* tapping the portrait is a pat too */
    const portrait = $('#buddyPortrait');
    if (portrait) {
      portrait.addEventListener('click', (e) => { e.stopPropagation(); pat(); });
    }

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

    const thread = $('#buddyThread');
    if (thread) {
      let y0 = null;
      thread.addEventListener('touchstart', (e) => {
        if (!e.touches || !e.touches[0]) return;
        y0 = e.touches[0].clientY;
      }, { passive: true });
      thread.addEventListener('touchmove', (e) => {
        if (y0 == null || !e.touches || !e.touches[0]) return;
        if (e.touches[0].clientY - y0 > 70 && thread.scrollTop <= 0) { y0 = null; close(); }
      }, { passive: true });
      thread.addEventListener('touchend', () => { y0 = null; }, { passive: true });
    }

    /* the input only offers to send when there is something to send */
    const input = $('#buddyAsk');
    const send = $('#buddySend');
    if (input && send) {
      const sync = () => { send.disabled = !input.value.trim(); };
      input.addEventListener('input', sync);
      sync();
    }

    /* one time only: "tap to talk, hold to pat" */
    const st = store() && store().get();
    if (st && st.profile && st.profile.buddyHinted !== true) {
      global.setTimeout(() => {
        const now = store() && store().get();
        if (!now || !now.meta || !now.meta.onboarded) return;   // still onboarding
        whisper('Tap me to chat. Hold me for a second and I will take it as a pat.');
        if (store()) store().update((s2) => { s2.profile.buddyHinted = true; });
      }, 2200);
    }

    const form = $('#buddyForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = $('#buddyAsk');
        const value = input ? input.value : '';
        if (input) input.value = '';
        const sendBtn = $('#buddySend');
        if (sendBtn) sendBtn.disabled = true;
        ask(value);
      });
    }
    // playful avatar — active & masti
    startMasti();
    // body interactions trigger masti
    document.addEventListener('click', (e)=>{
      const t = e.target;
      if(t.closest && t.closest('#page-body .btn-mini, #page-body .s-list .btn-mini, #wForm button')){
        global.setTimeout(()=> masti('body'), 400);
      }
    });
  }

  global.FlowraBuddy = {
    bind, open, close, ask, askTopic, answer, setToy, paint, renderPicker,
    isOpen, TOYS, ORDER, buddy, react, pat, whisper, hideWhisper, mountMinis, phase, hearts, svgState: buddySVG,
    svg: buddySVG,
    get id() { return buddy.id; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
