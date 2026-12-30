{
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const LIBS = ['lib/pdf-lib.min.js', 'lib/fontkit.umd.min.js'];
const ALLFACES = Object.values(FACES).flat().map(n => 'bache-' + n);
const STEPS = [['slots', 'Slots', 17], ['race', 'Race', 18], ['qual', 'Qualities', 21], ['attr', 'Attributes', 22], ['magic', 'Magic', 23], ['skill', 'Skills', 25], ['res', 'Resources', 26], ['done', 'Finishing touches', 27]];
let cast = new Map(), houses = [], id = null, b = null, w = null, step = 'slots', dirty = false, loaded = false, q = '', spq = '', opened = new Set(), timer = 0, busy = Promise.resolve();

/* ---- saving ---- */
const state = t => $('state').textContent = t;
function change() { dirty = true; w = work(b); state('Saving…'); clearTimeout(timer); timer = setTimeout(flush, 1200); }
function flush() {
  if (!dirty || !id) return busy;
  clearTimeout(timer); dirty = false;
  b.saved = Date.now(); const at = id, doc = JSON.parse(JSON.stringify(b));
  cast.set(at, doc);
  return busy = busy.then(() => store.set(at, doc)).then(() => { if (!dirty) state('Saved'); bar(''); }, e => { if (at === id) dirty = true; else unsaved.set(at, doc); state('Not saved'); trouble(e, 'This NPC is not saved. Check your connection. The page will try again.'); clearTimeout(timer); timer = setTimeout(flush, 5000); });
}
// An NPC that was closed before it could be saved is tried again too.
const unsaved = new Map();
setInterval(() => { for (const [i, doc] of unsaved) { unsaved.delete(i); if (cast.get(i) === doc) busy = busy.then(() => store.set(i, doc)).then(() => { if (!unsaved.size && !dirty) { bar(''); if (!b) state(''); } }, () => unsaved.set(i, doc)); } }, 6000);
const trouble = (e, t) => { bar(e?.signin ? 'Your sign-in as GM has run out. Sign in again in another tab, and this page will go on by itself.' : t); if (e?.signin) $('bar').insertAdjacentHTML('beforeend', ' <a href="../" target="_blank">Sign in</a>'); size(); };
const bar = t => { $('bar').hidden = !t; $('bar').textContent = t; size(); };
let tt = 0;
function toast(t, label, fn) {
  $('toast').innerHTML = `<span>${esc(t)}</span>` + (label ? `<button>${esc(label)}</button>` : ''); $('toast').hidden = false;
  if (label) $('toast').querySelector('button').onclick = () => { $('toast').hidden = true; fn(); };
  clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 7000);
}
const size = () => document.body.style.setProperty('--h', ($('main').getBoundingClientRect().top + scrollY) + 'px');
addEventListener('resize', size);

/* ---- houses ---- */
const houseOf = x => houses.find(h => h.id === x);
const houseName = h => h ? (/^house\b/i.test(h.name) ? h.name : 'House ' + h.name) : '';
const homeText = x => { const h = houseOf(x.house); return h ? [houseName(h), h.king].filter(Boolean).join(', ') : x.house ? houseName({name: x.house}) : x.nation || ''; };

