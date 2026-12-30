// Small things that every page here uses.
const $ = i => document.getElementById(i);
// Where the site and the shared files are, seen from this page.
const ROOT = document.documentElement.dataset.root || '../', SHARED = document.documentElement.dataset.shared || 'shared/';
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const many = (n, one, more = one + 's') => `${n.toLocaleString('en-US')} ${n === 1 ? one : more}`;
const listed = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
const cap1 = s => s && s[0].toUpperCase() + s.slice(1);
const an = n => (/^[AEIOU]/i.test(n) ? 'an ' : 'a ') + n;
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const spelled = n => NUMBERS[n] || String(n);
const tenthsOf = n => n ? `${spelled(n)} tenth${n > 1 ? 's' : ''}` : 'none';
const pg = p => `<span class="pg">Rulebook p. ${esc(p)}</span>`;
const lbl = t => `<b>${t}</b>`;
const prof = n => PROFICIENCY.filter(x => x[0] <= n).at(-1)[1];
const at = (o, path) => path.split('.').reduce((x, k) => x?.[k], o);
const put = (o, path, v) => { const k = path.split('.'), l = k.pop(); k.reduce((x, y) => x[y], o)[l] = v; };

/* The chance that these dice reach the threshold. Dice explode only when they couldn't reach it otherwise (p. 42). */
const diceOf = n => n <= 0 ? [] : n <= 12 ? [n] : [12, ...diceOf(n - 12)];
function chance(sizes, goal) {
  const dice = sizes.flatMap(diceOf), again = dice.reduce((n, d) => n + d, 0) < goal; let p = [1];
  const one = (d, deep) => { const q = []; for (let i = 1; i <= d; i++) if (again && i === d && deep) one(d, deep - 1).forEach((x, j) => { q[i + j] = (q[i + j] || 0) + x / d; }); else q[i] = (q[i] || 0) + 1 / d; return Array.from(q, x => x || 0); };
  for (const d of dice) { const q = one(d, 4), r = Array(p.length + q.length).fill(0); p.forEach((x, i) => q.forEach((y, j) => { r[i + j] += x * y; })); p = r; }
  return Math.round(100 * p.slice(goal).reduce((n, x) => n + x, 0));
}
const bar = n => `<span class="bar" aria-hidden="true"><i style="width:${n}%"></i></span>`;

/* A new character: the lowest dice the rules allow, already paid for, and every slot in the middle. */
const newBuild = () => ({...blank(), slots: {race: 3, magic: 3, attr: 3, skill: 3, res: 3}, human: {pick: '', attr: 'STR'}, attr: Object.fromEntries(ATTR.map(a => [a, 4])), looks: '', person: '', story: '', family: '', secret: '', ui: {seen: [], last: 'slots', role: ''}});
/* A saved file can hold anything. Whatever should be a number becomes one, and the rest becomes plain text, so one damaged character can't stop the page. */
function tidy(x) {
  const was = newBuild(), n = {...was, ...x}, whole = (v, lo, hi, or) => v !== '' && v != null && +v >= lo && +v <= hi ? Math.round(+v) : or;
  for (const k of ['slots', 'human', 'extra', 'attr', 'ui']) n[k] = {...was[k], ...(x?.[k] && typeof x[k] === 'object' ? x[k] : {})};
  for (const k of ['name', 'age', 'height', 'weight', 'gender', 'eyes', 'hair', 'religion', 'title', 'race', 'life', 'silhouette', 'looks', 'person', 'story', 'family', 'secret', 'house', 'nation', 'notes']) n[k] = n[k] == null ? '' : String(n[k]);
  if (n.race && !RACES[n.race]) n.race = '';
  n.bp = whole(n.bp, 5, 25, 15);
  for (const k in was.slots) n.slots[k] = whole(n.slots[k], 1, 5, 3);
  for (const k in was.extra) n.extra[k] = whole(n.extra[k], 0, 99, 0);
  for (const a of ATTR) n.attr[a] = whole(n.attr[a], 0, 99, 4);
  n.mast = Object.fromEntries(SCHOOLS.map(s => [s, LEVELS[n.mast?.[s]] ? +n.mast[s] : 0]));
  n.skills = Object.fromEntries(SKILLS.flatMap(s => s[1]).filter(s => num(n.skills?.[s]) > 0).map(s => [s, whole(n.skills[s], 0, 12, 0)]));
  const rows = {assets: {r: [0, 9, 2]}, flaws: {r: [0, 9, 2]}, know: {r: [0, 12, 2]}, langs: {r: [0, 12, 8]}, contacts: {i: [1, 4, 1], l: [1, 4, 1], a: [1, 4, 1]}, spells: {f: [0, 99, 1]}, gear: {}};
  for (const [k, nums] of Object.entries(rows)) n[k] = arr(n[k]).filter(y => y && typeof y === 'object').map(y => { const z = {...y}; for (const f of ['n', 'pick', 'note', 's', 'k', 'd', 'p', 'g', 't', 'x', 'e', 'o', 'c']) if (z[f] != null && !nums[f] && !(k === 'gear' && f === 'c')) z[f] = String(z[f]); z.n ??= ''; for (const [f, r] of Object.entries(nums)) z[f] = whole(z[f], ...r); if (k === 'gear') { z.q = num(z.q); z.c = num(z.c); } return z; });
  n.spells = n.spells.filter(s => SCHOOLS.includes(s.s || CLASS[s.c])); // no school, no price
  if (!n.langs.length) n.langs = was.langs;
  n.branches = arr(n.branches).map(String);
  n.ui.seen = arr(n.ui.seen).filter(s => PARTS.some(p => p[0] === s)); if (!ROLES[n.ui.role]) n.ui.role = ''; if (!PARTS.some(p => p[0] === n.ui.last)) n.ui.last = 'slots';
  return n;
}

