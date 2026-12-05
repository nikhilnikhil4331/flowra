/* ============================================================
   FLOWRA — Clue-complete categories (A to Z)
   All 45+ Clue families + Daily Note + Custom Tags, grouped
   for a calm, non-cluttered UI. Data is display-only here;
   storage lives in js/store.js (FlowraStore.tracking).

   Source: APK v242.0 inventory + Help Center (PDF dossier
   pages 13-16 + web research). Options match Clue naming
   where verified; otherwise normalized English.
   ============================================================ */
(function (global) {
  'use strict';

  const GROUPS = {
    cycle:   { id: 'cycle',  label: 'Cycle · Bleeding',  hi: 'Period aur cycle', icon: 'i-droplet', desc: 'Flow, spotting, discharge, tests and temperature' },
    body:    { id: 'body',   label: 'Body · Physical', hi: 'Sharir ke signals', icon: 'i-heart', desc: 'Pain, skin, digestion, sleep and more' },
    mind:    { id: 'mind',   label: 'Feelings · Mind',  hi: 'Mood aur mann', icon: 'i-sparkle', desc: 'Mood swings, stress, energy and social life' },
    life:    { id: 'life',   label: 'Life · Lifestyle', hi: 'Rozमरrah', icon: 'i-leaf', desc: 'Sex, exercise, cravings, partying and leisure' },
    health:  { id: 'health', label: 'Health · Care',    hi: 'Dawa aur check-up', icon: 'i-pill', desc: 'Medication, supplements, birth control and appointments' }
  };

  // Helper to build option
  const o = (key, label, hi) => ({ key, label, hi: hi || label });

  const CATEGORIES = [
    // --- Cycle ---
    { id: 'period_flow', label: 'Period flow', hi: 'Period flow', icon: 'i-droplet', group: 'cycle', premium: false,
      options: [o('light','Light','Halka'), o('medium','Medium','Medium'), o('heavy','Heavy','Tez'), o('super_heavy','Super heavy','Bahut tez')] },
    { id: 'spotting', label: 'Spotting', hi: 'Spotting', icon: 'i-droplet', group: 'cycle',
      options: [o('brown','Brown spotting','Brown'), o('red','Red spotting','Red')] },
    { id: 'collection', label: 'Collection method', hi: 'Kya use kiya', icon: 'i-leaf', group: 'cycle',
      options: [o('cup','Menstrual cup','Cup'), o('pad','Pad','Pad'), o('liner','Panty liner','Liner'), o('underwear','Period underwear','Underwear'), o('tampon','Tampon','Tampon')] },
    { id: 'discharge', label: 'Cervical fluid / Discharge', hi: 'Discharge', icon: 'i-droplet', group: 'cycle',
      options: [o('none','None','Nahi'), o('creamy','Creamy','Creamy'), o('egg_white','Egg white','Egg white'), o('sticky','Sticky','Sticky'), o('atypical','Atypical','Atypical')] },
    { id: 'pms', label: 'PMS', hi: 'PMS', icon: 'i-bell', group: 'cycle', single: true,
      options: [o('yes','PMS experienced','PMS tha')] },
    { id: 'cycle_start', label: 'Cycle start', hi: 'Cycle start', icon: 'i-cycle', group: 'cycle', single: true,
      options: [o('start','Cycle started','Shuru')] },
    { id: 'bbt', label: 'Basal body temperature', hi: 'BBT · Subah ka temp', icon: 'i-pill', group: 'cycle', kind: 'number', unit: '°C', placeholder: '36.6', min: 35, max: 42, step: 0.1 },
    { id: 'tests', label: 'Tests', hi: 'Tests', icon: 'i-check', group: 'cycle',
      options: [o('ov_pos','Ovulation positive','Ovulation +'), o('ov_neg','Ovulation negative','Ovulation –'), o('preg_pos','Pregnancy positive','Pregnancy +'), o('preg_neg','Pregnancy negative','Pregnancy –')] },

    // --- Body ---
    { id: 'pain', label: 'Pain', hi: 'Dard', icon: 'i-heart', group: 'body',
      options: [o('pain_free','Pain free','Dard nahi'), o('cramps','Period cramps','Cramps'), o('ovulation','Ovulation pain','Ovulation dard'), o('headache','Headache','Sir dard'), o('migraine','Migraine','Migraine'), o('migraine_aura','Migraine with aura','Aura'), o('breast_tenderness','Breast tenderness','Breast dard'), o('back','Lower back','Kamar'), o('joint','Joint','Jodo me'), o('leg','Leg','Pair'), o('vulvar','Vulvar','Vulva')] },
    { id: 'breasts', label: 'Breasts & Chest', hi: 'Chest', icon: 'i-heart', group: 'body',
      options: [o('ok','OK','Thik'), o('swollen','Swollen','Sujan'), o('heavy','Dense / heavy','Heavy'), o('discharge','Nipple discharge','Discharge')] },
    { id: 'skin', label: 'Skin', hi: 'Skin', icon: 'i-sparkle', group: 'body',
      options: [o('good','Good','Acchi'), o('ok','OK','Thik'), o('acne','Acne','Acne'), o('oily','Oily','Oily'), o('dry','Dry','Dry'), o('itchy','Itchy','Itchy')] },
    { id: 'hair', label: 'Hair', hi: 'Hair & scalp', icon: 'i-sparkle', group: 'body',
      options: [o('good','Good hair','Acchi'), o('ok','OK','Thik'), o('bad','Bad hair','Bad'), o('oily_scalp','Oily scalp','Oily scalp'), o('dry_scalp','Dry scalp','Dry'), o('loss','Hair loss','Jhad raha')] },
    { id: 'digestion', label: 'Digestion', hi: 'Pet', icon: 'i-leaf', group: 'body',
      options: [o('ok','OK','Thik'), o('bloated','Bloated','Bloated'), o('gassy','Gassy','Gassy'), o('heartburn','Heartburn','Jalan'), o('nauseous','Nauseous','Ulbaghan'), o('vomiting','Vomiting','Vomiting')] },
    { id: 'stool', label: 'Stool', hi: 'Stool', icon: 'i-leaf', group: 'body',
      options: [o('ok','OK','Thik'), o('constipation','Constipation','Kabz'), o('diarrhea','Diarrhea','Loose')] },
    { id: 'urine', label: 'Urine', hi: 'Urine', icon: 'i-droplet', group: 'body',
      options: [o('frequent','Frequent','Bar-bar'), o('burning','Burning','Jalan'), o('leaks','Leaks / dribbles','Leaks')] },
    { id: 'vulva', label: 'Vulva & Vagina', hi: 'Vulva', icon: 'i-heart', group: 'body',
      options: [o('dryness','Dryness','Dryness'), o('itchy','Itchy','Itchy'), o('sore','Sore','Sore')] },
    { id: 'hot_flashes', label: 'Hot flashes', hi: 'Hot flashes', icon: 'i-sparkle', group: 'body',
      options: [o('none','None','Nahi'), o('mild','Mild','Halka'), o('moderate','Moderate','Medium'), o('severe','Severe','Tez'), o('very_severe','Very severe','Bahut tez')] },
    { id: 'ailments', label: 'Ailments', hi: 'Tabiyat', icon: 'i-pill', group: 'body',
      options: [o('allergy','Allergy','Allergy'), o('cold','Cold / flu','Cold/flu'), o('fever','Fever','Bukhar'), o('uti','UTI','UTI'), o('sti','STI','STI')] },
    { id: 'sleep_quality', label: 'Sleep quality', hi: 'Neend kaise', icon: 'i-moon', group: 'body',
      options: [o('asleep','Fell asleep','So gayi'), o('restless','Restless','Bechain'), o('night_sweats','Night sweats','Paseena'), o('vivid','Vivid dreams','Vivid'), o('refreshed','Refreshed','Fresh'), o('tired','Tired','Thakan')] },
    { id: 'sleep_hours', label: 'Sleep hours', hi: 'Kitni der soyi', icon: 'i-moon', group: 'body', kind: 'number', unit: 'h', placeholder: '7.5', min: 0, max: 16, step: 0.5 },
    { id: 'weight_log', label: 'Weight', hi: 'Vajan', icon: 'i-heart', group: 'body', kind: 'number', unit: 'kg', placeholder: '55.0', min: 25, max: 300, step: 0.1 },

    // --- Mind ---
    { id: 'feelings', label: 'Feelings', hi: 'Feelings', icon: 'i-sparkle', group: 'mind',
      options: [o('fine','Fine','Fine'), o('happy','Happy','Khush'), o('excited','Excited','Excited'), o('grateful','Grateful','Grateful'), o('confident','Confident','Confident'), o('sensitive','Sensitive','Sensitive'), o('sad','Sad','Udaas'), o('anxious','Anxious','Anxious'), o('irritable','Irritable','Irritated'), o('angry','Angry','Gussa'), o('insecure','Insecure','Insecure'), o('indifferent','Indifferent','Indifferent'), o('not_in_control','Not in control','Control nahi'), o('mood_swings','Mood swings','Mood swings')] },
    { id: 'mind', label: 'Mind', hi: 'Mind', icon: 'i-bulb', group: 'mind',
      options: [o('calm','Calm','Shaant'), o('focused','Focused','Focused'), o('productive','Productive','Productive'), o('creative','Creative','Creative'), o('motivated','Motivated','Motivated'), o('brain_fog','Brain fog','Foggy'), o('distracted','Distracted','Distracted'), o('forgetful','Forgetful','Bhulna'), o('stressed','Stressed','Stressed'), o('unmotivated','Unmotivated','Low'), o('unproductive','Unproductive','Unproductive')] },
    { id: 'energy', label: 'Energy', hi: 'Energy', icon: 'i-sparkle', group: 'mind',
      options: [o('fully','Fully energized','Full'), o('energetic','Energetic','Energetic'), o('ok','OK','Thik'), o('tired','Tired','Thakan'), o('exhausted','Exhausted','Exhausted')] },
    { id: 'social', label: 'Social life', hi: 'Social', icon: 'i-user', group: 'mind',
      options: [o('sociable','Sociable','Milna'), o('supportive','Supportive','Supportive'), o('argumentative','Argumentative','Behes'), o('withdrawn','Withdrawn','Withdrawn')] },

    // --- Life ---
    { id: 'sex', label: 'Sex life', hi: 'Intimacy', icon: 'i-heart', group: 'life',
      options: [o('no_sex','No sex today','Nahi'), o('protected','Protected','Protected'), o('unprotected','Unprotected','Unprotected'), o('withdrawal','Withdrawal','Withdrawal'), o('orgasm','Orgasm','Orgasm'), o('no_orgasm','No orgasm','No orgasm'), o('masturbation','Masturbation','Masturb.'), o('fantasies','Fantasies','Fantasies'), o('sex_toys','Sex toys','Toys'), o('high_drive','High drive','High'), o('low_drive','Low drive','Low'), o('painful','Painful intercourse','Painful')] },
    { id: 'craving', label: 'Cravings', hi: 'Craving', icon: 'i-leaf', group: 'life',
      options: [o('sweet','Sweet','Meetha'), o('salty','Salty','Namkeen'), o('carbs','Carbs','Carbs'), o('spicy','Spicy','Spicy'), o('greasy','Greasy','Greasy')] },
    { id: 'exercise', label: 'Exercise', hi: 'Exercise', icon: 'i-cycle', group: 'life',
      options: [o('rest','Rest day','Rest'), o('walking','Walking','Walking'), o('running','Running','Running'), o('cycling','Cycling','Cycling'), o('swimming','Swimming','Swimming'), o('yoga','Yoga','Yoga'), o('pilates','Pilates','Pilates'), o('strength','Strength','Strength'), o('stretching','Stretching','Stretch'), o('kegels','Kegels','Kegels')] },
    { id: 'partying', label: 'Partying', hi: 'Partying', icon: 'i-sparkle', group: 'life',
      options: [o('alcohol','Alcohol','Alcohol'), o('cigarettes','Cigarettes','Cigarette'), o('big_night','Big night','Big night'), o('hangover','Hangover','Hangover')] },
    { id: 'leisure', label: 'Leisure', hi: 'Leisure', icon: 'i-sparkle', group: 'life',
      options: [o('date','Date','Date'), o('travel','Travel','Travel'), o('vacation','Vacation','Vacation')] },
    { id: 'meditation', label: 'Meditation', hi: 'Meditation', icon: 'i-bulb', group: 'life', single: true,
      options: [o('yes','Meditated today','Kiya')] },

    // --- Health ---
    { id: 'medications', label: 'Medications', hi: 'Dawa', icon: 'i-pill', group: 'health',
      options: [o('pain','Pain killers','Painkiller'), o('antibiotics','Antibiotics','Antibiotics'), o('antihistamine','Antihistamine','Antihistamine'), o('cold','Cold / flu meds','Cold meds'), o('emergency','Emergency contraception','Emergency'), o('estrogen','Estrogen','Estrogen'), o('progesterone','Progesterone','Progesterone'), o('testosterone','Testosterone','Testo'), o('hormone','Hormone therapy','Hormone')] },
    { id: 'supplements', label: 'Supplements', hi: 'Supplements', icon: 'i-pill', group: 'health',
      options: [o('iron','Iron','Iron'), o('calcium','Calcium','Calcium'), o('magnesium','Magnesium','Magnesium'), o('vitamin_d','Vitamin D','Vit D'), o('folic','Folic acid','Folic'), o('multivitamin','Multivitamin','Multi'), o('prenatal','Prenatal','Prenatal')] },
    { id: 'appointments', label: 'Appointments', hi: 'Appointments', icon: 'i-cal', group: 'health',
      options: [o('checkup','General check-up','Check-up'), o('obgyn','OB-GYN','OBGYN'), o('pap','Pap smear','Pap'), o('sti','STI check','STI check'), o('vaccination','Vaccination','Vaccine')] },
    { id: 'bc_pill', label: 'Birth control — Pill', hi: 'Pill', icon: 'i-pill', group: 'health',
      options: [o('taken','Taken','Li'), o('missed','Missed','Missed'), o('late','Late','Late'), o('double','Double dose','Double'), o('sugar','Sugar pill','Sugar'), o('no_pill','No-pill day','No pill')] },
    { id: 'bc_patch', label: 'Birth control — Patch', hi: 'Patch', icon: 'i-pill', group: 'health',
      options: [o('placed','Placed','Lagaya'), o('placed_late','Placed late','Late'), o('removed','Removed','Hataya'), o('removed_late','Removed late','Late hataya'), o('replaced','Replaced','Replaced')] },
    { id: 'bc_ring', label: 'Birth control — Ring', hi: 'Ring', icon: 'i-pill', group: 'health',
      options: [o('placed','Placed','Lagaya'), o('placed_late','Placed late','Late'), o('removed','Removed','Hataya'), o('removed_late','Removed late','Late hataya'), o('replaced','Replaced','Replaced')] },
    { id: 'bc_shot', label: 'Birth control — Shot', hi: 'Shot', icon: 'i-pill', group: 'health', single: true,
      options: [o('shot','Administered','Liya')] },
    { id: 'bc_implant', label: 'Birth control — Implant', hi: 'Implant', icon: 'i-pill', group: 'health',
      options: [o('inserted','Inserted','Inserted'), o('removed','Removed','Removed'), o('replaced','Replaced','Replaced')] },
    { id: 'iud', label: 'IUD', hi: 'IUD', icon: 'i-pill', group: 'health',
      options: [o('inserted','Inserted','Inserted'), o('removed','Removed','Removed'), o('replaced','Replaced','Replaced'), o('thread','Thread checked','Thread')] },
    { id: 'fetal', label: 'Fetal movements (Pregnancy)', hi: 'Baby movements', icon: 'i-heart', group: 'health',
      options: [o('activity','Activity','Activity'), o('more','More activity','Zyada'), o('less','Less activity','Kam'), o('hiccups','Fetal hiccups','Hiccups')], premium: true, modeOnly: ['pregnancy'] },
    { id: 'pregnancy_exp', label: 'Pregnancy experiences', hi: 'Pregnancy', icon: 'i-heart', group: 'health',
      options: [o('blocked_nose','Blocked nose','Nose block'), o('bonding','Bonding','Bonding'), o('contractions','Contractions','Contractions'), o('dizziness','Dizziness','Dizziness'), o('palpitations','Heart palpitations','Palpitation'), o('leg_cramps','Leg cramps','Leg cramps'), o('nesting','Nesting','Nesting'), o('nose_bleed','Nose bleed','Nose bleed'), o('swollen_feet','Swollen feet','Swollen feet')], premium: true, modeOnly: ['pregnancy'] },
    { id: 'superpowers', label: 'Pregnancy superpowers', hi: 'Superpowers', icon: 'i-sparkle', group: 'health',
      options: [o('glow','Pregnancy glow','Glow'), o('intense_orgasm','Intense orgasms','Intense'), o('smell','Super smell','Smell'), o('taste','Super taste','Taste')], premium: true, modeOnly: ['pregnancy'] }
  ];

  const MODE_DEFS = {
    period:      { id: 'period', label: 'Period Tracking', hi: 'Period tracking', desc: 'Cycle ring, bleeding, symptoms and predictions — the classic Flowra', color: '#E94A7E' },
    tracking:    { id: 'tracking', label: 'Tracking without period', hi: 'Without period', desc: 'General wellbeing without bleeding forecasts', color: '#8AA8A0' },
    conceive:    { id: 'conceive', label: 'Conceive', hi: 'Conceive · TTC', desc: 'Fertile timing with ovulation tests and BBT', color: '#E8A0BF', plus: true },
    pregnancy:   { id: 'pregnancy', label: 'Pregnancy', hi: 'Pregnancy', desc: 'Week-by-week, fetal movements and pregnancy care', color: '#A9C7B3', plus: true },
    perimenopause:{ id: 'perimenopause', label: 'Perimenopause', hi: 'Perimenopause', desc: 'Irregular patterns, hot flashes, sleep and transition care', color: '#C9B6E4', plus: true }
  };

  const REMINDER_TYPES = [
    { id: 'period_soon', label: 'Period starting soon', hi: 'Period aane wala' },
    { id: 'period_due', label: 'Period due today', hi: 'Period aaj due' },
    { id: 'period_late', label: 'Period late', hi: 'Period late' },
    { id: 'fertile', label: 'Upcoming fertile window', hi: 'Fertile window' },
    { id: 'ovulation', label: 'Ovulation day', hi: 'Ovulation' },
    { id: 'pms', label: 'PMS window', hi: 'PMS' },
    { id: 'pill', label: 'Pill reminder', hi: 'Pill yaad' },
    { id: 'bbt', label: 'Take BBT', hi: 'BBT lo' },
    { id: 'checkin', label: 'Daily check-in', hi: 'Roz ka log' }
  ];


  // Enrich registry per spec: control type, sensitivity, help, mapping, ordering
  const HELP = {
    period_flow: 'Logged flow establishes period start; shades light→very heavy.',
    spotting: 'Brown/red spotting separate from period — never auto-converted.',
    bbt: 'Value °C/°F + time. Keep wearable skin temp separate.',
    tests: 'Ovulation/pregnancy record is not a diagnosis.',
    pain: 'Track pain free explicitly — distinct from missing data.',
    feelings: '14 options, keep existing mood scale.',
    energy: 'Energetic → exhausted scale.',
    sex: 'Private by default — protected/unprotected, drive, orgasm etc.',
    sleep_hours: 'Duration associated to selected date by documented rule.',
    weight: 'Value kg/lb + date, provenance kept.',
    dailyNote: 'Date-specific private free text, excluded from sharing by default.'
  };
  CATEGORIES.forEach((cat, idx)=>{
    // control type
    if (!cat.kind) cat.kind = cat.options ? 'multi' : 'number';
    if (!cat.multiplicity) cat.multiplicity = cat.single ? 'single' : (cat.kind==='number' ? 'single' : 'multi');
    if (!cat.control) cat.control = cat.kind==='number' ? 'amount' : (cat.kind==='multi' ? 'chips' : 'chips');
    // sensitivity: intimate groups default to private
    const sensitiveIds = ['sex','vulva','urine','tests','fetal','pregnancy_exp','superpowers','feelings'];
    cat.sensitive = sensitiveIds.includes(cat.id);
    cat.order = idx;
    cat.help = HELP[cat.id] || cat.label + ' — help in Learn.';
    cat.visibleModes = cat.modeOnly ? cat.modeOnly : ['period','tracking','conceive','pregnancy','perimenopause'];
    cat.mapping = cat.id; // canonical ID
    cat.pinned = ['period_flow','pain','feelings','energy','sleep_quality'].includes(cat.id);
  });

  global.FlowraCategories = { GROUPS, CATEGORIES, MODE_DEFS, REMINDER_TYPES,
    byId: (id) => CATEGORIES.find(c => c.id === id),
    grouped: () => {
      const g = {};
      Object.keys(GROUPS).forEach(k => g[k] = []);
      CATEGORIES.forEach(c => { const gid = c.group || 'health'; if (g[gid]) g[gid].push(c); });
      return g;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