/* ---- the list ---- */
// A saved file can hold anything. Whatever should be a number becomes one, and the rest becomes plain text, so one damaged NPC can't stop the page.
function tidy(n) {
  const whole = (v, lo, hi, or) => v !== '' && v != null && +v >= lo && +v <= hi ? Math.round(+v) : or, words = (o, keys) => { for (const k of keys) if (o[k] != null) o[k] = String(o[k]); };
  words(n, ['name', 'house', 'nation', 'title', 'age', 'height', 'weight', 'gender', 'eyes', 'hair', 'religion', 'notes', 'race', 'life', 'silhouette']);
  n.bp = whole(n.bp, 5, 25, 15); n.saved = num(n.saved); if (n.race && !RACES[n.race]) n.race = '';
  for (const k of Object.keys(blank().slots)) n.slots[k] = whole(n.slots[k], 1, 5, 3);
  for (const k of Object.keys(blank().extra)) n.extra[k] = whole(n.extra[k], 0, 99, 0);
  for (const a of ATTR) n.attr[a] = whole(n.attr[a], 0, 99, 6);
  n.mast = Object.fromEntries(SCHOOLS.map(s => [s, LEVELS[n.mast[s]] ? +n.mast[s] : 0])); n.skills = Object.fromEntries(SKILLS.flatMap(s => s[1]).filter(s => num(n.skills[s]) > 0).map(s => [s, whole(n.skills[s], 0, 12, 0)]));
  for (const [k, nums] of Object.entries({assets: {r: [0, 9, 2]}, flaws: {r: [0, 9, 2]}, know: {r: [0, 12, 2]}, langs: {r: [0, 12, 8]}, contacts: {i: [1, 4, 1], l: [1, 4, 1], a: [1, 4, 1]}, spells: {f: [0, 99, 1]}, gear: {}})) n[k] = n[k].filter(x => x && typeof x === 'object').map(x => { const y = {...x}; words(y, ['n', 'pick', 'note', 's', 'k', 'd', 'p', 'g', 't', 'x', 'e', 'o'].filter(z => !nums[z])); if (k !== 'spells' && k !== 'gear') y.n ??= ''; for (const [z, r] of Object.entries(nums)) y[z] = whole(y[z], ...r); if (k === 'gear') { y.n ??= ''; y.q = num(y.q); y.c = num(y.c); } return y; });
  n.spells = n.spells.filter(x => SCHOOLS.includes(x.s || CLASS[x.c])); // no school, no price
  n.branches = n.branches.map(String); return n;
}
const fill = x => { const n = {...blank(), ...x}; n.slots = {...blank().slots, ...x.slots}; n.human = {...blank().human, ...x.human}; n.extra = {...blank().extra, ...x.extra}; n.attr = {...blank().attr, ...x.attr}; for (const k of ['assets', 'flaws', 'spells', 'branches', 'know', 'langs', 'gear', 'contacts']) n[k] = arr(n[k]); if (!n.langs.length) n.langs = blank().langs; for (const k of ['mast', 'skills']) n[k] = n[k] || {}; return tidy(n); };
function paintCast() {
  if (b) return;
  const list = [...cast].map(([i, x]) => [i, fill(x)]).filter(([, x]) => (x.name + ' ' + homeText(x) + ' ' + x.race + ' ' + x.title).toLowerCase().includes(q.toLowerCase())).sort((a, c) => (c[1].saved || 0) - (a[1].saved || 0));
  $('cast').innerHTML = `<div class="top"><h2>Your NPCs</h2>${cast.size > 5 ? `<input id="q" type="search" placeholder="Find an NPC" aria-label="Find an NPC" value="${esc(q)}">` : ''}<button id="add"${loaded ? '' : ' disabled'}>Add from PDFs</button><button id="new" class="fill"${loaded ? '' : ' disabled'}>New NPC</button></div>` +
    (list.length ? '<div>' + list.map(([i, x]) => { const k = work(x), n = k.issues.filter(e => e.kind === 'rule').length; return `<div class="npc" data-id="${esc(i)}"><button data-do="open"><b>${esc(x.name || 'No name yet')}</b><small>${[x.title, x.race, homeText(x)].filter(Boolean).map(esc).join(', ') || 'Just started'}${n ? `. <span class="bad">${n} to fix</span>` : ''}</small></button><button data-do="copy">Duplicate</button><button data-do="del">Delete</button></div>`; }).join('') + '</div>'
      : `<p class="soft">${!loaded ? 'Loading your NPCs…' : cast.size ? 'No NPC matches that.' : 'Nobody here yet. Start one, and follow the steps in the order of chapter 2 of the rulebook. Your work saves as you go.'}</p>`);
}
$('cast').oninput = e => { if (e.target.id === 'q') { q = e.target.value; const p = e.target.selectionStart; paintCast(); $('q')?.focus(); $('q')?.setSelectionRange(p, p); } };
const newId = () => crypto.randomUUID();
$('cast').onclick = e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.id === 'new') return open(newId(), blank(), 'slots', true);
  if (t.id === 'add') return fromPdfs();
  const i = t.closest('.npc')?.dataset.id, x = cast.get(i); if (!x) return;
  if (t.dataset.do === 'open') open(i, fill(x), 'slots');
  if (t.dataset.do === 'copy') open(newId(), {...fill(JSON.parse(JSON.stringify(x))), name: x.name ? x.name + ' copy' : ''}, 'done', true);
  if (t.dataset.do === 'del') {
    const put = () => { cast.set(i, x); paintCast(); store.set(i, x).catch(() => bar('That NPC could not be put back. Check your connection.')); };
    cast.delete(i); paintCast();
    busy = busy.then(() => store.remove(i)).catch(() => { cast.set(i, x); paintCast(); toast('That could not be deleted. Check your connection.'); });
    toast(`${x.name || 'NPC'} deleted`, 'Undo', () => { busy = busy.then(put); });
  }
};
/* An NPC saved as a PDF, here or by the earlier version of this page, can come back in. Nothing already here is replaced. */
function fromPdfs() {
  const f = Object.assign(document.createElement('input'), {type: 'file', accept: '.pdf,application/pdf', multiple: true});
  f.onchange = async () => {
    let n = 0; const bad = [], twin = [];
    try { await ready(); } catch { return toast('The PDF reader did not load. Check your connection and try again.'); }
    for (const x of f.files) try {
      const doc = await PDFLib.PDFDocument.load(await x.arrayBuffer(), {updateMetadata: false}), info = doc.context.lookup(doc.context.trailerInfo.Info);
      const {home = '', build} = JSON.parse(info.lookup(PDFLib.PDFName.of('AetherNPC')).decodeText()), plain = t => t.trim().replace(/^house\s+/i, '').toLowerCase();
      if (typeof build.name !== 'string' || typeof build.attr !== 'object') throw Error('shape');
      const h = houses.find(h => plain(h.name) === plain(home.split(',')[0])), y = fill({...build, house: h ? h.id : '', nation: h ? '' : home, saved: Date.now()});
      const same = c => JSON.stringify({...fill(c), saved: 0, house: '', nation: ''}) === JSON.stringify({...y, saved: 0, house: '', nation: ''});
      if ([...cast.values()].some(same)) { twin.push(build.name || x.name); continue; }
      const i = newId(); work(y); await store.set(i, y); cast.set(i, y); n++;
    } catch (e) { console.warn(e); bad.push(x.name); }
    paintCast();
    toast([n && `${n} ${n === 1 ? 'NPC' : 'NPCs'} added.`, twin.length && `Already here: ${twin.join(', ')}.`, bad.length && `Not added: ${bad.join(', ')}.`].filter(Boolean).join(' ') || 'Nothing was chosen.');
  };
  f.click();
}
function open(i, x, s, fresh) {
  id = i; b = x; w = work(b); step = s; spq = ''; opened = new Set(); document.body.classList.add('open');
  $('cast').hidden = true; for (const k of ['steps', 'step', 'sum', 'name']) $(k).hidden = false; $('pdf').hidden = false;
  $('name').value = b.name; paint(true); size(); scrollTo(0, 0); if (fresh) { change(); $('name').focus(); } else state('Saved');
}
$('home').onclick = () => { if (!b) return; flush(); b = null; id = null; document.body.classList.remove('open'); $('cast').hidden = false; for (const k of ['steps', 'step', 'sum', 'name', 'pdf']) $(k).hidden = true; state(''); paintCast(); };

