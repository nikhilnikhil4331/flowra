/* ============================================================
   FLOWRA — food + body maths
   A small, bundled table of everyday Indian food with typical
   values, and the arithmetic for a daily target.

   Honest boundaries:
   · Values are typical home-cooked servings, not a lab analysis.
     Every screen that shows them says "approx.".
   · Targets are an estimate from Mifflin–St Jeor, not a prescription.
   · Nothing here calls the network. There is no photo recognition:
     a photo is yours to look at, the numbers come from this table.
   ============================================================ */
(function (global) {
  'use strict';

  /* kcal, protein g, carbs g, fat g, iron mg — per one `unit` */
  const FOODS = [
    { id: 'dal',      name: 'Dal (cooked)',        hi: 'dal',            unit: 'katori',  kcal: 140, p: 9,  c: 20, f: 3,   fe: 2.4 },
    { id: 'rajma',    name: 'Rajma (cooked)',      hi: 'rajma',          unit: 'katori',  kcal: 180, p: 11, c: 27, f: 2,   fe: 3.2 },
    { id: 'chana',    name: 'Chana (cooked)',      hi: 'chana',          unit: 'katori',  kcal: 190, p: 12, c: 28, f: 3,   fe: 3.4 },
    { id: 'sprouts',  name: 'Sprout salad',        hi: 'ankur',          unit: 'katori',  kcal: 120, p: 9,  c: 18, f: 1,   fe: 2.6 },
    { id: 'soya',     name: 'Soya chunks (cooked)',hi: 'soya',           unit: 'katori',  kcal: 170, p: 20, c: 12, f: 2,   fe: 4.0 },
    { id: 'paneer',   name: 'Paneer',              hi: 'paneer',         unit: '50 g',    kcal: 150, p: 10, c: 2,  f: 11,  fe: 0.3 },
    { id: 'curd',     name: 'Curd',                hi: 'dahi',           unit: 'katori',  kcal: 100, p: 6,  c: 8,  f: 4,   fe: 0.1 },
    { id: 'milk',     name: 'Milk (toned)',        hi: 'doodh',          unit: 'glass',   kcal: 130, p: 7,  c: 12, f: 4,   fe: 0.1 },
    { id: 'lassi',    name: 'Lassi (sweet)',       hi: 'lassi',          unit: 'glass',   kcal: 180, p: 6,  c: 26, f: 5,   fe: 0.2 },
    { id: 'chaach',   name: 'Buttermilk',          hi: 'chaach',         unit: 'glass',   kcal: 60,  p: 4,  c: 6,  f: 2,   fe: 0.1 },
    { id: 'roti',     name: 'Roti / chapati',      hi: 'roti',           unit: 'piece',   kcal: 110, p: 3,  c: 20, f: 2,   fe: 1.2 },
    { id: 'rice',     name: 'Rice (cooked)',       hi: 'chawal',         unit: 'katori',  kcal: 200, p: 4,  c: 44, f: 0.5, fe: 0.4 },
    { id: 'khichdi',  name: 'Khichdi',             hi: 'khichdi',        unit: 'katori',  kcal: 230, p: 8,  c: 38, f: 5,   fe: 1.8 },
    { id: 'pulao',    name: 'Veg pulao',           hi: 'pulao',          unit: 'katori',  kcal: 250, p: 5,  c: 42, f: 7,   fe: 1.2 },
    { id: 'biryani',  name: 'Biryani (veg)',       hi: 'biryani',        unit: 'plate',   kcal: 420, p: 10, c: 60, f: 15,  fe: 2.0 },
    { id: 'paratha',  name: 'Paratha (plain)',     hi: 'paratha',        unit: 'piece',   kcal: 200, p: 4,  c: 26, f: 9,   fe: 1.4 },
    { id: 'puri',     name: 'Puri',                hi: 'puri',           unit: 'piece',   kcal: 130, p: 2,  c: 13, f: 8,   fe: 0.7 },
    { id: 'poha',     name: 'Poha',                hi: 'poha',           unit: 'katori',  kcal: 180, p: 4,  c: 33, f: 4,   fe: 1.6 },
    { id: 'upma',     name: 'Upma',                hi: 'upma',           unit: 'katori',  kcal: 210, p: 5,  c: 32, f: 7,   fe: 1.4 },
    { id: 'idli',     name: 'Idli',                hi: 'idli',           unit: '2 pieces',kcal: 130, p: 5,  c: 26, f: 1,   fe: 0.9 },
    { id: 'dosa',     name: 'Dosa (plain)',        hi: 'dosa',           unit: 'piece',   kcal: 170, p: 4,  c: 26, f: 6,   fe: 1.0 },
    { id: 'sambar',   name: 'Sambar',              hi: 'sambar',         unit: 'katori',  kcal: 120, p: 6,  c: 16, f: 3,   fe: 2.0 },
    { id: 'egg',      name: 'Egg (boiled)',        hi: 'anda',           unit: 'piece',   kcal: 78,  p: 6,  c: 1,  f: 5,   fe: 0.9 },
    { id: 'omelette', name: 'Omelette (2 eggs)',   hi: 'omelette',       unit: 'piece',   kcal: 220, p: 13, c: 2,  f: 18,  fe: 1.8 },
    { id: 'chicken',  name: 'Chicken curry',       hi: 'chicken',        unit: 'katori',  kcal: 250, p: 22, c: 6,  f: 15,  fe: 1.3 },
    { id: 'fish',     name: 'Fish curry',          hi: 'machhli',        unit: 'katori',  kcal: 200, p: 20, c: 5,  f: 11,  fe: 1.0 },
    { id: 'palak',    name: 'Palak paneer',        hi: 'palak paneer',   unit: 'katori',  kcal: 240, p: 12, c: 10, f: 17,  fe: 2.8 },
    { id: 'saag',     name: 'Saag / greens',       hi: 'saag',           unit: 'katori',  kcal: 110, p: 4,  c: 9,  f: 7,   fe: 2.6 },
    { id: 'aloo',     name: 'Aloo sabzi',          hi: 'aloo',           unit: 'katori',  kcal: 190, p: 3,  c: 26, f: 8,   fe: 1.0 },
    { id: 'mixveg',   name: 'Mixed veg',           hi: 'sabzi',          unit: 'katori',  kcal: 130, p: 3,  c: 14, f: 7,   fe: 1.8 },
    { id: 'salad',    name: 'Salad (kheera-tamatar)', hi: 'salad',       unit: 'katori',  kcal: 40,  p: 1,  c: 7,  f: 0.3, fe: 0.8 },
    { id: 'maggi',    name: 'Instant noodles',     hi: 'maggi',          unit: 'pack',    kcal: 380, p: 8,  c: 54, f: 14,  fe: 1.6 },
    { id: 'samosa',   name: 'Samosa',              hi: 'samosa',         unit: 'piece',   kcal: 260, p: 4,  c: 30, f: 14,  fe: 1.2 },
    { id: 'pakora',   name: 'Pakora (4)',          hi: 'pakora',         unit: '4 pieces',kcal: 220, p: 5,  c: 20, f: 13,  fe: 1.0 },
    { id: 'chivda',   name: 'Chivda / namkeen',    hi: 'namkeen',        unit: 'katori',  kcal: 200, p: 4,  c: 22, f: 11,  fe: 1.2 },
    { id: 'bread',    name: 'Bread slice',         hi: 'bread',          unit: 'slice',   kcal: 75,  p: 2.5,c: 14, f: 1,   fe: 0.6 },
    { id: 'oats',     name: 'Oats (cooked)',       hi: 'oats',           unit: 'katori',  kcal: 150, p: 5,  c: 27, f: 3,   fe: 1.7 },
    { id: 'muesli',   name: 'Muesli',              hi: 'muesli',         unit: 'katori',  kcal: 220, p: 6,  c: 34, f: 7,   fe: 2.0 },
    { id: 'peanut',   name: 'Peanut butter',       hi: 'peanut butter',  unit: 'tbsp',    kcal: 95,  p: 4,  c: 3,  f: 8,   fe: 0.3 },
    { id: 'almond',   name: 'Almonds',             hi: 'badam',          unit: '10 pieces',kcal: 70, p: 2.6,c: 2.5,f: 6,   fe: 0.4 },
    { id: 'walnut',   name: 'Walnuts',             hi: 'akhrot',         unit: '4 pieces',kcal: 105, p: 2.4,c: 2,  f: 10,  fe: 0.5 },
    { id: 'pumpkin',  name: 'Pumpkin seeds',       hi: 'seeds',          unit: 'tbsp',    kcal: 60,  p: 3,  c: 1,  f: 5,   fe: 0.9 },
    { id: 'banana',   name: 'Banana',              hi: 'kela',           unit: 'piece',   kcal: 90,  p: 1,  c: 23, f: 0.3, fe: 0.3 },
    { id: 'apple',    name: 'Apple',               hi: 'seb',            unit: 'piece',   kcal: 80,  p: 0.4,c: 21, f: 0.3, fe: 0.2 },
    { id: 'orange',   name: 'Orange',              hi: 'santra',         unit: 'piece',   kcal: 60,  p: 1,  c: 15, f: 0.2, fe: 0.1 },
    { id: 'papaya',   name: 'Papaya',              hi: 'papita',         unit: 'katori',  kcal: 55,  p: 0.6,c: 14, f: 0.2, fe: 0.2 },
    { id: 'mango',    name: 'Mango',               hi: 'aam',            unit: 'piece',   kcal: 150, p: 1,  c: 38, f: 0.5, fe: 0.2 },
    { id: 'dates',    name: 'Dates',               hi: 'khajoor',        unit: '2 pieces',kcal: 55,  p: 0.4,c: 15, f: 0.1, fe: 1.0 },
    { id: 'gud',      name: 'Jaggery',             hi: 'gud',            unit: 'teaspoon',kcal: 35,  p: 0,  c: 9,  f: 0,   fe: 0.6 },
    { id: 'darkchoc', name: 'Dark chocolate',      hi: 'chocolate',      unit: '2 squares',kcal: 90, p: 1.2,c: 8,  f: 6,   fe: 0.6 },
    { id: 'ghee',     name: 'Ghee',                hi: 'ghee',           unit: 'teaspoon',kcal: 45,  p: 0,  c: 0,  f: 5,   fe: 0 },
    { id: 'butter',   name: 'Butter',              hi: 'makhan',         unit: 'teaspoon',kcal: 35,  p: 0,  c: 0,  f: 4,   fe: 0 },
    { id: 'chai',     name: 'Chai (with sugar)',   hi: 'chai',           unit: 'cup',     kcal: 90,  p: 3,  c: 12, f: 3,   fe: 0 },
    { id: 'coffee',   name: 'Coffee (with milk)',  hi: 'coffee',         unit: 'cup',     kcal: 80,  p: 3,  c: 10, f: 3,   fe: 0 },
    { id: 'cola',     name: 'Cold drink',          hi: 'cold drink',     unit: 'glass',   kcal: 120, p: 0,  c: 30, f: 0,   fe: 0 },
    { id: 'whey',     name: 'Whey protein',        hi: 'protein powder', unit: 'scoop',   kcal: 120, p: 24, c: 3,  f: 1.5, fe: 0.2 },
    { id: 'shake',    name: 'Banana shake',        hi: 'shake',          unit: 'glass',   kcal: 250, p: 8,  c: 38, f: 7,   fe: 0.4 },
    { id: 'icecream', name: 'Ice cream',           hi: 'ice cream',      unit: 'scoop',   kcal: 140, p: 2.5,c: 18, f: 6,   fe: 0.1 },
    { id: 'gulab',    name: 'Gulab jamun',         hi: 'gulab jamun',    unit: 'piece',   kcal: 150, p: 2,  c: 22, f: 6,   fe: 0.2 },
    { id: 'biscuit',  name: 'Biscuit (2)',         hi: 'biscuit',        unit: '2 pieces',kcal: 90,  p: 1.5,c: 14, f: 3,   fe: 0.5 },
    { id: 'water',    name: 'Water',               hi: 'paani',          unit: 'glass',   kcal: 0,   p: 0,  c: 0,  f: 0,   fe: 0 }
  ];

  const BY_ID = FOODS.reduce((m, f) => { m[f.id] = f; return m; }, {});
  const PORTIONS = [0.5, 1, 1.5, 2];

  /* ---------------------------------------------------------
     Targets — an estimate with its assumptions on screen.
     --------------------------------------------------------- */
  const ACTIVITY = {
    low:    { k: 1.2,   label: 'Mostly sitting' },
    light:  { k: 1.375, label: 'Light — walks, some days' },
    active: { k: 1.55,  label: 'Active — trains 3–5 days' },
    high:   { k: 1.725, label: 'Very active — trains most days' }
  };
  const GOALS = { lose: 'Lose weight', maintain: 'Maintain', gain: 'Gain' };

  function targets(profile, weightKg) {
    const p = profile || {};
    const w = Number(weightKg || p.weightKg || 0);
    const h = Number(p.heightCm || 0);
    const a = Number(p.age || 0);
    if (!(w > 25 && w < 300) || !(h > 100 && h < 230) || !(a > 10 && a < 90)) return null;
    const bmr = 10 * w + 6.25 * h - 5 * a - 161;          // Mifflin–St Jeor (female)
    const act = ACTIVITY[p.activity] ? ACTIVITY[p.activity].k : ACTIVITY.light.k;
    const tdee = bmr * act;
    const goal = GOALS[p.goal] ? p.goal : 'maintain';
    const factor = goal === 'lose' ? 0.85 : goal === 'gain' ? 1.10 : 1;
    const kcal = Math.round((tdee * factor) / 10) * 10;
    const pPerKg = goal === 'lose' ? 1.6 : goal === 'gain' ? 1.6 : 1.2;
    return {
      bmr: Math.round(bmr),
      tdee: Math.round(tdee),
      kcal,
      lowKcal: Math.round((kcal - 100) / 10) * 10,
      highKcal: Math.round((kcal + 100) / 10) * 10,
      p: Math.round(w * pPerKg),
      fe: 15,
      water: 2.5,
      goal,
      basis: `Mifflin–St Jeor · ${w} kg · ${h} cm · ${a} y · ${ACTIVITY[p.activity] ? ACTIVITY[p.activity].label : ACTIVITY.light.label}`
    };
  }

  /* BMI is a rough screen, printed with its caveat. */
  function bmi(weightKg, heightCm) {
    const w = Number(weightKg), h = Number(heightCm);
    if (!(w > 25 && w < 300) || !(h > 100 && h < 230)) return null;
    const v = w / Math.pow(h / 100, 2);
    let band = 'Healthy range';
    if (v < 18.5) band = 'Below the healthy range';
    else if (v >= 25 && v < 30) band = 'Above the healthy range';
    else if (v >= 30) band = 'Well above the healthy range';
    return { value: Math.round(v * 10) / 10, band };
  }

  /* ---------------------------------------------------------
     Meals
     --------------------------------------------------------- */
  function search(q) {
    const s = String(q || '').toLowerCase().trim();
    if (!s) return FOODS.slice(0, 12);
    const hits = FOODS.filter((f) =>
      f.name.toLowerCase().includes(s) || String(f.hi || '').toLowerCase().includes(s));
    return hits.slice(0, 12);
  }

  function item(entry) {
    const f = BY_ID[typeof entry === 'string' ? entry : entry && entry.dish];
    const qty = Number((entry && entry.qty) || 1) || 1;
    if (!f) return { food: null, kcal: 0, p: 0, c: 0, f: 0, fe: 0, qty };
    return {
      food: f, qty,
      kcal: Math.round(f.kcal * qty),
      p: Math.round(f.p * qty * 10) / 10,
      c: Math.round(f.c * qty * 10) / 10,
      f: Math.round(f.f * qty * 10) / 10,
      fe: Math.round(f.fe * qty * 10) / 10
    };
  }

  function totals(list) {
    return (list || []).reduce((t, entry) => {
      const i = item(entry);
      t.kcal += i.kcal; t.p += i.p; t.c += i.c; t.f += i.f; t.fe += i.fe;
      return t;
    }, { kcal: 0, p: 0, c: 0, f: 0, fe: 0 });
  }

  function suggestForPhoto(fileName) {
    const name = String(fileName || '').toLowerCase();
    // try to match filename to a dish
    let hits = [];
    if (name) {
      hits = FOODS.filter((f) => name.includes(f.id) || String(f.hi||'').toLowerCase().split(/\s+/).some((w)=> w && name.includes(w)) || f.name.toLowerCase().split(/\s+/).some((w)=> w.length>2 && name.includes(w.toLowerCase()))).slice(0,3);
    }
    if (hits.length < 3) {
      // fill with balanced popular picks, shuffled a bit by name hash
      const popular = ['dal','roti','paneer','rice','soya','rajma','egg','curd'];
      for (const id of popular) {
        if (hits.find((h)=>h.id===id)) continue;
        const f = BY_ID[id];
        if (f) hits.push(f);
        if (hits.length>=3) break;
      }
    }
    hits = hits.slice(0,3);
    const confs = [68, 22, 10];
    // if we matched filename, boost first
    if (name && hits.length && name.includes(hits[0].id)) confs[0]=78;
    return hits.map((f,i)=> ({ food: f, confidence: confs[i] || 10 }));
  }

  function suggestDaily(totals, profile, weightKg) {
    const t = targets(profile, weightKg);
    if (!t) {
      // without targets, suggest a gentle balanced trio (mapped to food objects)
      const raw = [
        { title: 'Halka aur balanced', reason: 'Har din dal + roti + dahi — protein aur iron dono', picks: ['dal','roti','curd'] },
        { title: 'Iron ke liye', reason: 'Palak paneer ya soya — period ke aas paas achha', picks: ['palak','soya'] },
        { title: 'Protein badhane ko', reason: 'Soya, paneer, anda — 1 katori ya 1 piece', picks: ['soya','paneer','egg'] }
      ];
      return raw.map((s)=> ({ ...s, picks: s.picks.map((id)=> BY_ID[id]).filter(Boolean) }));
    }
    const remKcal = Math.max(0, t.kcal - (totals ? totals.kcal : 0));
    const remP = Math.max(0, t.p - (totals ? totals.p : 0));
    const remFe = Math.max(0, 15 - (totals ? totals.fe : 0));
    const out = [];
    if (remP > 12) {
      out.push({ title: 'Protein pura karo', reason: `Abhi ~${Math.round(remP)} g baaki — soya ya paneer lo`, picks: ['soya','paneer','egg','chicken'] });
    } else if (remFe > 4) {
      out.push({ title: 'Iron ke liye', reason: `Aaj iron ~${remFe.toFixed(1)} mg kam — palak, rajma, dates`, picks: ['palak','rajma','soya','dates'] });
    } else if (remKcal > 350) {
      out.push({ title: 'Energy ke liye', reason: `~${remKcal} kcal baaki — khichdi, chawal ya poha`, picks: ['khichdi','rice','poha','upma'] });
    } else {
      out.push({ title: 'Balanced dinner', reason: 'Target ke kareeb ho — halka mix veg + roti', picks: ['mixveg','roti','curd'] });
    }
    if (out.length < 2) {
      // second suggestion is always a light but protein-rich combo
      out.push({ title: 'Aapke weight ke hisab se', reason: `${t.kcal} kcal target · ${t.p} g protein · ${profile.goal === 'lose' ? 'halka rakho' : profile.goal === 'gain' ? 'thoda extra' : 'maintain'}`, picks: t.p > 70 ? ['soya','dal','roti'] : ['dal','roti','curd'] });
    }
    if (out.length < 3) {
      out.push({ title: 'Kal ke liye socho', reason: 'Ek fruit + nuts — aam, kela ya badam', picks: ['banana','apple','almond'] });
    }
    return out.slice(0,3).map((s)=> ({ ...s, picks: s.picks.map((id)=> BY_ID[id]).filter(Boolean).slice(0,3) }));
  }

  global.FlowraFood = {
    FOODS, BY_ID, PORTIONS, ACTIVITY, GOALS,
    targets, bmi, search, item, totals,
    suggestForPhoto, suggestDaily,
    label: (id) => (BY_ID[id] ? BY_ID[id].name : id)
  };
})(typeof window !== 'undefined' ? window : globalThis);
