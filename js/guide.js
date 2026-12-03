/* ============================================================
   FLOWRA — the guide library
   Plain, careful information the Buddy answers from. Everything
   here is general comfort information: no diagnosis, no dosage
   games, and a red flag on every topic that needs a clinician.
   Units: adult over-the-counter ranges only, always "read the pack"
   and "ask a pharmacist first".
   ============================================================ */
(function (global) {
  'use strict';

  /* Every topic: id, icon, title, sub, tags (matching), body rows,
     optional medicines, optional flags, optional "ask" line. */
  const TOPICS = {

    late: {
      icon: 'i-cal',
      title: 'Your period is running late',
      sub: 'What a delay can mean — and what to do next',
      tags: ['late', 'delay', 'delayed', 'missed', 'miss', 'period late', 'period nahi', 'late ho gaya',
        'period nahi aaya', 'period delayed', 'menses late', 'chhutti', 'kab aayega', 'irregular'],
      body: [
        ['Common, harmless reasons', 'Stress, travel, exams, a big change in sleep or weight, intense training, illness, and some medicines (including emergency contraception) can shift a cycle by a few days. A one-off delay is common.'],
        ['Is a test needed?', 'If you could be pregnant, a home urine test is most reliable from the first day of a missed period — about a week after your period was due for the clearest answer. Test with first-morning urine.'],
        ['PCOS and thyroid', 'Cycles that are regularly longer than 35 days, or fewer than 8 periods a year, are worth a clinician visit — thyroid and PCOS checks are simple blood tests they can arrange.'],
        ['What helps now', 'Nothing needs fixing today. Keep logging, protect sleep, eat regularly, and note the date it arrives — that is the data a clinician asks for first.'],
        ['When to stop waiting', 'More than 3 months without a period, a positive test, severe one-sided pain, or any bleeding after a positive test — see someone now, not next month.']
      ],
      flags: [
        'A positive pregnancy test with pain, bleeding or dizziness',
        'Sudden severe pain on one side of the lower belly',
        'No period for 3 months or more (and you are not pregnant)',
        'A delay with unusual discharge, fever, or pain that keeps getting worse'
      ],
      ask: 'Flowra only knows what you log — a clinician can look at the whole picture with a test.'
    },

    body: {
      icon: 'i-cycle',
      title: 'What your body may be doing',
      sub: 'The four phases, in plain words',
      tags: ['body', 'phase', 'changes', 'hormone', 'what happens', 'body me kya', 'andar kya', 'why',
        'science', 'cycle phases', 'ovulation', 'luteal', 'follicular', 'bloating', 'bloated', 'bloat',
        'sujan', 'pet phoola', 'tender breasts', 'breast pain', 'cravings', 'pms', 'premenstrual'],
      body: [
        ['Period (day 1 to ~5)', 'Oestrogen and progesterone are at their lowest. The womb lining sheds, so cramps, tiredness, lower back ache, looser stools and a lower pain threshold are all common.'],
        ['Follicular (after bleeding)', 'Oestrogen climbs. Energy, mood and skin often improve, and discharge becomes clearer and stretchier as ovulation gets closer.'],
        ['Ovulation (around the middle)', 'A short LH surge releases an egg. Some people feel a one-sided twinge (mittelschmerz) and see egg-white discharge. This is the fertile window in an average cycle.'],
        ['Luteal (before the next period)', 'Progesterone rises, then falls. Bloating, tender breasts, headaches, cravings, irritability and disturbed sleep — the "PMS" cluster — usually peak in the last week.'],
        ['Every cycle is different', 'Length, flow, pain and mood vary between people and between cycles. Flowra\'s estimates come from your own logs and are never a measurement of what is happening inside.']
      ],
      flags: [
        'Bleeding that lasts more than 7 days, cycle after cycle',
        'Bleeding between periods or after sex, repeatedly',
        'Pain that is getting steadily worse each cycle'
      ],
      ask: 'This is education, not a diagnosis. Flowra cannot see your hormones — a clinician can test them.'
    },

    food: {
      icon: 'i-leaf',
      title: 'What to eat — and what to skip',
      sub: 'Food that helps on heavy, crampy days',
      tags: ['food', 'eat', 'diet', 'khana', 'kya khaun', 'kya khana', 'iron', 'nutrition', 'avoid food',
        'cravings', 'cramps food', 'protein', 'calcium', 'magnesium', 'supplement', 'vitamin',
        'kya kha sakti', 'khane me'],
      body: [
        ['Iron first', 'On heavy days you lose iron. Dal, rajma, chickpeas, spinach and other dark greens, dates, jaggery, eggs, chicken and fish all help. Pair plant iron with vitamin C (lemon, amla, orange, tomato) — it roughly doubles how much you absorb.'],
        ['Steady blood sugar', 'Eat every 3–4 hours instead of one big meal. Oats, whole grains, curd, nuts and fruit keep the shaky, irritable feeling of the luteal week steadier.'],
        ['Magnesium and calcium', 'Nuts, seeds, dark chocolate, banana, and a curd or milk serving are linked with calmer cramps for many people.'],
        ['Water and warmth', '2–3 litres of water across the day, plus warm drinks. Dehydration makes cramps and headaches feel worse.'],
        ['Worth easing off', 'Very salty food (bloating), a lot of caffeine (tender breasts, jitteriness), alcohol (worse sleep and heavier-feeling flow), and heavy fried food if nausea is part of your period.'],
        ['If you feel faint', 'Sit down first, then take something with sugar and salt — a salted lemon drink or ORS — before a proper meal.']
      ],
      flags: [
        'Fainting, or breathless and racing-hearted on stairs — that can be low iron, worth a blood test',
        'Cannot keep food or water down for a whole day — that needs a clinician, not a diet tip',
        'Craving ice, chalk or clay — mention it, it is sometimes a sign of low iron'
      ],
      ask: 'If you have a condition like diabetes, PCOS, IBS or anaemia, your clinician or a dietitian can tailor this.'
    },

    move: {
      icon: 'i-sparkle',
      title: 'Movement that helps',
      sub: 'What to do, and when to rest instead',
      tags: ['exercise', 'workout', 'yoga', 'walk', 'gym', 'kasrat', 'kya karna', 'stretch', 'movement',
        'sport', 'run', 'training'],
      body: [
        ['Gentle beats nothing', 'A 10–20 minute walk, easy cycling, or slow stretching often eases cramps — movement releases endorphins, the body\'s own pain relief.'],
        ['Two poses worth knowing', 'Child\'s pose (knees wide, forehead down) and a supported bridge with a cushion under the hips both take pressure off the lower back. Hold each 5–10 breaths.'],
        ['Breathing', 'Four counts in through the nose, six out. Ten rounds lowers the tension that makes cramps feel sharper. Flowra\'s comfort timer can hold the time for you.'],
        ['Strength days', 'If you lift or train hard, the luteal week may feel heavier and hotter. Keep the session, drop the load slightly, and hydrate more.'],
        ['Rest is a valid choice', 'On the heaviest day, rest is not failure. If you feel dizzy or faint, stop and sit or lie down.'],
        ['Avoid', 'Inversions and deep twists if they feel uncomfortable, and any training that makes pain worse. Do not "push through" sharp pain.']
      ],
      flags: [
        'Dizzy, or bleeding heavily through a pad while moving — stop, sit, and rest',
        'Sharp one-sided pain that starts suddenly mid-movement — not a stretch, get it checked',
        'Fever with pelvic pain — stop and be seen the same day'
      ],
      ask: 'Pelvic-floor or post-surgery exercise plans need a physiotherapist, not an app.'
    },

    pain: {
      icon: 'i-heart',
      title: 'When pain is a lot',
      sub: 'Comfort first, medicines second, warnings always',
      tags: ['pain', 'cramp', 'cramps', 'dard', 'pet dard', 'pain jada', 'bahut dard', 'ache', 'hurt',
        'medicine', 'dawai', 'tablet', 'painkiller', 'paracetamol', 'ibuprofen', 'naproxen'],
      body: [
        ['Start with what has no side effects', 'Heat on the lower belly for 15–20 minutes, rest with knees bent, water, and slow breathing. Heat alone works for many people within half an hour.'],
        ['Then, if you need it', 'Over-the-counter pain relief is reasonable for ordinary cramps. Take the smallest dose that works, with food if the pack says so, and read the pack — never exceed the daily maximum printed on it.'],
        ['What people commonly use', 'Paracetamol (acetaminophen) for pain; ibuprofen or naproxen (anti-inflammatories) if the pain is crampy and your stomach is fine. Anti-inflammatories work best taken early, before the pain peaks.'],
        ['Who should not self-treat', 'Asthma made worse by anti-inflammatories, stomach ulcers or reflux, kidney disease, blood thinners, pregnancy, or any medicine you already take — ask a pharmacist before you buy anything.'],
        ['Never combine', 'Do not take two anti-inflammatories together (for example ibuprofen plus naproxen), and check combination cold/flu products — many already contain paracetamol.'],
        ['If it still wins', 'Pain that stops you living your normal week, cycle after cycle, deserves a proper look. Endometriosis and fibroids are common and often under-treated — you are not being dramatic for asking.']
      ],
      flags: [
        'Pain that suddenly gets much worse, or is one-sided and severe',
        'Pain with fever, vomiting you cannot keep water down with, or a swollen belly',
        'Pain that makes you faint, or pain with a positive pregnancy test',
        'Pain that your usual measures never touch, for 2–3 cycles'
      ],
      flags: [
        'Pain that suddenly gets much worse, or is one-sided and severe — go to a hospital, not a hot water bag',
        'Pain with fever, vomiting you cannot keep water down with, or a swollen belly — see a doctor today',
        'Pain that makes you faint, or pain with a positive pregnancy test — emergency care',
        'Pain your usual measures never touch, for 2–3 cycles — ask a doctor to look into it properly'
      ],
      ask: 'Doses depend on your weight, other medicines and conditions. A pharmacist can check it in two minutes — please ask before you take anything new.'
    },

    bleed: {
      icon: 'i-droplet',
      title: 'When bleeding is a lot',
      sub: 'Practical steps, and the signs that mean now',
      tags: ['bleeding', 'blood', 'khoon', 'heavy', 'heavy flow', 'clot', 'bleed', 'jaada khoon',
        'bahut khoon', 'soak', 'pad', 'tampon'],
      body: [
        ['Know the number', 'The useful measure is how often you change protection. Soaking a pad or tampon every hour, for two hours in a row, is heavy bleeding — that is worth a call, not a wait.'],
        ['Change regularly', 'Change every 3–4 hours, sooner if soaked, and wash hands before and after. Do not leave a tampon in longer than 8 hours.'],
        ['Sit, drink, then eat iron', 'If you feel lightheaded, sit or lie down first, drink water, then eat iron-rich food. Heavy periods are a common cause of low iron.'],
        ['What a clinician may offer', 'Depending on the cause they may suggest iron, anti-inflammatories, or prescription-only medicines such as tranexamic acid, and they may check your blood count. Those need a clinician — do not start them on your own.'],
        ['Track two things', 'Log flow level and how often you change protection. Two cycles of that record is genuinely useful in a consultation.'],
        ['Protection advice', 'Use the absorbency you need, not the highest available, and never use a tampon when you are not bleeding.']
      ],
      flags: [
        'Soaking a pad or tampon every hour for two hours in a row',
        'Clots larger than a ₹10 / 50p coin, or bleeding that soaks clothes',
        'Dizziness, fainting, breathlessness, or a racing heart',
        'Bleeding between periods, after sex, or any bleeding in pregnancy',
        'Bleeding with fever, or with a bad-smelling discharge'
      ],
      ask: 'Tranexamic acid and other heavy-bleeding treatments are prescription-only in most places. Ask a doctor rather than borrowing someone\'s tablets.'
    },

    during: {
      icon: 'i-bulb',
      title: 'Something happened during your period',
      sub: 'Quick answers for the "what now?" moments',
      tags: ['during period', 'what if', 'kuch ho gaya', 'leak', 'stain', 'faint', 'dizzy', 'nausea',
        'vomit', 'diarrhea', 'clot', 'tampon stuck', 'smell', 'itch', 'emergency', 'help'],
      body: [
        ['A leak in public', 'Rinse the stain in cold water (never hot — heat sets blood), tie a jacket or scarf around your waist, and change protection as soon as you can. It happens to almost everyone.'],
        ['Feeling faint or dizzy', 'Sit or lie down with your legs up, loosen anything tight, and drink water. Do not drive or climb stairs until it passes. If it happens again, get your blood count checked.'],
        ['Sudden severe pain', 'Stop, sit down, and do not push through. Severe one-sided pain, or pain with vomiting and fever, needs urgent care — go to a hospital rather than waiting for morning.'],
        ['A big clot', 'A clot now and then is common. Clots bigger than a coin, or several in an hour, mean heavy bleeding — see the bleeding topic and consider calling a clinician.'],
        ['Tampon you cannot remove', 'Do not panic and do not keep pulling. Relax, wash your hands, try again gently; if it is still stuck, see a clinician the same day. Fever with a rash, vomiting or a sudden high fever while using a tampon needs urgent care (possible toxic shock).'],
        ['Nausea, loose stools, cramps that feel like the flu', 'Prostaglandins cause all three on heavy days. Small frequent fluids, bland food, and a heat pad help. If you cannot keep water down for hours, get seen.']
      ],
      flags: [
        'Fainting, chest pain, or breathlessness',
        'Fever with a rash while using a tampon',
        'Severe one-sided belly pain, or pain with a positive pregnancy test',
        'Bleeding that will not slow down'
      ],
      ask: 'When something feels wrong, it is always reasonable to call a clinician or a helpline — you do not need permission.'
    },

    care: {
      icon: 'i-heart',
      title: 'Everyday comfort',
      sub: 'The small things that add up',
      tags: ['comfort', 'care', 'relax', 'sleep', 'stress', 'self care', 'aaram', 'tired', 'low mood',
        'neend', 'neend nahi', 'cannot sleep', 'insomnia', 'so nahi', 'mood kharab', 'irritated',
        'anxious', 'tension', 'burnout'],
      body: [
        ['Warmth', 'A heat pad, a warm shower, or a warm drink — 15 minutes is usually enough to take the edge off.'],
        ['Sleep', 'Poor sleep makes pain louder. A dark, cool room and a consistent bedtime do more than most supplements.'],
        ['Breath', 'Four in, six out, ten rounds. It is the fastest free thing that works on tension.'],
        ['Ask for help', 'Tell one person you are having a heavy day. Cancelling one plan is cheaper than pretending.'],
        ['Log two minutes', 'Mood, flow, pain, sleep. Two cycles of that is what turns "it hurts" into a pattern a clinician can use.']
      ],
      flags: [
        'Feeling low on most days for two weeks or more — that deserves real support, not a warm drink',
        'Thoughts of harming yourself — please call a helpline or a clinician now, tonight',
        'Sleep that does not come back, night after night — tell a clinician'
      ],
      ask: 'Flowra is a notebook with good manners, not a clinician. It cannot diagnose anything.'
    }
  };

  /* Suggested questions the Buddy opens with (short, human). */
  const SUGGESTIONS = [
    { label: 'Period late hai?', topic: 'late' },
    { label: 'Bahut dard hai', topic: 'pain' },
    { label: 'Khoon zyada aa raha', topic: 'bleed' },
    { label: 'Kya khaun?', topic: 'food' },
    { label: 'Exercise karun?', topic: 'move' },
    { label: 'Body me kya ho raha?', topic: 'body' },
    { label: 'Kuch ho gaya, kya karun?', topic: 'during' },
    { label: 'Aaram kaise karun?', topic: 'care' }
  ];

  /* Matching: normalise, then score tags. Longer tags win. */
  function normalise(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const STOP = new Set(['hai', 'ho', 'raha', 'rahi', 'hain', 'me', 'mein', 'mera', 'meri', 'kya', 'kaise',
    'karun', 'karna', 'karu', 'kar', 'koi', 'kuch', 'the', 'and', 'for', 'what', 'why', 'is', 'are', 'of',
    'to', 'a', 'i', 'my', 'me', 'it', 'do', 'should', 'can', 'help', 'please', 'pls', 'plz', 'na', 'hi', 'to']);

  /* typo tolerance: "perod" should still find "period" */
  function near(word, target) {
    if (Math.abs(word.length - target.length) > 1) return false;
    if (word === target) return true;
    let i = 0, j = 0, diff = 0;
    while (i < word.length && j < target.length) {
      if (word[i] === target[j]) { i++; j++; continue; }
      diff++;
      if (diff > 1) return false;
      if (word.length > target.length) i++;
      else if (word.length < target.length) j++;
      else { i++; j++; }
    }
    return true;
  }

  function scoreTopic(topic, q, words) {
    let score = 0;
    topic.tags.forEach((tag) => {
      const t = normalise(tag);
      if (!t) return;
      if (t.indexOf(' ') >= 0) {
        if (q.indexOf(t) >= 0) score += t.split(' ').length * 3;
        return;
      }
      if (words.indexOf(t) >= 0) { score += 2; return; }
      if (t.length > 4 && q.indexOf(t) >= 0) { score += 1; return; }
      if (t.length >= 5 && words.some((w) => w.length >= 4 && near(w, t))) score += 2;
    });
    const titleWords = normalise(topic.title).split(' ');
    words.forEach((w) => {
      if (w.length > 3 && !STOP.has(w) && titleWords.indexOf(w) >= 0) score += 1;
    });
    return score;
  }

  /* matchTopic → the best topic id, or null below the threshold.
     matchDetailed → { topic, score, alt } so the buddy can offer "also see". */
  function matchDetailed(query) {
    const q = normalise(query);
    if (!q) return { topic: null, score: 0, alt: null };
    const words = q.split(' ').filter(Boolean);
    const scored = Object.keys(TOPICS)
      .map((id) => ({ id, score: scoreTopic(TOPICS[id], q, words) }))
      .sort((a, b) => b.score - a.score);
    const best = scored[0];
    if (!best || best.score < 2) return { topic: null, score: best ? best.score : 0, alt: null };
    const second = scored[1];
    return {
      topic: best.id,
      score: best.score,
      alt: second && second.score >= 2 && second.score >= best.score - 1 ? second.id : null
    };
  }

  function matchTopic(query) {
    return matchDetailed(query).topic;
  }

  /* ---------------------------------------------------------
     PHASE PLANS — what the research actually supports, by phase.
     Sources are named on the sheet; nothing here is a diagnosis.
     --------------------------------------------------------- */
  const PLAN = {
    pre: {
      key: 'pre',
      label: 'Pre-period week',
      sub: 'The 7 days before your period',
      icon: 'i-leaf',
      tone: 'warm',
      why: 'Progesterone rises then falls. Bloating, tender breasts, cravings, headaches and a shorter fuse are the usual cluster — and food, sleep and movement measurably soften it.',
      cards: [
        {
          title: 'Eat',
          icon: 'i-leaf',
          rows: [
            ['Calcium is the best-studied one', 'Three servings a day — doodh, curd, paneer, chaach, or fortified soy. Calcium was the one supplement that helped in every trial that tested it, so the food version is worth doing first.'],
            ['Six small meals, every 3 hours', 'Not three big ones. Steady blood sugar takes the edge off cravings and the shaky, irritable feeling.'],
            ['Salt down for these days', 'Guidelines point at staying under about 2,300 mg sodium a day. Bloating is mostly water — extra salt, chips, packet soup and pickles hold more of it.'],
            ['Caffeine under 2 cups, none after 4pm', 'Caffeine is linked with more tension and tender breasts. Chai counts.'],
            ['Skip alcohol this week', 'NHS and MedlinePlus both say it plainly: alcohol in the premenstrual week deepens low mood and wrecks sleep.'],
            ['Whole grains, dal, fruit, curd', 'And keep the fried/sugary snacks occasional — the crash afterwards is what feels like "PMS hunger".']
          ]
        },
        {
          title: 'Move',
          icon: 'i-sparkle',
          rows: [
            ['150 minutes a week, spread out', 'Anything that raises your heart rate counts — walk, cycle, dance, swim. Regular beats heroic; the effect comes from the habit, not one workout.'],
            ['Strength twice a week', 'Two short sessions protect sleep and mood, and they are easier in this phase than in the first days of bleeding.'],
            ['Gentle when the body says so', 'Slow stretching, child\'s pose and a 4-in / 6-out breath are enough on a bad evening. The comfort timer can hold the time.']
          ]
        },
        {
          title: 'Steady the rest',
          icon: 'i-heart',
          rows: [
            ['Sleep 7–9 hours, same bedtime', 'The single cheapest thing that helps PMS — and the first thing that slips.'],
            ['Supplements: ask, do not self-dose', 'Reviews quote calcium ~1,200 mg, vitamin B6 50–100 mg and magnesium ~200–400 mg a day. Those are real figures from real trials, but they are not a prescription: ask a pharmacist, and never go above 100 mg of B6 long-term — high doses cause nerve tingling.'],
            ['Log two cycles, then judge', 'Two or three cycles of logging is what turns "I feel awful every month" into a pattern a clinician can act on.']
          ]
        }
      ],
      flags: [
        'Symptoms that wreck work or relationships for two weeks every month — ask about PMS/PMDD assessment',
        'Low mood most days, or thoughts of harming yourself — talk to someone today, not next cycle',
        'Numbness or tingling in hands or feet while taking a B6 supplement — stop and ask a pharmacist'
      ],
      sources: 'NHS · MedlinePlus · ACOG patient education · Nutrition Reviews 2024 systematic review of 31 trials'
    },

    period: {
      key: 'period',
      label: 'Period days',
      sub: 'Day 1 until the bleeding settles',
      icon: 'i-droplet',
      tone: 'cool',
      why: 'Iron and fluid loss, cramps from prostaglandins, and a lower pain threshold. Comfort first, then food and heat — medicines only with the pack in hand.',
      cards: [
        {
          title: 'Eat',
          icon: 'i-leaf',
          rows: [
            ['Iron, with vitamin C beside it', 'Dal, rajma, chana, palak and other dark greens, dates, gud, eggs, chicken, fish. Add lemon, amla, orange or tomato — vitamin C roughly doubles how much plant iron you absorb.'],
            ['Water 2–3 litres', 'Losing blood and fluid with less water is what makes the head swim. Sip through the day, add ORS if you feel faint.'],
            ['Warm and simple', 'Khichdi, soup, curd rice, fruit — the point is regular, warm and easy, not perfect.'],
            ['Skip the heavy salt and the third coffee', 'Both make cramps and bloating feel sharper on these days.']
          ]
        },
        {
          title: 'Comfort',
          icon: 'i-heart',
          rows: [
            ['Heat, 15–20 minutes', 'A heat pad or a warm shower on the lower belly works about as well as a mild painkiller for many people, and it stacks with one.'],
            ['Lie down, knees bent', 'Takes pressure off the lower back. Child\'s pose if the floor is comfortable.'],
            ['Breath: 4 in, 6 out', 'Ten rounds. It lowers the tension that makes cramps feel sharper — and it costs nothing.']
          ]
        }
      ],
      flags: [
        'Soaking a pad or tampon every hour for 2 hours or more',
        'Fainting, or a racing heart with breathlessness on stairs',
        'Fever with pelvic pain, or pain that suddenly gets much worse',
        'Bleeding for more than 7 days, or clots bigger than a rupee coin again and again'
      ],
      sources: 'NHS · MedlinePlus · ACOG patient education'
    },

    after: {
      key: 'after',
      label: 'The week after',
      sub: 'Bleeding has stopped — rebuild',
      icon: 'i-sparkle',
      tone: 'fresh',
      why: 'Oestrogen climbs, energy usually comes back. This is the week to rebuild iron stores and put the harder training in.',
      cards: [
        {
          title: 'Eat',
          icon: 'i-leaf',
          rows: [
            ['Rebuild iron', 'Keep dal, greens and a vitamin C source in the same meal for another week — iron stores refill slowly.'],
            ['Protein at every meal', 'Eggs, curd, paneer, chana, fish. It is the week your body will use it best.'],
            ['Calcium still matters', 'Two or three servings — it is easier to build the habit now than in the premenstrual week.']
          ]
        },
        {
          title: 'Move',
          icon: 'i-sparkle',
          rows: [
            ['Put the hard sessions here', 'Strength, long walks, sport — this is the phase where the same effort feels easier.'],
            ['Add one new thing', 'A class, a longer route, a heavier set. Small and repeatable beats a big plan you abandon.']
          ]
        },
        {
          title: 'Plan',
          icon: 'i-cal',
          rows: [
            ['Book the awkward things now', 'Appointments, presentations, the conversations you are dreading — schedule them in this week, not the premenstrual one.'],
            ['Log the basics', 'Two minutes: flow, pain, sleep, mood. Next cycle you will thank yourself for the comparison.']
          ]
        }
      ],
      flags: [
        'Bleeding between periods, or after sex, more than once',
        'Discharge with a strong smell or itching that does not settle',
        'Pain in the week after that is getting worse each cycle'
      ],
      sources: 'NHS · MedlinePlus · ACOG patient education'
    }
  };

  const PLAN_ORDER = ['pre', 'period', 'after'];

  /* which plan matches a cycle phase from the engine */
  function planFor(phase) {
    if (phase === 'menstrual') return PLAN.period;
    if (phase === 'luteal' || phase === 'late') return PLAN.pre;
    return PLAN.after;
  }

  /* ---------------------------------------------------------
     The pre-period reminder copy — one idea per nudge, no scare.
     --------------------------------------------------------- */
  const PRE_NOTES = [
    { days: 7, body: 'Six small meals beat three big ones this week — and go easy on salt tonight.' },
    { days: 5, body: 'Calcium today: doodh, curd, paneer or fortified soy. Best-studied help for these days.' },
    { days: 3, body: 'Two cups of chai max, none after 4pm. Sleep 7–9 hours — it does more than any pill.' },
    { days: 1, body: 'Heat pad out, iron-rich dinner tonight, water bottle filled. Easy one ahead.' }
  ];

  /* Follow-up chips offered after an answer — keeps the chat moving. */
  const FOLLOWUPS = {
    late: [['body', 'Body me kya ho raha hai?'], ['food', 'Kya khaun?'], ['care', 'Stress ke liye?']],
    body: [['food', 'Pre-period me kya khaun?'], ['care', 'Neend ke liye?'], ['move', 'Exercise?']],
    food: [['move', 'Exercise?'], ['care', 'Aur comfort?'], ['pain', 'Dard ho to?']],
    move: [['food', 'Kya khaun?'], ['care', 'Sleep?'], ['pain', 'Dard ho to?']],
    pain: [['bleed', 'Blood zyada?'], ['care', 'Comfort?'], ['food', 'Kya khaun?']],
    bleed: [['pain', 'Dard bhi hai?'], ['food', 'Iron ke liye?'], ['during', 'Kuch ho jaye to?']],
    during: [['pain', 'Dard?'], ['bleed', 'Bleeding?'], ['care', 'Comfort?']],
    care: [['food', 'Kya khaun?'], ['move', 'Movement?'], ['body', 'Cycle phases?']]
  };

  /* A short, warm opener for the reply, chosen by topic. */
  const OPENERS = {
    late: 'Deep breath — a late period is usually not an emergency. Here is what is worth knowing.',
    body: 'Here is what is usually going on inside, phase by phase.',
    food: 'Food genuinely helps on heavy days. Keep it simple:',
    move: 'Movement helps more than it hurts, if you keep it gentle.',
    pain: 'Sorry it hurts. Comfort first, medicines second — and please read the warnings.',
    bleed: 'Heavy bleeding is common but worth taking seriously. Let us look at the numbers.',
    during: 'Okay — breathe. Here is what to do, in order.',
    care: 'Small things, done often, add up. Start here.'
  };

  global.FlowraGuide = {
    TOPICS, SUGGESTIONS, matchTopic, matchDetailed, normalise,
    PLAN, PLAN_ORDER, planFor, PRE_NOTES, FOLLOWUPS,
    opener: (id) => OPENERS[id] || 'Here is what I know about that.',
    list: () => Object.keys(TOPICS).map((id) => ({ id, title: TOPICS[id].title, icon: TOPICS[id].icon }))
  };
})(typeof window !== 'undefined' ? window : globalThis);