/* ---- building blocks ---- */
const opt = (v, cur, t) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(t ?? v)}</option>`;
const inp = (path, label, ph = '', more = '') => `<input id="f-${path}" data-k="${path}" value="${esc(at(path))}" placeholder="${esc(ph)}" aria-label="${esc(label)}" autocomplete="off" ${more}>`;
const at = path => path.split('.').reduce((o, k) => o?.[k], b);
const put = (path, v) => { const k = path.split('.'), l = k.pop(); k.reduce((o, x) => o[x], b)[l] = v; };
const stepper = (key, label, shown, down, up) => `<div class="num"><button id="d-${key}" data-dn="${key}" aria-label="Lower ${esc(label)}"${down ? '' : ' disabled'}>−</button><output>${esc(shown)}</output><button id="u-${key}" data-up="${key}" aria-label="Raise ${esc(label)}"${up ? '' : ' disabled'}>+</button></div>`;
const steps_ = n => n ? `${n > 0 ? '+' : '−'}${Math.abs(n)} ${Math.abs(n) === 1 ? 'step' : 'steps'}` : '';
const left = (what, used, have) => { const n = Math.round((have - used) * 10) / 10; return `<span class="left${n < 0 ? ' bad' : ''}">${n < 0 ? `${-n} too many ${esc(what)}` : `${n} of ${+have} ${esc(what)} left`}</span>`; };
const pg = p => `<span class="pg">p. ${esc(p)}</span>`;

const VIEW = {
  slots() {
    const S = w.S, rows = [['attr', 'Attributes', n => POOL.attr[n]], ['skill', 'Skills', n => POOL.skill[n]], ['res', 'Resources', n => POOL.res[n].toLocaleString('en-US') + ' sc'], ['magic', 'Magic', n => MAGIC[n]]];
    const bp = b.bp, tell = bp < 11 ? 'Below anything the book builds for a named NPC.' : bp <= 13 ? 'Weaker than a player character. Lieutenants use 11 to 13.' : bp === 14 ? 'Slightly under a player character.' : bp <= 17 ? 'A match for one player character. Leaders use 15 to 17.' : bp <= 20 ? 'Stronger than any one player character. Supervillains start at 18.' : 'Can take on the whole group.';
    return `<section><h3>Build points</h3><div class="pick">${[[12, 'Less capable'], [15, "A player's equal"], [18, 'More powerful'], [21, 'Takes on the group']].map(([n, t]) => `<button data-bp="${n}" id="bp${n}" aria-pressed="${bp === n}">${n}, ${t}</button>`).join('')}</div>
      <div style="display:grid;grid-template-columns:150px minmax(0,1fr);gap:14px;align-items:center">${stepper('bp', 'build points', bp, bp > 5, bp < 25)}<p>${tell} ${pg('192, 196')}</p></div></section>
      <section><div class="lead" style="margin:0"><h3>Slots</h3>${left('build points', w.bpUsed, b.bp)}</div>
      <table class="grid"><thead><tr><th>Cost</th>${[5, 4, 3, 2, 1].map(n => `<th scope="col">${n}</th>`).join('')}</tr></thead><tbody>
      ${rows.map(([k, t, f]) => `<tr><th scope="row">${t}</th>${[5, 4, 3, 2, 1].map(n => `<td><button id="s-${k}-${n}" data-slot="${k}.${n}" aria-pressed="${S[k] === n}">${f(n)}</button></td>`).join('')}</tr>`).join('')}
      <tr class="wide"><th scope="row">Race</th>${[5, 4, 3, 2, 1].map(n => `<td>${Object.keys(RACES).filter(r => RACES[r].slot === n).map(r => `<button id="r-${r}" data-race="${r}" aria-pressed="${b.race === r}">${r}</button>`).join('')}</td>`).join('')}</tr></tbody></table><div class="slim"><h3>Race and its cost</h3><div class="pick">${Object.keys(RACES).map(r => `<button id="rs-${r}" data-race="${r}" aria-pressed="${b.race === r}">${r}, ${RACES[r].slot}</button>`).join('')}</div></div></section>
      <p class="soft">A henchman or minion doesn't need a build. The book gives henchmen d10 + d8 and 14 health, and minions d6 + d6 and 8 to 12 health. ${pg(196)}</p>`;
  },
  race() {
    const line = o => Object.entries(o).map(([k, n]) => `${ATTRNAME[k] || k} ${n > 0 ? '+' : '−'}${Math.abs(n)}`).join(', ');
    return `<section>${Object.entries(RACES).sort().map(([r, d]) => `<div class="row rc"><div class="pick"><button id="r-${r}" style="width:100%" data-race="${r}" aria-pressed="${b.race === r}">${r}</button></div><div>${esc(line(d.a)) || 'No attribute changes'}${Object.keys(d.s).length ? '. ' + esc(line(d.s)) : ''}. Speed ${d.v} + half Quickness. ${esc(d.x)}</div><span class="pg">slot ${d.slot}, p. ${d.p}</span></div>`).join('')}</section>` +
      (b.race === 'Human' ? `<section><h3>Human bonus</h3><div class="pick">${[['attr', '+1 step to an attribute'], ['skill', '4 skill points'], ['asset', 'A free rating 2 asset']].map(([k, t]) => `<button id="h-${k}" data-human="${k}" aria-pressed="${b.human.pick === k}">${t}</button>`).join('')}</div>${b.human.pick === 'attr' ? `<label style="max-width:260px">Attribute<select id="f-human.attr" data-k="human.attr" data-re>${ATTR.map(a => opt(a, b.human.attr, ATTRNAME[a])).join('')}</select></label>` : ''}</section>` : '');
  },
  qual() {
    const list = (k, from, t) => `<section><div class="lead" style="margin:0"><h3>${t}</h3><span>${b[k].length} of 5, ${k === 'assets' ? w.aSum : w.fSum} points</span></div><div>${b[k].map((x, i) => {
      const d = from.find(z => z[0] === x.n) || ['', [2, 4, 6, 8], '', ''];
      return `<div class="row ql"><div>${esc(x.n)} ${d[2] ? pg(d[2]) : ''}<small>${esc(d[3])}</small></div><select id="f-${k}.${i}.r" data-k="${k}.${i}.r" data-n data-re aria-label="Rating of ${esc(x.n)}">${d[1].map(r => opt(r, x.r)).join('')}</select>${d[4] ? `<select id="f-${k}.${i}.pick" data-k="${k}.${i}.pick" data-re aria-label="Which one, for ${esc(x.n)}">${opt('', x.pick || '', 'Choose')}${d[4].map(o => opt(o, x.pick, ATTRNAME[o])).join('')}</select>` : inp(`${k}.${i}.note`, (d[5] || 'Note') + ', for ' + x.n, d[5] || 'Note')}<button class="x" data-rm="${k}.${i}" aria-label="Remove ${esc(x.n)}">×</button></div>`;
    }).join('')}</div><select id="add-${k}" data-addq="${k}" aria-label="Add ${k === 'assets' ? 'an asset' : 'a flaw'}">${opt('', '', k === 'assets' ? 'Add an asset' : 'Add a flaw')}${from.map(d => opt(d[0], '', `${d[0]} (${d[1].join(', ')})`)).join('')}</select></section>`;
    const ex = [['attr', 'Attribute points', 1, 1], ['active', 'Skill points', 1, 2], ['know', 'Knowledge points', 1, 2], ['lang', 'Language points', 1, 2], ['spell', 'Spell points', 1, 1], ['mast', 'School points', 2, 1]];
    return list('assets', ASSETS, 'Assets') + list('flaws', FLAWS, 'Flaws') +
      `<section><h3>${w.net < 0 ? `Assets cost ${-w.net} attribute points` : w.net > 0 ? `${w.net} spare ${w.net === 1 ? 'point' : 'points'} from flaws` : 'Assets and flaws balance'}</h3>
      ${w.have ? `<div>${ex.filter(([k]) => k !== 'spell' && k !== 'mast' || w.S.magic >= (k === 'spell' ? 3 : 2)).map(([k, t, cost, gain]) => `<div class="row sk"><span>${t} <span class="soft">${cost === 2 ? '1 for 2 flaw points' : gain + ' for 1 flaw point'}</span></span>${stepper('extra.' + k, t, b.extra[k], b.extra[k] > 0, w.exUsed + cost <= w.have)}<big>+${+b.extra[k] * gain}</big></div>`).join('')}</div><p>${left('flaw points', w.exUsed, w.have)}</p>` : '<p class="soft">If flaws outweigh assets, the difference can be spent here on attributes, skills or magic, up to 6.</p>'}</section>`;
  },
  attr() {
    return `<div>${ATTR.map(a => { const x = w.attr[a]; return `<div class="row at"><span style="font-size:20px">${ATTRNAME[a]}</span>${stepper('attr.' + a, ATTRNAME[a], die(x.base), x.base > x.min, x.base < x.max)}<span class="soft">${steps_(x.mod)}</span><big>${die(x.val)}</big></div>`; }).join('')}</div>
    <p class="soft">Each die costs its own size: d8 costs 8 points. Buy between d4 and d12, then race is added, and the result can't fall below d4. ${pg(22)}</p>`;
  },
  magic() {
    const m = w.S.magic;
    if (m <= 1) return `<p>This NPC is a Null. No spells, no schools, and magic items don't work for them. ${pg(24)}</p>`;
    if (m === 2 && !w.mHave && !w.mUsed && !b.spells.length) return `<p>This NPC is Mundane, with no spells or schools. Passive magic items still work, such as a flaming sword. Two spare flaw points would buy a school point on the Qualities step. ${pg(24)}</p>`;
    const by = {}; for (const [n, c, f] of SPELLS) ((by[CLASS[c]] ||= {})[c] ||= []).push([n, f]);
    const has = (s, n) => b.spells.some(x => x.n === n && CLASS[x.c] === s), own = b.spells.map((x, i) => [x, i]).filter(([x]) => x.s);
    return `<section><div class="lead" style="margin:0"><h3>Schools</h3>${left('school points', w.mUsed, w.mHave)}</div><div>${SCHOOLS.map(s => `<div class="row" style="grid-template-columns:minmax(112px,1fr) minmax(0,300px)"><span style="font-size:20px">${s}</span><select id="f-mast.${s}" data-k="mast.${s}" data-n data-re aria-label="Mastery of ${s}"${m < 5 && s === 'Conjuration' && !w.mast[s] ? ' disabled' : ''}>${[[0, 'Forbidden'], [1, 'Adept, 1 point'], [2, 'Practitioner, 2 points'], [4, 'Master, 4 points']].map(([v, t]) => opt(v, w.mast[s], t)).join('')}</select></div>`).join('')}</div>
      <p class="soft">Adept: force 3, skill d6. Practitioner: force 6, skill d12, first 2 skill points free. Master: no limits, first 4 skill points free. ${pg(25)}</p></section>
      <section><div class="lead" style="margin:0"><h3>Spells</h3>${left('spell points', w.spUsed, w.spHave)}</div>
      ${b.spells.length ? `<p>${b.spells.map(x => `${esc(x.n)} (${esc(x.f)})`).join(', ')}</p>` : ''}
      <input id="spq" type="search" placeholder="Find a spell" aria-label="Find a spell" value="${esc(spq)}">
      <div>${SCHOOLS.filter(s => w.mast[s] || b.spells.some(x => CLASS[x.c] === s)).map(s => {
        const cap = LEVELS[w.mast[s]][2], n = b.spells.filter(x => (x.s || CLASS[x.c]) === s).length, hit = l => l.filter(([t]) => t.toLowerCase().includes(spq.toLowerCase()));
        const inner = Object.entries(by[s]).map(([c, l]) => { const r = hit(l); return r.length ? `<h3 style="font-size:18px;font-style:italic;margin:12px 0 2px">${c}</h3><div class="sp">${r.map(([t, f]) => { const on = has(s, t), p = w.price({n: t, c, f}), no = !on && f > cap; return `<label class="chk${no ? ' off' : ''}"><input type="checkbox" id="sp-${esc(c + t)}" data-spell="${esc(c + '|' + t + '|' + f)}"${on ? ' checked' : ''}${no ? ' disabled' : ''}>${esc(t)}<i>${+p}</i></label>`; }).join('')}</div>` : ''; }).join('');
        return `<details data-d="${s}"${opened.has(s) || spq ? ' open' : ''}><summary><span>${s}</span><span class="soft" style="font-size:16px">${n} known</span></summary>${inner || '<p class="soft">No spell here matches.</p>'}<p style="height:14px"></p></details>`;
      }).join('') || '<p class="soft">Give at least one school a mastery level to see its spells.</p>'}</div>
      ${own.map(([x, i]) => `<div class="row" style="grid-template-columns:minmax(0,1fr) auto 44px"><span>${esc(x.n)}</span><span class="soft">${esc(x.s)}, force ${esc(x.f)}</span><button class="x" data-rm="spells.${i}" aria-label="Remove ${esc(x.n)}">×</button></div>`).join('')}
      <form id="ownsp" class="cols"><input id="os-n" placeholder="Your own spell" aria-label="Your own spell"><select id="os-s" aria-label="School">${SCHOOLS.map(s => opt(s, '')).join('')}</select><select id="os-f" aria-label="Force">${[1, 2, 3, 4, 5, 6].map(n => opt(n, 1, 'Force ' + n)).join('')}</select><button>Add spell</button></form>
      <p class="soft">What each spell does starts on p. 106. The number beside a spell is what it costs this NPC.</p></section>`;
  },
  skill() {
    const lim = `<p class="soft">Start with one d12 and two d10s, or four d10s. Everything else is d8 or lower. Race is added after that. ${pg(26)}</p>`;
    return `<section><div class="lead" style="margin:0"><h3>Active skills</h3>${left('skill points', w.sUsed, w.sHave)}</div>${lim}${SKILLS.map(([g, l]) => `<h3 style="font-size:19px;font-style:italic;margin-top:12px">${g}</h3><div>${l.map(s => { const x = w.skills[s], L = SCHOOLS.includes(s) ? LEVELS[w.mast[s]][1] : 12; return `<div class="row sk"><span>${s}${x.mod ? ` <span class="soft">${steps_(x.mod)}</span>` : ''}${x.off ? ` <span class="soft">first ${x.off} free</span>` : ''}</span>${stepper('skills.' + s, s, x.base ? die(x.base) : 'none', x.base > 0, x.base < Math.min(12, L))}<big>${x.val ? die(x.val) : ''}</big></div>`; }).join('')}</div>`).join('')}</section>
    ${w.apt ? `<section><h3>Aptitude</h3>${w.top ? `<p>Branches of ${esc(w.top)} at d12+d${w.aptUp}, ${w.aptUp} skill points each.</p><div class="sp">${[...new Set([...BRANCHES[w.top].split(','), ...b.branches])].map(n => `<label class="chk"><input type="checkbox" id="br-${esc(n)}" data-branch="${esc(n)}"${b.branches.includes(n) ? ' checked' : ''}>${esc(n)}</label>`).join('')}</div>` : '<p class="soft">Raise one skill to d12, then choose its branches here.</p>'}</section>` : ''}
    <section><div class="lead" style="margin:0"><h3>Knowledge</h3>${left('knowledge points', w.kUsed, w.kHave)}</div><div>${b.know.map((k, i) => `<div class="row kn">${inp(`know.${i}.n`, 'Subject', 'Subject')}${stepper(`know.${i}.r`, k.n || 'this subject', die(+k.r), k.r > 2, k.r < 12)}<button class="x" data-rm="know.${i}" aria-label="Remove ${esc(k.n || 'subject')}">×</button></div>`).join('')}</div><button id="addk" data-add="know" style="justify-self:start">Add a subject</button></section>
    <section><div class="lead" style="margin:0"><h3>Languages</h3>${left('language points', w.lUsed, w.lHave)}</div><div>${b.langs.map((l, i) => { const free = w.edu === 4 || w.edu === 2 && !i; return `<div class="row la">${inp(`langs.${i}.n`, 'Language', i ? 'Language' : 'Native language')}${stepper(`langs.${i}.r`, l.n || 'this language', die(+l.r), l.r > (i ? 2 : 8), l.r < 12)}<label class="chk"><input type="checkbox" id="f-langs.${i}.lit" data-k="langs.${i}.lit" data-re${l.lit || free ? ' checked' : ''}${free ? ' disabled' : ''}>Reads and writes</label>${i ? `<button class="x" data-rm="langs.${i}" aria-label="Remove ${esc(l.n || 'language')}">×</button>` : '<span></span>'}</div>`; }).join('')}</div><button id="addl" data-add="langs" style="justify-self:start">Add a language</button><p class="soft">The native language starts free at d8. Reading and writing costs 2 points a language. ${pg(26)}</p></section>`;
  },
  res() {
    const kind = g => g.k === 'w' ? [['d', 'Damage'], ['p', 'AP'], ['g', 'Range'], ['t', 'Special']] : g.k === 'a' ? [['d', 'Roll'], ['x', 'Dex'], ['s', 'Skill'], ['e', 'Drain'], ['o', 'Conceal']] : [];
    return `<section><h3>Lifestyle</h3><div class="pick">${Object.entries(LIFE).map(([l, c]) => `<button id="l-${l}" data-life="${l}" aria-pressed="${b.life === l}">${l}, ${c.toLocaleString('en-US')} sc</button>`).join('')}</div><p class="soft">The book suggests 5% to 10% of starting money. ${pg(141)}</p></section>
    <section><div class="lead" style="margin:0"><h3>Gear</h3><span class="left${w.left < 0 ? ' bad' : ''}">${w.left < 0 ? sc(-w.left) + ' over' : sc(w.left) + ' left of ' + sc(w.cash)}</span></div>
    <p class="soft">Spend at least 90%. No single item over ${sc(w.third)}. Pick from the book's lists or type anything, then set the price. ${pg(27)}</p>
    <form id="addg" class="add"><input id="gq" list="goods" placeholder="Weapon, armor or item" aria-label="Weapon, armor or item" autocomplete="off"><button>Add</button></form><datalist id="goods">${goods}</datalist>
    <div>${b.gear.map((g, i) => `<div class="row ge">${inp(`gear.${i}.n`, 'Item', 'Item')}${inp(`gear.${i}.q`, 'Number of ' + g.n, '1', 'data-n inputmode="numeric"')}${inp(`gear.${i}.c`, 'Price each of ' + g.n, 'Price', 'data-n inputmode="decimal"')}<button class="x" data-rm="gear.${i}" aria-label="Remove ${esc(g.n)}">×</button>${g.k ? `<div class="more">${kind(g).map(([k, t]) => `<label>${t}${inp(`gear.${i}.${k}`, t + ' of ' + g.n)}</label>`).join('')}</div>` : ''}</div>`).join('')}</div>
    <p class="soft">The three boxes are name, number and price each in schillings. For a modified weapon or magitech cloth, change the price and stats by hand. ${pg('163 to 175')}</p></section>
    <section><div class="lead" style="margin:0"><h3>Contacts</h3><span>${w.credit ? sc(w.credit) + ' free' : 'None free'}</span></div><div>${b.contacts.map((c, i) => `<div class="row co">${inp(`contacts.${i}.n`, 'Contact', 'Name or role')}${[['i', 'Influence'], ['l', 'Loyalty'], ['a', 'Ability']].map(([k, t]) => `<label>${t}<select id="f-contacts.${i}.${k}" data-k="contacts.${i}.${k}" data-n data-re>${[1, 2, 3, 4].map(n => opt(n, c[k])).join('')}</select></label>`).join('')}<span class="soft">${sc(w.cPrice(c))}</span><button class="x" data-rm="contacts.${i}" aria-label="Remove contact ${esc(c.n)}">×</button></div>`).join('')}</div><button id="addc" data-add="contacts" style="justify-self:start">Add a contact</button><p class="soft">These are people this NPC knows. ${pg(194)}</p></section>`;
  },
  done() {
    const by = {}; for (const h of houses) (by[h.king || 'No kingdom'] ||= []).push(h);
    return `<section><h3>House and title</h3><div class="cols" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr))"><label>House<select id="f-house" data-k="house" data-re>${opt('', b.house, 'No house')}${b.house && !houseOf(b.house) ? opt(b.house, b.house, `${b.house}, not on the site now`) : ''}${Object.entries(by).map(([k, l]) => `<optgroup label="${esc(k)}">${l.map(h => opt(h.id, b.house, houseName(h))).join('')}</optgroup>`).join('')}</select></label>${b.house ? `<label>Kingdom<input value="${esc(houseOf(b.house)?.king || '')}" readonly tabindex="-1"></label>` : `<label>Nationality${inp('nation', 'Nationality')}</label>`}<label>Title or role${inp('title', 'Title or role')}</label></div>
    <p class="soft">These are the houses on your site. To add or rename one, use <b>Houses</b> on the Family Trees page.</p></section>
    <section><h3>Looks and beliefs</h3><div class="cols">${[['age', 'Age'], ['gender', 'Gender'], ['height', 'Height'], ['weight', 'Weight'], ['eyes', 'Eyes'], ['hair', 'Hair'], ['religion', 'Religion']].map(([k, t]) => `<label>${t}${inp(k, t)}</label>`).join('')}</div></section>
    <section><h3>Silhouette</h3><details data-d="face"${opened.has('face') ? ' open' : ''}><summary><span style="display:flex;gap:14px;align-items:center;font-size:17px">${b.silhouette ? `<img src="../silhouettes/${esc(b.silhouette)}.webp" alt="" style="height:84px${b.silhouetteFlipped ? ';transform:scaleX(-1)' : ''}">Change the silhouette` : 'Choose a silhouette'}</span></summary>
      <div class="pick" style="margin:10px 0"><button data-face="" aria-pressed="${!b.silhouette}">None</button><button data-turn aria-pressed="${!!b.silhouetteFlipped}">Face the other way</button></div>
      ${opened.has('face') ? Object.entries(FACES).map(([k, l]) => `<h3 style="font-size:18px;font-style:italic;margin:12px 0 6px">${{woman: 'Women', man: 'Men', child: 'Children'}[k]}</h3><div class="faces">${l.map((n, i) => `<button id="face-${n}" data-face="bache-${n}" aria-pressed="${b.silhouette === 'bache-' + n}" aria-label="${{woman: 'Woman', man: 'Man', child: 'Child'}[k]} ${i + 1}"><img src="../silhouettes/bache-${n}.webp" alt="" loading="lazy"${b.silhouetteFlipped ? ' style="transform:scaleX(-1)"' : ''}></button>`).join('')}</div>`).join('') : ''}</details></section>
    <section><label><span class="h" style="font-size:22px">Notes</span><textarea id="f-notes" data-k="notes" rows="10">${esc(b.notes)}</textarea></label><p class="soft">Notes are printed on the PDF.</p></section>
    <section><h3>Finished?</h3><p>Add this NPC to a family tree to put them on your site. They start hidden from every player, and their stats and notes go into your GM notes.</p><button id="tree" class="fill" style="justify-self:start">Add to a family tree</button>
      <p>The PDF is fillable, so you can still change it later. <b>Add from PDFs</b> in your NPC tracker files it there.</p><button id="pdf2" style="justify-self:start">Save PDF sheet</button></section>`;
  }
};
const goods = [...WEAPONS.map(x => [x[0], x[5]]), ...ARMOR.map(x => [x[0], x[6]]), ...GEAR].map(([n, c]) => `<option value="${esc(n)}">${sc(c)}</option>`).join('');

