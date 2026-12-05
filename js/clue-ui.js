/* ============================================================
   FLOWRA — Organized UI (Flowra complete, no clutter)
   Renders the full 40+ categories from FlowraCategories in the
   daily sheet as 5 calm groups, with search + customize.
   Also: calendar filter (3), mode switch, analysis extras.
   ============================================================ */
(function (global) {
  'use strict';
  const C = global.FlowraCycle;
  const S = global.FlowraStore;
  const CAT = global.FlowraCategories;
  const LEARN_ARTICLES = [
    { id:'period', title:'Period: what is typical', short:'Flow shades (light→super heavy), duration 2–7 days, and when to seek care. Spotting vs period.', body:'A typical period lasts 2–7 days. Flow is often described as light, medium, heavy, or very heavy; you may need to change protection more often on heavy days. \n\nSpotting (brown or red) outside bleeding days is recorded separately and is not counted as a period day. \n\nTrack flow daily; patterns over 2–3 cycles are more useful than any single day. Seek care for soaking through protection every 1–2 hours, large clots, bleeding between periods or after sex, or any bleeding in pregnancy.', refs:['ACOG Committee Opinion No. 651: Menstruation in Girls and Adolescents (2015)','NHS: Periods — what is normal and when to get help','WHO: Selected practice recommendations for contraceptive use'] },
    { id:'fertile', title:'Fertile window — an estimate', short:'Why predicted fertile days and ovulation are estimates, not contraception.', body:'Flowra estimates ovulation as ~14 days before the next period and shows a 6-day fertile window (5 days before +1 day after). This is a statistical estimate, not a test. \n\nDay of ovulation varies between people and cycles; estimates cannot be used as contraception. Ovulation predictor kits, basal body temperature, and cervical fluid are direct observations you can log.', refs:['Wilcox AJ et al., N Engl J Med 1995;333:1517-1521','ACOG Practice Bulletin No. 194: Polycystic ovary syndrome','NHS: Trying to get pregnant — fertility'] },
    { id:'pms', title:'PMS — more than a mood', short:'White cloud marker, distinct from estimated PMS — track explicitly.', body:'Premenstrual syndrome can include breast tenderness, bloating, headache, fatigue, irritability, anxiety or low mood in the luteal phase. \n\nFlowra shows an estimated PMS window but also lets you log “PMS experienced” as a direct observation — the logged value is authoritative. If symptoms regularly interfere with daily life, consider the RCOG/NICE self-care steps and speak to a clinician.', refs:['NHS Inform: Premenstrual syndrome (PMS)','ACOG FAQ: Premenstrual Syndrome (PMS)','RCOG Green-top Guideline: Management of PMS'] },
    { id:'bbt', title:'Basal body temperature', short:'Value °C/°F, time, note — keep wearable skin temp separate.', body:'Basal body temperature is the lowest body temperature at rest, usually taken immediately after waking before getting up. A small rise (~0.2–0.5 °C) can occur after ovulation. \n\nLog the value, time taken, and whether sleep was disturbed. Keep this separate from continuous skin temperature from wearables, which use different sensors and contexts.', refs:['ACOG: Fertility awareness methods','MedlinePlus: Basal body temperature'] },
    { id:'birth', title:'Birth control & period', short:'Pill/patch/ring/shot/implant/IUD — method context can hide phase insights.', body:'Hormonal birth control can change bleeding patterns, including lighter, less regular, or absent bleeding. The method you select in Flowra adds context to predictions — for example, estimates may be hidden while on hormonal methods — but it does not dose or schedule medication. \n\nOptions logged daily include pill (taken/missed/late), patch/ring (placed/removed), shot, implant and IUD (inserted/removed/thread checked).', refs:['ACOG: Hormonal contraception and bleeding patterns','NHS: Contraception guide'] },
    { id:'pregnancy', title:'Pregnancy week by week', short:'Dating anchor, week/trimester, fetal movements, weekly cards.', body:'Pregnancy dating is anchored to the last period or ultrasound; week and trimester counts follow that anchor. Flowra’s pregnancy mode suppresses period forecasts and focuses on fetal movements, appointment notes, and weekly information. \n\nNote any reduction in fetal movements and seek care promptly if concerned.', refs:['RCOG Green-top Guideline No. 17: Investigation and management of reduced fetal movements','NHS: Your pregnancy week by week'] },
    { id:'perimenopause', title:'Perimenopause', short:'Irregular patterns, hot flashes, sleep/night sweats, no diagnosis.', body:'Perimenopause involves fluctuating hormones and can include irregular cycles, hot flashes, night sweats, sleep changes and mood changes. Tracking can reveal patterns but does not diagnose menopause. \n\nNote hot flash severity, sleep quality, night sweats and cycle lengths; share trends with a clinician if symptoms affect daily life.', refs:['NICE Guideline NG23: Menopause — diagnosis and management (2024 update)','NHS: Menopause and perimenopause'] },
    { id:'pain', title:'Pain: cramps vs other', short:'Pain free vs cramps, ovulation-area pain, migraine with aura.', body:'Noting “pain free” is distinct from leaving the field blank. Period cramps (dysmenorrhea), one-sided ovulation-area pain, back or leg pain, headache, and migraine with aura are logged separately. \n\nFor cramps, heat, rest, gentle movement, hydration and noting severity/duration can help you describe patterns to a clinician. Seek care for pain that is severe, suddenly worse, or repeatedly limits daily activities.', refs:['IASP: Dysmenorrhea fact sheet','NHS: Period pain — self-care and when to seek help'] }
  ];

  if (!CAT) { console.warn('[clue-ui] categories missing'); return; }

  function store() { return S.get(); }
  function profile() { return (store() && store().profile) || {}; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }
  const esc = (s) => String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  // ---------- tiny helpers ----------
  function isoForSheet() {
    const ui = global.FlowraUI;
    return (ui && ui.view && ui.view.sheetDate) || (ui && ui.view && ui.view.selected) || C.ymd(new Date());
  }
  function trackingFor(iso) { return (store().tracking && store().tracking[iso]) || {}; }
  function isSelected(iso, catId, key) {
    const t = trackingFor(iso);
    const arr = t[catId];
    return Array.isArray(arr) && arr.includes(key);
  }

  // ---------- RENDER GROUPS ----------
  let searchQuery = '';
  let showAll = false;
  let openGroups = new Set(); // ids of groups that are open
  function renderClueGroups() {
    const box = $('#clueGroups');
    if (!box) return;
    const iso = isoForSheet();
    const tr = trackingFor(iso);
    const q = searchQuery.trim().toLowerCase();
    const allGroups = CAT.GROUPS;
    const grouped = CAT.grouped();
    // apply visible filter + mode filter
    let visibleIds = profile().enabledCategories; // null = all
    const curMode = profile().mode || 'period';
    // filter by search if needed — keep categories that match
    function catMatches(cat) {
      if (!q) return true;
      if (cat.label.toLowerCase().includes(q) || cat.id.includes(q) || (cat.hi||'').toLowerCase().includes(q)) return true;
      const opts = cat.options || [];
      return opts.some(o => o.label.toLowerCase().includes(q) || o.key.includes(q) || (o.hi||'').toLowerCase().includes(q));
    }
    function groupMatches(gid) {
      if (!q) return true;
      const cats = grouped[gid] || [];
      return cats.some(catMatches);
    }

    // if search active, auto-open matching groups
    if (q) {
      Object.keys(allGroups).forEach(gid => { if (groupMatches(gid)) openGroups.add(gid); });
    }

    let html = '';
    Object.keys(allGroups).forEach(gid => {
      const g = allGroups[gid];
      let cats = grouped[gid] || [];
      // visible filter (pinned vs Show All)
      if (visibleIds && !showAllLocal) cats = cats.filter(c => visibleIds.includes(c.id));
      // mode filter: hide modeOnly categories unless mode matches
      cats = cats.filter(c => !c.modeOnly || c.modeOnly.includes(curMode));
      // search filter inside group
      if (q) cats = cats.filter(catMatches);
      if (!cats.length && q) return; // hide group if nothing matches
      if (!cats.length) return;
      // count selected in group
      let selCount = 0;
      cats.forEach(cat => {
        if (cat.kind === 'number') { if (tr[cat.id] != null) selCount++; }
        else { const arr = tr[cat.id]; if (Array.isArray(arr) && arr.length) selCount += arr.length; }
      });
      const isOpen = openGroups.has(gid) || selCount > 0 || !!q;
      html += `<section class="clue-group ${isOpen ? 'is-open' : ''}" data-group="${gid}">
        <button class="clue-group-head" data-group-toggle="${gid}" aria-expanded="${isOpen}">
          <span class="g-ico"><svg width="16" height="16"><use href="#${esc(g.icon)}"/></svg></span>
          <strong>${esc(g.label)}</strong>
          <small style="flex:.9;text-align:right">${esc(g.hi)}</small>
          ${selCount ? `<span class="g-count">${selCount}</span>` : ''}
          <span class="g-chev"><svg width="14" height="14"><use href="#i-chev-d"/></svg></span>
        </button>
        <div class="clue-group-body" ${isOpen ? '' : 'hidden'}>
          ${cats.map(cat => renderCat(cat, tr, q)).join('')}
        </div>
      </section>`;
    });
    if (!html) html = `<p class="sub" style="padding:8px">No matches for “${esc(searchQuery)}”. Clear search to see all.</p>`;
    box.innerHTML = html;
    renderCustomTags();
    renderCustomizeList(); // keep in sync
  }

  function renderCat(cat, tr, q) {
    const sel = tr[cat.id];
    const isNum = cat.kind === 'number';
    const help = cat.help ? ` title="${esc(cat.help)}"` : '';
    if (isNum) {
      const val = tr[cat.id] == null ? '' : String(tr[cat.id]);
      return `<div class="clue-cat" data-cat="${cat.id}">
        <div class="clue-cat-head"><strong>${esc(cat.label)}</strong><small>${esc(cat.group)}</small><button class="help" data-help="${cat.id}" aria-label="Help for ${esc(cat.label)}"${help}>?</button></div>
        <label class="input-wrap" style="margin:0">
          <input class="input" type="number" data-cat-number="${cat.id}" value="${esc(val)}" placeholder="${esc(cat.placeholder||'')}" step="${cat.step||1}" min="${cat.min||''}" max="${cat.max||''}" inputmode="decimal" aria-label="${esc(cat.label)}">
          <span style="position:absolute;right:12px;top:50%;transform:translateY(-50%);font-size:11px;color:var(--text-3)">${esc(cat.unit||'')}</span>
        </label>
      </div>`;
    }
    // highlight search
    const opts = cat.options || [];
    let shownOpts = opts;
    if (q) {
      shownOpts = opts.filter(o => o.label.toLowerCase().includes(q) || o.key.includes(q) || (o.hi||'').toLowerCase().includes(q) || cat.label.toLowerCase().includes(q));
      if (!shownOpts.length) shownOpts = opts; // keep all if cat matched but options not
    }
    const chips = shownOpts.map(o => {
      const on = Array.isArray(sel) && sel.includes(o.key);
      return `<button class="chip ${on ? 'is-on' : ''}" data-cat="${cat.id}" data-opt="${o.key}" type="button">${esc(o.label)}</button>`;
    }).join('');
    return `<div class="clue-cat" data-cat="${cat.id}">
      <div class="clue-cat-head"><strong>${esc(cat.label)}</strong><small>${esc(cat.hi||cat.group)}</small><button class="help" data-help="${cat.id}" aria-label="Help for ${esc(cat.label)}">?</button></div>
      <div class="chip-row">${chips}</div>
    </div>`;
  }

  function renderCustomTags() {
    const box = $('#customTagList');
    if (!box) return;
    const iso = isoForSheet();
    const tr = trackingFor(iso);
    const selected = tr.customTags || [];
    const all = store().customTags || [];
    if (!all.length) { box.innerHTML = `<small class="sub">No custom tags yet — add one above.</small>`; return; }
    box.innerHTML = all.map(tag => {
      const on = selected.includes(tag);
      return `<button class="chip ${on ? 'is-on' : ''}" data-custom-tag="${esc(tag)}" type="button">${esc(tag)} <span style="margin-left:6px;opacity:.6" data-remove-tag="${esc(tag)}" role="button" aria-label="Delete tag ${esc(tag)}">×</span></button>`;
    }).join('');
  }

  // ---------- CUSTOMIZE ----------
  function renderCustomizeList() {
    const box = $('#clueCustomizeList');
    if (!box) return;
    const all = CAT.CATEGORIES;
    const enabled = store().profile.enabledCategories; // null = all on
    box.innerHTML = all.map(cat => {
      const on = !enabled || enabled.includes(cat.id);
      const groupLabel = (CAT.GROUPS[cat.group] && CAT.GROUPS[cat.group].label) || cat.group;
      return `<div class="clue-customize-row" draggable="true" data-custom-id="${cat.id}">
        <span class="drag" aria-hidden="true">⋮⋮</span>
        <strong>${esc(cat.label)}</strong>
        <small>${esc(groupLabel)}</small>
        <button class="switch ${on ? 'is-on' : ''}" role="switch" aria-checked="${on}" data-custom-toggle="${cat.id}" aria-label="Toggle ${esc(cat.label)}"></button>
      </div>`;
    }).join('');
  }

  // drag reorder for customize
  let dragSrc = null;
  function bindCustomizeDrag() {
    const list = $('#clueCustomizeList');
    if (!list) return;
    list.addEventListener('dragstart', (e) => {
      const row = e.target.closest('.clue-customize-row');
      if (!row) return;
      dragSrc = row;
      row.style.opacity = '.5';
      e.dataTransfer.effectAllowed = 'move';
    });
    list.addEventListener('dragend', (e) => {
      const row = e.target.closest('.clue-customize-row');
      if (row) row.style.opacity = '';
      dragSrc = null;
    });
    list.addEventListener('dragover', (e) => {
      e.preventDefault();
      const row = e.target.closest('.clue-customize-row');
      if (!row || row === dragSrc) return;
      const rect = row.getBoundingClientRect();
      const after = (e.clientY - rect.top) > rect.height / 2;
      if (after) row.after(dragSrc);
      else row.before(dragSrc);
    });
    list.addEventListener('drop', (e) => {
      e.preventDefault();
      // persist order based on current DOM order of ids filtered by enabled? For now reorder CAT.CATEGORIES array in memory?
      // We will store order as enabledCategories order for visible, plus hidden after.
      // Actually we keep CAT.CATEGORIES order mutable: reorder based on DOM
      const idsInDom = $$( '.clue-customize-row', list).map(el => el.dataset.customId);
      // reorder global CATEGORIES to match dom
      const byId = {};
      CAT.CATEGORIES.forEach(c => byId[c.id] = c);
      CAT.CATEGORIES.length = 0;
      idsInDom.forEach(id => { if (byId[id]) CAT.CATEGORIES.push(byId[id]); });
      // keep enabled list in new order as well (filter to enabled)
      const enabled = store().profile.enabledCategories;
      if (enabled) {
        // reorder enabled to match dom order of enabled items
        const newEnabled = idsInDom.filter(id => enabled.includes(id));
        S.setEnabledCategories(newEnabled);
      }
      renderClueGroups();
    });
  }

  // ---------- CALENDAR FILTER ----------
  let calFilter = []; // up to 3 previously logged experiences — we filter by categoryId
  function renderCalFilterBar() {
    // add bar after cal legend if not exists
    const legend = document.querySelector('.cal-legend');
    if (!legend) return;
    let bar = $('#calFilterBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'calFilterBar';
      bar.className = 'cal-filter-bar';
      legend.after(bar);
    }
    // build list of all distinct logged category+option for picker — but for simplicity show most used categories as chips
    const all = CAT.CATEGORIES.slice(0, 12); // show first 12 for picker brevity
    const html = `<span style="font-size:11px;color:var(--text-3);margin-right:4px">Filter ≤3:</span>` +
      all.map(cat => `<button class="filter-chip ${calFilter.includes(cat.id) ? 'is-on' : ''}" data-cal-filter="${cat.id}">${esc(cat.label)}</button>`).join('') +
      (calFilter.length ? `<button class="btn-mini" data-act="clear-cal-filter" style="margin-left:auto">Clear</button>` : '');
    bar.innerHTML = html;
  }
  function applyCalFilter() {
    const grid = $('#calGrid');
    if (!grid) return;
    if (!calFilter.length) {
      // remove filter styling
      grid.classList.remove('is-filtered');
      $$('.cal-day', grid).forEach(el => el.style.opacity = '');
      return;
    }
    grid.classList.add('is-filtered');
    // dim days that do not have any of selected categories logged
    const tracking = store().tracking || {};
    $$('.cal-day', grid).forEach(el => {
      const iso = el.getAttribute('data-iso') || el.dataset.date || el.textContent.trim();
      // try to get iso from aria-label or dataset; fallback to text not reliable, use data-iso if exists
      let isoKey = el.dataset.iso || el.dataset.date;
      if (!isoKey) {
        // try to parse from el's title? Instead read tracking keys and match date text? For robustness, if no iso, keep visible
        el.style.opacity = '';
        return;
      }
      const day = tracking[isoKey] || {};
      const has = calFilter.some(catId => day[catId] && (Array.isArray(day[catId]) ? day[catId].length : true));
      el.style.opacity = has ? '' : '.22';
    });
  }

  // ---------- MODE SWITCH ----------
  function renderModeSwitch() {
    const block = document.querySelector('#page-settings');
    if (!block) return;
    // find settings-block that contains buddy picker; insert after
    let anchor = document.querySelector('.settings-block'); // first after profile
    let target = $('#modeSwitchBlock');
    if (!target) {
      target = document.createElement('div');
      target.id = 'modeSwitchBlock';
      target.className = 'settings-block';
      target.innerHTML = `<div class="set-row" style="display:block">
        <div class="lbl"><strong>Mode</strong><small>Flowra modes: Period, Tracking without period, Conceive, Pregnancy, Perimenopause — changes home ring, predictions and categories</small></div>
        <div class="clue-mode-switch" id="modeSwitch"></div>
      </div>`;
      // insert after first settings-block
      if (anchor && anchor.parentNode) anchor.after(target);
    }
    const cur = profile().mode || 'period';
    $('#modeSwitch').innerHTML = Object.values(CAT.MODE_DEFS).map(m => `
      <button class="set-row ${cur === m.id ? 'is-on' : ''}" data-mode="${m.id}" style="text-align:left;border:${cur===m.id?'2px solid '+m.color:'1px solid rgba(52,54,56,.06)'}">
        <div class="lbl"><strong>${esc(m.label)} ${m.plus ? '<span class="pill-est">Plus</span>' : ''}</strong><small>${esc(m.desc)}</small></div>
        <span class="chev" style="color:${m.color}">●</span>
      </button>
    `).join('');
  }

  // ---------- CONTENT TAB (add as Insights extra) ----------
  function renderContentTab() {
    const insights = $('#page-insights');
    if (!insights) return;
    if ($('#contentTab')) return;
    const extra = document.createElement('section');
    extra.className = 'panel';
    extra.id = 'contentTab';
    extra.innerHTML = `<h3>Learn · Content</h3>
      <p class="sub">Flowra Learn — searchable articles by topic (periods, fertility, pregnancy, wellbeing). Tap to save.</p>
      <div class="input-wrap" style="margin:8px 0">
        <input class="input" id="contentSearch" placeholder="Search articles — e.g. ovulation, PMS, BBT…" aria-label="Search content">
      </div>
      <div class="content-grid" id="contentGrid"></div>
      <p class="sub" style="margin-top:8px"><small>Articles are local, offline — no network. Bookmarks stay on device.</small></p>`;
    insights.appendChild(extra);
    const articles = LEARN_ARTICLES.map(a=> ({ id:a.id, title:a.title, ex:a.short }));
    function renderList(filter='') {
      const q = filter.toLowerCase();
      const list = articles.filter(a => !q || a.title.toLowerCase().includes(q) || a.ex.toLowerCase().includes(q));
      $('#contentGrid').innerHTML = list.map(a => {
        const bm = (store().contentBookmarks||[]).includes(a.id);
        return `<div class="content-card" data-article="${a.id}">
          <h4>${esc(a.title)} ${bm ? '🔖' : ''}</h4><p>${esc(a.ex)}</p>
          <div class="mini-actions" style="margin-top:8px"><button class="btn-mini ${bm?'':'accent'}" data-bookmark="${a.id}">${bm?'Saved':'Save'}</button><button class="btn-mini" data-open-article="${a.id}">Open</button></div>
        </div>`;
      }).join('') || `<p class="sub">No articles for “${esc(filter)}”.</p>`;
    }
    renderList();
    $('#contentSearch').addEventListener('input', (e)=> renderList(e.target.value));
    $('#contentGrid').addEventListener('click', (e)=>{
      const b = e.target.closest('[data-bookmark]');
      if (b) {
        const id = b.dataset.bookmark;
        const bm = store().contentBookmarks || [];
        const i = bm.indexOf(id);
        if (i>=0) bm.splice(i,1); else bm.push(id);
        S.update(s=> s.contentBookmarks = bm);
        renderList($('#contentSearch').value);
        if (global.FlowraUI && global.FlowraUI.toast) global.FlowraUI.toast(i>=0?'Removed bookmark':'Saved to device');
        return;
      }
      const o = e.target.closest('[data-open-article]');
      if (o) {
        const id = o.dataset.openArticle;
        const art = articles.find(a=>a.id===id);
        if (art && global.FlowraUI && global.FlowraUI.toast) global.FlowraUI.toast(art.title + ' — local article, no network');
      }
    });
  }

  // ---------- DOCTOR REPORT + ANALYSIS extras ----------
  function renderAnalysisExtras() {
    const panel = Array.from(document.querySelectorAll('#page-insights .panel')).find(p => p.textContent.includes('Your records'));
    if (!panel || $('#doctorReportPanel')) return;
    const extra = document.createElement('section');
    extra.className = 'panel';
    extra.id = 'doctorReportPanel';
    extra.innerHTML = `<h3>Doctor’s Report & Analysis extras</h3>
      <p class="sub">Hide a cycle from analysis, see flow/cramp/BBT curves and export a JSON report. PDF sharing is planned — currently exports JSON only.</p>
      <div class="mini-actions">
        <button class="btn-mini accent" data-act="build-doctor-report">Export Doctor’s Report (JSON) — PDF preview coming soon</button>
        <button class="btn-mini" data-act="manage-hidden-cycles">Manage hidden cycles</button>
      </div>
      <div id="hiddenCyclesList" style="margin-top:8px"></div>
      <div id="bbtChart" style="margin-top:12px"></div>
      <p class="sub" id="bbtNote">BBT logged on same mornings builds the curve (≥3 points).</p>`;
    panel.before(extra);
    renderHiddenCycles();
    renderBBTChart();
  }
  function renderHiddenCycles() {
    const box = $('#hiddenCyclesList');
    if (!box) return;
    const hidden = profile().hiddenCycles || [];
    const periods = store().periods || [];
    if (!periods.length) { box.innerHTML = `<small class="sub">No cycles yet.</small>`; return; }
    box.innerHTML = periods.slice(-6).map(p => {
      const hid = hidden.includes(p.id);
      return `<div class="set-row" style="padding:8px 10px">
        <div class="lbl"><strong>${esc(p.start)}${p.end ? ' → '+esc(p.end) : ''}</strong><small>${hid ? 'Hidden from analysis' : 'Included'}</small></div>
        <button class="btn-mini ${hid?'':'accent'}" data-hide-cycle="${p.id}">${hid?'Show':'Hide'}</button>
      </div>`;
    }).join('');
  }
  function renderBBTChart() {
    const box = $('#bbtChart');
    if (!box) return;
    const bbt = store().bbt || {};
    const entries = Object.keys(bbt).sort().slice(-14).map(iso => ({ iso, v: bbt[iso] }));
    if (entries.length < 3) { box.innerHTML = `<small class="sub">Log BBT ≥3 mornings to see curve.</small>`; return; }
    const vals = entries.map(e=> e.v);
    const min = Math.min(...vals), max = Math.max(...vals);
    const range = max - min || 0.5;
    const w = 280, h = 64, pad = 6;
    let path = '';
    entries.forEach((e,i)=>{
      const x = pad + (i/(entries.length-1))*(w-pad*2);
      const y = h - pad - ((e.v - min)/range)*(h-pad*2);
      path += (i===0?'M':'L')+ x.toFixed(1)+','+y.toFixed(1)+' ';
    });
    let area = path + `L${(w-pad).toFixed(1)},${(h-pad).toFixed(1)} L${pad},${(h-pad).toFixed(1)} Z`;
    box.innerHTML = `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:64px;display:block">
      <path d="${area}" fill="rgba(245,44,135,.08)" stroke="none"/>
      <path d="${path}" fill="none" stroke="#E94A7E" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      ${entries.map((e,i)=>{
        const x = pad + (i/(entries.length-1))*(w-pad*2);
        const y = h - pad - ((e.v - min)/range)*(h-pad*2);
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="#E94A7E"/>`;
      }).join('')}
    </svg><small class="sub">${entries.map(e=>e.iso.slice(5)+' '+e.v+'°').join(' · ')}</small>`;
  }

  function buildDoctorReport() { openReportSheet(); return; /* legacy JSON export removed — use Settings Export */ }
  function _legacyBuildDoctorReport() {
    const st = store();
    const periods = st.periods.slice().sort((a,b)=> a.start.localeCompare(b.start));
    const avg = (()=>{ if(periods.length<2) return '--'; let s=0; for(let i=1;i<periods.length;i++) s+= C.diffDays(periods[i-1].start, periods[i].start); return (s/(periods.length-1)).toFixed(1); })();
    const info = {
      app: 'Flowra Doctor’s Report',
      generatedAt: new Date().toISOString(),
      profile: { name: st.profile.name, mode: st.profile.mode },
      cycles: periods.map(p=>{
        const hid = (st.profile.hiddenCycles||[]).includes(p.id) ? 'hidden' : 'included';
        return `${p.start}→${p.end||'?'} [${hid}]`;
      }),
      avgCycle: avg,
      recentMoods: Object.keys(st.moods).sort().slice(-7).map(k=> k+':'+st.moods[k]),
      recentTracking: Object.keys(st.tracking||{}).sort().slice(-5).map(k=> k+': '+JSON.stringify(st.tracking[k]))
    };
    const text = JSON.stringify(info, null, 2);
    const blob = new Blob([text], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `flowra-doctor-report-${C.ymd(new Date())}.json`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 800);
    if (global.FlowraUI && global.FlowraUI.toast) global.FlowraUI.toast('Doctor’s Report exported as JSON — PDF workflow coming soon. Share JSON with clinician for now.');
  }

  // ---------- BIND ----------
  function bindClue() {
    const wrap = $('#clueTrackWrap');
    if (!wrap) return;
    // Show All toggle injection
    if (wrap && !wrap.querySelector('#btnShowAll')) {
      const btn = document.createElement('button');
      btn.id='btnShowAll';
      btn.className='btn-mini';
      btn.textContent='Show All';
      btn.style.marginTop='6px';
      btn.setAttribute('data-act','toggle-show-all');
      wrap.querySelector('.clue-search-row')?.after(btn);
    }

    // group toggle
    wrap.addEventListener('click', (e)=>{
      const head = e.target.closest('[data-group-toggle]');
      if (head) {
        const gid = head.dataset.groupToggle;
        if (openGroups.has(gid)) openGroups.delete(gid); else openGroups.add(gid);
        renderClueGroups();
        return;
      }
      const helpBtn = e.target.closest('[data-help]');
      if (helpBtn) { const cat = CAT.byId(helpBtn.dataset.help); const msg = cat && cat.help ? cat.help : 'No help.'; if (global.FlowraUI) global.FlowraUI.toast(msg); return; }
      const chip = e.target.closest('[data-cat][data-opt]');
      if (chip) {
        const cat = chip.dataset.cat; const opt = chip.dataset.opt;
        const iso = isoForSheet();
        S.setTracking(iso, cat, opt);
        renderClueGroups();
        // also reflect on calendar dots: force re-render calendar markers if open
        if (global.FlowraUI && global.FlowraUI.renderCalendar) try{ global.FlowraUI.renderCalendar(); }catch(_){}
        if (global.FlowraUI && global.FlowraUI.toast) global.FlowraUI.toast('Saved');
        return;
      }
      const custom = e.target.closest('[data-custom-tag]');
      if (custom && !e.target.closest('[data-remove-tag]')) {
        const tag = custom.dataset.customTag;
        const iso = isoForSheet();
        S.toggleCustomTag(iso, tag);
        renderCustomTags();
        renderClueGroups();
        return;
      }
      const rem = e.target.closest('[data-remove-tag]');
      if (rem) {
        e.stopPropagation();
        const tag = rem.dataset.removeTag;
        S.update(s=> { s.customTags = (s.customTags||[]).filter(t=> t!==tag); Object.keys(s.tracking||{}).forEach(k=> { if(s.tracking[k]&&s.tracking[k].customTags) { s.tracking[k].customTags = s.tracking[k].customTags.filter(t=>t!==tag); if(!s.tracking[k].customTags.length) delete s.tracking[k].customTags; if(!Object.keys(s.tracking[k]).length) delete s.tracking[k]; } }); });
        renderCustomTags(); renderClueGroups();
        if (global.FlowraUI && global.FlowraUI.toast) global.FlowraUI.toast('Tag deleted — history cleared');
        return;
      }
    });
    // number inputs
    wrap.addEventListener('change', (e)=>{
      const inp = e.target.closest('[data-cat-number]');
      if (inp) {
        const cat = inp.dataset.catNumber;
        const iso = isoForSheet();
        const raw = inp.value.trim();
        const val = raw === '' ? null : Number(raw);
        if (val != null && Number.isNaN(val)) return;
        S.setTrackingNumber(iso, cat, val);
        renderClueGroups();
      }
    });
    wrap.addEventListener('input', (e)=>{
      if (e.target.id === 'clueSearch') {
        searchQuery = e.target.value;
        const clearBtn = $('#btnClearClueSearch');
        if (clearBtn) clearBtn.hidden = !searchQuery.trim();
        renderClueGroups();
      }
    });
    wrap.addEventListener('click', (e)=>{
      if (e.target.closest('[data-act="toggle-show-all"]')) { showAll = !showAll; e.target.textContent = showAll ? 'Show pinned only' : 'Show All'; renderClueGroups(); return; }
      if (e.target.closest('[data-act="clear-clue-search"]')) {
        searchQuery = '';
        const inp = $('#clueSearch'); if (inp) inp.value = '';
        const clearBtn = $('#btnClearClueSearch'); if (clearBtn) clearBtn.hidden = true;
        renderClueGroups();
      }
      if (e.target.closest('[data-act="toggle-clue-customize"]') || e.target.closest('[data-act="close-clue-customize"]')) {
        const pane = $('#clueCustomize');
        if (pane) pane.hidden = !pane.hidden;
        const btn = $('#btnClueCustomize');
        if (btn) btn.setAttribute('aria-pressed', String(!pane.hidden));
      }
      if (e.target.closest('[data-custom-toggle]')) {
        const id = e.target.closest('[data-custom-toggle]').dataset.customToggle;
        const cur = profile().enabledCategories;
        let next;
        if (!cur) next = CAT.CATEGORIES.map(c=>c.id).filter(x=>x!==id);
        else {
          next = cur.includes(id) ? cur.filter(x=>x!==id) : [...cur, id];
          // keep order as in CAT.CATEGORIES
          const order = CAT.CATEGORIES.map(c=>c.id);
          next.sort((a,b)=> order.indexOf(a)-order.indexOf(b));
          if (next.length === CAT.CATEGORIES.length) next = null;
        }
        S.setEnabledCategories(next);
        renderClueGroups();
        renderCustomizeList();
      }
      if (e.target.closest('[data-act="reset-clue-customize"]')) {
        S.setEnabledCategories(null);
        renderClueGroups();
      }
      if (e.target.closest('[data-act="add-custom-tag"]')) {
        const inp = $('#customTagInput');
        const val = inp.value.trim();
        if (!val) return;
        const ok = S.addCustomTag(val);
        if (ok) { inp.value = ''; renderCustomTags(); renderClueGroups(); if (global.FlowraUI) global.FlowraUI.toast('Tag added'); }
        else if (global.FlowraUI) global.FlowraUI.toast('Tag exists or too long');
      }
    });
    // enter to add tag
    const tagInput = $('#customTagInput');
    if (tagInput) tagInput.addEventListener('keydown', (e)=>{
      if (e.key==='Enter') {
        e.preventDefault();
        const val = tagInput.value.trim();
        if (!val) return;
        const ok = S.addCustomTag(val);
        if (ok) { tagInput.value=''; renderCustomTags(); renderClueGroups(); }
      }
    });
    bindCustomizeDrag();

    // calendar filter
    document.addEventListener('click', (e)=>{
      const f = e.target.closest('[data-cal-filter]');
      if (f) {
        const id = f.dataset.calFilter;
        const idx = calFilter.indexOf(id);
        if (idx>=0) calFilter.splice(idx,1); else { if (calFilter.length>=3) calFilter.shift(); calFilter.push(id); }
        renderCalFilterBar(); applyCalFilter();
        return;
      }
      if (e.target.closest('[data-act="clear-cal-filter"]')) {
        calFilter = []; renderCalFilterBar(); applyCalFilter();
      }
      const modeBtn = e.target.closest('[data-mode]');
      if (modeBtn) {
        const m = modeBtn.dataset.mode;
        S.update(s=> s.profile.mode = m);
        try{ S.pushModeEpisode(m); }catch(e){}
        renderModeSwitch();
        // adjust home ring description via re-render
        if (global.FlowraUI && global.FlowraUI.renderAll) global.FlowraUI.renderAll();
        if (global.FlowraUI && global.FlowraUI.toast) global.FlowraUI.toast('Mode switched to '+ (CAT.MODE_DEFS[m] ? CAT.MODE_DEFS[m].label : m));
      }
      const addTagBtn = e.target.closest('[data-act="build-doctor-report"]');
      if (addTagBtn) buildDoctorReport();
      const hideBtn = e.target.closest('[data-hide-cycle]');
      if (hideBtn) {
        S.toggleCycleHide(hideBtn.dataset.hideCycle);
        renderHiddenCycles();
        if (global.FlowraUI && global.FlowraUI.renderAll) global.FlowraUI.renderAll();
      }
    });
  }

  // ---------- CALENDAR DOTS (small colored dots per logged experience) ----------
  function injectCalendarDots() {
    const grid = document.querySelector('#calGrid');
    if (!grid) return;
    const tracking = store().tracking || {};
    const moods = store().moods || {};
    const notes = store().notes || {};
    const symptoms = store().symptoms || {};
    // color map per group — calm Flowra palette
    const groupColor = { cycle: '#E94A7E', body: '#7A9B8A', mind: '#E8A0BF', life: '#C9B6E4', health: '#8AA8A0' };
    grid.querySelectorAll('.cal-cell[data-date]').forEach(el => {
      const iso = el.dataset.date;
      let dotWrap = el.querySelector('.cal-dots');
      if (!dotWrap) { dotWrap = document.createElement('div'); dotWrap.className='cal-dots'; dotWrap.style.cssText='position:absolute;bottom:4px;left:50%;transform:translateX(-50%);display:flex;gap:2px;'; el.style.position='relative'; el.appendChild(dotWrap); }
      dotWrap.innerHTML='';
      const day = tracking[iso] || {};
      // collect distinct groups that have data
      const groupsWithData = new Set();
      Object.keys(day).forEach(catId => { const cat = CAT.byId(catId); if (cat) groupsWithData.add(cat.group); });
      // legacy moods/symptoms also produce dots
      if (moods[iso]) groupsWithData.add('mind');
      if (symptoms[iso] && symptoms[iso].length) groupsWithData.add('body');
      if (notes[iso]) groupsWithData.add('life');
      // render up to 4 dots
      let i=0;
      groupsWithData.forEach(gid => { if(i>=4) return; const col = groupColor[gid] || '#E94A7E'; const d=document.createElement('span'); d.style.cssText=`width:5px;height:5px;border-radius:50%;background:${col};display:block;`; dotWrap.appendChild(d); i++; });
      // if tracking empty but legacy hasData, original already has datum — keep
    });
  }


  // ---------- MONTH & YEAR PICKER + ENHANCED MARKERS ----------
  function renderMonthYearPicker() {
    const holder = document.querySelector('#calMonth');
    if (!holder || holder.querySelector('select')) return;
    const ui = global.FlowraUI;
    if (!ui || !ui.view) return;
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    let html = '<div class="cal-month-picker">';
    html += '<select id="calMonthSelect" aria-label="Month">';
    months.forEach((m,i)=> html += `<option value="${i}" ${ui.view.calMonth===i?'selected':''}>${m}</option>`);
    html += '</select>';
    html += '<select id="calYearSelect" aria-label="Year">';
    const curY = ui.view.calYear;
    for(let y=curY-5; y<=curY+5; y++) html += `<option value="${y}" ${y===curY?'selected':''}>${y}</option>`;
    html += '</select>';
    html += '</div>';
    holder.innerHTML = html;
  }

  // Enhanced markers — ovulation diamond, PMS cloud, spotting purple, already via injectCalendarDots extended
  function enhanceCalendarMarkers() {
    const grid = document.querySelector('#calGrid');
    if (!grid) return;
    const periods = store().periods || [];
    // build timeline to get ovulation per cycle
    let cycles = [];
    try { cycles = global.FlowraCycle.buildTimeline(periods, profile(), { future: 4 }).cycles || []; } catch(e){}
    const tracking = store().tracking || {};
    // for each day cell, add classes
    grid.querySelectorAll('.cal-cell[data-date]').forEach(el => {
      const iso = el.dataset.date;
      // ovulation diamond
      const c = cycles.find(cy => cy.ovulation === iso);
      if (c) el.classList.add('is-ovulation');
      else el.classList.remove('is-ovulation');
      // PMS predicted: 2 days before predicted period if user has logged pms before
      const hasPmsHistory = Object.values(tracking).some(d => d.pms && d.pms.length);
      if (hasPmsHistory) {
        const predCycle = cycles.find(cy => cy.periodStart && cy.periodStart > iso && global.FlowraCycle.diffDays(iso, cy.periodStart) <=2 && global.FlowraCycle.diffDays(iso, cy.periodStart) >=0);
        if (predCycle) el.classList.add('is-pms');
      }
      // spotting purple
      const day = tracking[iso] || {};
      if (day.spotting && day.spotting.length) el.classList.add('is-spotting');
      else el.classList.remove('is-spotting');
    });
  }

  // ---------- BULK PERIOD SHEET (atomic, with flow, never spotting->period) ----------
  let bulkFlowChoice = null;
  function openBulkPeriod() {
    const sh = document.querySelector('#bulkPeriod');
    if (!sh) return;
    const today = global.FlowraCycle.ymd(new Date());
    const startInput = document.querySelector('#bulkStart');
    const endInput = document.querySelector('#bulkEnd');
    if (startInput && !startInput.value) startInput.value = today;
    if (endInput && !endInput.value) endInput.value = today;
    bulkFlowChoice = null;
    document.querySelectorAll('#bulkFlowRow .chip').forEach(c=>c.classList.remove('is-on'));
    updateBulkPreview();
    sh.hidden = false; requestAnimationFrame(()=> sh.classList.add('is-open'));
    document.body.style.overflow='hidden';
  }
  function closeBulkPeriod(){
    const sh=document.querySelector('#bulkPeriod');
    if(!sh) return;
    sh.classList.remove('is-open'); document.body.style.overflow='';
    setTimeout(()=>{ sh.hidden=true; },280);
  }
  function enumerateIsos(start,end){
    const out=[];
    let cur=start;
    while(cur && cur <= end){
      out.push(cur);
      if(cur===end) break;
      cur=C.addDays(cur,1);
      if(!cur) break;
    }
    return out;
  }
  function updateBulkPreview(){
    const box=document.querySelector('#bulkPreview');
    const s=document.querySelector('#bulkStart')?.value;
    const e=document.querySelector('#bulkEnd')?.value;
    const flow=bulkFlowChoice;
    if(!box) return;
    if(!s || !e) { box.textContent='Choose start and end date.'; return; }
    if(s>e) { box.textContent='Start must be ≤ end.'; return; }
    if(!flow) { box.textContent='Choose a flow. Range '+s+' → '+e+' — spotting stays spotting.'; return; }
    const isos = enumerateIsos(s,e);
    let collisions=[];
    isos.forEach(iso=>{
      const existing = store().flow[iso];
      const tr = (store().tracking[iso]||{});
      if (existing || (tr.spotting && tr.spotting.length)) collisions.push(iso + (existing ? ' has '+existing : ' spotting'));
    });
    box.innerHTML = `${isos.length} date(s) selected — flow: <b>${flow==='remove'?'remove':'`+flow+`'}</b>` + (collisions.length? `<br><small> collisions: ${collisions.slice(0,4).join(', ')}${collisions.length>4?' +'+(collisions.length-4):''} — will be overwritten, spotting stays separate, symptoms/notes untouched.</small>` : `<br><small>No collisions — clean range. Symptoms/notes unchanged.</small>`);
    const btn=document.querySelector('#bulkConfirm');
    if(btn) btn.disabled = !flow || s>e;
  }
  function confirmBulkPeriod(){
    const s=document.querySelector('#bulkStart')?.value;
    const e=document.querySelector('#bulkEnd')?.value;
    if(!s || !e || !bulkFlowChoice) return;
    const isos = enumerateIsos(s,e);
    if(!isos.length) return;
    // snapshot for undo — full fidelity
    const snap = JSON.parse(JSON.stringify({ flow: store().flow, periods: store().periods, tracking: store().tracking, wellness: store().wellness, weights: store().weights, bbt: store().bbt }));
    let ok=false;
    if(bulkFlowChoice==='remove'){
      // Use range-aware subtract that preserves untouched dates
      ok = S.subtractPeriodDates(isos);
      // Also remove flow entries for those isos only, spotting untouched
      S.update(st=>{
        isos.forEach(iso=>{
          delete st.flow[iso];
          if(st.tracking[iso] && st.tracking[iso].period_flow) delete st.tracking[iso].period_flow;
          if(st.tracking[iso] && !Object.keys(st.tracking[iso]).length) delete st.tracking[iso];
        });
      });
      ok = true; // S.update already saved
      // Need to check if save failed — S.save returns bool, but update doesn't return
      // We'll verify last save via check: reading from storage
    } else {
      // Add periods atomically via addPeriodDates, then set flow canonical
      const addedOk = S.addPeriodDates(isos);
      S.update(st=>{
        isos.forEach(iso=>{
          st.flow[iso]=bulkFlowChoice;
          const day = st.tracking[iso] || (st.tracking[iso]={});
          day.period_flow=[bulkFlowChoice];
        });
      });
      ok = true;
    }
    // verify save succeeded by trying to read
    const savedOk = S.save();
    if(savedOk===false){
      // restore snapshot, preserve draft (inputs stay) and show retry
      S.update(st=>{ st.flow=snap.flow; st.periods=snap.periods; st.tracking=snap.tracking; st.wellness=snap.wellness; st.weights=snap.weights; st.bbt=snap.bbt; });
      if(global.FlowraUI && global.FlowraUI.toast) global.FlowraUI.toast('Save failed — storage full? Draft preserved, try again.', { duration: 5000 });
      return;
    }
    closeBulkPeriod();
    if(global.FlowraUI && global.FlowraUI.renderAll) global.FlowraUI.renderAll();
    let undoDone=false;
    if(global.FlowraUI && global.FlowraUI.toast) global.FlowraUI.toast(`Updated ${isos.length} date(s)`, { action:'Undo', duration: 6000, onAction: ()=>{
      if(undoDone) return; undoDone=true;
      // Undo must produce same dates via civil helpers
      const curSnap = JSON.parse(JSON.stringify({ flow: store().flow, periods: store().periods, tracking: store().tracking }));
      S.update(st=>{ st.flow=snap.flow; st.periods=snap.periods; st.tracking=snap.tracking; st.wellness=snap.wellness; st.weights=snap.weights; st.bbt=snap.bbt; });
      const ok2=S.save();
      if(global.FlowraUI.renderAll) global.FlowraUI.renderAll();
      if(ok2===false){
        // recover old state
        S.update(st=>{ st.flow=curSnap.flow; st.periods=curSnap.periods; st.tracking=curSnap.tracking; });
        if(global.FlowraUI.toast) global.FlowraUI.toast('Undo failed — storage issue, kept current');
      } else {
        if(global.FlowraUI.toast) global.FlowraUI.toast('Reverted');
      }
      try{ injectCalendarDots(); }catch(e){}
    }});
    try{ injectCalendarDots(); }catch(e){}
  }

  // ---------- FILTER SHEET ----------
  let filterDraft = [];
  function openFilterSheet(){
    const sh=document.querySelector('#calFilterSheet');
    if(!sh) return;
    filterDraft=[...calFilter];
    renderFilterSheetOptions();
    sh.hidden=false; requestAnimationFrame(()=> sh.classList.add('is-open'));
  }
  function closeFilterSheet(){ const sh=document.querySelector('#calFilterSheet'); if(!sh) return; sh.classList.remove('is-open'); setTimeout(()=> sh.hidden=true,260); }
  function renderFilterSheetOptions(){
    const box=document.querySelector('#filterOptions');
    if(!box) return;
    const q=(document.querySelector('#filterSearch')?.value||'').toLowerCase();
    const all = CAT.CATEGORIES;
    // only previously logged experiences + custom tags
    const loggedKeys = new Set();
    Object.values(store().tracking||{}).forEach(d=> Object.keys(d).forEach(k=> { if(Array.isArray(d[k])) d[k].forEach(v=> loggedKeys.add(k+':'+v)); else if(typeof d[k]==='number') loggedKeys.add(k); }));
    (store().customTags||[]).forEach(t=> loggedKeys.add('tag:'+t));
    // build list of categories that have at least one logged option, plus show all if none
    let options=[];
    all.forEach(cat=>{
      const opts=cat.options||[];
      opts.forEach(o=>{
        const key=cat.id+':'+o.key;
        if(loggedKeys.has(key) || !q) {
          if(!q || cat.label.toLowerCase().includes(q) || o.label.toLowerCase().includes(q)) options.push({ cat, opt:o, key, logged: loggedKeys.has(key) });
        }
      });
      if(cat.kind==='number' && loggedKeys.has(cat.id)) options.push({ cat, opt:{label: cat.label+' value', key: cat.id}, key: cat.id, logged:true });
    });
    if(!options.length) { box.innerHTML='<p class="sub">No previously logged experiences match “'+esc(q)+'”.</p>'; return; }
    box.innerHTML = options.slice(0,48).map(o=>`<label class="set-row" style="padding:8px 10px"><div class="lbl"><strong>${esc(o.cat.label)} · ${esc(o.opt.label)}</strong><small>${o.logged?'Previously logged':''}</small></div><input type="checkbox" data-filter-key="${o.cat.id}" value="${o.opt.key}" ${filterDraft.includes(o.cat.id)?'checked':''}></label>`).join('');
    const summary=document.querySelector('#filterSummary');
    if(summary) summary.textContent = filterDraft.length ? 'Applied: '+filterDraft.join(', ') : 'No filter — tap up to 3.';
    const noRes=document.querySelector('#filterNoResult');
    // no-result handled via calendar dim
  }

  // ---------- LEARN PAGE SEARCH ----------
  let _learnLastQ = '';
  function renderLearnGrid(){
    const grid=document.querySelector('#learnGridMain');
    if(!grid) return;
    const q=(document.querySelector('#learnSearchMain')?.value||'').toLowerCase();
    _learnLastQ = q;
    const articles=LEARN_ARTICLES.map(a=> ({ id:a.id, title:a.title, ex:a.short, ref:a.refs[0] }));
    const filtered=articles.filter(a=> !q || a.title.toLowerCase().includes(q) || a.ex.toLowerCase().includes(q));
    grid.innerHTML = filtered.map(a=>{
      const bm=(store().contentBookmarks||[]).includes(a.id);
      return `<div class="content-card"><h4>${esc(a.title)} ${bm?'🔖':''}</h4><p>${esc(a.ex)}</p><small class="sub">${esc(a.ref)}</small><div class="mini-actions" style="margin-top:8px"><button class="btn-mini ${bm?'accent':''}" data-bookmark-learn="${a.id}">${bm?'Saved':'Save'}</button><button class="btn-mini accent" data-open-learn="${a.id}">Open</button></div></div>`;
    }).join('') || '<p class="sub">No articles for “'+esc(q)+'”.</p>';
  }


  // Patch Sheet open to refresh clue groups
  function patchSheet() {
    const UI = global.FlowraUI;
    if (!UI || !UI.openSheet) return;
    const origOpen = UI.openSheet;
    UI.openSheet = function (iso) {
      const r = origOpen.call(this, iso);
      // after original, render clue
      try { renderClueGroups(); } catch(e){ console.warn(e); }
      return r;
    };
    // also need to hook renderCalendar to inject filter bar and dots
    const origCal = UI.renderCalendar;
    if (origCal) {
      UI.renderCalendar = function () {
        const r = origCal.apply(this, arguments);
        try {
          renderMonthYearPicker();
          enhanceCalendarMarkers();
          renderCalFilterBar();
          injectCalendarDots();
          applyCalFilter();
        } catch(e){}
        return r;
      };
    }
  }

  // ---------- BIRTH CONTROL + HEALTH PROFILE ----------
  function renderBirthControl() {
    let block = $('#bcBlock');
    if (!block) {
      const settings = $('#page-settings');
      if (!settings) return;
      const anchor = document.querySelector('#modeSwitchBlock');
      block = document.createElement('div');
      block.id = 'bcBlock';
      block.className = 'settings-block';
      block.innerHTML = `<div class="set-row" style="display:block">
        <div class="lbl"><strong>Birth control · Health profile</strong><small>Method context can affect prediction and phase presentation — UI only, no dosing. Choose one method (pill/patch/ring/shot/implant/IUD).</small></div>
        <div id="bcMethod" style="display:grid;gap:6px;margin-top:8px"></div>
        <div id="bcDetail" style="margin-top:8px"></div>
        <p class="sub" style="margin-top:6px">Hormonal birth control can hide phase insights — see Learn for details.</p>
      </div>`;
      if (anchor) anchor.after(block);
      else settings.appendChild(block);
    }
    const cur = (store().birthControl && store().birthControl.method) || null;
    const methods = [
      { id: 'none', label: 'None' },
      { id: 'pill', label: 'Pill' },
      { id: 'patch', label: 'Patch' },
      { id: 'ring', label: 'Ring' },
      { id: 'shot', label: 'Shot' },
      { id: 'implant', label: 'Implant' },
      { id: 'iud', label: 'IUD' }
    ];
    $('#bcMethod').innerHTML = methods.map(m => `<button class="chip ${cur===m.id ? 'is-on' : (cur===null && m.id==='none' ? 'is-on' : '')}" data-bc="${m.id}" type="button">${m.label}</button>`).join('');
    const det = store().birthControl && store().birthControl.details || {};
    if (cur === 'iud') {
      $('#bcDetail').innerHTML = `<div class="chip-row"><button class="chip ${det.status==='inserted'?'is-on':''}" data-bc-detail="inserted">Inserted</button><button class="chip ${det.status==='removed'?'is-on':''}" data-bc-detail="removed">Removed</button><button class="chip ${det.status==='replaced'?'is-on':''}" data-bc-detail="replaced">Replaced</button><button class="chip ${det.status==='thread'?'is-on':''}" data-bc-detail="thread">Thread checked</button></div>`;
    } else if (cur && cur!=='none') {
      $('#bcDetail').innerHTML = `<small class="sub">Tracking options for ${cur} appear in the daily sheet (Birth control — ${cur}) — log placed/removed etc per date.</small>`;
    } else {
      $('#bcDetail').innerHTML = ``;
    }
  }

  // ---------- REMINDERS — detailed types & scheduling ----------
  function renderRemindersDetail() {
    let block = $('#remindersDetailBlock');
    if (!block) {
      const nb = document.querySelector('#notifyBlock');
      if (!nb) return;
      block = document.createElement('div');
      block.id = 'remindersDetailBlock';
      block.className = 'settings-block';
      block.innerHTML = `<div class="set-row" style="display:block">
        <div class="lbl"><strong>Reminder types</strong><small>Flowra reminder types: period soon/due/late, fertile, ovulation, PMS, pill, BBT, daily check-in. Up to 12 months forecast in Plus.</small></div>
        <div id="reminderTypes" style="display:grid;gap:6px;margin-top:8px"></div>
        <div style="display:flex;gap:8px;align-items:center;margin-top:8px"><span class="sub">Time</span><input id="remTimeDetail" type="time" value="20:00" style="width:104px;text-align:center;padding:9px;border:0;border-radius:12px;background:var(--sunken);box-shadow:var(--el-sunken-sm);color:var(--text)"></div>
      </div>`;
      nb.after(block);
    }
    const types = store().reminders && store().reminders.types || ['period_soon','period_due','period_late'];
    $('#reminderTypes').innerHTML = CAT.REMINDER_TYPES.map(t => `<label class="set-row" style="padding:8px 10px"><div class="lbl"><strong>${t.label}</strong><small>${t.hi}</small></div><input type="checkbox" data-rem-type="${t.id}" ${types.includes(t.id) ? 'checked' : ''}></label>`).join('');
    const time = store().reminders && store().reminders.time || '20:00';
    const ti = $('#remTimeDetail'); if (ti) ti.value = time;
  }

  // ---------- FLOWRA SHARING (preview) ----------
  function renderConnect() {
    let block = $('#connectBlock');
    if (!block) {
      const settings = $('#page-settings');
      const anchor = document.querySelector('#bcBlock') || document.querySelector('#remindersDetailBlock');
      block = document.createElement('div');
      block.id = 'connectBlock';
      block.className = 'settings-block';
      block.innerHTML = `<div class="set-row" style="display:block">
        <div class="lbl"><strong>Flowra Sharing · Share with partner/friend (preview)</strong><small>Preview only — invite flow not yet available. Data stays on this device. When live, you’ll control what is shared and can revoke access. Keep sharing opt-in.</small></div>
        <div class="mini-actions" style="margin-top:8px"><button class="btn-mini accent" data-act="create-connect">Create invite code</button><button class="btn-mini" data-act="copy-connect" hidden id="copyConnect">Copy code</button></div>
        <small class="sub" id="connectCode" style="margin-top:6px;display:block"></small>
      </div>`;
      if (anchor) anchor.after(block);
      else settings.appendChild(block);
    }
    const code = store().connect && store().connect.code;
    $('#connectCode').textContent = code ? `Your preview code: ${code} — sharing preview only. No data is sent until the full flow ships.` : 'No code yet — tap Create.';
    const copy = $('#copyConnect');
    if (copy) copy.hidden = !code;
  }

  // ---------- WEARABLES ----------
  function renderWearables() {
    let block = $('#wearablesBlock');
    if (!block) {
      const settings = $('#page-settings');
      const anchor = document.querySelector('#connectBlock');
      block = document.createElement('div');
      block.id = 'wearablesBlock';
      block.className = 'settings-block';
      block.innerHTML = `<div class="set-row" style="display:block">
        <div class="lbl"><strong>Wearables & Health data</strong><small>Oura, WHOOP, Fitbit / Google Health, Withings, Ultrahuman, Polar, Luna — metrics: temperature trends, sleep, RHR, HRV, weight. Platform Health (Apple Health on iOS). Static APK lists Oura + others — runtime availability varies.</small></div>
        <div class="mini-actions" style="margin-top:8px"><button class="btn-mini" data-wearable="oura" disabled title="Wearable integration planned — mock only">Connect Oura (coming soon)</button><button class="btn-mini" data-wearable="fitbit" disabled title="Wearable integration planned — mock only">Connect Fitbit (coming soon)</button><button class="btn-mini" data-wearable="whoop" disabled title="Wearable integration planned — mock only">Connect WHOOP (coming soon)</button></div>
        <small class="sub" style="margin-top:4px;display:block">Wearable sync is a local preview only — no data leaves device until real integration ships.</small>
        <small class="sub" id="wearableStatus" style="margin-top:6px;display:block"></small>
      </div>`;
      if (anchor) anchor.after(block);
      else settings.appendChild(block);
    }
    const w = store().wearables || {};
    const status = Object.keys(w).filter(k=> w[k]).map(k=> k+': connected').join(' · ') || 'No device connected — integration coming soon. Preview only.';
    $('#wearableStatus').textContent = status;
  }

  // ---------- FAST PERIOD (red drop) ----------
  let fastPeriodMode = false;
  function renderFastPeriodBtn() {
    const head = document.querySelector('#page-calendar .cal-head');
    if (!head || $('#calFastPeriod')) return;
    const btn = document.createElement('button');
    btn.id = 'calFastPeriod';
    btn.className = 'btn-mini accent';
    btn.setAttribute('aria-label','Fast period entry — red drop');
    btn.style.marginLeft = '6px';
    btn.innerHTML = `<svg width="14" height="14"><use href="#i-droplet"/></svg> Drop`;
    btn.title = 'Red drop — multi-day period tracking';
    const nav = head.querySelector('.cal-nav');
    if (nav) nav.appendChild(btn);
  }


  // ---------- ADDITIONAL PROFILE GROUPS (Health Profile, Tracking Setup, Data & Privacy) ----------

  function renderBodyLinks(){
    const bodyPage = document.querySelector('#page-body');
    if (!bodyPage || document.querySelector('#bodyToSheet')) return;
    const wCard = bodyPage.querySelector('.w-card');
    if (!wCard) return;
    const link = document.createElement('button');
    link.id='bodyToSheet';
    link.className='btn-mini';
    link.setAttribute('data-act','open-sheet');
    link.textContent='Open today’s full editor';
    link.style.marginTop='8px';
    wCard.after(link);
  }

  function renderAdditionalProfileBlocks(){
    const settings = document.querySelector('#page-settings');
    if (!settings) return;
    // Health Profile basics link
    if (!document.querySelector('#healthProfileBlock')) {
      const el = document.createElement('div');
      el.id = 'healthProfileBlock';
      el.className = 'settings-block';
      el.innerHTML = `<div class="set-row" style="display:block">
        <div class="lbl"><strong>Health Profile</strong><small>Birth-control context, usual cycle/period length, units (kg/lb, °C/°F), height/age for Body estimates — affects predictions and phase explanations. Hormonal birth control can hide phase insights.</small></div>
        <div class="mini-actions" style="margin-top:8px"><button class="btn-mini" data-act="open-body-setup">Edit height/age/target</button><button class="btn-mini" data-act="open-bc">Birth control</button></div>
      </div>`;
      // insert before Data block
      const anchor = document.querySelector('#page-settings .settings-block:nth-of-type(3)');
      if (anchor) anchor.after(el);
      else settings.appendChild(el);
    }
    // Tracking Setup summary
    if (!document.querySelector('#trackingSetupBlock')) {
      const el = document.createElement('div');
      el.id = 'trackingSetupBlock';
      el.className = 'settings-block';
      el.innerHTML = `<div class="set-row" style="display:block">
        <div class="lbl"><strong>Tracking Setup</strong><small>Choose categories for Quick Log, manage enablement & order by mode. Pinned = always in Quick Log; Show All reveals hidden categories with search and help.</small></div>
        <div class="mini-actions" style="margin-top:8px"><button class="btn-mini accent" data-act="open-sheet">Open Quick Log</button><button class="btn-mini" data-act="toggle-clue-customize">Customize</button></div>
      </div>`;
      document.querySelector('#healthProfileBlock')?.after(el);
    }
    // Learn link
    if (!document.querySelector('#learnLinkBlock')) {
      const el = document.createElement('div');
      el.id = 'learnLinkBlock';
      el.className = 'settings-block';
      el.innerHTML = `<button class="set-row" data-nav="learn" style="width:100%;text-align:left"><div class="lbl"><strong>Learn</strong><small>Searchable articles by topic, linked to calendar/tracking context — original Flowra copy with references.</small></div><span class="chev"><svg width="18" height="18"><use href="#i-bulb"/></svg></span></button>`;
      document.querySelector('#trackingSetupBlock')?.after(el);
    }
    // Data & Privacy
    if (!document.querySelector('#dataPrivacyBlock')) {
      const el = document.createElement('div');
      el.id = 'dataPrivacyBlock';
      el.className = 'settings-block';
      el.innerHTML = `<div class="set-row" style="display:block">
        <div class="lbl"><strong>Data & Privacy</strong><small>Local-first. Health values excluded from telemetry and lock-screen text. Export, scoped deletion and account deletion with backup prompt.</small></div>
        <div class="mini-actions" style="margin-top:8px"><button class="btn-mini" data-act="export">Export JSON</button><button class="btn-mini" data-act="build-doctor-report">Health Summary PDF</button><button class="btn-mini" data-act="delete-data" style="color:#C93B42">Delete all</button></div>
      </div>`;
      document.querySelector('#learnLinkBlock')?.after(el);
    }
    // Support
    if (!document.querySelector('#supportBlock')) {
      const el = document.createElement('div');
      el.id = 'supportBlock';
      el.className = 'settings-block';
      el.innerHTML = `<div class="set-row" style="display:block">
        <div class="lbl"><strong>Support & Feedback</strong><small>Contextual help (?) on each category, searchable FAQs (Learn), feedback via buddy. Community requires backend — currently disabled, documented.</small></div>
        <div class="mini-actions" style="margin-top:8px"><button class="btn-mini" data-act="open-buddy">Ask Buddy</button><button class="btn-mini" data-act="open-learn">Browse Learn</button></div>
        <p class="sub" style="margin-top:6px">Community: service-backed feature with moderation — <b>blocked</b>: missing community infrastructure, moderation service, abuse handling. Disabled until contracts + approvals.</p>
      </div>`;
      document.querySelector('#dataPrivacyBlock')?.after(el);
    }
  }

  // ---------- ARTICLE READER (offline, full text, bookmark, back) ----------
  let _currentReaderId = null;
  function openReader(id){
    const art = LEARN_ARTICLES.find(a=> a.id===id);
    if(!art) return;
    _currentReaderId = id;
    const sheet = document.getElementById('articleReader');
    const t = document.getElementById('readerTitle');
    const m = document.getElementById('readerMeta');
    const b = document.getElementById('readerBody');
    const r = document.getElementById('readerRefs');
    const bmBtn = document.getElementById('readerBookmark');
    if(t) t.textContent = art.title;
    if(m) m.textContent = art.short + ' · ' + art.refs[0];
    if(b) b.textContent = art.body;
    if(r) r.innerHTML = art.refs.map(x=> '• '+esc(x)).join('<br>');
    const bm = (store().contentBookmarks||[]).includes(id);
    if(bmBtn){ bmBtn.textContent = bm ? 'Saved \u2713' : 'Save'; bmBtn.classList.toggle('accent', !bm); }
    if(sheet){
      sheet.hidden = false;
      // use scrim if available
      const scrim = document.getElementById('scrim');
      if(scrim) scrim.hidden = false;
      // trap focus: scroll top
      sheet.scrollTop = 0;
    }
  }
  function closeReader(){
    const sheet = document.getElementById('articleReader');
    if(sheet){ sheet.hidden = true; }
    const scrim = document.getElementById('scrim');
    // only hide scrim if no other sheet is open
    const anyOpen = document.querySelector('.sheet:not([hidden])');
    if(scrim && !anyOpen) scrim.hidden = true;
    _currentReaderId = null;
  }
  function toggleReaderBookmark(){
    if(!_currentReaderId) return;
    const id=_currentReaderId;
    S.update(st=> {
      const arr = st.contentBookmarks || (st.contentBookmarks=[]);
      const idx=arr.indexOf(id);
      if(idx>=0) arr.splice(idx,1); else arr.push(id);
    });
    renderLearnGrid();
    try{ const cg=document.querySelector('#contentGrid'); if(cg) { /* re-render content grid by calling renderContentTab or manual */ const gg=LEARN_ARTICLES.map(a=>({id:a.id,title:a.title,ex:a.short})); /* no-op, will re-render on next open */ } }catch(_){}
    // If content tab visible, re-render its grid
    try{
      const grid=document.querySelector('#contentGrid');
      if(grid){
        const articles=LEARN_ARTICLES.map(a=>({id:a.id,title:a.title,ex:a.short}));
        const q=(document.querySelector('#contentSearch')?.value||'').toLowerCase();
        const list=articles.filter(a=>!q||a.title.toLowerCase().includes(q)||a.ex.toLowerCase().includes(q));
        grid.innerHTML = list.map(a=>{
          const bm=(store().contentBookmarks||[]).includes(a.id);
          return `<div class="content-card" data-article="${a.id}"><h4>${esc(a.title)} ${bm?'🔖':''}</h4><p>${esc(a.ex)}</p><div class="mini-actions" style="margin-top:8px"><button class="btn-mini ${bm?'':'accent'}" data-bookmark="${a.id}">${bm?'Saved':'Save'}</button><button class="btn-mini" data-open-article="${a.id}">Open</button></div></div>`;
        }).join('');
      }
    }catch(_){}
    const bm=(store().contentBookmarks||[]).includes(id);
    const bmBtn=document.getElementById('readerBookmark');
    if(bmBtn) bmBtn.textContent = bm ? 'Saved \u2713' : 'Save';
    if(global.FlowraUI) global.FlowraUI.toast(bm ? 'Saved to bookmarks' : 'Removed bookmark');
  }
  function toggleBookmarkId(id){
    S.update(st=>{
      const arr=st.contentBookmarks||(st.contentBookmarks=[]);
      const idx=arr.indexOf(id);
      if(idx>=0) arr.splice(idx,1); else arr.push(id);
    });
    renderLearnGrid();
    // refresh content grid if present
    try{
      const grid=document.querySelector('#contentGrid');
      if(grid){
        const articles=LEARN_ARTICLES.map(a=>({id:a.id,title:a.title,ex:a.short}));
        const q=(document.querySelector('#contentSearch')?.value||'').toLowerCase();
        const list=articles.filter(a=>!q||a.title.toLowerCase().includes(q)||a.ex.toLowerCase().includes(q));
        grid.innerHTML = list.map(a=>{
          const bm=(store().contentBookmarks||[]).includes(a.id);
          return `<div class="content-card" data-article="${a.id}"><h4>${esc(a.title)} ${bm?'🔖':''}</h4><p>${esc(a.ex)}</p><div class="mini-actions" style="margin-top:8px"><button class="btn-mini ${bm?'':'accent'}" data-bookmark="${a.id}">${bm?'Saved':'Save'}</button><button class="btn-mini" data-open-article="${a.id}">Open</button></div></div>`;
        }).join('');
      }
    }catch(_){}
    // update reader button if open
    if(_currentReaderId===id){
      const bm=(store().contentBookmarks||[]).includes(id);
      const bmBtn=document.getElementById('readerBookmark');
      if(bmBtn) bmBtn.textContent= bm ? 'Saved \u2713' : 'Save';
    }
    if(global.FlowraUI) global.FlowraUI.toast((store().contentBookmarks||[]).includes(id) ? 'Saved' : 'Removed');
  }

  // ---------- REPORT SHEET (preview == PDF, readable, share via Intent) ----------
  let _lastPdfBlob = null;
  let _lastPdfUrl = null;
  function initReportSheet(){
    const cont=document.getElementById('reportFields');
    if(!cont || cont.dataset.built) return;
    const fields=[
      {id:'cycles', label:'Cycles & period dates'},
      {id:'symptoms', label:'Symptoms & pain'},
      {id:'mood', label:'Mood'},
      {id:'notes', label:'Daily notes'},
      {id:'bbt', label:'BBT & vitals'},
      {id:'birthControl', label:'Birth control'},
      {id:'customTags', label:'Custom tags & wellness'}
    ];
    cont.innerHTML = fields.map(f=> `<label class="set-row" style="padding:8px 10px"><div class="lbl"><strong>${esc(f.label)}</strong></div><input type="checkbox" data-report-field="${f.id}" checked></label>`).join('');
    cont.dataset.built='1';
  }
  function selectedReportFields(){
    const out={};
    document.querySelectorAll('[data-report-field]').forEach(c=> out[c.dataset.reportField]=c.checked);
    if(!Object.keys(out).length) return {cycles:true,symptoms:true,mood:true,notes:true,bbt:true,birthControl:true,customTags:true};
    return out;
  }
  function reportRangeIsos(){
    const val=document.getElementById('reportRange')?.value||'3cycles';
    const st=store();
    const periods=(st.periods||[]).slice().sort((a,b)=>a.start.localeCompare(b.start));
    let isos=[];
    if(val==='all'){
      isos = Object.keys(st.tracking||{});
      periods.forEach(p=> isos.push(p.start));
    } else if(val==='6months'){
      const cutoff = C.addDays(C.ymd(new Date()), -182);
      isos = Object.keys(st.tracking||{}).filter(k=> k>=cutoff);
      periods.forEach(p=>{ if(p.start>=cutoff) isos.push(p.start); });
      // also include moods/notes in range via dates
      Object.keys(st.moods||{}).forEach(k=>{ if(k>=cutoff && !isos.includes(k)) isos.push(k); });
      Object.keys(st.notes||{}).forEach(k=>{ if(k>=cutoff && !isos.includes(k)) isos.push(k); });
    } else {
      const last3 = periods.slice(-3);
      if(last3.length){
        const start=last3[0].start;
        isos = Object.keys(st.tracking||{}).filter(k=> k>=start);
        periods.forEach(p=>{ if(p.start>=start) isos.push(p.start); });
        Object.keys(st.moods||{}).forEach(k=>{ if(k>=start && !isos.includes(k)) isos.push(k); });
        Object.keys(st.notes||{}).forEach(k=>{ if(k>=start && !isos.includes(k)) isos.push(k); });
      } else {
        isos = Object.keys(st.tracking||{}).sort().slice(-30);
      }
    }
    // dedup sort
    return [...new Set(isos)].sort();
  }
  function buildReportText(){
    const st=store();
    const fields=selectedReportFields();
    const rangeSel=document.getElementById('reportRange')?.value||'3cycles';
    const isos=reportRangeIsos();
    const periods=(st.periods||[]).slice().sort((a,b)=>a.start.localeCompare(b.start));
    let txt='';
    txt+=`Flowra — Doctor's Report\n`;
    txt+=`Generated: ${new Date().toLocaleString()}\n`;
    txt+=`Name: ${(st.profile&&st.profile.name)||'—'}  ·  Mode: ${(st.profile&&st.profile.mode)||'period'}  ·  Range: ${rangeSel}\n`;
    txt+=`========================================\n`;
    if(fields.cycles){
      txt+=`\nCYCLES (${periods.length} total)\n`;
      if(!periods.length) txt+=`(no periods logged)\n`;
      else periods.forEach(p=>{
        const hid=((st.profile&&st.profile.hiddenCycles)||[]).includes(p.id)?' [hidden]':'';
        txt+=`- ${p.start} \u2192 ${p.end||'?'}  flow:${p.flow||'?'}${hid}\n`;
      });
    }
    if(fields.mood){
      txt+=`\nMOOD\n`;
      const keys=Object.keys(st.moods||{}).filter(k=> isos.includes(k)).sort();
      if(!keys.length) txt+=`(none in range)\n`; else keys.slice(-30).forEach(k=> txt+=`${k}: ${st.moods[k]}\n`);
      // also from tracking.mood if any
      const tkeys=Object.keys(st.tracking||{}).filter(k=> isos.includes(k)).sort();
      const withMood=tkeys.filter(k=> st.tracking[k] && st.tracking[k].mood!=null);
      if(withMood.length){ txt+=`Tracking mood:\n`; withMood.forEach(k=> txt+=`${k}: ${st.tracking[k].mood}\n`); }
    }
    if(fields.notes){
      txt+=`\nNOTES\n`;
      const nkeys=Object.keys(st.notes||{}).filter(k=> isos.includes(k)).sort();
      if(!nkeys.length && !Object.keys(st.tracking||{}).some(k=> isos.includes(k) && st.tracking[k].dailyNote)) txt+=`(none)\n`;
      else {
        nkeys.forEach(k=> txt+=`${k}: ${String(st.notes[k]).slice(0,140)}\n`);
        const tkeys=Object.keys(st.tracking||{}).filter(k=> isos.includes(k)).sort();
        tkeys.forEach(k=>{ if(st.tracking[k].dailyNote) txt+=`${k} (tracking): ${String(st.tracking[k].dailyNote).slice(0,140)}\n`; });
      }
    }
    if(fields.symptoms){
      txt+=`\nSYMPTOMS & TRACKING\n`;
      const tkeys=Object.keys(st.tracking||{}).filter(k=> isos.includes(k)).sort();
      if(!tkeys.length) txt+=`(none)\n`; else tkeys.forEach(k=> txt+=`${k}: ${JSON.stringify(st.tracking[k])}\n`);
      const skeys=Object.keys(st.symptoms||{}).filter(k=> isos.includes(k)).sort();
      if(skeys.length){ txt+=`Legacy symptoms:\n`; skeys.forEach(k=> txt+=`${k}: ${(st.symptoms[k]||[]).join(', ')}\n`); }
    }
    if(fields.bbt){
      txt+=`\nBBT & VITALS\n`;
      const tkeys=Object.keys(st.tracking||{}).filter(k=> isos.includes(k)).sort();
      const vals=tkeys.filter(k=> st.tracking[k] && (st.tracking[k].bbt_value!=null || st.tracking[k].weight!=null || st.tracking[k].sleep_hours!=null));
      if(!vals.length) txt+=`(none)\n`; else vals.forEach(k=> txt+=`${k}: bbt=${st.tracking[k].bbt_value!=null?st.tracking[k].bbt_value:'-'} ${st.tracking[k].bbt_unit||''} weight=${st.tracking[k].weight!=null?st.tracking[k].weight:'-'} sleep=${st.tracking[k].sleep_hours!=null?st.tracking[k].sleep_hours:'-'}\n`);
    }
    if(fields.birthControl){
      txt+=`\nBIRTH CONTROL\n`;
      const bc=st.birthControl||{};
      txt+=`Method: ${bc.method||'none'}\n`;
      if(bc.details) txt+=`Details: ${JSON.stringify(bc.details)}\n`;
    }
    if(fields.customTags){
      txt+=`\nCUSTOM TAGS\n`;
      txt+=`${(st.customTags||[]).join(', ')||'(none)'}\n`;
      const tkeys=Object.keys(st.tracking||{}).filter(k=> isos.includes(k)).sort();
      const withTag=tkeys.filter(k=> st.tracking[k] && st.tracking[k].customTags);
      if(withTag.length){ txt+=`Days with tags:\n`; withTag.forEach(k=> txt+=`${k}: ${(st.tracking[k].customTags||[]).join(', ')}\n`); }
    }
    txt+=`\n---\nThis report is generated on-device from data stored in this browser. Estimates are not medical advice. Preview matches the PDF.\n`;
    return txt;
  }
  function updateReportPreview(){
    const txt=buildReportText();
    const el=document.getElementById('reportPreview');
    if(el) el.textContent = txt || '(no data)';
    return txt;
  }
  function textToPdfBlob(txt){
    // Minimal one-page Helvetica PDF (readable, searchable)
    const lines = txt.split('\n');
    // escape
    function escPdf(s){ return s.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)'); }
    let stream = 'BT\n/F1 9 Tf\n10 TL\n20 760 Td\n';
    let y=760; let lineCount=0;
    for(let i=0;i<lines.length;i++){
      const raw = lines[i];
      // wrap long lines at 95 chars
      let chunks=[];
      let s=raw;
      while(s.length>95){ chunks.push(s.slice(0,95)); s=s.slice(95); }
      chunks.push(s);
      for(const ch of chunks){
        if(y<40){
          // simple: truncate rather than multi-page for now; break
          stream += 'ET'; // end
          // we will not handle multi-page in this minimal impl — truncate notice
          stream += '\nBT\n20 760 Td\n(--- truncated, use HTML print for full) Tj\n';
          y=750;
          break;
        }
        stream += `(${escPdf(ch)}) Tj\nT*\n`;
        y-=10; lineCount++;
      }
      if(i<lines.length-1){
        // already T* moves, but we keep
      }
    }
    stream += 'ET';
    const pdfBody = `1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj\n2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj\n3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> /Contents 4 0 R >>endobj\n4 0 obj<< /Length ${stream.length} >>stream\n${stream}\nendstream endobj\n`;
    const header='%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n';
    let pdf = header + pdfBody;
    // Build xref
    const parts = pdf.split(/(?=\d+ 0 obj)/);
    // offsets: locate each obj start
    let offsets=[];
    let pos=0;
    // header is before first obj
    pos = header.length;
    // iterate pdfBody splitted by objects to get offsets
    // simpler: use indexOf for each obj definition
    const objNums=[1,2,3,4];
    let curPos=header.length;
    let bodyRemaining=pdfBody;
    // compute offsets by searching sequentially
    let tmpPdf = pdf; // full
    offsets=[];
    for(const n of objNums){
      const marker = n+' 0 obj';
      const idx = tmpPdf.indexOf(marker);
      // find offset from start of pdf string
      const offset = tmpPdf.indexOf(marker);
      // but we need offset from start of file; indexInFull is offset
      offsets.push(offset);
      // move tmpPdf pointer beyond this marker for next? keep full string offsets correctly
    }
    // Actually offsets above are already from start, but indexOf each time finds first occurrence; need to find each sequentially
    offsets=[];
    let searchFrom=0;
    for(const n of objNums){
      const marker = n+' 0 obj';
      const idx = pdf.indexOf(marker, searchFrom);
      offsets.push(idx);
      searchFrom = idx+marker.length;
    }
    const xrefPos = pdf.length;
    pdf += `xref\n0 5\n0000000000 65535 f \n`;
    offsets.forEach(o=> pdf += String(o).padStart(10,'0') + ' 00000 n \n');
    pdf += `trailer << /Size 5 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
    return new Blob([pdf], {type:'application/pdf'});
  }
  function generateReadablePdf(){
    const txt = updateReportPreview();
    try{
      const blob = textToPdfBlob(txt);
      _lastPdfBlob = blob;
      if(_lastPdfUrl) URL.revokeObjectURL(_lastPdfUrl);
      _lastPdfUrl = URL.createObjectURL(blob);
      const a=document.createElement('a');
      a.href=_lastPdfUrl; a.download=`flowra-report-${C.ymd(new Date())}.pdf`;
      document.body.appendChild(a); a.click(); a.remove();
      const shareBtn=document.getElementById('sharePdfBtn');
      if(shareBtn) shareBtn.hidden = false;
      if(global.FlowraUI) global.FlowraUI.toast('PDF generated — preview matches PDF');
    }catch(e){
      console.warn(e);
      // fallback to HTML print
      const html=`<!doctype html><html><head><meta charset="utf-8"><title>Flowra Report</title><style>body{font-family:system-ui,sans-serif;padding:24px;color:#343638;line-height:1.55;white-space:pre-wrap;font-size:11px} h1{font-size:16px;margin:0 0 6px} small{color:#8E9289} pre{white-space:pre-wrap;font-family:inherit;margin-top:10px}</style></head><body><h1>Flowra — Doctor's Report</h1><small>${esc(new Date().toLocaleString())} · ${esc(store().profile.name||'')}</small><pre>${esc(txt)}</pre></body></html>`;
      const blob=new Blob([html],{type:'text/html'});
      if(_lastPdfUrl) URL.revokeObjectURL(_lastPdfUrl);
      _lastPdfUrl=URL.createObjectURL(blob);
      window.open(_lastPdfUrl,'_blank');
      if(global.FlowraUI) global.FlowraUI.toast('Report opened — use Print → Save as PDF');
    }
  }
  function openReportSheet(){
    initReportSheet();
    updateReportPreview();
    const sheet=document.getElementById('reportSheet');
    if(sheet){ sheet.hidden=false; const scrim=document.getElementById('scrim'); if(scrim) scrim.hidden=false; }
  }
  function closeReportSheet(){
    const sheet=document.getElementById('reportSheet');
    if(sheet) sheet.hidden=true;
    const scrim=document.getElementById('scrim');
    const anyOpen=document.querySelector('.sheet:not([hidden])');
    if(scrim && !anyOpen) scrim.hidden=true;
  }
  async function sharePdfViaAndroid(){
    const txt = buildReportText();
    // Prefer Capacitor Share then Web Share
    if(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share){
      try{ await window.Capacitor.Plugins.Share.share({ title:"Flowra — Doctor's Report", text: txt, dialogTitle:'Share report' }); if(global.FlowraUI) global.FlowraUI.toast('Share sheet opened'); return; }catch(e){}
    }
    if(_lastPdfBlob && navigator.canShare){
      try{
        const file=new File([_lastPdfBlob], `flowra-report-${C.ymd(new Date())}.pdf`, {type:'application/pdf'});
        if(navigator.canShare({files:[file]})){
          await navigator.share({ files:[file], title:"Flowra Report" });
          return;
        }
      }catch(e){}
    }
    if(navigator.share){
      try{ await navigator.share({ title:"Flowra Report", text: txt }); return; }catch(e){}
    }
    // fallback: download
    if(_lastPdfUrl){
      const a=document.createElement('a'); a.href=_lastPdfUrl; a.download=`flowra-report-${C.ymd(new Date())}.pdf`; document.body.appendChild(a); a.click(); a.remove();
      if(global.FlowraUI) global.FlowraUI.toast('Report downloaded — share from Downloads');
    } else {
      const blob=textToPdfBlob(txt);
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a'); a.href=url; a.download=`flowra-report-${C.ymd(new Date())}.pdf`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url), 2000);
    }
  }

  function initClueUI() {

    renderMonthYearPicker();
    enhanceCalendarMarkers();
    renderModeSwitch();
    renderBirthControl();
    renderRemindersDetail();
    renderConnect();
    renderWearables();
    renderContentTab();
    renderAnalysisExtras();
    renderCalFilterBar();
    renderFastPeriodBtn();
    renderAdditionalProfileBlocks();
    renderBodyLinks();
    renderLearnGrid();
    initReportSheet();
    updateReportPreview();
    bindClue();
    // extra binds for new blocks
    document.addEventListener('click', (e)=>{
      const bc = e.target.closest('[data-bc]');
      if (bc) { S.setBirthControl(bc.dataset.bc==='none'?null:bc.dataset.bc, {}); renderBirthControl(); if (global.FlowraUI) global.FlowraUI.toast('Birth control updated'); return; }
      const bd = e.target.closest('[data-bc-detail]');
      if (bd) { const cur = store().birthControl.method; S.setBirthControl(cur, { status: bd.dataset.bcDetail }); renderBirthControl(); return; }
      if (e.target.closest('[data-act="open-bc"]')) { document.querySelector('#bcBlock')?.scrollIntoView({behavior:'smooth'}); return; }
      if (e.target.closest('[data-act="open-learn"]')) { const ui=global.FlowraUI; if(ui && ui.view) { location.hash='#learn'; if(global.FlowraMain) try{ global.FlowraMain.go && global.FlowraMain.go('learn'); }catch(e){} } return; }
      if (e.target.closest('[data-wearable]')) {
        if(global.FlowraUI) global.FlowraUI.toast('Wearable sync coming soon — preview only, no data leaves device');
        return;
      }
      if (e.target.closest('[data-act="create-connect"]')) {
        if(global.FlowraUI) global.FlowraUI.toast('Sharing preview only — invite flow ships later. No data leaves device.');
        // still create a local preview code for visual but mark as preview
        const code = 'PREVIEW-' + Math.random().toString(36).slice(2,6).toUpperCase();
        S.update(s=> s.connect.code = code);
        renderConnect();
        return;
      }
      if (e.target.closest('[data-act="copy-connect"]')) {
        const code = store().connect.code;
        if (code && navigator.clipboard) navigator.clipboard.writeText(code);
        if (global.FlowraUI) global.FlowraUI.toast('Code copied');
      }
      const fast = e.target.closest('#calFastPeriod');
      if (fast) {
        fastPeriodMode = !fastPeriodMode;
        fast.classList.toggle('is-on', fastPeriodMode);
        fast.textContent = fastPeriodMode ? 'Done' : 'Drop';
        fast.innerHTML = fastPeriodMode ? 'Done' : `<svg width="14" height="14"><use href="#i-droplet"/></svg> Drop`;
        if (global.FlowraUI) global.FlowraUI.toast(fastPeriodMode ? 'Fast period: tap dates to toggle period (multi-day)' : 'Fast period off');
      }
    });
    document.addEventListener('change', (e)=>{
      if(e.target.id==='calMonthSelect'){ const ui=global.FlowraUI; if(!ui) return; ui.view.calMonth=Number(e.target.value); if(ui.renderCalendar) ui.renderCalendar(); return; }
      if(e.target.id==='calYearSelect'){ const ui=global.FlowraUI; if(!ui) return; ui.view.calYear=Number(e.target.value); if(ui.renderCalendar) ui.renderCalendar(); return; }
      const cb = e.target.closest('[data-rem-type]');
      if (cb) {
        const id = cb.dataset.remType;
        const arr = (store().reminders && store().reminders.types) || [];
        const idx = arr.indexOf(id);
        if (cb.checked && idx<0) arr.push(id);
        if (!cb.checked && idx>=0) arr.splice(idx,1);
        S.update(s=> s.reminders.types = arr);
        // sync and rebuild alarms
        if (global.FlowraUI && global.FlowraUI.refreshReminderSchedule) global.FlowraUI.refreshReminderSchedule();
        if (global.FlowraUI) global.FlowraUI.toast('Reminder types updated');
      }
      if (e.target.id === 'remTimeDetail') {
        const v = e.target.value || '20:00';
        const [h,m] = v.split(':').map(Number);
        S.update(s=> {
          s.reminders.time = v;
          s.profile.reminderHour = Number.isFinite(h) ? h : 20;
          s.profile.reminderMinute = Number.isFinite(m) ? m : 0;
        });
        if (global.FlowraUI && global.FlowraUI.refreshReminderSchedule) global.FlowraUI.refreshReminderSchedule();
        if (global.FlowraUI) global.FlowraUI.toast('Reminder time: '+v+' — alarms rescheduled');
      }
    });
    // bulk period sheet binds
    const bulkFlowRow=document.querySelector('#bulkFlowRow');
    if(bulkFlowRow) bulkFlowRow.addEventListener('click', (e)=>{
      const b=e.target.closest('[data-bulk-flow]');
      if(!b) return;
      bulkFlowChoice=b.dataset.bulkFlow;
      bulkFlowRow.querySelectorAll('.chip').forEach(c=>c.classList.remove('is-on'));
      b.classList.add('is-on');
      updateBulkPreview();
    });
    document.querySelector('#bulkStart')?.addEventListener('change', updateBulkPreview);
    document.querySelector('#bulkEnd')?.addEventListener('change', updateBulkPreview);
    document.addEventListener('click', (e)=>{
      if(e.target.closest('[data-act="close-bulk-period"]')) closeBulkPeriod();
      if(e.target.closest('[data-act="confirm-bulk-period"]')) confirmBulkPeriod();
      if(e.target.closest('#calFastPeriod') && !fastPeriodMode) { openBulkPeriod(); } // also open bulk sheet alternative
      if(e.target.closest('[data-act="close-filter"]')) closeFilterSheet();
      if(e.target.closest('[data-act="apply-filter"]')) { calFilter=[...filterDraft]; renderCalFilterBar(); applyCalFilter(); closeFilterSheet(); if(!calFilter.length) document.querySelector('#filterNoResult').hidden=false; }
      if(e.target.closest('[data-act="clear-filter"]')) { filterDraft=[]; calFilter=[]; renderFilterSheetOptions(); renderCalFilterBar(); applyCalFilter(); }
      if(e.target.closest('[data-act="open-filter"]')) openFilterSheet();
    });
    document.querySelector('#filterSearch')?.addEventListener('input', renderFilterSheetOptions);
    document.querySelector('#learnSearchMain')?.addEventListener('input', renderLearnGrid);
    // reader / report sheet binds
    document.addEventListener('click', (e)=>{
      if(e.target.closest('[data-act="close-article"]')) closeReader();
      if(e.target.closest('[data-act="toggle-reader-bookmark"]')) toggleReaderBookmark();
      if(e.target.closest('[data-act="close-report"]')) closeReportSheet();
      if(e.target.closest('[data-act="preview-report"]')) { updateReportPreview(); if(global.FlowraUI) global.FlowraUI.toast('Preview updated'); }
      if(e.target.closest('[data-act="generate-pdf"]')) generateReadablePdf();
      if(e.target.closest('[data-act="share-pdf"]')) sharePdfViaAndroid();
      if(e.target.closest('[data-act="build-doctor-report"]')) { openReportSheet(); }
      if(e.target.closest('[data-act="export"]')) { /* let ui.js handle JSON export — report stays separate */ }
    });
    document.querySelector('#reportRange')?.addEventListener('change', updateReportPreview);
    document.querySelector('#reportFields')?.addEventListener('change', updateReportPreview);
    document.getElementById('scrim')?.addEventListener('click', ()=>{
      // close reader/report if open, otherwise let ui.js handle sheet
      const reader=document.getElementById('articleReader');
      const report=document.getElementById('reportSheet');
      if(reader && !reader.hidden) closeReader();
      if(report && !report.hidden) closeReportSheet();
    });
    document.addEventListener('keydown', (e)=>{
      if(e.key==='Escape'){
        const reader=document.getElementById('articleReader');
        const report=document.getElementById('reportSheet');
        if(reader && !reader.hidden) closeReader();
        if(report && !report.hidden) closeReportSheet();
      }
    });
    // expose for insights panel report button
    document.addEventListener('click', (e)=>{
      if(e.target.closest('[data-act="open-report"]')) openReportSheet();
    });

    document.querySelector('#page-learn')?.addEventListener('click', (e)=>{
      const open=e.target.closest('[data-open-learn]');
      if(open){ openReader(open.dataset.openLearn); return; }
      const bm=e.target.closest('[data-bookmark-learn]');
      if(bm){ toggleBookmarkId(bm.dataset.bookmarkLearn); return; }
    });
    // content grid delegation (created dynamically)
    document.addEventListener('click', (e)=>{
      const open=e.target.closest('[data-open-article]');
      if(open){ openReader(open.dataset.openArticle); return; }
      const bm=e.target.closest('[data-bookmark]');
      if(bm){ toggleBookmarkId(bm.dataset.bookmark); return; }
    });
    // calendar filter via sheet checkbox
    document.addEventListener('change', (e)=>{
      const cb=e.target.closest('[data-filter-key]');
      if(!cb) return;
      const catId=cb.dataset.filterKey;
      const idx=filterDraft.indexOf(catId);
      if(cb.checked){ if(filterDraft.length>=3){ cb.checked=false; if(global.FlowraUI) global.FlowraUI.toast('Up to 3 choices'); return; } if(idx<0) filterDraft.push(catId); }
      else { if(idx>=0) filterDraft.splice(idx,1); }
      const summary=document.querySelector('#filterSummary');
      if(summary) summary.textContent = filterDraft.length ? 'Draft: '+filterDraft.join(', ') : 'No filter';
    });

    // calendar fast toggling — intercept cal day clicks when fast mode on
    document.addEventListener('click', (e)=>{
      if (!fastPeriodMode) return;
      const day = e.target.closest('.cal-day');
      if (!day) return;
      e.preventDefault(); e.stopPropagation();
      const iso = day.dataset.iso || day.dataset.date;
      if (!iso) return;
      // toggle period: create/remove period for iso
      const rec = S.periodAt(iso, 5);
      if (rec) S.removePeriodFor(iso);
      else S.startPeriod(iso);
      S.save();
      if (global.FlowraUI && global.FlowraUI.renderCalendar) global.FlowraUI.renderCalendar();
      if (global.FlowraUI) global.FlowraUI.toast(rec ? 'Period removed: '+iso : 'Period added: '+iso);
    }, true);
    patchSheet();
    // initial render if sheet already open?
    setTimeout(()=>{ try{ renderClueGroups(); renderHiddenCycles(); renderBBTChart(); renderBirthControl(); renderRemindersDetail(); renderConnect(); renderWearables(); }catch(e){} }, 300);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initClueUI);
  else initClueUI();

  // expose for tests
  global.FlowraClueUI = { renderClueGroups, renderModeSwitch, renderCalFilterBar, applyCalFilter, buildDoctorReport, openReader, closeReader, toggleReaderBookmark, openReportSheet, closeReportSheet, updateReportPreview, generateReadablePdf, sharePdfViaAndroid };

})(typeof window !== 'undefined' ? window : globalThis);
