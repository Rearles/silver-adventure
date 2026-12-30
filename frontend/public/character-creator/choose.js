/* "Choose for me": works out a suggestion for one part of a character, with a reason for every change.
   It never changes the character it is given, and it never touches a name, a look, a text, a Quality or a contact.
   choose-ui.js shows the suggestion. Both files are only loaded for somebody the GM turned this on for. */
const chooser = (() => {
  const copy = x => JSON.parse(JSON.stringify(x));
  const MELEE = ['Axes', 'Blades', 'Clubs', 'Polearms', 'Lashing Weapons'], SMALLFOLK = ['Gnome', 'Goblin', 'Sprite', 'Dwarf'];
  /* What each of the book's roles (p. 27) leans on, the most important first. The order is ours, the roles are the book's.
     weigh: how much the Attributes, Skills and Resources slots matter. magic: the Magic slot it asks for, if any. */
  const LEAN = {
    'Melee fighter': {weigh: [3, 2, 1.8], attr: ['STR', 'TOU', 'QUI', 'DEX', 'WIL', 'AWR', 'CHA', 'INT'], skill: ['Axes', 'Athletics', 'Unarmed', 'Perception', 'Grappling', 'Heal', 'Thrown Weapons', 'Interaction', 'Stealth'], school: ['Physiomancy', 'Elementism', 'Spellcraft', 'Sorcery']},
    'Combat mage': {magic: 4, weigh: [3, 2, 1.8], attr: ['INT', 'WIL', 'AWR', 'TOU', 'DEX', 'QUI', 'CHA', 'STR'], skill: ['Perception', 'Athletics', 'Heal', 'Stealth', 'Pistols', 'Interaction', 'Wilderness', 'Ride'], school: ['Elementism', 'Physiomancy', 'Spellcraft', 'Sorcery']},
    'Jack-of-all-trades': {wide: true, weigh: [2, 3, 1.8], attr: ['AWR', 'DEX', 'WIL', 'TOU', 'QUI', 'INT', 'CHA', 'STR'], skill: ['Perception', 'Interaction', 'Stealth', 'Athletics', 'Pistols', 'Mechanics', 'Heal', 'Wilderness', 'Ride', 'Blades', 'Market', 'Deceit'], school: ['Spellcraft', 'Physiomancy', 'Sorcery', 'Elementism']},
    Sneak: {weigh: [2, 3, 1.8], attr: ['DEX', 'AWR', 'QUI', 'INT', 'WIL', 'CHA', 'TOU', 'STR'], skill: ['Stealth', 'Perception', 'Mechanics', 'Acrobatics', 'Blades', 'Deceit', 'Athletics', 'Interaction', 'Pistols'], school: ['Sorcery', 'Spellcraft', 'Physiomancy', 'Elementism']},
    Healer: {magic: 3, weigh: [2, 3, 1.8], attr: ['WIL', 'INT', 'DEX', 'AWR', 'CHA', 'TOU', 'QUI', 'STR'], skill: ['Heal', 'Perception', 'Interaction', 'Wilderness', 'Athletics', 'Pistols', 'Stealth', 'Ride', 'Market'], school: ['Physiomancy', 'Spellcraft', 'Sorcery', 'Elementism']},
    Gunfighter: {weigh: [2, 3, 1.8], attr: ['DEX', 'AWR', 'QUI', 'TOU', 'WIL', 'INT', 'STR', 'CHA'], skill: ['Pistols', 'Perception', 'Longarms', 'Stealth', 'Athletics', 'Ride', 'Mechanics', 'Interaction', 'Heal'], school: ['Elementism', 'Spellcraft', 'Physiomancy', 'Sorcery']},
    Face: {weigh: [2, 3, 2], attr: ['CHA', 'AWR', 'WIL', 'INT', 'DEX', 'QUI', 'TOU', 'STR'], skill: ['Interaction', 'Perception', 'Deceit', 'Market', 'Stealth', 'Pistols', 'Ride', 'Heal', 'Athletics'], school: ['Sorcery', 'Physiomancy', 'Spellcraft', 'Elementism']},
    Leader: {weigh: [2.5, 2.5, 2], attr: ['CHA', 'WIL', 'AWR', 'TOU', 'QUI', 'DEX', 'INT', 'STR'], skill: ['Interaction', 'Perception', 'Pistols', 'Ride', 'Athletics', 'Heal', 'Market', 'Stealth', 'Wilderness'], school: ['Sorcery', 'Physiomancy', 'Spellcraft', 'Elementism']}
  };
  const WIDER = ['Perception', 'Athletics', 'Interaction', 'Stealth', 'Heal', 'Wilderness', 'Mechanics', 'Ride', 'Market', 'Handle Animal', 'Acrobatics', 'Navigation', 'Engineering', 'Drive', 'Deceit'];
  // Useful spells of each school, the first ones first. Whatever else the school has comes after them.
  const SPELLFIRST = {
    Elementism: ['Forcebolt', 'Force Armor', 'Fireblast', 'Stunbolt', 'Force Shield', 'Lightning Bolt', 'Shock', 'Fireball', 'Force Wall', 'Freezing Ray', 'Freeze', 'Incinerate', 'Cone of Cold'],
    Physiomancy: ['Heal', 'Stabilize', 'Neutralize Poison', 'Enhance Form', 'Cure Disease', 'Restore Body', 'Windrunner', 'Cure Wounds', 'Lift Ailment', 'Resist Poison', 'Enhance Mind', 'Lift Curse', 'Decelerate', 'Accelerate'],
    Sorcery: ['Charm', 'Iron Mind', 'Mirage', 'Disguise', 'Simple Order', 'Invisibility', 'See Illusion', 'Mindlink', 'Silence', 'Sense Thoughts', 'Elicit Emotion', 'Distraction', 'Echo'],
    Spellcraft: ['Identify', 'Telekinesis', 'Combat Precognition', 'Counterspell', 'Locate', 'Repair', 'Dispel Magic', 'Message', 'Light', 'Glide', 'Resist Magic', 'Decipher Language', 'Clairvoyance', 'Fly'],
    Conjuration: ['Summon Spirit', 'Banish', 'Summon Elemental', 'Release', 'Command', 'Repel', 'Anchor']
  };
  const NOTUNASKED = ['Romance', 'Orgy']; // The book's spells that need the whole table's yes are never suggested.
  const SPEECH = ['Face', 'Leader', 'Sneak'];

  const a_ = r => (/^[AEIOU]/.test(r) ? 'an ' : 'a ') + r;
  const schoolAttr = s => SCHOOLWORDS[s][1];
  const spellPool = R => SPELLS.flatMap(f => f.v.map(v => ({n: v.n, c: f.c, f: v.f, line: spellText(f, 'line'), first: v === f.v[0]}))).filter(x => !R.out?.includes(x.n) && !NOTUNASKED.includes(x.n));
  /* The schools somebody has, the ones that suit the role first. */
  const schoolsOf = (b, L) => [...L.school, 'Conjuration'].filter(s => num(b.mast[s])).sort((x, y) => num(b.mast[y]) - num(b.mast[x]));
  /* Which attributes matter, given the role and the school that is cast most. */
  function attrOrder(b, L, w) {
    const l = [...L.attr], s = w.S.magic > 2 && (schoolsOf(b, L)[0] || L.school[0]), a = s && schoolAttr(s);
    if (a && l.indexOf(a) > 1) { l.splice(l.indexOf(a), 1); l.splice(1, 0, a); }
    return l;
  }
  function skillOrder(b, L) {
    let l = [...L.skill]; const has = s => num(b.skills[s]) > 0;
    // Somebody who already took one kind of weapon goes on with that one.
    const swap = (of, from) => { const mine = of.filter(has).sort((x, y) => b.skills[y] - b.skills[x])[0]; if (mine && l.includes(from) && mine !== from) l = l.filter(x => x !== mine).map(x => x === from ? mine : x); };
    swap(MELEE, l.find(s => MELEE.includes(s))); if (l[0] === 'Pistols' && num(b.skills.Longarms) > num(b.skills.Pistols)) l = ['Longarms', 'Perception', 'Pistols', ...l.slice(3)];
    const S = schoolsOf(b, L); if (L.magic === 4) { l.unshift(...S.slice(0, 1)); l.splice(2, 0, ...S.slice(1, 2)); l.splice(5, 0, ...S.slice(2)); } else { l.splice(1, 0, ...S.slice(0, 1)); l.splice(4, 0, ...S.slice(1)); }
    const no = b.flaws.filter(f => f.n === 'Incompetent').map(f => String(f.note || '').trim().toLowerCase()), anti = b.flaws.some(f => f.n === 'Antisocial');
    l = l.filter(s => !no.includes(s.toLowerCase())); return anti ? [...l.filter(s => !SOCIAL.includes(s)), ...l.filter(s => SOCIAL.includes(s))] : l;
  }

  /* ---- one function for each part. Each gets a copy to change and `add(what, now, after, why)` ---- */
  const MAKE = {
    slots(c, R, {L, name, magic}, add, notes) {
      const w = work(c, R), race = w.S.race, m = magic || Math.max(L.magic || 0, w.S.magic), few = l => c.bp > 15 || R.twos || l.filter(x => x === 5).length < 2 && l.filter(x => x === 1).length < 2;
      let best = null;
      for (let a = 1; a < 6; a++) for (let s = 1; s < 6; s++) for (let q = 1; q < 6; q++) {
        if (a + s + q + m + race > c.bp || !few([a, s, q, m, race])) continue;
        const v = [a, s, q].reduce((t, n, i) => t + L.weigh[i] * Math.sqrt(n), 0) - (q > 3 ? .8 * (q - 3) : 0) + 100 * (a + s + q); if (!best || v > best[0]) best = [v, a, s, q];
      }
      if (!best) return 'No numbers work with this Race slot and this Magic slot together. Choose another Magic slot here, or another Race slot below.';
      const was = {...c.slots}, to = {magic: m, attr: best[1], skill: best[2], res: best[3]}; Object.assign(c.slots, to); if (c.race) c.slots.race = race;
      const why = {magic: m === L.magic ? `${MAGIC[m]}. ${cap1(a_(name))} casts spells` : `${MAGIC[m]}, as you chose`, attr: `${POOL.attr[to.attr]} Attribute Points. An attribute is in almost every roll`, skill: `${POOL.skill[to.skill]} Active Skill Points${L.weigh[1] > L.weigh[0] ? `. ${cap1(a_(name))} leans on skills` : ''}`, res: `${sc(POOL.res[to.res])} to start with`};
      for (const [k, t] of [['magic', 'Magic slot'], ['attr', 'Attributes slot'], ['skill', 'Skills slot'], ['res', 'Resources slot']]) add(t, was[k], to[k], to[k] < was[k] && k !== 'magic' ? `${why[k].split('. ')[0]}. Pays for the others` : why[k]);
      const sum = race + m + best[1] + best[2] + best[3]; notes.push(`Your Race slot stays at ${race}. ${sum === c.bp ? `All ${c.bp}` : `${sum} of ${c.bp}`} Build Points are spent.`);
    },
    race(c, R, {L, name}, add) {
      const a = L.attr[0]; c.human = {...c.human, pick: 'attr', attr: a}; add('Human bonus', 'not chosen', `+1 step in ${ATTRNAME[a]}`, `It costs nothing, and ${ATTRNAME[a]} matters most for ${a_(name)}`);
    },
    qual(c, R, {}, add) {
      const w = work(c, R), was = {...w.E}; let left = w.have - w.exUsed; if (left % 2) { c.extra.active = w.E.active + 1; left--; }
      for (let i = 0; left >= 2; i++, left -= 2) { const k = i % 2 ? 'active' : 'attr'; c.extra[k] = num(c.extra[k]) + 2; }
      const z = work(c, R).E; add('Attribute Points', was.attr, z.attr, '2 of them raise one attribute by one step'); add('Active Skill Points', was.active * 2, z.active * 2, '2 of them raise one skill by one step');
    },
    attr(c, R, {L, name, all}, add, notes) {
      const was = work(c, R), order = attrOrder(c, L, was), low = a => was.attr[a].min; for (const a of ATTR) c.attr[a] = all ? low(a) : was.attr[a].base;
      let left = was.aHave - ATTR.reduce((n, a) => n + c.attr[a], 0); const weight = a => L.wide ? 10 - order.indexOf(a) * .1 : [14, 11, 9.5, 8, 7.5, 6.5, 5.5, 5][order.indexOf(a)];
      while (left >= 2) { const a = ATTR.filter(x => c.attr[x] + 2 <= was.attr[x].max).sort((x, y) => (c.attr[x] + 2 * was.attr[x].mod) / weight(x) - (c.attr[y] + 2 * was.attr[y].mod) / weight(y) || order.indexOf(x) - order.indexOf(y))[0]; if (!a) break; c.attr[a] += 2; left -= 2; }
      const z = work(c, R), S = z.S.magic < 3 ? [] : schoolsOf(c, L).length ? schoolsOf(c, L) : L.school.slice(0, 1), skills = skillOrder(c, L).slice(0, 6).filter(s => !SCHOOLS.includes(s));
      for (const a of order) {
        const x = z.attr[a], y = was.attr[a], for_ = [...skills.filter(s => SKILLWORDS[s][2] === a), ...S.filter(s => schoolAttr(s) === a)], why = [];
        if (for_.length) why.push(`For ${listed(for_)}`);
        if (a === 'TOU' || a === 'WIL') why.push('Half of your Health'); if (a === 'QUI' || a === 'AWR') why.push('Half of your Initiative');
        if (a === 'INT' && !z.un) why.push(`Gives ${z.kHave} Knowledge Skill Points and ${z.lHave} Language Skill Points`); if (!why.length) why.push(ATTRWORDS[a][2].replace(/\.$/, ''));
        add(ATTRNAME[a], die(y.val), die(x.val), x.val < y.val ? `Pays for the others. ${cap1(a_(name))} leans on it less` : why.join('. '));
      }
      notes.push(`Health ${z.health}, Initiative ${z.init}. ${left > 0 ? `${many(left, 'Attribute Point')} can’t be used, because a step costs 2.` : `All ${z.aHave} Attribute Points are spent.`}`);
    },
    magic(c, R, {L, name, all}, add, notes) {
      const was = work(c, R), m = was.S.magic, most = R.masters ?? 3; if (all) { c.mast = {}; c.spells = []; }
      for (const s of SCHOOLS) c.mast[s] = num(c.mast[s]); if (m === 5) for (const s of SCHOOLS) c.mast[s] ||= 1;
      const list = [...L.school, ...(m === 5 ? ['Conjuration'] : [])], had = schoolsOf(c, L), order = [...had, ...list.filter(s => !had.includes(s))]; let left = was.mHave - SCHOOLS.reduce((n, s) => n + c.mast[s], 0);
      const need = s => { const f = Math.max(0, ...c.spells.filter(x => (x.s || CLASS[x.c]) === s).map(x => num(x.f))); return f > 6 ? 4 : f > 3 ? 2 : f ? 1 : 0; };
      const masters = () => SCHOOLS.filter(s => c.mast[s] === 4).length, may = m === 4 ? 1 : m === 5 ? Math.min(2, most || 2) : 0;
      // First the schools of spells that are already chosen, as far as those spells need them.
      for (const s of order) { const top = need(s); if (c.mast[s] < top && left >= top - c.mast[s] && (top < 4 || masters() < may)) { left -= top - c.mast[s]; c.mast[s] = top; } }
      for (const top of [4, 2, 1]) for (const s of order) if (c.mast[s] < top && left >= top - c.mast[s] && (top < 4 || masters() < may)) { left -= top - c.mast[s]; c.mast[s] = top; }
      const old = copy(c.spells), z = work(c, R), S = schoolsOf(c, L); let points = z.spHave - z.spUsed;
      if (m > 2 && points > 0) {
        const pool = spellPool(R).filter(x => !old.some(y => y.n === x.n && y.c === x.c)), rank = x => { const i = SPELLFIRST[CLASS[x.c]].indexOf(x.n); return i < 0 ? 50 + x.f * 5 + (x.first ? 0 : 3) : i; };
        const by = Object.fromEntries(S.map(s => [s, pool.filter(x => CLASS[x.c] === s && x.f <= LEVELS[c.mast[s]][2]).sort((x, y) => rank(x) - rank(y))])), turn = S.flatMap(s => Array(Math.max(1, c.mast[s])).fill(s));
        // The better a school is mastered, the more often it is its turn.
        const spun = []; for (let i = 0; i < 4; i++) for (const s of S) if (turn.filter(x => x === s).length > i) spun.push(s);
        for (let dry = 0, i = 0; points > 0 && dry < spun.length; i++) { const s = spun[i % spun.length], j = by[s].findIndex(x => z.price(x) <= points); if (j < 0) { dry++; continue; } dry = 0; const [x] = by[s].splice(j, 1); c.spells.push({n: x.n, c: x.c, f: x.f}); points -= z.price(x); }
      }
      const y = work(c, R), line = Object.fromEntries(spellPool({}).map(x => [x.n, x.line]));
      for (const s of SCHOOLS) add(s, LEVELS[was.mast[s]][0], LEVELS[y.mast[s]][0], y.mast[s] < was.mast[s] ? 'Pays for the others' : `${SCHOOLWORDS[s][0].replace(/\. .*/, '')}${ROLES[name].school.includes(s) ? `. Fits ${a_(name)}` : ''}`);
      add.list('spells', x => x.n, x => `${CLASS[x.c]}, ${many(y.price(x), 'Spell Point')}`, x => line[x.n] || '');
      notes.push([y.mHave ? `${y.mUsed} of ${y.mHave} School Mastery Points spent.` : '', y.spHave ? `${y.spUsed} of ${y.spHave} Spell Points spent.` : ''].filter(Boolean).join(' '));
    },
    skill(c, R, {L, name, all}, add, notes) {
      const was = work(c, R), every = SKILLS.flatMap(g => g[1]); if (all) { const keep = was.apt && c.branches.length ? was.top : ''; c.skills = keep ? {[keep]: 12} : {}; }
      if (!was.apt) c.branches = []; let left = work(c, R).sHave - work(c, R).sUsed;
      const price = Object.fromEntries(every.map(s => [s, 2 * (was.anti || c.flaws.some(f => f.n === 'Antisocial') && SOCIAL.includes(s) ? 2 : 1)])), count = n => every.filter(s => num(c.skills[s]) === n).length;
      const can = (s, v) => { if (SCHOOLS.includes(s) && v > LEVELS[was.mast[s]][1] || v > 12) return false; const d12 = count(12), d10 = count(10) - (num(c.skills[s]) === 10 ? 1 : 0); return v === 12 ? !d12 && d10 <= 2 : v === 10 ? d12 ? d10 < 2 : d10 < 4 : true; };
      const cost = s => { const off = SCHOOLS.includes(s) ? {2: 2, 4: 4}[was.mast[s]] || 0 : 0; return num(c.skills[s]) < off ? 0 : price[s]; };
      const raise = (s, to) => { while (num(c.skills[s]) < to && can(s, num(c.skills[s]) + 2) && cost(s) <= left) { const v = num(c.skills[s]); left -= cost(s); c.skills[s] = v + 2; } };
      const own = every.filter(s => num(c.skills[s]) && !skillOrder(c, L).includes(s)), order = [...skillOrder(c, L), ...own], apt = was.apt && (was.top || order[0]);
      if (apt) { raise(apt, 12); if (count(12) && !c.branches.length && left >= was.apt - 2 && !(SCHOOLS.includes(apt) && was.mast[apt] < 4)) { c.branches = [BRANCHES[apt].split(',')[0]]; left -= was.apt - 2; } }
      const tier = L.wide ? [10, 8, 8, 8, 8, 6, 6, 6, 6, 6, 6, 6] : [12, 10, 10, 8, 8, 8, 8, 8, 8, 6, 6, 6]; order.forEach((s, i) => { if (s !== apt) raise(s, i && apt && tier[i] === 12 ? 10 : tier[i] || 4); });
      for (const top of [8, 10, 12]) for (const s of order) raise(s, top); const no = c.flaws.filter(f => f.n === 'Incompetent').map(f => String(f.note || '').trim().toLowerCase());
      for (const s of WIDER) if (left > 0 && !no.includes(s.toLowerCase())) raise(s, 8);
      const z = work(c, R);
      for (const s of [...order, ...every.filter(x => !order.includes(x))]) { const x = z.skills[s], y = was.skills[s]; add(s, y.base ? die(y.base) : 'none', x.base ? die(x.base) : 'none', x.base < y.base ? 'Pays for the others' : SCHOOLS.includes(s) ? 'To cast the spells of this school' : `${SKILLWORDS[s][0].replace(/\. .*/, '')}${ROLES[name].skill.includes(s) ? `. Fits ${a_(name)}` : ''}`); }
      add('Branches past d12', was.branches.map(x => x.n).join(', ') || 'none', z.branches.map(x => `${x.n} ${die(x.val)}`).join(', ') || 'none', 'Your Aptitude Asset pays off here');
      // Knowledge Skills: only the dice. The subjects are the player's own.
      let k = z.kHave - (all ? 0 : z.kUsed); const kept = all ? c.know.filter(x => x.n.trim()) : c.know, before = c.know.length; if (all) c.know = kept.map(x => ({...x, r: 2}));
      if (all) k -= 2 * c.know.length; if (all) while (k < 0) { c.know.pop(); k += 2; }
      const plan = []; for (let t = k; t > 40; t -= 10) plan.push(10); plan.push(12, 10, 8, 6, 4, 2, 2, 2); plan.sort((x, y) => y - x);
      if (all) for (const [i, x] of c.know.entries()) { const more = Math.min(k, plan.shift() - 2); if (more > 0) { x.r += more; k -= more; } }
      while (k >= 2 && plan.length) { const r = Math.min(k, plan.shift()); c.know.push({n: '', r}); k -= r; }
      const dice = l => l.length ? l.map(x => `${x.n.trim() ? x.n + ' ' : ''}${die(num(x.r))}`).join(', ') : 'none'; add('Knowledge Skills', dice(was0.know), dice(c.know), c.know.some(x => !x.n.trim()) ? 'Only the dice. You name the subjects yourself' : 'More for the subjects you named');
      if (!z.un) {
        const free = i => z.edu === 4 || z.edu === 2 && !i; let l = z.lHave - z.lUsed; if (all) { c.langs = c.langs.filter((x, i) => !i || x.n.trim()); c.langs = c.langs.map((x, i) => ({...x, r: i ? 2 : 8, lit: false})); l = z.lHave - 2 * (c.langs.length - 1); while (l < 0) { c.langs.pop(); l += 2; } }
        const lit = i => { const x = c.langs[i]; if (x && x.n !== SIGNS && !x.lit && !free(i) && l >= 2) { x.lit = true; l -= 2; } }, up = (i, to) => { const x = c.langs[i]; while (x && x.r < to && l >= 2) { x.r += 2; l -= 2; } }, more = (n, to) => { if (l >= 2) { c.langs.push({n, r: 0, lit: false}); up(c.langs.length - 1, to); } }, signs = () => c.langs.findIndex(x => x.n === SIGNS);
        lit(0); for (let i = 1; i < c.langs.length; i++) { up(i, 8); lit(i); }
        if (SPEECH.includes(name) && signs() < 0) more(SIGNS, 4); if (c.langs.filter(x => x.n !== SIGNS).length < 2) { more('', 8); lit(c.langs.length - 1); }
        up(0, 10); if (signs() < 0) more(SIGNS, 6); up(signs(), 8); if (l >= 6) { more('', 8); lit(c.langs.length - 1); } for (let i = 0; i < c.langs.length; i++) up(i, 12);
        const tell = x => `${die(num(x.r))}${x.lit ? ' with literacy' : ''}`, other = l => l.filter((x, i) => i && x.n !== SIGNS), sign = l => l.find(x => x.n === SIGNS);
        add('Your native language', tell(was0.langs[0]), tell(c.langs[0]), 'You can’t read or write it until 2 points are paid for that'); add('Other languages', other(was0.langs).map(x => (x.n ? x.n + ' ' : '') + tell(x)).join(', ') || 'none', other(c.langs).map(x => (x.n ? x.n + ' ' : '') + tell(x)).join(', ') || 'none', other(c.langs).some(x => !x.n.trim()) ? 'You name it yourself. A d8 is fluent' : 'A d8 is fluent');
        add(SIGNS, sign(was0.langs) ? die(num(sign(was0.langs).r)) : 'none', sign(c.langs) ? die(num(sign(c.langs).r)) : 'none', 'Reading people without words');
      }
      const y = work(c, R), leftOver = [[y.sHave - y.sUsed, 'Active Skill Point'], [y.kHave - y.kUsed, 'Knowledge Skill Point'], [y.lHave - y.lUsed, 'Language Skill Point']].filter(x => x[0] > 0); notes.push(leftOver.length ? `Left over: ${listed(leftOver.map(([n, t]) => many(n, t)))}. That is allowed.` : 'All your skill points are spent.');
    },
    res(c, R, {L, name, all}, add, notes) {
      const was = work(c, R), out = n => R.out?.includes(n), z0 = {...was}; if (all) { c.gear = c.gear.filter(g => g.own); c.life = ''; }
      if (!c.life) { const most = work(c, R).left; c.life = [['Luxurious', 50000], ['Classy', 20000], ['Average', 5000], ['Slumming', 0], ['Squatter', 0]].find(([n, from]) => z0.cash >= from && LIFE[n] <= most)?.[0] || 'Street'; }
      const now = () => work(c, R), has = n => c.gear.find(g => g.n === n), skill = s => was.skills[s]?.val || 0, S = was.S.magic, dex = was.attr.DEX.val, str = was.attr.STR.val;
      const why = {}, buy = (n, reason, q = 1) => { const g = ware(n), left = now().left; if (out(n) || g.own || !(g.c <= was.third) || g.c * q > left + 1e-9) return false; const x = has(n); if (x) x.q += q; else c.gear.push({...g, q}); if (reason && !why[n]) why[n] = reason; return true; };
      const get = (n, reason, q) => !has(n) && buy(n, reason, q), first = (l, reason) => l.some(n => has(n)) || l.some(n => get(n, reason)), rest = () => { const w = now(); return w.left - w.keep; };
      const armed = c.gear.some(g => g.k === 'w'), can = s => `You have the skill for it: ${s} ${die(skill(s))}`, casts = S > 2 && c.spells.length > 0;
      const ARM = {Axes: ['Battle Axe', 'Hatchet'], Blades: str >= 8 && name !== 'Sneak' ? ['Broadsword', 'Saber'] : name === 'Sneak' ? ['Dagger'] : ['Saber'], Clubs: str >= 8 ? ['Mace', 'Club'] : ['Warhammer', 'Club'], Polearms: ['Spear', 'Quarterstaff'], 'Lashing Weapons': ['Flail'], 'Thrown Weapons': ['Throwing Knife'], 'Projectile Weapons': str >= 10 ? ['Longbow'] : str >= 8 ? ['Shortbow'] : ['Light Crossbow'], Pistols: ['Belt Pistol', 'Pocket Pistol'], Longarms: ['Musket', 'Fusil']};
      if (!armed || all) for (const s of Object.keys(ARM).filter(skill).sort((x, y) => skill(y) - skill(x)).slice(0, 3)) {
        first(ARM[s], can(s)); if (s === 'Pistols' && has('Belt Pistol')?.q === 1) buy('Belt Pistol', '', 1); if (s === 'Thrown Weapons' && has('Throwing Knife')?.q === 1) buy('Throwing Knife', '', 2);
        if (s === 'Pistols' || s === 'Longarms') { get('Cartridge Box, Waist, 18', 'Keeps your ammunition dry and at hand'); get('Powder Horn'); } if (s === 'Projectile Weapons' && has(ARM[s][0]) && !/Crossbow/.test(ARM[s][0])) get('Quiver');
      }
      const mail = c.gear.some(g => g.k === 'a' && g.d && !/P/.test(g.d) && g.o !== undefined && g.x), fights = MELEE.some(s => skill(s) >= 8);
      if (!mail && name !== 'Sneak') { const stop = n => { const a = ARMOR.find(x => x[0] === n), k = -parseInt(a[3]); return `Each time you are hit, it stops ${a[1]} damage. It costs ${many(k, 'step')} on Acrobatics, Athletics and Stealth`; }; (name === 'Melee fighter' && !casts && dex <= 8 && get('Cuirass', stop('Cuirass'))) || (!casts && dex <= 10 && get('Brigandine Waistcoat', stop('Brigandine Waistcoat'))) || get('Buff Coat', stop('Buff Coat')); }
      if (fights && !c.gear.some(g => /P/.test(g.d || ''))) get('Buckler', 'Adds 1 when you parry or dodge, and costs you no steps');
      const speaks = name === 'Face' || name === 'Leader'; if (!c.gear.some(g => ['Fancy Suit', 'Opulent Threads', 'Common Attire'].includes(g.n))) { (speaks && get('Opulent Threads', 'People judge by clothes, and you live by talking')) || ((speaks || was.cash > 9999) && get('Fancy Suit', 'People judge by clothes')) || get('Common Attire'); }
      if (!get("Adventurer's Kit") && !has("Adventurer's Kit")) for (const n of ['Knapsack', 'Bedroll', 'Canteen', 'Rope, hemp, 10m', 'Lantern', 'Oil, 1 hour', 'Matches']) get(n);
      if (skill('Mechanics') && !has('Lockpick')) get('Lockpick'); if (name === 'Sneak') { get('Crowbar'); get('Disguise Kit'); } get(name === 'Sneak' || name === 'Gunfighter' ? 'Longcoat' : 'Greatcoat or cloak');
      if (skill('Ride') && !c.gear.some(g => skillOf(g) === 'Ride')) { if (SMALLFOLK.includes(c.race) ? get('Pony') : first(name === 'Melee fighter' || name === 'Gunfighter' ? ['War Horse', 'Racing Horse', 'Work Horse'] : ['Racing Horse', 'Work Horse'])) for (const n of ['Saddle', 'Bit and Bridle', 'Saddlebags']) get(n); }
      // Almost all of the money has to go (p. 27), so what is left buys better and better things until it has.
      const potion = 'Potion, per force', use = 'Most of your money has to be spent';
      const MORE = [S > 1 && [potion, '', 2], skill('Pistols') && ['Quick Draw Holster'], skill('Blades') && has('Dagger') && ['Concealed Sheath'], name === 'Sneak' && ['Wire Cutters'], skill('Longarms') && ['Telescopic Scope, per rating'], casts && ['Spell focus, per rating'], casts && ['Spellbook, per force rating', '', 3], casts && ['Expendable focus, per rating', '', 2], ['Compass'], ['Pocket Watch'], ['Magnifying Glass'], ['Spyglass'], (name === 'Melee fighter' || skill('Unarmed')) && ['Hydraulic Gauntlets'], skill('Drive') && ['Clockwork Curricle'], skill('Pilot') && S > 1 && ['Flying Broomstick'], ['Grapple Gun'], ['Gas Mask'], ['Spring-Heeled Jacks'], ['Opulent Threads'], S > 1 && [potion, '', 5, true], ['Web Launcher'], ['Clawhook'], ['Atmospheric Apparatus'], !has('Clawhook') && ['Spearhook'], ['Parachute'], ['Fancy Suit'], ['Oilskins'], casts && ['Scroll, per force', '', 3], ['Barometer'], ['Manacles'], ['Armored Goggles', 'Protects your eyes'], ['Mirror'], ['Journal'], ['Smoke Pellet', '', 2], ['Tent'], ['Rope, silk, 10m'], ['Block and Tackle'], ['Hourglass'], ['Candle Lantern'], ['Hip Flask']].filter(Boolean);
      for (const [n, reason, q, again] of MORE) { if (rest() <= 0) break; if (again) buy(n, reason, q); else get(n, reason, q) || get(n, reason); }
      for (const [n, most] of [[S > 1 ? potion : 'Smoke Pellet', 20], ['Smoke Pellet', 12], ['Bottled Lightning', 5], ['Liquid Fire', 5], ['Fancy Suit', 3], ['Oil, 1 hour', 20], ['Torch', 30]]) for (let i = 0; i < most && rest() > 0; i++) if (!buy(n, use)) break;
      const z = now(), book = n => (GOODS.find(x => x.n === n)?.line || '').replace(/\.$/, '');
      const share = LIFE[c.life] / z.cash; add('Lifestyle', was0.life || 'none', c.life, `${LIFEWORDS[c.life].split('. ')[0]}${share >= .05 && share <= .1 ? '. Within the book’s advice of a twentieth to a tenth of your money' : LIFE[c.life] >= 1000 ? '. It gives you savings to draw on' : ''}`);
      add.list('gear', g => g.n, g => `${g.q > 1 ? g.q + ' for ' : ''}${sc(g.q * g.c)}`, g => why[g.n] || book(g.n));
      notes.push(z.left > z.keep ? `${sc(z.left)} stays unspent, and you may keep ${sc(z.keep)}. Nothing else that suits you fits into what is left, so choose the rest yourself.` : `${sc(z.spent)} spent. You keep ${sc(z.left)} as cash.`);
    }
  };
  let was0 = null;

  /* Whether this part has anything that could be suggested, what the player has already done there, and whether something is left to do. */
  function about(part, b, R) {
    const w = work(b, R);
    return {
      slots: () => ({some: false, left: true}),
      race: () => b.race === 'Human' && !b.human.pick && {some: false, left: true},
      qual: () => w.have > w.exUsed && {some: false, left: true},
      attr: () => ({some: ATTR.some(a => w.attr[a].base > w.attr[a].min), left: w.aHave - w.aUsed >= 2}),
      magic: () => w.S.magic > 1 && (w.mHave > 0 || w.spHave > 0) && {some: w.mUsed > 0 || b.spells.length > 0, left: w.mUsed <= w.mHave && w.spUsed <= w.spHave && (w.mHave > w.mUsed || w.S.magic > 2 && w.spHave > w.spUsed)},
      skill: () => ({some: w.sUsed > 0 || b.know.length > 0 || b.langs.length > 1, left: [[w.sUsed, w.sHave], [w.kUsed, w.kHave], [w.lUsed, w.lHave]].every(([x, y]) => x <= y) && (w.sHave - w.sUsed > 1 || w.kHave - w.kUsed > 1 || w.lHave - w.lUsed > 1)}),
      res: () => ({some: b.gear.length > 0 || !!b.life, left: w.left >= 0 && (!b.life || w.left > w.keep || !b.gear.length)})
    }[part]?.() || null;
  }

  /* A suggestion for one part: {to, changes: [[what, now, after, why]], notes, fix, no}.
     `all` starts the part over. Otherwise nothing the player already chose is lowered or taken away. */
  function propose(part, b, R, {role, all = false, magic = 0}) {
    const L = LEAN[role]; if (!L || !MAKE[part]) return null;
    const to = copy(b), changes = [], notes = []; was0 = copy(b);
    const add = (what, now, after, why) => { if (String(now) !== String(after)) changes.push([what, String(now), String(after), why]); };
    add.list = (key, id, say, why) => {
      for (const x of to[key]) { const y = was0[key].find(z => id(z) === id(x)); add(id(x), y ? say(y) : 'none', say(x), why(x)); }
      for (const y of was0[key]) if (!to[key].some(x => id(x) === id(y))) add(id(y), say(y), 'none', 'Makes room for the others');
    };
    const no = MAKE[part](to, R, {L, name: role, all, magic}, add, notes) || '';
    const old = new Set(work(b, R).issues.map(ruleKey)), fix = no ? [] : work(to, R).issues.filter(x => x.kind === 'rule' && !old.has(ruleKey(x)));
    return {to, changes, notes: notes.filter(Boolean), fix, no};
  }
  /* What using a suggestion writes into the character. */
  const FIELDS = {slots: ['slots'], race: ['human'], qual: ['extra'], attr: ['attr'], magic: ['mast', 'spells'], skill: ['skills', 'branches', 'know', 'langs'], res: ['life', 'gear']};
  const use = (part, to) => c => { for (const k of FIELDS[part]) c[k] = copy(to[k]); };
  return {propose, use, about, LEAN, SPELLFIRST};
})();
if (typeof module !== 'undefined') module.exports = {chooser};