/* ---- painting ---- */
function paint(top) {
  const keep = document.activeElement?.id, el = $('step'), y = el.scrollTop, y2 = scrollY, i = STEPS.findIndex(s => s[0] === step), S = STEPS[i];
  el.innerHTML = `<div class="lead"><h2>${S[1]}</h2><span>${step === 'attr' ? left('points', w.aUsed, w.aHave) + ' ' : ''}${pg(S[2])}</span></div><div id="body">${VIEW[step]()}</div><div class="next">${i ? `<button data-go="${STEPS[i - 1][0]}">Back to ${STEPS[i - 1][1].toLowerCase()}</button>` : '<span></span>'}${STEPS[i + 1] ? `<button class="fill" data-go="${STEPS[i + 1][0]}">Next, ${STEPS[i + 1][1].toLowerCase()}</button>` : ''}</div>`;
  if (top) el.scrollTop = 0; else { el.scrollTop = y; if (scrollY !== y2) scrollTo(0, y2); }
  if (keep && !top && $(keep) && document.activeElement?.id !== keep) {
    let f = $(keep); if (f.disabled) f = f.parentElement.querySelector('button:not(:disabled)') || f;
    f.focus({preventScroll: true});
  }
  side();
}
function side() {
  const rules = w.issues.filter(x => x.kind === 'rule'), tips = w.issues.filter(x => x.kind !== 'rule');
  const cur = document.activeElement?.closest?.('#steps') ? document.activeElement.dataset.go : '';
  $('steps').innerHTML = STEPS.map(([k, t]) => { const n = rules.filter(x => x.step === k).length; return `<button data-go="${k}"${k === step ? ' aria-current="step"' : ''}>${t}${n ? `<i>${n} to fix</i>` : ''}</button>`; }).join('');
  if (cur) $('steps').querySelector(`[data-go="${cur}"]`)?.focus();
  const sk = SKILLS.flatMap(s => s[1]).filter(s => w.skills[s].val).sort((x, y) => w.skills[y].val - w.skills[x].val);
  $('sum').innerHTML = `<div><h2>${esc(b.name || 'No name yet')}</h2><p class="soft">${[b.title, b.race, homeText(b)].filter(Boolean).map(esc).join(', ')}</p></div>
    <div class="eight">${ATTR.map(a => `<div><small>${a}</small><b>${die(w.attr[a].val)}</b></div>`).join('')}</div>
    <dl><dt>Health</dt><dd>${w.health}</dd><dt>Movement</dt><dd>${w.race ? w.move + ' m' : ''}</dd><dt>Initiative</dt><dd>${w.init}</dd><dt>Cash</dt><dd>${sc(Math.max(0, w.left))}</dd></dl>
    ${sk.length ? `<div><h3>Skills</h3><p>${sk.map(s => `${s} ${die(w.skills[s].val)}${s === w.top && w.branches.length ? ` (${w.branches.map(x => esc(x.n) + ' ' + die(x.val)).join(', ')})` : ''}`).join(', ')}</p></div>` : ''}
    ${b.assets.length + b.flaws.length ? `<div><h3>Qualities</h3><p>${[...b.assets, ...b.flaws].map(x => `${esc(x.n)} ${esc(x.r)}`).join(', ')}</p></div>` : ''}
    <div><h3>${rules.length ? 'To fix' : 'Within the rules'}</h3><ul class="todo">${[...rules, ...tips].map(x => `<li><button class="${x.kind}" data-go="${x.step}">${esc(x.text)} ${x.page ? pg(x.page) : ''}</button></li>`).join('')}</ul>${rules.length ? '<p class="soft">You can save the sheet anyway. It is your game.</p>' : ''}</div>`;
}
const redo = () => { change(); paint(); };