/* What is put on the list for a name: the book's numbers when it knows the thing, or just the name. */
function ware(n) {
  const W = WEAPONS.find(x => x[0] === n), A = ARMOR.find(x => x[0] === n), G = GOODS.find(x => x.n === n);
  return W ? {k: 'w', n: W[0], q: 1, c: W[5], d: W[1], p: W[2], g: W[3], t: W[4], m: W[6]} : A ? {k: 'a', n: A[0], q: 1, c: A[6], d: A[1], x: A[2], s: A[3], e: A[4], o: A[5], m: A[7]} : {n: G ? G.n : n, q: 1, c: G ? G.c : 0, ...(G ? {} : {own: true})};
}
const partOf = s => PARTS.find(p => p[0] === s) || PARTS[0];
const nameOf = s => { const i = PARTS.findIndex(p => p[0] === s); return `${i + 1}. ${PARTS[i][1]}`; };
/* A broken rule by its kind, whatever the numbers in it are. The GM says yes to a kind. */
const ruleKey = x => x.step + ': ' + SAY(x.text).replace(/[\d,.]+/g, '').replace(/\s+/g, ' ').trim();

/* What is different between two versions of a character: [part, what, before, after]. */
function differences(a, z, R) {
  const A = work(a, R), Z = work(z, R), out = [], add = (part, what, x, y) => { if (String(x) !== String(y)) out.push([part, what, x === '' ? 'none' : x, y === '' ? 'none' : y]); };
  const names = l => l.map(x => (x.q > 1 ? x.q + ' ' : '') + (x.n || 'no name') + (x.r ? ' ' + x.r : '')).sort().join(', ');
  for (const [k, t] of [['race', 'Race slot'], ['magic', 'Magic slot'], ['attr', 'Attributes slot'], ['skill', 'Skills slot'], ['res', 'Resources slot']]) add('slots', t, A.S[k], Z.S[k]);
  add('race', 'Race', a.race, z.race);
  add('qual', 'Assets', names(a.assets), names(z.assets)); add('qual', 'Flaws', names(a.flaws), names(z.flaws)); add('qual', 'Extra Flaw points exchanged', A.exUsed, Z.exUsed);
  for (const k of ATTR) add('attr', ATTRNAME[k], die(A.attr[k].val), die(Z.attr[k].val));
  for (const s of SCHOOLS) add('magic', s, LEVELS[A.mast[s]][0], LEVELS[Z.mast[s]][0]);
  add('magic', 'Spells', names(a.spells), names(z.spells));
  for (const s in A.skills) add('skill', s, die(A.skills[s].val), die(Z.skills[s].val));
  add('skill', 'Branches past d12', A.branches.map(x => x.n).join(', '), Z.branches.map(x => x.n).join(', '));
  const dice = l => l.filter(x => x.n || x.r > 2).map(x => `${x.n || 'no name'} ${die(+x.r)}${x.lit ? ', literate' : ''}`).join(', ');
  add('skill', 'Knowledge Skills', dice(a.know), dice(z.know)); add('skill', 'Language Skills', dice(a.langs), dice(z.langs));
  add('res', 'Lifestyle', a.life, z.life); add('res', 'Weapons, armor and equipment', names(a.gear), names(z.gear)); add('res', 'Contacts', names(a.contacts), names(z.contacts));
  for (const [k, t] of [['name', 'Name'], ['age', 'Age'], ['family', 'Family or noble house']]) add('done', t, a[k], z[k]);
  for (const [k, t] of [['looks', 'Appearance'], ['person', 'Personality'], ['story', 'Backstory']]) if (a[k] !== z[k]) out.push(['done', t, many(a[k].length, 'letter'), many(z[k].length, 'letter')]);
  return out;
}
const differenceTable = (l, before = 'Now', after = 'After', why) => `<div class="scroll"><table class="tbl"><thead><tr><th scope="col">What changes</th><th scope="col">${before}</th><th scope="col">${after}</th>${why ? '<th scope="col">Why</th>' : ''}</tr></thead><tbody>${l.map(([, t, x, y], i) => `<tr><th scope="row">${esc(t)}</th><td>${esc(x)}</td><td><b>${esc(y)}</b></td>${why ? `<td>${esc(why[i] || '')}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;

/* What to tell somebody who asks "is it finished": broken rules, what may stay, and what is worth knowing. */
function judge(b, R, allowed = []) {
  const w = work(b, R), rules = w.issues.filter(x => x.kind === 'rule'), stop = rules.filter(x => !allowed.includes(ruleKey(x)));
  if (b.race === 'Human' && !b.human.pick) stop.push({kind: 'rule', step: 'race', text: 'The Human bonus isn’t chosen yet.', page: 20});
  if (!b.name.trim()) stop.push({kind: 'rule', step: 'done', text: 'Your character has no name yet.', page: 27});
  const may = w.issues.filter(x => x.kind !== 'rule' && x.step !== 'done');
  const contacts = b.contacts.length || w.credit === 0; if (!contacts) may.push({step: 'res', text: b.ui.leave ? 'Your free contact is left to your GM.' : `Your free contact${w.credit > 100 ? 's aren’t' : ' isn’t'} chosen yet.`});
  if (!b.langs[0]?.n) may.push({step: 'skill', text: 'Your native language has no name yet.'});
  if (b.know.some(k => !k.n.trim())) may.push({step: 'skill', text: 'A Knowledge Skill has no subject yet.'});
  const mine = s => w.skills[s]?.val > 0, tell = [], need = new Map();
  for (const g of b.gear) { const s = skillOf(g); if (s && !mine(s)) need.set(s, [...need.get(s) || [], g.n]); }
  for (const [s, l] of need) tell.push([`You own ${listed(l.map(an))} but have no ${s} skill.`, 'Without it you roll your attribute alone.', 'skill']);
  for (const s of SCHOOLS) if (!mine(s) && b.spells.some(x => (x.s || CLASS[x.c]) === s)) tell.push([`You know spells of ${s} but don’t have its skill.`, 'Casting them would be an unskilled check.', 'skill']);
  const mail = b.gear.some(g => g.k === 'a' && g.d && !/P/.test(g.d));
  tell.push([`You have ${w.health} Health${mail ? '' : ' and no armor'}.`, 'There are no levels to raise it later, only better dice.', 'attr']);
  const own = b.gear.filter(g => g.own); if (own.length) tell.push([`${listed(own.map(g => g.n))} ${own.length > 1 ? 'aren’t' : 'isn’t'} in the book’s lists.`, 'Your GM decides what that costs and does.', 'res']);
  return {w, rules, stop, may, tell};
}
const WEAPONSKILL = Object.fromEntries(ARMS.flatMap(([k, , , l]) => Object.keys(l).map(n => [n, k === 'Grenades' ? 'Thrown Weapons' : k])));
/* The skill a thing is used with, if it needs one. */
const skillOf = g => WEAPONSKILL[g.n] || (GOODS.some(x => x.n === g.n && /^(Riding animals|Vehicles|Flying)$/.test(x.g)) ? GROUPWORDS[GOODS.find(x => x.n === g.n).g].match(/\[([^\]]+)\]/)?.[1] : '') || '';