/* ---- editing ---- */
$('name').oninput = e => { b.name = e.target.value; change(); side(); };
document.addEventListener('input', e => {
  const t = e.target; if (!b) return;
  if (t.id === 'spq') { spq = t.value; const p = t.selectionStart; paint(); $('spq').setSelectionRange(p, p); return; }
  const k = t.dataset?.k; if (!k || t.type === 'checkbox' || t.tagName === 'SELECT') return;
  put(k, 'n' in t.dataset ? num(t.value.replace(/,/g, '')) : t.value); change(); side();
  const l = step === 'res' && $('step').querySelector('#body>section:nth-of-type(2) .left'); // the running total beside the prices
  if (l) { l.textContent = w.left < 0 ? sc(-w.left) + ' over' : sc(w.left) + ' left of ' + sc(w.cash); l.classList.toggle('bad', w.left < 0); }
});
document.addEventListener('change', e => {
  const t = e.target; if (!b) return; const d = t.dataset;
  if (d.addq) { if (!t.value) return; const x = (d.addq === 'assets' ? ASSETS : FLAWS).find(z => z[0] === t.value); b[d.addq].push({n: x[0], r: x[1][0]}); return redo(); }
  if (d.spell) { const [c, n, f] = d.spell.split('|'); b.spells = b.spells.filter(x => !(x.n === n && x.c === c)); if (t.checked) b.spells.push({n, c, f: +f}); return redo(); }
  if (d.branch) { b.branches = b.branches.filter(x => x !== d.branch); if (t.checked) b.branches.push(d.branch); return redo(); }
  if (d.k && 're' in d) { put(d.k, t.type === 'checkbox' ? t.checked : 'n' in d ? num(t.value) : t.value); redo(); }
});
document.addEventListener('toggle', e => { const d = e.target.dataset?.d; if (!d || spq) return; const had = opened.has(d); e.target.open ? opened.add(d) : opened.delete(d); if (d === 'face' && e.target.open && !had) paint(); }, true);
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || !b) return; const d = t.dataset;
  if (d.go) { const away = d.go !== step; step = d.go; spq = ''; paint(away); if (away) { if (innerWidth <= 1150) scrollTo(0, Math.min(scrollY, $('steps').offsetTop)); $('steps').querySelector('[aria-current]')?.scrollIntoView({block: 'nearest', inline: 'center'}); } return; }
  if (d.bp) { b.bp = +d.bp; return redo(); }
  if (d.slot) { const [k, n] = d.slot.split('.'); b.slots[k] = +n; return redo(); }
  if (d.race) { b.race = d.race; return redo(); }
  if (d.human) { b.human.pick = d.human; return redo(); }
  if ('face' in d) { b.silhouette = d.face; return redo(); }
  if ('turn' in d) { b.silhouetteFlipped = !b.silhouetteFlipped; return redo(); }
  if (d.life) { b.life = d.life; return redo(); }
  if (d.add) { b[d.add].push(d.add === 'know' ? {n: '', r: 2} : d.add === 'langs' ? {n: '', r: 2, lit: false} : {n: '', i: 1, l: 1, a: 1}); redo(); return $(`f-${d.add}.${b[d.add].length - 1}.n`)?.focus(); }
  if (d.rm) { const [k, i] = d.rm.split('.'), [x] = b[k].splice(+i, 1), who = id; redo(); return toast(`${x.n || 'Row'} removed`, 'Undo', () => { if (id === who) { b[k].splice(+i, 0, x); redo(); } }); }
  const k = d.up || d.dn; if (k) {
    const s = d.up ? 1 : -1;
    if (k === 'bp') b.bp += s;
    else if (k.startsWith('attr.')) { const a = k.slice(5); b.attr[a] = w.attr[a].base + 2 * s; }
    else if (k.startsWith('extra.')) b.extra[k.slice(6)] += s;
    else if (k.startsWith('skills.')) { const n = k.slice(7), v = num(b.skills[n]) + 2 * s; if (v > 0) b.skills[n] = v; else delete b.skills[n]; }
    else put(k, num(at(k)) + 2 * s);
    return redo();
  }
  if (t.id === 'pdf' || t.id === 'pdf2') save(t);
  // The main page reads the NPC from the site and fills in its form for a new person.
  if (t.id === 'tree') { const at = id; flush().then(() => { if (!dirty && id === at) location.href = '../#npc=' + at; else toast('Not saved yet. Try again in a moment.'); }); }
});
document.addEventListener('submit', e => {
  e.preventDefault(); if (!b) return;
  if (e.target.id === 'addg') {
    const n = $('gq').value.trim(); if (!n) return $('gq').focus(); const is = x => x[0].toLowerCase() === n.toLowerCase();
    const W = WEAPONS.find(is), A = ARMOR.find(is), G = GEAR.find(is);
    b.gear.push(W ? {k: 'w', n: W[0], q: 1, c: W[5], d: W[1], p: W[2], g: W[3], t: W[4], m: W[6]} : A ? {k: 'a', n: A[0], q: 1, c: A[6], d: A[1], x: A[2], s: A[3], e: A[4], o: A[5], m: A[7]} : {n: G ? G[0] : n, q: 1, c: G ? G[1] : 0});
    redo(); $('gq').focus();
  }
  if (e.target.id === 'ownsp') { const n = $('os-n').value.trim(); if (!n) return $('os-n').focus(); b.spells.push({n, s: $('os-s').value, f: +$('os-f').value}); redo(); }
});

/* ---- the PDF ---- */
let kit = null;
const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(Error('load')); document.head.append(s); });
const file = u => fetch(u).then(r => { if (!r.ok) throw Error('load'); return r.arrayBuffer(); });
const ready = () => kit ||= Promise.all([...LIBS.map(script), file('fell.ttf'), file('fell-italic.ttf')]).then(r => ({roman: r[2], italic: r[3]})).catch(e => { kit = null; throw e; });
// Pictures go into the PDF as PNG. The tailpiece is the foot of the crest frame.
async function png(name, [x, y, w, h] = [], flip, fade) {
  const im = new Image(); im.src = name === 'crest-frame' ? '../art/crest-frame.webp' : `../silhouettes/${name}.webp`; await im.decode().catch(() => { throw Error('load'); });
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w || im.naturalWidth; c.height = h || im.naturalHeight;
  if (flip) { g.translate(c.width, 0); g.scale(-1, 1); } g.drawImage(im, -(x || 0), -(y || 0));
  if (fade) { const f = g.createLinearGradient(0, 0, 0, fade); f.addColorStop(0, 'transparent'); f.addColorStop(1, '#000'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; g.fillRect(0, 0, c.width, c.height); }
  return new Uint8Array(await (await new Promise(ok => c.toBlob(ok, 'image/png'))).arrayBuffer());
}
const art = async x => { const [frame, tail, face] = await Promise.all([png('crest-frame'), png('crest-frame', [160, 650, 190, 158], false, 60), ALLFACES.includes(x.silhouette) ? png(x.silhouette, [], x.silhouetteFlipped) : null]); return {frame, tail, face}; };
async function save(t) {
  const x = JSON.parse(JSON.stringify(b)), was = t.textContent; t.disabled = true; t.textContent = 'Making the sheet…';
  try {
    const kit = await ready(), bytes = await makeSheet(x, work(x), homeText(x), kit, await art(x));
    const name = (x.name || 'NPC').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim() || 'NPC';
    const a = Object.assign(document.createElement('a'), {download: name + '.pdf', href: URL.createObjectURL(new Blob([bytes], {type: 'application/pdf'}))});
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  } catch (e) { console.error(e); toast(e.message === 'load' ? 'The sheet maker did not load. Check your connection and try again.' : 'The sheet could not be made.'); }
  t.disabled = false; t.textContent = was;
}

/* ---- start ---- */
async function load() {
  try {
    const [h, l] = await Promise.all([store.houses(), store.list()]);
    houses = h; for (const [i, doc] of unsaved) l.set(i, doc);
    if (id && (dirty || !l.has(id)) && cast.has(id)) l.set(id, cast.get(id));
    cast = l; if (!dirty && !unsaved.size) bar('');
    if (!loaded) { loaded = true; if (!b) state(''); }
    // Another device may have saved the open NPC since. Whoever is typing here is left alone.
    else if (b && !dirty && cast.get(id)?.saved > (b.saved || 0) && !document.activeElement?.closest('#step')) { b = fill(cast.get(id)); w = work(b); $('name').value = b.name; paint(); }
    paintCast();
  } catch (e) {
    trouble(e, 'Your NPCs can\'t be reached. Check your connection. This page keeps trying.');
    if (!loaded) setTimeout(load, 5000);
  }
}
if (store.isGm()) { paintCast(); load(); }
else { state(''); $('cast').innerHTML = '<h2>For the GM only</h2><p>Sign in as GM on the <a href="../" style="color:inherit">Family Trees page</a> first, then come back.</p>'; }
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (!store.isGm()) return; if (document.hidden) flush(); else if (loaded) load(); });
}
