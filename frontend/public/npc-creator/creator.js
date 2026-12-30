{
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const LIBS = ['lib/pdf-lib.min.js', 'lib/fontkit.umd.min.js'];
const ALLFACES = Object.values(FACES).flat().map(n => 'bache-' + n);
const STEPS = [['slots', 'Slots', 17], ['race', 'Race', 18], ['qual', 'Qualities', 21], ['attr', 'Attributes', 22], ['magic', 'Magic', 23], ['skill', 'Skills', 25], ['res', 'Resources', 26], ['done', 'Finishing Touches', 27]];
const TAB = Object.fromEntries(STEPS.map(s => [s[0], s[1]]));
let cast = new Map(), houses = [], id = null, b = null, w = null, step = 'slots', dirty = false, loaded = false, q = '', spq = '', opened = new Set(), timer = 0, busy = Promise.resolve();
// What is showing: the one open entry, points box and drawer, the reminder, the primer, the races side by side, and the Assets and Flaws browser.
let sm = 'magic', item = '', box = '', drawer = false, note = null, primer = false, cmp = [], comparing = false, qk = 'flaws', qg = 'All', qq = '', from = null, leaf = 0, zoom = 1;
// The spell and gear lists: what is searched for, the filters, and the bought item being changed.
let able = true, sps = '', spu = -1, gq = '', gc = 'Weapons', gg = '', cheap = true, skilled = true, ged = -1;

/* ---- saving ---- */
const state = t => $('state').textContent = t;
/* Read out by screen readers, once things have settled. */
let sayAt = 0;
const speak = t => { clearTimeout(sayAt); sayAt = setTimeout(() => { $('say').textContent = ''; $('say').textContent = t; }, 350); };
/* A redraw replaces every button. This remembers the one in use, and afterwards goes back to it, or
   to whatever took its place: the next row's, the entry it was in, or the page's title. */
const can = 'button:not(:disabled):not([aria-hidden]),input,select,textarea,summary,a[href]', q$ = CSS.escape;
function hold(root) {
  const el = document.activeElement; if (!root.contains(el)) return () => {};
  const ids = []; for (let x = el.parentElement; x && x !== root; x = x.parentElement) if (x.id && x.id !== 'body') ids.push(x.id);
  const parts = () => [...root.querySelectorAll('#body>section')], part = parts().indexOf(el.closest('#body>section'));
  const [k, v] = Object.entries(el.dataset)[0] || [], same = el.id ? '#' + q$(el.id) : k ? `[data-${k}="${q$(v)}"]` : '', n = same ? [...root.querySelectorAll(same)].indexOf(el) : -1;
  const kind = k === 'rm' ? `[data-rm^="${v.split('.')[0]}."]` : '', row = kind ? [...root.querySelectorAll(kind)].indexOf(el) : -1;
  return () => {
    if (document.activeElement !== document.body && document.activeElement.isConnected) return;
    const twins = same ? root.querySelectorAll(same) : [], rows = kind ? root.querySelectorAll(kind) : [];
    let to = kind && !el.id ? rows[Math.min(row, rows.length - 1)] : twins[n] || twins[0];
    if (to?.disabled) to = to.parentElement.querySelector('button:not(:disabled)');
    for (const i of ids) to ||= $(i)?.querySelector(can);
    to ||= parts()[part]?.querySelector(can);
    (to || root.querySelector('h2'))?.focus({preventScroll: true});
  };
}
// Saves without a step to undo: the answers and tabs, which are kept with the NPC but are not rules.
function keep() { dirty = true; state('Saving…'); clearTimeout(timer); timer = setTimeout(flush, 1200); }
/* Every change can be undone. Typing in one box counts as one change. */
let past = [], now = '', lastKey = '', lastAt = 0;
const shot = () => { const {ui, saved, ...rest} = b; return JSON.stringify(rest); };
function change(key = '') {
  const s = shot();
  if (s !== now) { if (!key || key !== lastKey || Date.now() - lastAt > 8000) { past.push(now); if (past.length > 100) past.shift(); } now = s; lastKey = key; lastAt = Date.now(); }
  $('undo').hidden = !past.length; w = work(b); keep();
}
function undo() {
  if (!b || !past.length) return;
  now = past.pop(); lastKey = ''; b = fill({...JSON.parse(now), ui: b.ui, saved: b.saved}); w = work(b); $('undo').hidden = !past.length; keep(); paint(); toast('Last change undone.');
}
const fresh = () => { past = []; now = shot(); lastKey = ''; $('undo').hidden = true; };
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
  $('toast').innerHTML = `<span>${esc(t)}</span>` + (label ? `<button>${esc(label)}</button>` : ''); $('toast').hidden = false; lift();
  if (label) $('toast').querySelector('button').onclick = () => { $('toast').hidden = true; fn(); };
  clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 7000);
}
/* For what nothing else can bring back. It stays until it is used or closed. */
function offer(t, label, fn) {
  const el = document.createElement('div'); el.innerHTML = `<span>${esc(t)}</span><button>${esc(label)}</button><button>Close</button>`; $('toasts').prepend(el);
  const [yes, no] = el.querySelectorAll('button'), shut = f => () => { el.remove(); f?.(); if (document.activeElement === document.body) $(b ? 'step' : 'cast').querySelector('h2')?.focus(); };
  yes.onclick = shut(fn); no.onclick = shut(); yes.focus();
}
/* A panel that covers the page makes the rest unreachable, so messages move inside it. */
const lift = () => { const to = document.querySelector('dialog:modal') || document.body; if ($('toasts').parentElement !== to) to.append($('toasts')); };
// The tabs and the points stay in view, so everything below has to know how tall they are.
const size = () => { const h = $('head').offsetHeight, t = $('steps').hidden ? 0 : $('steps').offsetHeight, up = innerWidth > 760; document.body.style.setProperty('--hide', up ? '0px' : -h + 'px'); document.body.style.setProperty('--stick', (up ? h : 0) + t + 'px'); };
addEventListener('resize', size); new ResizeObserver(size).observe($('head')); // a long name takes two lines
const pref = (k, v) => { try { if (v === undefined) return localStorage.getItem('npc-creator:' + k); localStorage.setItem('npc-creator:' + k, v); } catch { return null; } };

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
// Answers, tabs seen and reminders given. An NPC from before these existed counts as fully visited, so its real problems show at once.
const tidyUi = (u, old) => ({do: DOES[u?.do] ? u.do : '', magic: CASTS[u?.magic] ? u.magic : '', last: TAB[u?.last] ? u.last : 'slots', seen: u ? arr(u.seen).filter(s => TAB[s]) : old ? STEPS.map(s => s[0]) : [], told: arr(u?.told).map(String).slice(-60)});
const fill = (x, isNew) => { const n = {...blank(), ...x}; n.slots = {...blank().slots, ...x.slots}; n.human = {...blank().human, ...x.human}; n.extra = {...blank().extra, ...x.extra}; n.attr = {...blank().attr, ...x.attr}; for (const k of ['assets', 'flaws', 'spells', 'branches', 'know', 'langs', 'gear', 'contacts']) n[k] = arr(n[k]); if (!n.langs.length) n.langs = blank().langs; for (const k of ['mast', 'skills']) n[k] = n[k] || {}; n.ui = tidyUi(x.ui, !isNew); return tidy(n); };
const rulesOf = (k, s) => k.issues.filter(x => x.kind === 'rule' && (!s || x.step === s));
function where(x) {
  const n = rulesOf(work(x)).filter(e => x.ui.seen.includes(e.step)).length, next = STEPS.find(s => !x.ui.seen.includes(s[0]));
  return n ? `<span class="bad">${n} to fix</span>` : next ? 'Next: ' + next[1] : 'Finished';
}
const CARRY = [['base', 'Slots and race', 1], ['attr', 'Attributes', 1], ['skill', 'Skills and magic', 1], ['gear', 'Weapons, armor and gear', 1], ['qual', 'Assets and Flaws', 0], ['house', 'House', 1]];
function paintCast() {
  if (b) return;
  const list = [...cast].map(([i, x]) => [i, fill(x)]).filter(([, x]) => (x.name + ' ' + homeText(x) + ' ' + x.race + ' ' + x.title).toLowerCase().includes(q.toLowerCase())).sort((a, c) => (c[1].saved || 0) - (a[1].saved || 0));
  const groups = new Map(); for (const e of list) { const h = houseOf(e[1].house), k = h ? houseName(h) : e[1].house ? houseName({name: e[1].house}) : 'No house yet'; groups.has(k) ? groups.get(k).push(e) : groups.set(k, [e]); }
  const order = [...groups].sort(([a], [c]) => (a === 'No house yet') - (c === 'No house yet') || a.localeCompare(c));
  const back = hold($('cast'));
  $('cast').innerHTML = `<div class="top"><h2 tabindex="-1">Your NPCs</h2>${cast.size > 5 ? `<input id="q" type="search" placeholder="Find an NPC" aria-label="Find an NPC" value="${esc(q)}">` : ''}<button id="add"${loaded ? '' : ' disabled'}>Add from PDFs</button><button id="new" class="fill"${loaded ? '' : ' disabled'}>New NPC</button></div>` +
    (list.length ? order.map(([h, l]) => `<div><div class="grp"><h3>${esc(h)}</h3><i>${l.length} ${l.length === 1 ? 'NPC' : 'NPCs'}</i></div>${l.map(([i, x]) => `<div class="npc" data-id="${esc(i)}"><button data-do="open"><b>${esc(x.name || 'No name yet')}</b><small>${[x.race, x.title].filter(Boolean).map(esc).join(', ') || 'Just started'}</small></button><span class="soft">${where(x)}</span><button data-do="from" aria-expanded="${from === i}">Use as a start</button><button data-do="del">Delete</button></div>${from === i ? `<form id="startfrom" class="card"><h3>Start a new NPC from ${esc(x.name || 'this one')}</h3><p class="soft">Choose what to carry over.</p><div class="t2">${CARRY.map(([k, t, on]) => `<label class="chk"><input type="checkbox" name="${k}"${on ? ' checked' : ''}>${t}</label>`).join('')}</div><p class="soft">Name, title, looks, silhouette, contacts and notes always start blank.</p><div class="pick"><button class="fill">Start this NPC</button></div></form>` : ''}`).join('')}</div>`).join('')
      : `<p class="soft">${!loaded ? 'Loading your NPCs…' : cast.size ? 'No NPC matches that.' : 'Nobody here yet. Start one, and each tab will tell you what to do. Your work saves as you go.'}</p>`) + (loaded ? bookCard() : '');
  back();
}
const bookCard = () => `<div class="card bk"><h3>Your rulebook</h3><p>${book.there ? 'Page numbers open your rulebook beside the step. The PDF is kept only in this browser.' : 'Choose your rulebook PDF once, and every page number opens that page beside the step. It is kept only in this browser, and never sent to this site.'}</p><div class="pick"><button data-book="pick">Choose ${book.there ? 'a different' : 'your rulebook'} PDF</button>${book.there ? '<button data-book="forget">Remove it from this browser</button>' : ''}</div></div>`;
const again = () => { if (b) paint(); else paintCast(); };
function pickBook() {
  const f = Object.assign(document.createElement('input'), {type: 'file', accept: '.pdf,application/pdf'});
  f.onchange = async () => {
    if (!f.files[0]) return; toast('Reading your rulebook…');
    try { const n = await book.keep(f.files[0]); again(); toast(n < 200 ? `Kept, but it has only ${many(n, 'page')}. Is it the core rulebook?` : 'Page numbers now open your rulebook.'); }
    catch (e) { console.error(e); toast(e.message === 'load' ? 'The page viewer did not load. Check your connection and try again.' : e.name === 'QuotaExceededError' ? 'This browser has no room for the file.' : 'That PDF could not be opened.'); }
  };
  f.click();
}
document.addEventListener('click', e => {
  const d = e.target.closest('button')?.dataset; if (!d) return;
  if (d.book === 'pick') pickBook();
  if (d.book === 'forget') book.forget().then(() => { leaf = 0; again(); toast('The rulebook was removed from this browser.'); }, () => toast('It could not be removed.'));
});
$('cast').oninput = e => { if (e.target.id === 'q') { q = e.target.value; const p = e.target.selectionStart; paintCast(); $('q')?.focus(); $('q')?.setSelectionRange(p, p); const n = $('cast').querySelectorAll('.npc').length; speak(n ? `${many(n, 'NPC')} found.` : 'No NPC matches that.'); } };
const newId = () => crypto.randomUUID();
$('cast').onclick = e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.id === 'new') return open(newId(), fill(blank(), true), 'slots', true);
  if (t.id === 'add') return fromPdfs();
  const i = t.closest('.npc')?.dataset.id, x = cast.get(i); if (!x) return;
  if (t.dataset.do === 'open') { const y = fill(x); open(i, y, y.ui.last); }
  if (t.dataset.do === 'from') { from = from === i ? null : i; paintCast(); $('cast').querySelector(`[data-id="${CSS.escape(i)}"] [data-do=from]`)?.focus(); }
  if (t.dataset.do === 'del') {
    const put = () => { cast.set(i, x); paintCast(); store.set(i, x).catch(() => bar('That NPC could not be put back. Check your connection.')); };
    cast.delete(i); paintCast();
    busy = busy.then(() => store.remove(i)).catch(() => { cast.set(i, x); paintCast(); toast('That could not be deleted. Check your connection.'); });
    offer(`${x.name || 'NPC'} deleted`, 'Undo', () => { busy = busy.then(put).then(() => { if (document.activeElement === $('cast').querySelector('h2')) $('cast').querySelector(`[data-id="${CSS.escape(i)}"] button`)?.focus(); }); });
  }
};
$('cast').onsubmit = e => {
  if (e.target.id !== 'startfrom') return; e.preventDefault();
  const x = fill(JSON.parse(JSON.stringify(cast.get(from)))), n = blank(), on = k => e.target.elements[k].checked, seen = [], take = (keys, ...tabs) => { for (const k of keys) n[k] = x[k]; seen.push(...tabs.filter(t => x.ui.seen.includes(t))); };
  n.ui = {seen, last: 'slots'};
  if (on('base')) { take(['bp', 'slots', 'race', 'human'], 'slots', 'race'); n.ui.do = x.ui.do; n.ui.magic = x.ui.magic; }
  if (on('attr')) take(['attr'], 'attr');
  if (on('skill')) take(['mast', 'spells', 'skills', 'branches', 'know', 'langs'], 'magic', 'skill');
  if (on('gear')) take(['gear', 'life'], 'res');
  if (on('qual')) take(['assets', 'flaws', 'extra'], 'qual');
  if (on('house')) take(['house', 'nation']);
  from = null; open(newId(), fill(n, true), 'slots', true);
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
      const same = c => JSON.stringify({...fill(c), ui: 0, saved: 0, house: '', nation: ''}) === JSON.stringify({...y, ui: 0, saved: 0, house: '', nation: ''});
      if ([...cast.values()].some(same)) { twin.push(build.name || x.name); continue; }
      const i = newId(); work(y); await store.set(i, y); cast.set(i, y); n++;
    } catch (e) { console.warn(e); bad.push(x.name); }
    paintCast();
    toast([n && `${n} ${n === 1 ? 'NPC' : 'NPCs'} added.`, twin.length && `Already here: ${twin.join(', ')}.`, bad.length && `Not added: ${bad.join(', ')}.`].filter(Boolean).join(' ') || 'Nothing was chosen.');
  };
  f.click();
}
function open(i, x, s, isNew) {
  id = i; b = x; step = s; spq = ''; gq = ''; ged = -1; sps = ''; spu = -1; gc = 'Weapons'; gg = ''; able = cheap = skilled = true; qq = ''; qg = 'All'; item = ''; box = ''; note = null; primer = false; cmp = []; comparing = false; opened = new Set(); w = work(b); document.body.classList.add('open');
  $('cast').hidden = true; for (const k of ['steps', 'main', 'who', 'pdf', 'sel']) $(k).hidden = false; $('trees').className = 'mid';
  fresh(); paint(true); size(); scrollTo(0, 0); $('step').querySelector('h2').focus({preventScroll: true}); if (isNew) keep(); else state('Saved');
}
function home() {
  if (!b) return; seen(step); flush(); b = null; id = null; drawer = false; leaf = 0; from = null; tip(); for (const k of ['drawer', 'book']) panel($(k), false); document.body.classList.remove('open');
  $('cast').hidden = false; for (const k of ['steps', 'main', 'who', 'pdf', 'sel', 'undo', 'note']) $(k).hidden = true; $('trees').className = ''; state(''); paintCast(); size(); scrollTo(0, 0);
}
$('home').onclick = home; $('undo').onclick = undo;

/* ---- building blocks ---- */
const opt = (v, cur, t) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(t ?? v)}</option>`;
const inp = (path, label, ph = '', more = '') => `<input id="f-${path}" data-k="${path}" value="${esc(at(path))}" placeholder="${esc(ph)}" aria-label="${esc(label)}" autocomplete="off" ${more}>`;
const at = path => path.split('.').reduce((o, k) => o?.[k], b);
const put = (path, v) => { const k = path.split('.'), l = k.pop(); k.reduce((o, x) => o[x], b)[l] = v; };
const stepper = (key, label, shown, down, up) => `<div class="num"><button id="d-${key}" data-dn="${key}" aria-label="Lower ${esc(label)}"${down ? '' : ' disabled'}>−</button><output>${esc(shown)}</output><button id="u-${key}" data-up="${key}" aria-label="Raise ${esc(label)}"${up ? '' : ' disabled'}>+</button></div>`;
const steps_ = n => n ? `${n > 0 ? '+' : '−'}${Math.abs(n)} ${Math.abs(n) === 1 ? 'step' : 'steps'}` : '';
const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
// A page of the rulebook. It opens beside the step once the GM has chosen their own PDF.
const pg = p => book.there ? `<span class="pg">p. ${esc(p).replace(/\d+/g, n => `<button type="button" data-page="${n}" aria-label="Open rulebook page ${n}">${n}</button>`)}</span>` : `<span class="pg">p. ${esc(p)}</span>`;
const lbl = t => `<span class="lbl">${t}</span>`;
// A game word that explains itself when tapped.
const wd = (k, t) => `<button type="button" class="wd" data-wd="${k}">${t}</button>`;
const GAME = [[/\b(steps?)\b/, 'step'], [/\b(focus points)\b/i, 'focus'], [/\b(drain)\b/, 'drain'], [/\b(stun)\b/, 'stun']];
const tell = t => { let h = esc(t); for (const [r, k] of GAME) h = h.replace(r, (m, a) => wd(k, a)); return h; };
const suit = (kind, v) => { const s = SUITS[b.ui.do], x = s?.[kind]; return x && (Array.isArray(x) ? x.includes(v) : x === v) ? DOES[b.ui.do][1] : ''; };
const suits = (kind, v) => { const t = suit(kind, v); return t ? ` <small class="lbl">suits ${t}</small>` : ''; };
/* What the numbers would be after a change that has not been made. */
const what = fn => { const c = JSON.parse(JSON.stringify(b)); fn(c); return work(c); };
/* One entry in a list. Its explanation opens in place, one at a time. */
const entry = (key, name, line, right, inside, more = '') => { const on = item === key; return `<div class="g${on ? ' on' : ''}" id="e-${esc(key)}"><div class="gt"><button class="gh" id="o-${esc(key)}" data-open="${esc(key)}" aria-expanded="${on}"><span class="gn">${name}</span><small>${line}</small></button>${right}${more ? '' : `<button class="gv" data-open="${esc(key)}" aria-hidden="true" tabindex="-1">${on ? '⌃' : '⌄'}</button>`}</div>${on ? `<div class="in">${inside()}</div>` : ''}</div>`; };

/* ---- where the points went ---- */
const ct = (key, text, bad) => `<div class="ctw"><button class="ct${bad ? ' bad' : ''}" id="ct-${key}" data-ct="${key}" aria-expanded="${box === key}">${text} <i>${box === key ? '⌃' : '⌄'}</i></button>${box === key ? popup(key) : ''}</div>`;
const amount = (have, used, what) => { const n = Math.round((have - used) * 10) / 10; return n < 0 ? `${-n} too many ${what}` : `${n} of ${+have} ${what} left`; };
const left = (key, what, used, have) => ct(key, amount(have, used, what), used > have);
const exFor = (k, one, more = one + 's') => w.E[k] ? [['Spare Flaw points', `${k === 'mast' ? w.E[k] * 2 : w.E[k]} traded`, w.E[k] * ({active: 2, know: 2, lang: 2}[k] || 1), 'qual|spare']] : [];
const BOX = {
  bp: () => ({from: [['Build points', 'set on this tab', b.bp, 'slots|f-bp']], on: [['race', 'Race', b.race], ['attr', 'Attributes'], ['skill', 'Skills'], ['res', 'Resources'], ['magic', 'Magic', MAGIC[w.S.magic]]].map(([k, t, s]) => [t, s || '', w.S[k], k === 'race' ? 'race|' + (b.race ? 'e-race:' + b.race : '') : `slots|s-${k}-${w.S[k]}`]), left: b.bp - w.bpUsed}),
  assets: () => ({from: [['Flaws', `${w.fSum} Flaw points`, Math.min(w.aSum - w.free, w.fSum), 'qual|flaws'], ...(w.free ? [['Human bonus', 'one Asset at 2 is free', w.free, 'race|e-race:Human']] : []), ['Attribute points', w.net < 0 ? 'to make up the difference' : 'none needed', Math.max(0, -w.net), 'attr|']], on: b.assets.map(x => [x.n, '', x.r, 'qual|e-assets:' + x.n]), last: ['Paid for', -w.net > 6 ? 'not in full' : 'in full'], bad: w.net < -6, note: 'Up to 5 Assets. Attribute points can pay for up to 6.'}),
  flaws: () => ({from: b.flaws.map(x => [x.n, '', x.r, 'qual|e-flaws:' + x.n]), on: [['Paying for Assets', '', Math.min(w.aSum - w.free, w.fSum), 'qual|assets']], last: ['Spare', Math.max(0, w.net)], bad: w.net > 6, note: 'Up to 5 Flaws, and up to 6 spare points.'}),
  spare: () => ({from: [['Flaws', '', w.fSum, 'qual|flaws'], ['Less Assets', '', '−' + (w.aSum - w.free), 'qual|assets']], on: EX.filter(e => w.E[e[0]]).map(([k, t, cost, gain, tab]) => [t, many(w.E[k] * gain, t.toLowerCase().replace(/s$/, '')), w.E[k] * cost, tab + '|']), left: w.have - w.exUsed}),
  attr: () => ({from: [['Attributes slot', 'slot ' + w.S.attr, POOL.attr[w.S.attr], 'slots|s-attr-' + w.S.attr], ...(w.net < 0 ? [['Paying for Assets', '', '−' + -w.net, 'qual|assets']] : []), ...exFor('attr')], on: [...ATTR].sort((x, y) => w.attr[y].base - w.attr[x].base).map(a => [ATTRNAME[a], '', w.attr[a].base, 'attr|e-attr:' + a]), left: w.aHave - w.aUsed, note: 'A die costs its own size. Race is added free afterwards.'}),
  mast: () => ({from: [['Magic slot', MAGIC[w.S.magic], POOL.mast[w.S.magic], 'slots|s-magic-' + w.S.magic], ...exFor('mast')], on: SCHOOLS.filter(s => w.mast[s]).map(s => [s, LEVELS[w.mast[s]][0], w.mast[s], 'magic|e-school:' + s]), left: w.mHave - w.mUsed}),
  spell: () => ({from: [['Magic slot', MAGIC[w.S.magic], POOL.spell[w.S.magic], 'slots|s-magic-' + w.S.magic], ...exFor('spell')], on: b.spells.map(x => [x.n, x.s || CLASS[x.c], w.price(x), 'magic|spells']), left: w.spHave - w.spUsed, note: 'A spell costs its force.'}),
  skill: () => ({from: [['Skills slot', 'slot ' + w.S.skill, POOL.skill[w.S.skill], 'slots|s-skill-' + w.S.skill], ...exFor('active'), ...(b.race === 'Human' && b.human.pick === 'skill' ? [['Human bonus', '', 4, 'race|e-race:Human']] : [])], on: [...SKILLS.flatMap(s => s[1]).filter(s => w.skills[s].base).sort((x, y) => w.skills[y].cost - w.skills[x].cost).map(s => [s, die(w.skills[s].base) + (w.skills[s].off ? `, first ${w.skills[s].off} free` : ''), w.skills[s].cost, 'skill|e-skill:' + s]), ...w.branches.map(x => [x.n, die(x.val), w.aptUp, 'skill|apt'])], left: w.sHave - w.sUsed}),
  know: () => ({from: [['Intelligence ' + die(w.attr.INT.val), `${w.attr.INT.val} times ${w.un ? 4 : w.edu === 4 ? 9 : w.edu === 2 ? 7 : 5}`, w.kHave - w.E.know * 2, 'attr|e-attr:INT'], ...exFor('know')], on: b.know.map((k, i) => [k.n || 'No subject yet', '', +k.r, `skill|f-know.${i}.n`]), left: w.kHave - w.kUsed}),
  lang: () => ({from: [['Intelligence ' + die(w.attr.INT.val), w.un ? 'Uneducated gives none' : w.lHave - w.E.lang * 2 > w.attr.INT.val ? `${w.attr.INT.val} times 2` : '', w.un ? 0 : w.lHave - w.E.lang * 2, 'attr|e-attr:INT'], ...(w.un ? [] : exFor('lang'))], on: b.langs.map((l, i) => { const free = w.edu === 4 || w.edu === 2 && !i, r = i ? +l.r : Math.max(0, l.r - 8), t = l.lit && !free ? 2 : 0; return [l.n || (i ? 'No language yet' : 'Native language'), [i ? die(+l.r) : 'd8 is free', t ? 'reading and writing costs 2' : ''].filter(Boolean).join(', '), r + t, `skill|f-langs.${i}.n`]; }), left: w.lHave - w.lUsed}),
  money: () => ({from: [['Resources slot', 'slot ' + w.S.res, sc(w.cash), 'slots|s-res-' + w.S.res]], on: [...(b.life ? [[b.life + ' lifestyle', '', sc(w.life), 'res|l-' + b.life]] : []), ...b.gear.map((g, i) => [g.n || 'No name yet', g.q > 1 ? `${g.q} at ${sc(w.each(g))}` : '', sc(num(g.q) * w.each(g)), `res|f-gear.${i}.n`]), ...(b.contacts.length ? [['Contacts', w.credit ? `after ${sc(w.credit)} free` : '', sc(w.cPay), 'res|contacts']] : [])], last: [w.left < 0 ? 'Over' : 'Left', sc(Math.abs(w.left))], bad: w.left < 0, note: `Up to ${sc(w.cash * .1)} can stay as cash.`})
};
function popup(key) {
  const x = BOX[key](), n = x.left === undefined ? x.last[1] : Math.abs(Math.round(x.left * 10) / 10), bad = x.bad || x.left < 0, line = ([t, s, v, to]) => `<button class="ln" data-to="${esc(to)}"><span>${esc(t)}${s ? `<small>${esc(s)}</small>` : ''}</span><span>${esc(v)}</span></button>`;
  return `<div class="pop" id="pop"><p class="lbl">Where they come from</p>${x.from.map(line).join('') || '<p class="soft">Nowhere yet.</p>'}<p class="lbl">What they went on</p>${x.on.map(line).join('') || '<p class="soft">Nothing yet.</p>'}<div class="ln tot${bad ? ' bad' : ''}"><span>${x.left === undefined ? x.last[0] : x.left < 0 ? 'Too many' : 'Left'}</span><span>${esc(n)}</span></div>${x.note ? `<p class="soft">${x.note}</p>` : ''}</div>`;
}

/* ---- spare Flaw points, offered wherever they can be used ---- */
const EX = [['attr', 'Attribute points', 1, 1, 'attr'], ['active', 'Skill points', 1, 2, 'skill'], ['know', 'Knowledge points', 1, 2, 'skill'], ['lang', 'Language points', 1, 2, 'skill'], ['spell', 'Spell points', 1, 1, 'magic'], ['mast', 'School points', 2, 1, 'magic']];
const exRows = tab => EX.filter(([k, , , , t]) => (!tab || t === tab) && (k !== 'spell' || w.S.magic >= 3 || w.E.spell) && (k !== 'mast' || w.S.magic >= 2 || w.E.mast)).map(([k, t, cost, gain]) => `<div class="row sk"><span>${t} <small class="soft">${cost === 2 ? '1 for 2 Flaw points' : gain + ' for 1 Flaw point'}</small></span>${stepper('extra.' + k, t, b.extra[k], b.extra[k] > 0, w.exUsed + cost <= w.have)}<big>+${+b.extra[k] * gain}</big></div>`).join('');
function spareHere(tab) {
  const l = w.have - w.exUsed, here = EX.filter(e => e[4] === tab && w.E[e[0]]).length; if (!w.have || !(l || here)) return '';
  const rows = exRows(tab); return rows ? `<section class="card spare"><div class="hd2"><h3>Spare Flaw points</h3>${ct('spare', amount(w.have, w.exUsed, 'spare points'), l < 0)}</div><div>${rows}</div></section>` : '';
}

/* ---- problems, and how to fix each one ---- */
const FIX = [
  [/^Choose a race/, 'Pick one in the table on Slots, or open one on Race.'], [/^The slots cost/, 'Lower a slot, pick a cheaper race, or raise the build points.'],
  [/^The human bonus/, 'Add an Asset at 2, or choose a different bonus on Race.'], [/differ by/, () => w.net > 0 ? 'Remove a Flaw, or add an Asset.' : 'Remove an Asset, or add a Flaw.'],
  [/^More than 5 a/, 'Remove an Asset.'], [/^More than 5 f/, 'Remove a Flaw.'], [/only be taken once/, 'Remove the extra one.'], [/^Bland and|contradict/, 'Remove one of the two.'],
  [/^Affinity needs/, 'Raise the Magic slot to 3, or remove Affinity.'], [/^Magically Res/, 'Lower the Magic slot, or remove this Asset.'], [/choose which one/, 'Choose from the list beside its name.'], [/^(Dull Sense|Amputee) \(/, 'Change the rating or the choice beside its name.'],
  [/spare flaw points are spent/, 'Take some back, or add a Flaw.'], [/^Spell points need/, 'Take the spare points back, or raise the Magic slot.'], [/^A Null cannot learn/, 'Take the spare points back, or raise the Magic slot.'],
  [/too many attribute/, 'Lower a die. Each size down gives back 2 points.'], [/attribute points left/, x => { const n = parseInt(x.text); return n % 2 ? 'Dice go up 2 points at a time, so an odd point can’t be used here. Move one spare Flaw point elsewhere.' : n === 2 ? 'Raise one die by one size.' : 'Raise some dice. Each size up costs 2 points.'; }],
  [/^A Null cannot use/, 'Set every school to Forbidden, or raise the Magic slot.'], [/^Only a Conjurer/, 'Set Conjuration to Forbidden, or raise the Magic slot to 5.'], [/^A Conjurer needs/, 'Give each Forbidden school at least Adept.'], [/^A Mage can/, 'Lower one of them to Practitioner.'],
  [/too many school/, 'Lower a school by one level.'], [/too many spell/, 'Remove a spell, or trade in a spare Flaw point.'], [/ is force /, 'Raise that school, or remove the spell.'], [/which is Forbidden/, 'Give that school a level, or remove the spell.'],
  [/needs at least Adept/, 'Lower the skill to none, or learn the school on Magic.'], [/stops at d/, 'Lower the skill, or raise the school on Magic.'], [/^Start with one d12/, 'Lower one of them to d8, and the points come back to you.'], [/^Aptitude needs/, 'Raise one skill to d12, or remove the Asset.'], [/^Going past/, 'Raise the school to Master, or remove the branches.'],
  [/too many skill/, 'Lower a skill. Each size down gives back 2 points.'], [/too many knowledge/, 'Lower or remove a subject.'], [/too many language/, 'Lower or remove a language.'], [/^Uneducated allows/, 'Remove the other languages and the reading and writing.'],
  [/^Choose a lifestyle/, 'Pick how they live. 5% to 10% of the starting money is usual.'], [/over budget/, 'Remove something, or choose a cheaper lifestyle.'], [/can be kept as cash/, () => `Spend at least ${sc(Math.max(0, w.left - w.cash * .1))} more.`], [/^The contact/, 'Lower one of the contact’s ratings.'], [/more than a third/, 'Choose something cheaper, or raise the Resources slot.']
];
const fix = x => { const f = FIX.find(f => f[0].test(x.text))?.[1]; return typeof f === 'function' ? f(x) : f || ''; };
// Not started yet isn't the same as wrong, so these wait until the tab has been left once.
const UNDONE = /left to spend|^Choose a|can be kept as cash/, SPARE = /left to spend|not used|to spend\.$/;
const showing = s => rulesOf(w, s).filter(x => b.ui.seen.includes(s) || !UNDONE.test(x.text));
const fixes = s => { const l = showing(s); return l.length ? `<div class="fix" role="group" aria-label="To fix">${l.map(x => `<div><b>${esc(x.text)}</b> ${pg(x.page)}<br>${fix(x)}</div>`).join('')}</div>` : ''; };
const mark = s => { if (!b.ui.seen.includes(s)) return ['', '']; const n = rulesOf(w, s).length; return n ? ['w', n, `${n} to fix`] : w.issues.some(x => x.step === s && SPARE.test(x.text)) ? ['dot', '●', 'points to spare'] : ['ok', '✓', 'finished']; };
function seen(s) { if (!b.ui.seen.includes(s)) { b.ui.seen.push(s); keep(); } }
function remind(s) {
  const key = x => s + ':' + x.text.replace(/\d+/g, ''), l = rulesOf(w, s).filter(x => !b.ui.told.includes(key(x))); if (!l.length) return null;
  b.ui.told.push(...l.map(key)); return {step: s, html: l.map(x => `${esc(x.text)} ${fix(x)}`).join(' ')};
}
/* Every way of moving goes through here: tabs, Next, points boxes, the drawer and the reminder. */
function go(s, el) {
  const away = s !== step || primer; box = ''; tip();
  if (s !== step) { const old = step; seen(old); step = s; note = remind(old); if (note?.step === s) note = null; b.ui.last = s; keep(); spq = ''; comparing = false; item = ''; } else if (note?.step === s) note = null;
  primer = false; const row = el?.match(/^f-gear\.(\d+)\./); if (row) ged = +row[1]; if (el?.startsWith('e-')) { item = el.slice(2); if (/^(assets|flaws):/.test(item)) { qk = item.split(':')[0]; qg = 'All'; qq = ''; } if (item.startsWith('skill:')) opened.add('g' + SKILLS.findIndex(g => g[1].includes(item.slice(6)))); }
  paint(away); if (away) { if (document.activeElement === document.body) $('step').querySelector('h2').focus({preventScroll: true}); if (scrollY > $('head').offsetHeight || innerWidth > 760) scrollTo(0, 0); $('steps').querySelector('[aria-current]')?.scrollIntoView({block: 'nearest', inline: 'center'}); }
  const t = el && $(el); if (t) { t.scrollIntoView({block: 'center'}); (t.matches('input,button,select') ? t : t.querySelector('button,input,select'))?.focus({preventScroll: true}); t.classList.add('hit'); setTimeout(() => t.classList.remove('hit'), 1600); }
}

/* ---- the tabs ---- */
function meaning(k) {
  const [t, p, why, l] = SLOTWORDS[k];
  return `<div class="card means"><p>${tell(why)} ${pg(p)}</p>${[5, 4, 3, 2, 1].map(n => `<div class="mn${w.S[k] === n ? ' me' : ''}"><div><b>${esc(l[n][0])}</b><small>${w.S[k] === n ? 'Chosen, ' : ''}${many(n, 'point')}</small></div><p>${tell(l[n][1])}</p></div>`).join('')}</div>`;
}
const hd = (title, counter, id_ = '') => `<div class="hd"${id_ ? ` id="${id_}"` : ''}><h3>${title}</h3>${counter}</div>`;
const VIEW = {
  slots() {
    const S = w.S, u = b.ui, rows = [['attr', 'Attributes', n => POOL.attr[n]], ['skill', 'Skills', n => POOL.skill[n]], ['res', 'Resources', n => POOL.res[n].toLocaleString('en-US') + ' sc'], ['magic', 'Magic', n => MAGIC[n]]];
    const bp = b.bp, how = bp < 11 ? 'Below anything the book builds for a named NPC.' : bp <= 13 ? 'Weaker than a player character. Lieutenants use 11 to 13.' : bp === 14 ? 'Slightly under a player character.' : bp <= 17 ? 'A match for one player character. Leaders use 15 to 17.' : bp <= 20 ? 'Stronger than any one player character. Supervillains start at 18.' : 'Can take on the whole group.';
    const ask = (k, l, cur) => `<div class="pick">${Object.entries(l).map(([v, t]) => `<button id="q-${k}-${v}" data-ask="${k}.${v}" aria-pressed="${cur === v}">${t[0]}</button>`).join('')}</div>`;
    const fits = n => u.magic && CASTS[u.magic][2].includes(n) ? `<em>suits ${CASTS[u.magic][1]}</em>` : '', rs = r => suit('race', r) ? `<em>suits ${suit('race', r)}</em>` : '', even = !b.race && ['attr', 'skill', 'magic', 'res'].every(k => S[k] === 3) && bp === 15;
    return `${!u.seen.length ? '<div class="card line"><span>First time, or been a while? The primer explains dice, steps and slots on one page.</span><button data-primer>Read the primer</button></div>' : ''}
      <label class="nm">Name<input id="f-name" data-k="name" value="${esc(b.name)}" placeholder="You can leave this until last" autocomplete="off"></label>
      <div class="t2"><section><h3 class="h4">What do they mostly do?</h3>${ask('do', DOES, u.do)}</section><section><h3 class="h4">Do they use magic?</h3>${ask('magic', CASTS, u.magic)}</section></div>
      <section id="f-bp"><h3 class="h4">How strong should they be?</h3><div class="pick">${[[12, 'less capable'], [15, 'a player’s equal'], [18, 'more powerful'], [21, 'takes on the group']].map(([n, t]) => `<button data-bp="${n}" id="bp${n}" aria-pressed="${bp === n}">${n}, ${t}</button>`).join('')}</div>
      <div class="bp">${stepper('bp', 'build points', bp, bp > 5, bp < 25)}<p>${how} ${pg('192, 196')}</p></div></section>
      <section>${hd('Share out the points', left('bp', 'build points', w.bpUsed, b.bp))}
      <table class="grid"><thead><tr><th>Costs</th>${[5, 4, 3, 2, 1].map(n => `<th scope="col">${n}</th>`).join('')}</tr></thead><tbody>
      <tr class="wide"><th scope="row">Race</th>${[5, 4, 3, 2, 1].map(n => `<td>${Object.keys(RACES).filter(r => RACES[r].slot === n).map(r => `<button id="r-${r}" data-race="${r}" aria-pressed="${b.race === r}">${r}${rs(r)}</button>`).join('')}</td>`).join('')}</tr>
      ${rows.map(([k, t, f]) => `<tr><th scope="row"><button class="link" id="sh-${k}" data-sm="${k}" data-jump>${t}</button></th>${[5, 4, 3, 2, 1].map(n => `<td><button id="s-${k}-${n}" data-slot="${k}.${n}" aria-pressed="${S[k] === n}">${f(n)}${k === 'magic' ? fits(n) : ''}</button></td>`).join('')}</tr>`).join('')}</tbody></table>
      <div class="slim"><h4>Race and its cost</h4><div class="pick">${Object.keys(RACES).map(r => `<button id="rs-${r}" data-race="${r}" aria-pressed="${b.race === r}">${r}, ${RACES[r].slot}${rs(r)}</button>`).join('')}</div></div></section>
      <section id="means"><h4>What the choices mean</h4><div class="pick sm">${['magic', 'attr', 'skill', 'res'].map(k => `<button id="sm-${k}" data-sm="${k}" aria-pressed="${sm === k}">${SLOTWORDS[k][0]}</button>`).join('')}</div>${meaning(sm)}</section>
      <div class="card">${even ? `${lbl('An even start.')} Everything but race is already at 3. That leaves exactly enough for a race that costs 3. A cheaper race leaves points to raise something else.` : `${lbl('What you have now.')} ${POOL.attr[S.attr]} points for attributes, ${POOL.skill[S.skill]} for skills, ${sc(POOL.res[S.res])} to spend, and ${MAGICWORDS[S.magic]}.`}</div>
      <p class="soft">A henchman or minion doesn't need a build. The book gives henchmen d10 + d8 and 14 health, and minions d6 + d6 and 8 to 12 health. ${pg(196)}</p>`;
  },
  race() {
    if (comparing && cmp.length > 1) return compare();
    const plus = o => Object.entries(o).map(([k, n]) => `${ATTRNAME[k] || k} ${n > 0 ? '+' : '−'}${Math.abs(n)}`);
    return `${cmp.length ? `<div class="card line"><span>${cmp.length === 1 ? `${esc(cmp[0])} is ready to compare. Add one or two more.` : `${esc(cmp.join(', '))}`}</span>${cmp.length > 1 ? '<button class="fill" data-cmpgo>Compare them</button>' : ''}<button data-cmpoff>Clear</button></div>` : ''}<div>${Object.keys(RACES).sort().map(r => {
      const d = RACES[r], x = RACEWORDS[r], all = {...d.a, ...d.s}, up = Object.fromEntries(Object.entries(all).filter(e => e[1] > 0)), dn = Object.fromEntries(Object.entries(all).filter(e => e[1] < 0)), me = b.race === r;
      return entry('race:' + r, r, esc(x[0]), `<span class="soft gr">${me ? '<b class="tick">Chosen</b>, ' : suit('race', r) ? `Suits ${suit('race', r)}, ` : ''}${many(d.slot, 'point')}</span>`, () => {
        const a = what(c => { c.race = ''; }), z = what(c => { c.race = r; }), min = ATTR.filter(k => d.a[k] < 0), rowsOf = [['Build points', `${a.bpUsed} of ${b.bp}`, z.bpUsed > b.bp ? `<span class="bad">${z.bpUsed} of ${b.bp}, ${z.bpUsed - b.bp} too many</span>` : `${z.bpUsed} of ${b.bp}${z.bpUsed === b.bp ? ', all spent' : ''}`], ...ATTR.filter(k => a.attr[k].val !== z.attr[k].val).map(k => [ATTRNAME[k], die(a.attr[k].val), die(z.attr[k].val)]), ...(a.health !== z.health ? [['Health', a.health, z.health]] : []), ...Object.keys(d.s).filter(s => a.skills[s].val !== z.skills[s].val).map(s => [s, die(a.skills[s].val), die(z.skills[s].val)]), ['Movement', '', z.move + ' m']];
        return `<div class="two"><div><h3 class="h4">Strengths</h3><p>${plus(up).length ? tell(plus(up).join(', ').replace(/([+−]\d)/, (m) => `${m} ${m === '+1' ? 'step' : 'steps'}`)) + '. ' : ''}${esc(x[2])}${!plus(up).length && !x[2] ? 'None.' : ''}</p></div><div><h3 class="h4">Drawbacks</h3><p>${plus(dn).length ? esc(plus(dn).join(', ').replace(/(−\d)/, m => `${m} ${m === '−1' ? 'step' : 'steps'}`)) + '. ' : ''}${dn.TOU ? 'Less health. ' : ''}${min.length ? `You must buy at least ${min.map(k => `${die(4 - 2 * d.a[k])} in ${ATTRNAME[k]}`).join(', ')}. ` : ''}${esc(x[3])}${!plus(dn).length && !x[3] ? 'None.' : ''}</p></div></div>
          <div class="two"><div><h3 class="h4">Suits</h3><p>${esc(x[1])}.</p></div></div><div class="rip"><h3 class="h4">What it ${me ? 'does' : 'would do'} to this NPC</h3><table class="ba"><tr><td></td><th scope="col">Without a race</th><th scope="col" class="soft">As ${/^[AEIOU]/.test(r) ? 'an' : 'a'} ${r}</th></tr>${rowsOf.map(l => `<tr><th scope="row">${l[0]}</th><td>${l[1]}</td><td>${l[2]}</td></tr>`).join('')}</table></div>
          ${r === 'Human' && me ? human() : ''}<div class="pick"><button class="fill" id="r-${r}" data-race="${r}"${me ? ' aria-pressed="true"' : ''}>${me ? 'Chosen' : 'Choose ' + r}</button><button id="c-${r}" data-cmp="${r}"${!cmp.includes(r) && cmp.length > 2 ? ' disabled' : ''}>${cmp.includes(r) ? 'Take out of the comparison' : 'Compare'}</button>${pg(d.p)}</div>`;
      });
    }).join('')}</div>${b.race === 'Human' && item !== 'race:Human' ? `<section class="card">${human()}</section>` : ''}`;
  },
  qual() {
    const chosen = (k, list, t) => `<section>${hd(t, ct(k, `${b[k].length} of 5 ${t}, ${many(k === 'assets' ? w.aSum : w.fSum, 'point')}`, b[k].length > 5 || (k === 'assets' ? w.net < -6 : w.net > 6)), k)}<div>${b[k].map((x, i) => {
      const d = list.find(z => z[0] === x.n) || ['', [2, 4, 6, 8], '', ''];
      return `<div class="row ql"><button class="gh" data-to="qual|e-${k}:${esc(x.n)}"><span class="gn">${esc(x.n)}</span><small>${esc(QUALWORDS[x.n]?.[1] || '')}</small></button><select id="f-${k}.${i}.r" data-k="${k}.${i}.r" data-n data-re aria-label="Rating of ${esc(x.n)}">${d[1].map(r => opt(r, x.r)).join('')}</select>${d[4] ? `<select id="f-${k}.${i}.pick" data-k="${k}.${i}.pick" data-re aria-label="Which one, for ${esc(x.n)}">${opt('', x.pick || '', 'Choose')}${d[4].map(o => opt(o, x.pick, ATTRNAME[o])).join('')}</select>` : d[5] || x.note ? inp(`${k}.${i}.note`, (d[5] || 'Note') + ', for ' + x.n, d[5] || 'Note') : '<span></span>'}<button class="x" data-rm="${k}.${i}" aria-label="Remove ${esc(x.n)}">×</button></div>`;
    }).join('') || '<p class="soft none">None yet.</p>'}</div></section>`;
    const spare = w.have - w.exUsed, line = w.net < 0 ? `Your Assets cost ${-w.net} more than your Flaws give. ${-w.net > 6 ? 'The limit is 6.' : `${many(-w.net, 'attribute point')} will pay for that.`}` : w.have ? spare > 0 ? `${many(spare, 'spare Flaw point')}. Hold on to ${spare === 1 ? 'it' : 'them'}. You will be offered a use for ${spare === 1 ? 'it' : 'them'} on Attributes, Magic and Skills.` : 'All your spare Flaw points are in use.' : b.assets.length ? 'Your Flaws pay for your Assets exactly.' : '';
    const L = qk === 'assets' ? ASSETS : FLAWS, one = qk === 'assets' ? 'an asset' : 'a flaw', hit = L.filter(d => (qg === 'All' || QUALGROUPS[qk][QUALWORDS[d[0]][0]] === qg) && (d[0] + ' ' + QUALWORDS[d[0]].slice(1, 4).join(' ')).toLowerCase().includes(qq.toLowerCase().trim()));
    return chosen('assets', ASSETS, 'Assets') + chosen('flaws', FLAWS, 'Flaws') + (line ? `<div class="card" id="spare"><p>${line}</p>${w.have ? `<details data-d="spare"${opened.has('spare') ? ' open' : ''}><summary><span>Use them here instead</span></summary>${exRows()}</details>` : ''}</div>` : '') +
      `<section id="browse"><div class="pick"><button id="qk-assets" data-qk="assets" aria-pressed="${qk === 'assets'}">Assets, ${ASSETS.length}</button><button id="qk-flaws" data-qk="flaws" aria-pressed="${qk === 'flaws'}">Flaws, ${FLAWS.length}</button></div>
      <input id="qq" type="search" placeholder="Find ${one}" aria-label="Find ${one}" value="${esc(qq)}"><div class="pick sm">${['All', ...QUALGROUPS[qk]].map((g, i) => `<button id="qg-${i}" data-qg="${esc(g)}" aria-pressed="${qg === g}">${g}</button>`).join('')}</div>
      <div>${hit.map(d => quality(qk, d)).join('') || `<p class="soft">Nothing matches. ${qg !== 'All' ? '<button data-qg="All">Look in every group</button>' : ''}</p>`}</div></section>`;
  },
  attr() {
    const row = a => { const x = w.attr[a], t = ATTRWORDS[a]; return entry('attr:' + a, ATTRNAME[a] + suits('attr', a), esc(t[0]) + (x.mod ? `. ${b.race && RACES[b.race].a[a] ? b.race : 'Bonus'} ${steps_(x.mod)}` : ''), `${stepper('attr.' + a, ATTRNAME[a], die(x.base), x.base > x.min, x.base < x.max)}<big>${die(x.val)}</big>`, () => `<p>${lbl('In play.')} ${esc(t[1])} ${pg(t[3])}</p><p>${lbl('How high.')} ${esc(t[2])}</p><p>${lbl('One step more.')} ${x.base < x.max ? `Buying ${die(x.base + 2)} costs 2 more points${x.mod ? ` and would make it ${die(x.val + 2)}` : ''}.${a === 'TOU' || a === 'WIL' ? ' It also adds 2 health.' : a === 'INT' ? ` It also adds ${2 * (w.un ? 4 : w.edu === 4 ? 9 : w.edu === 2 ? 7 : 5)} knowledge points.` : a === 'QUI' ? ' It also adds 1 m of movement.' : ''}` : 'This is as high as it can start.'}</p>`, 'at'); };
    return `${spareHere('attr')}<div class="card facts"><span>${lbl('Health')} ${w.health}</span><span>${wd('initiative', 'Initiative')} ${esc(w.init)}</span><span>${lbl('Movement')} ${w.race ? w.move + ' m' : 'needs a race'}</span></div>
      <section>${hd('Buy the dice', left('attr', 'attribute points', w.aUsed, w.aHave))}<p>Each die costs its own size, so a d8 costs 8. ${b.race ? `Your ${b.race} ${wd('step', 'steps')} are added free in the last column.` : 'A race adds its steps free in the last column.'}</p>
      ${[['Body', ['STR', 'DEX', 'QUI', 'TOU']], ['Mind', ['INT', 'AWR', 'WIL', 'CHA']]].map(([t, l]) => `<div><div class="grp"><span>${t}</span><i class="cols2"><span>you buy</span><span>with race</span></i></div>${l.map(row).join('')}</div>`).join('')}</section>`;
  },
  magic() {
    const m = w.S.magic;
    if (m <= 1 && !w.mUsed && !b.spells.length) return `<div class="card"><p>This NPC is a Null. No spells, no schools, and magic items don't work for them. To change that, raise Magic on Slots. ${pg(24)}</p></div>`;
    if (m === 2 && !w.mHave && !w.mUsed && !b.spells.length) return `${spareHere('magic')}<div class="card"><p>This NPC is Mundane, with no spells or schools. Simple magic items still work, such as a flaming sword. Two spare Flaw points would buy a school point. ${pg(24)}</p></div>`;
    const closed = s => m < 5 && s === 'Conjuration' && !w.mast[s];
    return `${spareHere('magic')}<section>${hd('Schools', left('mast', 'school points', w.mUsed, w.mHave))}<div>${SCHOOLS.map(s => `<div class="row sch" id="e-school:${s}"><span>${s}${suits('school', s)}<br><small class="soft">${SCHOOLWORDS[s]}</small></span>${closed(s) ? '<span class="soft">Closed</span>' : `<select id="f-mast.${s}" data-k="mast.${s}" data-n data-re aria-label="Level in ${s}">${[[0, 'Forbidden'], [1, 'Adept, 1 point'], [2, 'Practitioner, 2 points'], [4, 'Master, 4 points']].map(([v, t]) => opt(v, w.mast[s], t)).join('')}</select>`}</div>`).join('')}</div></section>
      <details data-d="levels" class="card"${opened.has('levels') || !w.mUsed ? ' open' : ''}><summary><span>What the levels mean</span></summary><table class="w lv"><tr><th scope="col">Level<th scope="col">Costs<th scope="col">Strongest spell<th scope="col">Best skill die<th scope="col">Free skill points</tr><tr><th scope="row">Adept<td>1<td>Force 3<td>d6<td>None</tr><tr><th scope="row">Practitioner<td>2<td>Force 6<td>d12<td>2</tr><tr><th scope="row">Master<td>4<td>No limit<td>No limit<td>4</tr></table><p class="soft">${m === 3 ? 'With 3 points: one Practitioner and one Adept, or three Adepts.' : m === 4 ? 'A Mage can be Master of one school only.' : m === 5 ? 'A Conjurer needs at least Adept in all five schools.' : ''} ${pg(25)}</p></details>
      ${spells()}`;
  },
  skill() {
    const used = s => w.skills[s].base > 0, mods = Object.keys(w.race?.s || {}).length > 0, d12 = SKILLS.flatMap(g => g[1]).filter(s => w.skills[s].base >= 12).length, d10 = SKILLS.flatMap(g => g[1]).filter(s => w.skills[s].base === 10).length, word = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n] || n;
    const best = d12 ? `${word(d12)} d12 of one, and ${word(d10)} d10${d10 === 1 ? '' : 's'} of two` : `${word(d10)} d10${d10 === 1 ? '' : 's'} of four, or raise one to d12 and keep two`;
    const row = s => { const x = w.skills[s], t = SKILLWORDS[s], L = SCHOOLS.includes(s) ? LEVELS[w.mast[s]][1] : 12, A = w.attr[t[2]], B = t[4] && w.attr[t[4]]; return entry('skill:' + s, s + (x.mod ? ` <small class="soft">${steps_(x.mod)}</small>` : ''), esc(t[0]) + (SCHOOLS.includes(s) ? L ? `. ${x.off ? `First ${x.off} points free` : ''}${L < 12 ? 'Adept stops at d6' : ''}` : '. Needs the school first' : ''), `${stepper('skills.' + s, s, x.base ? die(x.base) : 'none', x.base > 0, x.base < Math.min(12, L))}${mods ? `<big>${x.val && x.mod ? die(x.val) : ''}</big>` : ''}`, () => `<p>${lbl('In play.')} ${esc(t[1])} ${pg(t[5])}</p><div class="rip"><h4>What a roll looks like for this NPC</h4><p>${x.val ? `${s} ${die(x.val)} + ` : ''}${ATTRNAME[t[2]]} ${die(A.val)}${x.val ? '' : ', with no skill die to add'}. ${B ? `${esc(t[3])}, the GM may ask for ${ATTRNAME[t[4]]} ${die(B.val)} instead.` : ''} ${pg(42)}</p></div>${x.base ? `<p>${lbl(`How good is ${die(x.base)}?`)} That is ${DICEWORDS[x.base]}.</p>` : ''}${x.base < Math.min(12, L) ? `<p>Goes up one ${wd('step', 'step')} for ${what(c => { c.skills[s] = x.base + 2; }).skills[s].cost - x.cost || 'no'} more points.</p>` : ''}`, 'at'); };
    const groups = SKILLS.map((g, i) => [...g, i]).sort((a, c) => !!suit('group', c[0]) - !!suit('group', a[0]));
    const list = groups.map(([g, l, i]) => { const all = suit('group', g) || opened.has('g' + i) || !b.ui.do && i < 2, show = all ? l : l.filter(s => used(s) || suit('skill', s) || item === 'skill:' + s), rest = l.length - show.length; return `<div><div class="grp"><span>${g}</span><i>${suit('group', g) ? 'suits ' + suit('group', g) : l.some(used) ? `${l.filter(used).length} in use` : ''}</i></div>${show.map(row).join('')}${rest ? `<button class="foldb" id="gs-${i}" data-group="${i}"><span>${show.length ? `${rest} more` : many(rest, 'skill')}</span><i>⌄</i></button>` : ''}</div>`; }).join('');
    return `${spareHere('skill')}<section>${hd('Active skills', left('skill', 'skill points', w.sUsed, w.sHave))}<div class="card">${lbl('Your best dice:')} ${best}. Everything else can go up to d8. Race is added after that. ${pg(26)}</div>${list}</section>
    ${w.apt ? `<section id="apt"><h3>Aptitude</h3>${w.top ? `<p>Branches of ${esc(w.top)} at d12+d${w.aptUp}, ${w.aptUp} skill points each.</p><div class="sp">${[...new Set([...BRANCHES[w.top].split(','), ...b.branches])].map(n => `<label class="chk"><input type="checkbox" id="br-${esc(n)}" data-branch="${esc(n)}"${b.branches.includes(n) ? ' checked' : ''}>${esc(n)}</label>`).join('')}</div>` : '<p class="soft">Raise one skill to d12, then choose its branches here.</p>'}</section>` : ''}
    <div class="lbl wait">Details that can wait</div>
    <section>${hd('Knowledge', left('know', 'knowledge points', w.kUsed, w.kHave))}<p>Things they know but can’t necessarily do. Someone can know everything about music and still play badly. Intelligence ${die(w.attr.INT.val)} gives ${w.kHave - w.E.know * 2} points. ${pg(26)}</p><div>${b.know.map((k, i) => `<div class="row kn">${inp(`know.${i}.n`, 'Subject', 'Subject')}${stepper(`know.${i}.r`, k.n || 'this subject', die(+k.r), k.r > 2, k.r < 12)}<button class="x" data-rm="know.${i}" aria-label="Remove ${esc(k.n || 'subject')}">×</button></div>`).join('')}</div><button id="addk" class="self" data-add="know">Add a subject</button></section>
    <section>${hd('Languages', left('lang', 'language points', w.lUsed, w.lHave))}<p>The native language is free at d8, which is fluent. Reading and writing is separate, and costs 2 points for each language. ${pg(26)}</p><div>${b.langs.map((l, i) => { const free = w.edu === 4 || w.edu === 2 && !i; return `<div class="row la">${inp(`langs.${i}.n`, 'Language', i ? 'Language' : 'Native language')}${stepper(`langs.${i}.r`, l.n || 'this language', die(+l.r), l.r > (i ? 2 : 8), l.r < 12)}<label class="chk"><input type="checkbox" id="f-langs.${i}.lit" data-k="langs.${i}.lit" data-re${l.lit || free ? ' checked' : ''}${free ? ' disabled' : ''}>Reads and writes</label>${i ? `<button class="x" data-rm="langs.${i}" aria-label="Remove ${esc(l.n || 'language')}">×</button>` : '<span></span>'}</div>`; }).join('')}</div><button id="addl" class="self" data-add="langs">Add a language</button></section>`;
  },
  res() {
    return `<section><h3>Lifestyle</h3><div class="pick">${Object.entries(LIFE).map(([l, c]) => `<button id="l-${l}" data-life="${l}" aria-pressed="${b.life === l}">${l}, ${c.toLocaleString('en-US')} sc</button>`).join('')}</div><p>${b.life ? `${lbl(esc(b.life) + '.')} ${tell(LIFEWORDS[b.life])}` : `How they live day to day. The book suggests 5% to 10% of the starting money, here ${sc(w.cash * .05)} to ${sc(w.cash * .1)}.`} ${pg(141)}</p></section>
    ${gear()}
    <section id="contacts">${hd('Contacts', `<span>${w.credit ? sc(w.credit) + ' free' : 'None free'}</span>`)}<p>${CONTACTWORDS} ${pg(194)}</p><div>${b.contacts.map((c, i) => `<div class="row co">${inp(`contacts.${i}.n`, 'Contact', 'Name or role')}${[['i', 'Influence'], ['l', 'Loyalty'], ['a', 'Ability']].map(([k, t]) => `<label>${t}<select id="f-contacts.${i}.${k}" data-k="contacts.${i}.${k}" data-n data-re>${[1, 2, 3, 4].map(n => opt(n, c[k])).join('')}</select></label>`).join('')}<span class="soft">${sc(w.cPrice(c))}</span><button class="x" data-rm="contacts.${i}" aria-label="Remove contact ${esc(c.n)}">×</button></div>`).join('')}</div><button id="addc" class="self" data-add="contacts">Add a contact</button></section>`;
  },
  done() {
    const by = {}; for (const h of houses) (by[h.king || 'No kingdom'] ||= []).push(h);
    const bad = rulesOf(w), spare = w.issues.filter(x => x.kind !== 'rule' && SPARE.test(x.text)), odd = w.issues.filter(x => x.kind !== 'rule' && !SPARE.test(x.text) && x.step !== 'done'), blankOnes = [['house', 'house'], ['title', 'title'], ['silhouette', 'silhouette'], ['notes', 'notes']].filter(([k]) => !b[k]).map(x => x[1]); if (!b.name.trim()) blankOnes.unshift('name');
    const to = x => /spare flaw .* to spend/.test(x.text) ? 'skill' : x.step; // where they are easiest to use
    const lines = l => l.map(x => `<div class="row chkl"><span>${esc(x.text)}${x.kind === 'rule' ? ` <small class="soft">${fix(x)}</small>` : ''}</span><button data-go="${to(x)}">Go to ${TAB[to(x)]}</button></div>`).join('');
    return `<div class="card check"><h3>${bad.length ? 'Before you finish' : 'Everything fits the rules'}</h3>${bad.length ? `<h4>To fix</h4>${lines(bad)}` : ''}${spare.length ? `<h4>Points you could still use</h4>${lines(spare)}` : bad.length ? '' : '<p>No points left over.</p>'}${odd.length ? `<h4>Worth a look</h4>${lines(odd)}` : ''}${blankOnes.length ? `<p>Still blank: ${blankOnes.join(', ')}. None of them are needed to save.</p>` : ''}${bad.length ? '<p class="soft">You can save the sheet anyway. It is your game.</p>' : ''}</div>
    <section><h3>House and title</h3><div class="cols wide2"><label>House<select id="f-house" data-k="house" data-re>${opt('', b.house, 'No house')}${b.house && !houseOf(b.house) ? opt(b.house, b.house, `${b.house}, not on the site now`) : ''}${Object.entries(by).map(([k, l]) => `<optgroup label="${esc(k)}">${l.map(h => opt(h.id, b.house, houseName(h))).join('')}</optgroup>`).join('')}</select></label>${b.house ? `<label>Kingdom<input value="${esc(houseOf(b.house)?.king || '')}" readonly tabindex="-1"></label>` : `<label>Nationality${inp('nation', 'Nationality')}</label>`}<label>Title or role${inp('title', 'Title or role')}</label></div>
    <p class="soft">These are the houses on your site. To add or rename one, use Houses on the Family Trees page.</p></section>
    <div><details data-d="looks"${opened.has('looks') ? ' open' : ''}><summary><span>Looks and beliefs</span></summary><div class="cols pad">${[['age', 'Age'], ['gender', 'Gender'], ['height', 'Height'], ['weight', 'Weight'], ['eyes', 'Eyes'], ['hair', 'Hair'], ['religion', 'Religion']].map(([k, t]) => `<label>${t}${inp(k, t)}</label>`).join('')}</div></details>
    <details data-d="face"${opened.has('face') ? ' open' : ''}><summary><span class="facel">${b.silhouette ? `<img src="../silhouettes/${esc(b.silhouette)}.webp" alt=""${b.silhouetteFlipped ? ' class="turn"' : ''}>` : ''}Silhouette</span></summary>
      <div class="pick pad"><button data-face="" aria-pressed="${!b.silhouette}">None</button><button data-turn aria-pressed="${!!b.silhouetteFlipped}">Face the other way</button></div>
      ${opened.has('face') ? Object.entries(FACES).map(([k, l]) => `<h4>${{woman: 'Women', man: 'Men', child: 'Children'}[k]}</h4><div class="faces">${l.map((n, i) => `<button id="face-${n}" data-face="bache-${n}" aria-pressed="${b.silhouette === 'bache-' + n}" aria-label="${{woman: 'Woman', man: 'Man', child: 'Child'}[k]} ${i + 1}"><img src="../silhouettes/bache-${n}.webp" alt="" loading="lazy"${b.silhouetteFlipped ? ' class="turn"' : ''}></button>`).join('')}</div>`).join('') : ''}</details></div>
    <section><label class="nm">Notes<textarea id="f-notes" data-k="notes" rows="8">${esc(b.notes)}</textarea></label><p class="soft">Notes are printed on the PDF. Their Flaws are a good place to start.</p></section>
    <section><p>Adding them to a family tree puts them on your site. They start hidden from every player, and their stats and notes go into your GM notes. The PDF is fillable, so you can still change it later.</p><div class="pick"><button id="tree" class="fill">Add to a family tree</button><button id="pdf2">Save PDF sheet</button></div></section>`;
  }
};
const human = () => `<div class="human"><h3>Human bonus</h3><div class="pick">${[['attr', '+1 step to an attribute'], ['skill', '4 skill points'], ['asset', 'A free Asset at 2']].map(([k, t]) => `<button id="h-${k}" data-human="${k}" aria-pressed="${b.human.pick === k}">${t}</button>`).join('')}</div>${b.human.pick === 'attr' ? `<label>Attribute<select id="f-human.attr" data-k="human.attr" data-re>${ATTR.map(a => opt(a, b.human.attr, ATTRNAME[a])).join('')}</select></label>` : ''}</div>`;
/* Two or three races side by side, as this NPC. The best in each row has a black box and a tick, so it never depends on color alone. */
function compare() {
  const W = cmp.map(r => what(c => { c.race = r; })), low = {Cost: 1}, rows = [['Cost', r => RACES[r].slot, r => many(RACES[r].slot, 'build point')], ...ATTR.map(a => [ATTRNAME[a], (r, i) => W[i].attr[a].val, (r, i) => die(W[i].attr[a].val)]), ['Health', (r, i) => W[i].health, (r, i) => W[i].health], ['Movement', (r, i) => W[i].move, (r, i) => W[i].move + ' m']];
  return `<section><div class="hd2"><h3>Side by side</h3><button data-cmpback>Back to all races</button></div><div class="scroll"><table class="cp"><thead><tr><td></td>${cmp.map(r => `<th scope="col">${r}</th>`).join('')}</tr></thead><tbody>${rows.map(([t, v, s]) => { const n = cmp.map(v), top = low[t] ? Math.min(...n) : Math.max(...n), same = n.every(x => x === n[0]); return `<tr><th scope="row">${t}</th>${cmp.map((r, i) => { const best = !same && n[i] === top; return `<td${best ? ' class="b"' : ''}>${best ? '<span class="tk" aria-hidden="true">✓</span><span class="sr">Best:</span> ' : ''}${s(r, i)}</td>`; }).join('')}</tr>`; }).join('')}
    <tr><th scope="row">Skills</th>${cmp.map(r => `<td>${Object.entries(RACES[r].s).map(([k, n]) => `${k} ${n > 0 ? '+' : '−'}${Math.abs(n)}`).join(', ')}</td>`).join('')}</tr><tr><th scope="row">Also</th>${cmp.map(r => `<td>${esc([RACEWORDS[r][2], RACEWORDS[r][3]].filter(Boolean).join(' '))}</td>`).join('')}</tr>
    <tr><th scope="row"><span class="sr">Choose</span></th>${cmp.map(r => `<td><button class="fill" data-race="${r}"${b.race === r ? ' aria-pressed="true"' : ''}>${b.race === r ? 'Chosen' : 'Choose'}<span class="sr"> ${r}</span></button></td>`).join('')}</tr></tbody></table></div><p class="soft">A black box with a tick marks the best in each row. The dice are this NPC’s, with the race added.</p></section>`;
}
/* One Asset or Flaw, with its ratings side by side and what each would do to the points. */
function quality(k, d) {
  const t = QUALWORDS[d[0]], i = b[k].findIndex(x => x.n === d[0]), mine = b[k][i], clash = d[0] === 'Bland' && b.flaws.some(x => x.n === 'Memorable') ? 'Not with Memorable' : d[0] === 'Memorable' && b.assets.some(x => x.n === 'Bland') ? 'Not with Bland' : '';
  const effect = r => { const z = what(c => { const at = c[k].find(x => x.n === d[0]); at ? at.r = r : c[k].push({n: d[0], r}); }), s = z.have - w.have, a = (POOL.attr[z.S.attr] + Math.min(0, z.net)) - (POOL.attr[w.S.attr] + Math.min(0, w.net)), p = [s && many(Math.abs(s), 'spare Flaw point'), a && many(Math.abs(a), 'attribute point')].filter(Boolean).join(' and ');
    return Math.abs(z.net) > 6 ? `<span class="bad">Your Assets and Flaws would differ by ${Math.abs(z.net)}. The limit is 6.</span>` : !p ? k === 'assets' ? 'Costs nothing extra.' : 'It goes towards your Assets.' : s > 0 || a > 0 ? `Gives back ${p}.` : `Uses ${p}.`; };
  const add = r => mine ? mine.r === r ? `<button id="a-${r}" data-rm="${k}.${i}">Remove</button>` : `<button id="a-${r}" data-rate="${k}.${i}.${r}">Change to ${r}</button>` : `<button id="a-${r}" class="fill" data-addq="${k}|${esc(d[0])}|${r}">Add${d[1].length > 1 ? ' at ' + r : ' ' + esc(d[0])}</button>`;
  const right = mine ? `<b class="tick">Chosen at ${esc(mine.r)}</b>` : clash || (d[1].length > 1 ? d[1].slice(0, -1).join(', ') + ' or ' + d[1].at(-1) : d[1][0]);
  return entry(k + ':' + d[0], esc(d[0]), esc(t[1]), `<span class="soft gr">${right}</span>`, () => `<p>${tell(t[2])} ${pg(d[2])}</p><p>${lbl('When it comes up.')} ${esc(t[3])}</p>${t[4] ? `<div class="two rates">${d[1].map(r => `<div><h4>At ${r}${mine?.r === r ? ', chosen' : ''}</h4><p>${esc(t[4][r])}</p>${mine?.r === r ? '' : `<p class="soft">${effect(r)}</p>`}${add(r)}</div>`).join('')}</div>` : `${mine ? '' : `<p>${lbl('What it ' + (k === 'assets' ? 'costs' : 'gives') + '.')} ${effect(d[1][0])}</p>`}<div class="pick">${add(d[1][0])}</div>`}${mine && !d[4] && !d[5] ? `<label>Note${inp(`${k}.${i}.note`, 'Note, for ' + d[0], 'Anything to remember about it')}</label>` : ''}`);
}
/* Spells, one entry for each effect. Its versions differ only in reach and force. */
function spells() {
  const cap = s => LEVELS[w.mast[s]][2], find = spq.trim().toLowerCase(), pool = SPELLS.map((f, i) => ({...f, i, s: CLASS[f.c]})), can = f => f.v.some(v => v.f <= cap(f.s));
  const open = SCHOOLS.filter(s => !able || w.mast[s]); if (!open.includes(sps)) { sps = open[0] || ''; spu = -1; }
  const word = f => !find || (f.v.map(v => v.n).join(' ') + ' ' + f.line + ' ' + f.does + ' ' + f.c).toLowerCase().includes(find), here = f => find ? word(f) : f.s === sps && (spu < 0 || f.u === spu);
  const all = pool.filter(here), show = able ? all.filter(can) : all, gone = all.length - show.length;
  return `<section id="spells">${hd('Spells', left('spell', 'spell points', w.spUsed, w.spHave))}<p class="soft">A spell costs its ${wd('force', 'force')}.${w.E.spell ? ` ${w.E.spell} of the ${w.spHave} points came from spare Flaw points.` : ''}</p>
      ${b.spells.length ? `<div class="mine"><b>Known</b>${b.spells.map((x, i) => `<span>${esc(x.n)} ${w.price(x)}<button class="xs" data-rm="spells.${i}" aria-label="Remove ${esc(x.n)}">×</button></span>`).join('')}</div>` : ''}
      <div class="find"><input id="spq" type="search" placeholder="Find a spell, or what it does" aria-label="Find a spell, or what it does" value="${esc(spq)}"><label class="chk"><input type="checkbox" id="able" data-able${able ? ' checked' : ''}>Only what this NPC can learn</label></div>
      ${!open.length ? '<p class="soft">Give at least one school a level to see its spells.</p>' : `${find ? '' : `<div class="pick sm">${open.map(s => `<button id="ss-${s}" data-sps="${s}" aria-pressed="${s === sps}">${s}</button>`).join('')}</div><div class="pick sm">${['Everything', ...SPELLUSE[sps]].map((t, i) => `<button id="su-${i - 1}" data-spu="${i - 1}" aria-pressed="${i - 1 === spu}">${t}</button>`).join('')}</div>`}
      <div>${show.map(f => spell(f, cap(f.s))).join('') || (gone ? '' : '<p class="soft">Nothing matches.</p>')}${gone ? `<p class="soft gone">${many(gone, 'spell')} hidden, because ${gone === 1 ? 'it is' : 'they are'} beyond this NPC. <button class="link" data-able>Show all</button></p>` : ''}</div>`}
      <h4>A spell of your own</h4><form id="ownsp" class="cols"><input id="os-n" placeholder="Name" aria-label="Your own spell"><select id="os-s" aria-label="School">${SCHOOLS.map(s => opt(s, '')).join('')}</select><select id="os-f" aria-label="Force">${[1, 2, 3, 4, 5, 6].map(n => opt(n, 1, 'Force ' + n)).join('')}</select><button>Add spell</button></form></section>`;
}
function spell(f, cap) {
  const at = v => b.spells.findIndex(x => x.n === v.n && x.c === f.c), n = f.v.filter(v => at(v) >= 0).length, cost = v => w.price({n: v.n, c: f.c, f: v.f}), l = f.v.map(cost), a = Math.min(...l), z = Math.max(...l);
  return entry('spell:' + f.i, esc(f.v[0].n), esc(f.line), `<span class="soft gr">${n ? `<b class="tick">${n} known</b>` : a === z ? many(a, 'point') : `${a} to ${z} points`}</span>`, () => `<p>${tell(f.does)} ${pg(f.p)}</p><p>${lbl('In play.')} ${esc(f.play)}${f.r ? ` ${lbl('To resist.')} ${esc(RESIST[f.r][0].toUpperCase() + RESIST[f.r].slice(1))}.` : ''}</p>${TWICE[f.v[0].n] ? `<p class="soft">${TWICE[f.v[0].n]}</p>` : ''}
    <div>${f.v.map(v => { const i = at(v), id = esc(f.c + '|' + v.n + '|' + v.f), far = v.f > cap; return `<div class="row ver"><span>${esc(v.n)}<small>${REACH[v.a]}</small></span><span>${many(cost(v), 'point')}</span>${i >= 0 ? `<button id="sp-${f.i}-${esc(v.n)}" aria-pressed="true" data-rm="spells.${i}" aria-label="Known, ${esc(v.n)}. Remove">Known</button>` : far ? `<span class="soft">Force ${v.f} is too high</span>` : `<button id="sp-${f.i}-${esc(v.n)}" data-learn="${id}" aria-label="Learn ${esc(v.n)}">Learn</button>`}</div>`; }).join('')}</div>`);
}
/* Everything that can be bought. */
const CATS = ['Weapons', 'Armor', ...new Set(GOODS.map(x => x.cat))], WEAPON = Object.fromEntries(WEAPONS.map(x => [x[0], x]));
const moneyText = () => w.left < 0 ? sc(-w.left) + ' over' : sc(w.left) + ' of ' + sc(w.cash) + ' left';
const moneyRule = () => w.left < 0 ? '' : w.left > w.cash * .1 ? `${lbl('Keep spending.')} ${sc(w.left - w.cash * .1)} more has to go before the rest can be kept as cash.` : `${lbl('Enough is spent.')} ${sc(w.left)} is left, and up to ${sc(w.cash * .1)} can be kept as cash.`;
const kinds = g => g.k === 'w' ? [['d', 'Damage'], ['p', 'AP'], ['g', 'Range'], ['t', 'Special']] : g.k === 'a' ? [['d', 'Roll'], ['x', 'Dex'], ['s', 'Skill'], ['e', 'Drain'], ['o', 'Conceal']] : [];
const bought = n => b.gear.filter(g => g.n === n).reduce((s, g) => s + num(g.q), 0);
const buy = n => `<button data-buy="${esc(n)}" id="b-${esc(n)}" aria-label="Add ${esc(n)}">Add</button>`;
const have = n => bought(n) ? ` <small class="tick">${bought(n) === 1 ? 'bought' : bought(n) + ' bought'}</small>` : '';
const skillFor = k => k === 'Grenades' ? 'Thrown Weapons' : k;
function gear() {
  const find = gq.trim().toLowerCase(), hit = t => !find || t.toLowerCase().includes(find), most = Math.min(w.third, w.left), rich = c => !cheap || c <= most, on = c => find || gc === c;
  const armed = ARMS.some(([k]) => w.skills[skillFor(k)].base), fits = k => !armed || !skilled || w.skills[skillFor(k)].base; let poor = 0, unfit = 0;
  const pass = (n, c, k) => { if (k && !fits(k)) { unfit++; return false; } if (!rich(c)) { poor++; return false; } return true; };
  const arms = !on('Weapons') ? '' : ARMS.map(([k, p, line, l, all]) => { const r = Object.keys(l).filter(n => hit(n + ' ' + k + ' ' + l[n][2])).filter(n => pass(n, WEAPON[n][5], k)); return r.length ? `<div class="tb"><div class="th"><h4>${k}</h4><span>Damage</span><span>${/Thrown|Proj|Pist|Long|Heavy/.test(k) ? 'Range' : k === 'Grenades' ? '' : 'Reach'}</span><span>Price</span><span></span></div><p class="soft">${esc(line)} ${pg(p)}</p>${r.map(n => weapon(n, k, p, l[n], all)).join('')}</div>` : ''; }).join('');
  const mail = !on('Armor') ? '' : ['Body', 'Head', 'Shield'].map(k => { const r = ARMOR.filter(x => ARMORWORDS[x[0]][0] === k && hit(x[0] + ' armor ' + ARMORWORDS[x[0]][1]) && pass(x[0], x[6])); return r.length ? `<div class="tb"><div class="th"><h4>${k === 'Shield' ? 'Shields' : k === 'Head' ? 'Helmets' : 'Body armor'}</h4><span>${k === 'Shield' ? 'Defense' : 'Stops'}</span><span>Skill</span><span>Price</span><span></span></div>${r.map(armor).join('')}</div>` : ''; }).join('');
  const rest = CATS.slice(2).filter(on).map(c => { const l = GOODS.filter(x => x.cat === c), gs = [...new Set(l.map(x => x.g))], one = !find && gs.includes(gg) ? gg : ''; return `${find || gs.length < 3 ? '' : `<div class="pick sm">${['Everything', ...gs].map(g => `<button data-gg="${esc(g)}" aria-pressed="${g === (one || 'Everything')}">${esc(g)}</button>`).join('')}</div>`}${gs.filter(g => !one || g === one).map(g => { const r = l.filter(x => x.g === g && hit(x.n + ' ' + g + ' ' + x.line) && pass(x.n, w.each(x))); return r.length ? `<div class="tb"><div class="th two2"><h4>${esc(g)}</h4><span>Price</span><span></span></div>${r.map(good).join('')}</div>` : ''; }).join('')}`; }).join('');
  const why = [unfit && `${many(unfit, 'weapon')} they have no skill for`, poor && `${many(poor, 'thing')} they can’t afford`].filter(Boolean).join(' and ');
  return `<section id="gear">${hd('Gear', ct('money', moneyText(), w.left < 0))}<div class="card"><p><span id="mrule">${moneyRule()}</span> No single item can cost over ${sc(w.third)}. ${pg(27)}</p></div>
    ${b.gear.length ? `<div class="mine"><b>Bought</b>${b.gear.map((g, i) => `<span><button class="link" id="g-${i}" data-ged="${i}" aria-expanded="${ged === i}">${num(g.q) === 1 ? '' : esc(g.q) + ' '}${esc(g.n || 'No name yet')}</button> ${sc(num(g.q) * w.each(g))}<button class="xs" data-rm="gear.${i}" aria-label="Remove ${esc(g.n)}">×</button></span>`).join('')}${b.gear[ged] ? edit(b.gear[ged], ged) : '<p class="soft">Tap one to change its name, number, price or stats.</p>'}</div>` : ''}
    <div class="find"><input id="gq" type="search" placeholder="Find a weapon, armor or item" aria-label="Find a weapon, armor or item" value="${esc(gq)}"><label class="chk"><input type="checkbox" id="cheap" data-cheap${cheap ? ' checked' : ''}>Only what they can afford</label>${armed && (find || gc === 'Weapons') ? `<label class="chk"><input type="checkbox" id="skilled" data-skilled${skilled ? ' checked' : ''}>Only weapons they have a skill for</label>` : ''}</div>
    ${find ? '' : `<div class="pick sm">${CATS.map((c, i) => `<button id="gc-${i}" data-gc="${esc(c)}" aria-pressed="${c === gc}">${esc(c)}</button>`).join('')}</div>${gc === 'Weapons' && !armed ? '<p class="soft">No weapon skill yet, so every kind is shown. A weapon without its skill is hard to use.</p>' : gc === 'Armor' ? `<p>Armor rolls its die to reduce damage. Skill is the penalty to moving and hiding while it is worn. ${pg(173)}</p>` : ''}`}
    <div class="shop">${arms + mail + rest || (why ? '' : '<p class="soft">Nothing matches. You can add it below as an item of your own.</p>')}${why ? `<p class="soft gone">Hidden: ${why}. <button class="link" data-allgear>Show all</button></p>` : ''}</div>
    <h4>Something of your own</h4><form id="addg" class="add"><input id="og-n" placeholder="Name" aria-label="Your own item" autocomplete="off"><input id="og-c" placeholder="Price" aria-label="Its price in schillings" inputmode="decimal" autocomplete="off"><button>Add item</button></form>
    <p class="soft">For a modified weapon or magitech cloth, add the ordinary one and change its price and stats. ${pg('165 to 176')}</p></section>`;
}
const edit = (g, i) => `<div class="edit"><div class="row ge">${inp(`gear.${i}.n`, 'Item', 'Item')}${inp(`gear.${i}.q`, 'Number of ' + g.n, '1', 'data-n inputmode="numeric"')}${inp(`gear.${i}.c`, 'Price each of ' + g.n, 'Price', 'data-n inputmode="decimal"')}${g.k ? `<div class="more">${kinds(g).map(([k, t]) => `<label>${t}${inp(`gear.${i}.${k}`, t + ' of ' + g.n)}</label>`).join('')}</div>` : ''}</div><div class="hd2"><p class="soft">Name, number, and price each in schillings.</p><button data-ged="${i}">Done</button></div></div>`;
const line = (key, n, cells, price, inside, small = '') => { const on = item === key; return `<div class="g${on ? ' on' : ''}" id="e-${esc(key)}"><div class="tr${small ? ' good' : ''}"><button class="gh" id="o-${esc(key)}" data-open="${esc(key)}" aria-expanded="${on}"><span class="gn">${esc(n)}${have(n)}</span>${small ? `<small>${esc(small)}</small>` : ''}</button>${cells.map(c => `<span>${esc(c || '–')}</span>`).join('')}<span>${sc(price)}</span>${buy(n)}</div>${on ? `<div class="in">${inside()}</div>` : ''}</div>`; };
/* Gear texts. @ is the NPC, [Ride] a link to that skill, {+1 Ride} what a step does to their die,
   {87} a page, and {STR} their own die. Everything else is escaped. */
const who = () => esc(b.name.trim() || 'This Character'), mine = s => w.skills[s]?.base ? w.skills[s].val : 0;
const toSkill = (s, t = s) => `<button type="button" class="link" data-to="skill|e-skill:${esc(s)}">${esc(t)}</button>`;
const shift = (s, n) => { const v = mine(s) || (n > 0 ? 6 : 8); return n > 0 ? `${mine(s) ? 'their' : 'a'} ${die(v)} becomes a ${die(v + 2 * n)}` : v + 2 * n < 2 ? `${mine(s) ? 'their' : 'a'} ${die(v)} drops below d2` : `${mine(s) ? 'their' : 'a'} ${die(v)} becomes a ${die(v + 2 * n)}`; };
const bonus = (s, n) => `their ${toSkill(s)} die counts as ${many(Math.abs(n), 'step')} ${n > 0 ? 'higher' : 'lower'} (${shift(s, n)})`;
function full(t){
  const told = new Set(), plain = x => { let h = esc(x.replace(/'/g, '’')); for (const [r, k] of GAME) if (!told.has(k) && r.test(h)) { told.add(k); h = h.replace(r, (m, a) => wd(k, a)); } return h; };
  const own = {STR: () => die(w.attr.STR.val), 'STR+2': () => die(w.attr.STR.val + 4), STRM: () => w.attr.STR.val, QUI: () => die(w.attr.QUI.val), MOVE: () => w.move, 'MOVE*': () => Math.floor(w.move * 1.5)};
  return t.split(/(@|\[[^\]]+\]|\{[^}]+\})/).map(x => {
    if (x === '@') return who(); if (x[0] === '[') return toSkill(x.slice(1, -1)); if (x[0] !== '{') return plain(x);
    const k = x.slice(1, -1), m = k.match(/^([+-]\d) (.+)$/); return own[k] ? own[k]() : m ? bonus(m[2], +m[1]) : pg(k);
  }).join('');
}
const said = l => { const m = l.match(/^([^.?]{2,40}[.?]) (.+)$/); return `<p>${m ? `${lbl(esc(m[1]))} ${full(m[2])}` : full(l)}</p>`; };
const saids = (...l) => l.flat().filter(Boolean).map(said).join('');
const teach = s => `<p>To add ${esc(s)} as a ${WAR.includes(s) ? 'weapon skill' : 'skill'} for ${who()}, return to ${toSkill(s, 'Skills')}.</p>`;
const WAR = SKILLS.find(g => g[0] === 'Combat')[1], call = n => ({'Grenade, Thunder Bomb': 'Thunder Bomb'}[n] || n.replace(/^Grenade, (.*)/, '$1 Grenade')), a_ = n => (/^[AEIOU]/i.test(n) ? 'an ' : 'a ') + n;
const REACH = /Thrown|Proj|Pist|Long|Heavy/, need = {Broadsword: [8, 2, 158], Mace: [8, 2, 159], Longbow: [10, 4, 162], Shortbow: [8, 4, 162]};
function hiding(n, by, why) {
  if (by === '') return 'Hiding it. The book gives no number for this one. The GM picks one from something of about the same size. {139}';
  if (by === 'x') return 'Hiding it. It is too big to hide under clothes. {139}';
  const own = /Dagger|Pistol|Bullwhip|Weapon Chain|Shuriken|Throwing Knife/.test(n), has = mine('Stealth'), size = Math.abs(by), roll = `When @ hides it under their clothes and someone looks for it, they roll [Stealth] against that person’s Perception`;
  if (!by) return `Hiding it. Conceal 0 means ${a_(n)} is neither easy nor hard to hide, because ${why}. ${roll}, with no step up or down. Under a long coat it is 1 step easier. {138, 139, 177}`;
  const s = shift('Stealth', by); return `Hiding it. Conceal ${by > 0 ? '+' : '−'}${size} means ${a_(n)} is ${by > 0 ? 'easy' : 'hard'} to hide, because ${why}. ${roll}, and their Stealth die counts as ${many(size, 'step')} ${by > 0 ? 'higher' : 'lower'}. ${s[0].toUpperCase() + s.slice(1)}. ${by > 0 ? size % 2 ? 'If they are patted down, only half of that counts.' : `If they are patted down, it is only ${many(size / 2, 'step')} higher.` : `If they are patted down, it is ${size * 2} steps lower. A long coat halves the problem.`} {138${own ? '' : ', 139'}${by < 0 ? ', 177' : ''}}`;
}
function seenWith(n, react, ok) {
  const t = {b: 'nobody will mind. People won’t think twice about it.', w: 'they will keep an eye on them.', c: 'they will grow wary.', h: 'they will expect trouble, and guards may step in.', g: 'it depends on the place. It is normal for a hunter and strange at a party.'}[react];
  return `If people see it. If people see @ with ${a_(n)} out in public, ${t}${ok ? ` ${/^the frontier/.test(ok) ? 'On' : 'In'} ${ok}, it is ordinary.` : ''} {157}`;
}
function weapon(n, k, p, [react, ok, say, hide, why, more], all) {
  const [, d, ap, reach, note, c] = WEAPON[n], s = skillFor(k), far = REACH.test(k), bomb = k === 'Grenades', heavy = k === 'Heavy Weapons', name = call(n), axe = n === 'Tomahawk', hit = axe ? 'd4' : d.replace(/ [BS]$/, ''), S = w.attr.STR.val;
  const reachs = reach ? reach.replace('STR/', 'Strength / ').replace(/^STR$/, 'Strength') + (/STR/.test(reach) ? ' m' : '') : '', small = SMALL.includes(n), both = BOTH.includes(n) || k === 'Polearms' || k === 'Longarms', swing = !both && !small && /^(Axes|Clubs)$/.test(k) && /^d\d+$/.test(hit);
  const harm = bomb || hit === 'Grape' || hit === 'Grenade' ? '' : !hit ? 'It does no damage.' : hit === 'd10 / d8' ? 'A hit does d10 damage with the axe side or d8 with the spear point.' : hit.includes('/') ? 'A hit does up to 2d8 damage, depending on the distance.' : `A hit does ${hit} damage${/ S$/.test(d) ? ', and all of it only stuns' : ''}.${/ B$/.test(d) && k !== 'Clubs' ? ' Half of it is a real wound, and the other half only stuns. {94}' : ''}`;
  const dice = far || bomb ? 'Dexterity' : 'Strength or Dexterity', skill = mine(s) ? `@ has ${die(mine(s))} in ${s}. To ${far ? /Thrown/.test(k) ? 'throw it' : 'shoot' : bomb ? 'throw it' : 'attack'}, they roll it together with their ${far || bomb ? `Dexterity die, a ${die(w.attr.DEX.val)}` : `Strength die, a ${die(S)}, or their Dexterity die, a ${die(w.attr.DEX.val)}`}.`
    : `@ does not have ${s} as one of their weapon skills. Using a weapon without the corresponding skill, in this case ${s}, is hard: they roll only their ${dice} die, with no skill die beside it, so a blunder is much more likely. {42}`;
  const arm = +(note.match(/Armor \+(\d)/) || [])[1], mail = ap ? `Against armor. It has armor piercing ${ap}, or AP ${ap} for short. Whatever the target’s armor rolls, ${ap} is taken off. If the armor rolls 5, it stops only ${5 - ap}. {87}` : arm ? `Against armor. It is bad at getting through. The target’s armor counts as ${arm} higher than it rolls. Against someone without armor, that makes no difference. {87}` : '';
  let dist = '';
  if ((far || axe) && reach) {
    const st = reach.match(/^STR\/?(\d)?$/), m = st ? Math.floor(S / (st[1] || 1)) : parseInt(reach), x2 = /Proj/.test(k) ? 2 : 1, th = axe || /Thrown/.test(k);
    dist = `How far. ${st ? `It depends on the arm that throws it. With their Strength of ${die(S)}, @ throws it` : 'It is'} at full accuracy up to ${m} m. Up to ${m * 2} m it is ${2 * x2} steps harder to hit, and up to ${m * 3} m ${4 * x2} steps.${th ? ' It doesn’t fly farther than that.' : ` Up to ${m * 5} m, it is ${6 * x2} steps harder.`} {92${th ? ', 93' : ''}}`;
  } else if (!far && reach && reach !== '3 m') { const r = parseInt(reach); dist = `How far. Its reach is ${reach}, so it hits someone ${r > 1 ? `${r - 1} or ${r} m away. Someone right beside them is too close for it, because the pole has no room to swing` : 'right beside them or 1 m away. That lets them hit people who can’t hit back yet'}. {157}`; }
  const hold = heavy || bomb || /Thrown|Proj/.test(k) ? '' : both ? 'In the hands. It needs both of them. With one hand it is 3 steps harder to use, and in a wrestling match it is no use at all, because there is no room for it. {94}' : small ? 'In the hands. It is small, so it is easier to use in a wrestling match, at 2 steps harder where larger weapons are 4. The other hand is free. {94}' : `In the hands. It takes one hand, so the other is free${/Pist/.test(k) ? '' : ' for a shield'}.${swing ? ` With both hands on it, the damage counts as 1 step higher: ${hit} becomes ${die(+hit.slice(1) + 2)}.` : ''} In a wrestling match it is 4 steps harder to use, because there is no room for it. {94}`;
  const min = need[n], able = min ? `Strong enough? It takes a Strength of d${min[0]} or more, because ${/bow/.test(n) ? 'the bow is hard to draw' : 'it is so heavy'}. Anyone weaker is ${min[1]} steps worse with it. @ has ${die(S)}, so ${S >= min[0] ? 'that is no problem' : 'this affects them'}. {${min[2]}}` : '';
  return line('w:' + n, n, [d, reach], c, () => `<p>${full(say)} ${pg(p)}</p>${said('In play. ' + [harm, skill].filter(Boolean).join(' '))}${mine(s) ? '' : teach(s)}${saids(mail, able, dist, more ? more.split('\n') : [], hold, hiding(name, hide, why), seenWith(name, react, ok), `${k === 'Grenades' ? 'All grenades' : 'All ' + k.toLowerCase()}. ${all}`)}`);
}
function armor([n, d, dex, s, drain, hide, c]) {
  const [k, say, pass, why, more] = ARMORWORDS[n], pen = -parseInt(s) || 0, dr = parseInt(drain) || 0, D = w.attr.DEX.val, cap = dex ? +dex.slice(1) : 0, caster = w.S.magic > 2, shield = k === 'Shield';
  const stop = shield ? `In play. Any attack they parry or dodge is easier to stop: they add ${d[1]} to the roll. It doesn’t help against guns or spells, which are too fast. {172}` : k === 'Head' ? d ? `In play. It only counts when someone aims for the head. Then it rolls ${d}, and that much damage is stopped. {172}` : 'In play. It only counts when someone aims for the eyes. {174}' : `In play. When @ is hit, they roll ${d} for the armor, and that much damage is stopped. It doesn’t make them harder to hit. {87}`;
  const slow = pen ? `What it costs. ${k === 'Head' ? 'Noticing things and hiding are' : 'Acrobatics, Athletics and Stealth are'} ${many(pen, 'step')} harder${why ? `, because ${why}` : ''}. {173}` : '';
  const stiff = cap ? `Dexterity. While they wear it, their Dexterity counts as ${dex} at most. ${D > cap ? `@ has ${die(D)}, so this would hold them back.` : `@ has ${die(D)}, so they lose nothing.`} {173}` : '';
  const spells = dr ? `Magic. Every spell costs ${dr} more drain. ${caster ? 'That matters for @, because drain is what tires a caster out.' : '@ doesn’t cast spells, so it makes no difference to them.'} {173}` : '';
  const turn = shield && n !== 'Buckler' ? 'Set in front. They can also give up attacking and hold it against one side of the fight. Every attack from that side then has to go through the shield first. {172}' : '';
  const hidden = hide ? `Hiding it. ${pass}. When someone looks closely, they roll [Stealth] against that person’s Perception, but their Stealth die counts as ${hide} at most.${mine('Stealth') > +hide.slice(1) ? ` @ has ${die(mine('Stealth'))}, so this holds them back.` : ''} {173, 174}` : '';
  const people = `If people see it. ${k === 'Body' ? `People meet armor with fear, suspicion and hostility, because whoever wears it is a soldier or is expecting a fight. The heavier it is, the worse it gets${n === 'Cuirass' ? ', and a cuirass is the worst of all' : n === 'Buff Coat' ? ', so a leather coat is the mildest' : ''}.${hide && n !== 'Cuirass' ? ' As long as it passes for clothes, nobody knows.' : ''}` : 'A helmet or a shield says the same as body armor does: this person expects a fight. People are wary of that.' + (hide ? ' As long as it passes for an ordinary hat, nobody knows.' : '')} {172}`;
  return line('m:' + n, n, [shield ? d.replace('P +', ' / +').replace('D', '') : d, pen ? '−' + pen : 'none'], w.each({k: 'a', n, c}), () => `<p>${full(say)} ${pg('173, 174')}</p>${saids(stop, more, turn, slow, stiff, spells, hidden, k === 'Head' && pass && !hide ? `Hiding it. ${pass}.` : '', people, shield ? '' : `Wearing more. ${ARMORALL}`)}`);
}
function good(x) {
  const l = MORE[x.n], all = GROUPWORDS[x.g], text = l.join(' ') + (/^(Riding animals|Working animals|Vehicles|Flying)$/.test(x.g) ? all : ''), uses = [...new Set([...text.matchAll(/\[([^\]]+)\]|\{\+\d ([^}]+)\}/g)].map(m => m[1] || m[2]))].filter(s => s !== 'Stealth' && !mine(s));
  return line('i:' + x.n, x.n, [], w.each(x), () => `${saids(l)}${uses.length ? `<p>${who()} does not have ${uses.map(esc).join(' or ')} yet. To add ${uses.length > 1 ? 'them' : 'it'}, return to ${toSkill(uses[0], 'Skills')}.</p>` : ''}${said(`${x.g}. ${all}`)}<p>${pg(x.p)}</p>`, x.line);
}
function primerPage() {
  return `<div class="lead"><h2 tabindex="-1">How a character works</h2><button data-primer>Close</button></div><div id="body"><div class="t2">${PRIMER.map(([h, t, p]) => `<div class="card"><h3>${h}</h3><p>${t} ${pg(p)}</p></div>`).join('')}</div>
    <div class="card"><h3>One example</h3><table class="w"><tr><th scope="row">Race: Orc, 4 build points<td>Strength goes up 2 steps, free</tr><tr><th scope="row">Attributes slot 3<td>56 points to buy eight dice</tr><tr><th scope="row">Strength d8<td>Costs 8 points</tr><tr><th scope="row">With the Orc’s 2 steps<td>Strength is now d12</tr></table></div>
    ${bookCard()}
    <div class="pick"><button class="fill" data-primer>Start with Slots</button></div></div>`;
}

/* ---- painting ---- */
function paint(top) {
  const el = $('step'), back = hold(el), was = counters(), y = scrollY, i = STEPS.findIndex(s => s[0] === step), S = STEPS[i], guide = pref('guide') !== 'off';
  el.innerHTML = primer ? primerPage() : `<div class="lead"><h2 tabindex="-1">${S[1]}</h2><span><button class="link" data-guide>${guide ? 'Hide the guide' : 'Show the guide'}</button>${step === 'slots' && b.ui.seen.length ? '<button class="link" data-primer>Primer</button>' : ''}${pg(S[2])}</span></div><div id="body">${guide ? `<div class="guide">${['What it is.', 'Why it matters.', 'Do this now.'].map((t, n) => `<p>${lbl(t)} ${GUIDE[step][n]}</p>`).join('')}</div>` : ''}${fixes(step)}${VIEW[step]()}</div><div class="next">${i ? `<button data-go="${STEPS[i - 1][0]}">Back to ${STEPS[i - 1][1]}</button>` : '<span></span>'}${STEPS[i + 1] ? `<button class="fill" data-go="${STEPS[i + 1][0]}">Next, ${STEPS[i + 1][1]}</button>` : ''}</div>`;
  if (!top && scrollY !== y) scrollTo(0, y);
  if (!top) { back(); const now = counters(), more = [...now].filter(([k, t]) => was.has(k) && was.get(k) !== t).map(([, t]) => t); if (more.length) speak(more.join('. ')); }
  side();
}
/* The points left and the dice bought, to tell what a press has changed. */
const counters = () => new Map([...$('step').querySelectorAll('.num')].map(n => [n.lastElementChild.id, n.lastElementChild.getAttribute('aria-label').replace(/^Raise /, '') + ' ' + n.querySelector('output').textContent]).concat([...$('step').querySelectorAll('[data-ct]')].map(c => [c.id, c.firstChild.textContent.trim()])));
function side() {
  const cur = document.activeElement?.closest?.('#steps') ? document.activeElement.dataset.go : '';
  $('steps').innerHTML = STEPS.map(([k, t]) => { const [c, m, say] = mark(k); return `<button data-go="${k}"${k === step ? ' aria-current="step"' : ''}${c ? ` class="${c}"` : ''}>${t}${c ? `<i aria-hidden="true">${m}</i><span class="sr">, ${say}</span>` : ''}</button>`; }).join('');
  if (cur) $('steps').querySelector(`[data-go="${cur}"]`)?.focus();
  $('nm').textContent = b.name.trim() || 'No name yet';
  $('face').hidden = !b.silhouette; if (b.silhouette) { const u = `../silhouettes/${encodeURIComponent(b.silhouette)}.webp`; if ($('face').getAttribute('src') !== u) $('face').src = u; $('face').className = b.silhouetteFlipped ? 'turn' : ''; }
  const text = note ? `<span>${lbl(TAB[note.step] + '.')} ${note.html}</span><button data-go="${note.step}">Go back to ${TAB[note.step]}</button><button data-later>Leave it for now</button>` : '';
  $('note').hidden = !note; if ($('note').dataset.now !== text) { $('note').dataset.now = text; $('note').innerHTML = text; } // the same words aren't read out twice
  $('sel').setAttribute('aria-expanded', drawer); document.body.classList.toggle('drawn', drawer); if (drawer) { const y = $('drawer').scrollTop, back = hold($('drawer')); if ($('drawer').contains($('toasts'))) document.body.append($('toasts')); $('drawer').innerHTML = selections(); $('drawer').scrollTop = y; back(); } panel($('drawer'), drawer);
  leafs();
}
/* Beside the step where there is room. On a small screen the panel covers the page, so there it also keeps the keyboard inside. */
function panel(el, on) {
  const over = on && innerWidth <= 1000, was = el.open && el.matches(':modal');
  if (el.open && (!on || over !== was)) { if (el.contains($('toasts'))) document.body.append($('toasts')); el.close(); }
  el.hidden = !on; if (!on || el.open) return;
  if (over) { el.showModal(); el.focus(); } else el.setAttribute('open', '');
}
for (const k of ['drawer', 'book']) {
  $(k).addEventListener('cancel', e => { if (e.target === $(k)) e.preventDefault(); });
  $(k).addEventListener('close', () => { if ($(k).hidden || $(k).open) return; k === 'book' ? shut() : (drawer = false, side()); });
}
/* The page number pressed, to go back to when the rulebook closes. */
let asked = null;
function shut() { leaf = 0; side(); if (document.activeElement === document.body) (asked?.isConnected ? asked : $('step').querySelector(asked ? `[data-page="${asked.dataset.page}"]` : 'h2') || $('step').querySelector('h2')).focus({preventScroll: true}); }
/* The rulebook page beside the step. It is drawn again only when the page, size or room changes. */
function leafs() {
  const el = $('book'); panel(el, !!leaf); document.body.classList.toggle('read', !!leaf); if (!leaf) { el.innerHTML = ''; el.dataset.at = ''; return; }
  if (el.dataset.at === `${leaf}`) return; el.dataset.at = leaf;
  if (!el.firstChild) el.innerHTML = `<div class="hd2"><h2></h2><span class="ends"><a class="btn" target="npc-rulebook">Open in a new tab</a><button data-leaf="0">Close</button></span></div><div class="sheet" tabindex="0" role="region"><div class="leaf"><canvas role="img"></canvas></div><p class="soft" role="status"></p></div><div class="turns"><button data-leaf="-"></button><span><button data-zoom="-" aria-label="Smaller">−</button><button data-zoom="+" aria-label="Larger">+</button></span><button data-leaf="+"></button></div><p class="soft">Kept only in this browser. <button class="link" data-book="pick">Choose a different PDF</button></p>`;
  const [back, on] = el.querySelectorAll('.turns [data-leaf]'), c = el.querySelector('canvas'), say = el.querySelector('.sheet p'), room = el.querySelector('.sheet'), n = leaf;
  el.querySelector('h2').textContent = `Your rulebook, p. ${n}`; el.querySelector('.btn').href = `book.html#${n}`; back.textContent = `‹ p. ${n - 1}`; back.disabled = n < 2; on.textContent = `p. ${n + 1} ›`; for (const x of [c, room]) x.setAttribute('aria-label', `Rulebook page ${n}`);
  const [less, more] = el.querySelectorAll('[data-zoom]'); less.disabled = zoom <= 1; more.disabled = zoom >= 3;
  const slow = setTimeout(() => { say.textContent = `Opening page ${n}…`; }, 250);
  book.draw(c, n, Math.floor(room.clientWidth * zoom)).then(() => book.pages()).then(p => { clearTimeout(slow); if (leaf === n) { say.textContent = ''; on.disabled = n >= p; } }, e => { clearTimeout(slow); console.error(e); if (leaf === n) say.textContent = 'This page could not be opened. Choose the PDF again below.'; });
}
let wait = 0; addEventListener('resize', () => { if (!b) return; if (drawer) panel($('drawer'), true); if (!leaf) return; clearTimeout(wait); wait = setTimeout(() => { $('book').dataset.at = ''; leafs(); }, 200); });
/* Only what has been filled in, grouped by tab. Tapping a line goes to it. */
function selections() {
  const sk = SKILLS.flatMap(s => s[1]).filter(s => w.skills[s].base).sort((x, y) => w.skills[y].val - w.skills[x].val), was = blank(), group = (s, l) => l.length ? `<div><h3>${TAB[s]}</h3>${l.map(([t, v, el]) => `<button class="ln" data-to="${esc(s + '|' + (el || ''))}"><span>${esc(t)}</span><span>${esc(v)}</span></button>`).join('')}</div>` : '';
  const bought = ATTR.some(a => b.attr[a] !== was.attr[a]), began = b.race || b.ui.seen.includes('slots') || JSON.stringify(b.slots) !== JSON.stringify(was.slots);
  const h = group('slots', [...(b.name.trim() ? [['Name', b.name, 'f-name']] : []), ...(began ? [['Build points', b.bp, 'f-bp'], ...[['attr', 'Attributes'], ['skill', 'Skills'], ['res', 'Resources'], ['magic', 'Magic']].map(([k, t]) => [t, `${w.S[k]}${k === 'magic' ? ', ' + MAGIC[w.S.magic] : ''}`, `s-${k}-${w.S[k]}`])] : [])]) +
    group('race', b.race ? [[b.race, many(w.S.race, 'point'), 'e-race:' + b.race]] : []) + group('qual', [...b.assets.map(x => [x.n + (x.pick || x.note ? `, ${ATTRNAME[x.pick] || x.pick || x.note}` : ''), x.r, 'e-assets:' + x.n]), ...b.flaws.map(x => [x.n + (x.pick || x.note ? `, ${ATTRNAME[x.pick] || x.pick || x.note}` : ''), x.r, 'e-flaws:' + x.n])]) +
    group('attr', bought || b.ui.seen.includes('attr') ? [...ATTR.map(a => [ATTRNAME[a], die(w.attr[a].val), 'e-attr:' + a]), ['Health', w.health], ['Initiative', w.init], ...(w.race ? [['Movement', w.move + ' m']] : [])] : []) +
    group('magic', [...SCHOOLS.filter(s => w.mast[s]).map(s => [s, LEVELS[w.mast[s]][0], 'e-school:' + s]), ...b.spells.map(x => [x.n, w.price(x), 'spells'])]) +
    group('skill', [...sk.map(s => [s, die(w.skills[s].val), 'e-skill:' + s]), ...w.branches.map(x => [x.n, die(x.val), 'apt']), ...b.know.filter(k => k.n).map(k => [k.n, die(+k.r), `f-know.${b.know.indexOf(k)}.n`]), ...b.langs.filter(l => l.n).map(l => [l.n + (l.lit ? ', reads and writes' : ''), die(+l.r), `f-langs.${b.langs.indexOf(l)}.n`])]) +
    group('res', [...(b.life ? [['Lifestyle', b.life, 'l-' + b.life]] : []), ...b.gear.map((g, i) => [g.n || 'No name yet', (g.q > 1 ? g.q + ' at ' : '') + sc(w.each(g)), `f-gear.${i}.n`]), ...b.contacts.map((c, i) => [c.n || 'Contact ' + (i + 1), [c.i, c.l, c.a].join(', '), `f-contacts.${i}.n`]), ...(b.life || b.gear.length || b.contacts.length ? [['Cash', w.left < 0 ? sc(-w.left) + ' over' : sc(w.left), 'gear']] : [])]) +
    group('done', [['House', b.house && houseName(houseOf(b.house) || {name: b.house}), 'f-house'], ['Nationality', b.house ? '' : b.nation, 'f-nation'], ['Title', b.title, 'f-title'], ...['age', 'gender', 'height', 'weight', 'eyes', 'hair', 'religion'].map(k => [k[0].toUpperCase() + k.slice(1), b[k], 'f-' + k]), ['Notes', b.notes && 'written', 'f-notes']].filter(x => x[1]));
  return `<div class="hd2"><h2>Selections So Far</h2><button data-sel>Close</button></div>${h || '<p class="soft">Nothing yet. What you choose will collect here.</p>'}`;
}
/* The meaning of a game word, beside the word. */
let word = null;
function tip(t) {
  const el = $('tip'); word?.removeAttribute('aria-expanded'); if (!t || el.dataset.for === t.dataset.wd && !el.hidden) { el.hidden = true; word = null; return; }
  word = t; t.setAttribute('aria-expanded', 'true');
  const [n, s, p] = WORDS[t.dataset.wd], r = t.getBoundingClientRect(); el.dataset.for = t.dataset.wd; el.innerHTML = `${lbl(n + '.')} ${s} ${pg(p)}`; el.hidden = false; speak(el.textContent);
  el.style.left = Math.max(12, Math.min(r.left + scrollX, innerWidth - el.offsetWidth - 12)) + 'px'; el.style.top = r.bottom + scrollY + 6 + 'px';
}
const redo = () => { change(); paint(); };

/* ---- editing ---- */
document.addEventListener('input', e => {
  const t = e.target; if (!b) return;
  if (['spq', 'qq', 'gq'].includes(t.id)) { t.id === 'qq' ? qq = t.value : t.id === 'gq' ? gq = t.value : spq = t.value; const p = t.selectionStart, i = t.id; paint(); $(i).setSelectionRange(p, p); const n = $('step').querySelectorAll('.gh[data-open]').length; speak(n ? `${n} found.` : 'Nothing matches.'); return; }
  const k = t.dataset?.k; if (!k || t.type === 'checkbox' || t.tagName === 'SELECT') return;
  put(k, 'n' in t.dataset ? num(t.value.replace(/,/g, '')) : t.value); change(k); side();
  const l = step === 'res' && $('ct-money'); // the running total beside the prices
  if (l) { l.firstChild.textContent = moneyText() + ' '; l.classList.toggle('bad', w.left < 0); speak(moneyText()); $('mrule').innerHTML = moneyRule(); }
});
document.addEventListener('change', e => {
  const t = e.target; if (!b) return; const d = t.dataset;
  if ('able' in d) { able = t.checked; return paint(); } if ('cheap' in d) { cheap = t.checked; return paint(); } if ('skilled' in d) { skilled = t.checked; return paint(); }
  if (d.branch) { b.branches = b.branches.filter(x => x !== d.branch); if (t.checked) b.branches.push(d.branch); return redo(); }
  if (d.k && 're' in d) { put(d.k, t.type === 'checkbox' ? t.checked : 'n' in d ? num(t.value) : t.value); redo(); }
});
document.addEventListener('toggle', e => { const d = e.target.dataset?.d; if (!d || spq) return; const had = opened.has(d); e.target.open ? opened.add(d) : opened.delete(d); if (d === 'face' && e.target.open && !had) paint(); }, true);
document.addEventListener('keydown', e => {
  if (!b) return;
  // An explained word can hold page numbers. Tab goes from the word into them, and back.
  if (e.key === 'Tab' && word && !$('tip').hidden) { const l = [...$('tip').querySelectorAll('button')], i = l.indexOf(document.activeElement), to = document.activeElement === word && !e.shiftKey ? l[0] : i < 0 ? null : l[i + (e.shiftKey ? -1 : 1)] || word; if (to) { e.preventDefault(); to.focus(); if (to === word && !e.shiftKey) tip(); } return; }
  if (e.key !== 'Escape' || !(word || box || leaf || drawer)) return; e.preventDefault();
  if (word) { const t = word; tip(); return t.isConnected && t.focus(); } if (box) { const k = box; box = ''; paint(); return $('ct-' + k)?.focus(); } if (leaf) return shut(); drawer = false; side(); $('sel').focus();
});
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!b) return;
  if (e.target.closest('#book .btn')) return setTimeout(shut); // It moves to its own tab, and the room goes back to the step.
  if (t?.dataset.wd) return tip(t); if (!e.target.closest('#tip')) tip();
  if (box && !e.target.closest('.pop') && !t?.dataset.ct) { box = ''; if (!t) return paint(); $('pop')?.remove(); }
  if (!t) return; const d = t.dataset;
  if (t.id === 'nm') return go('slots', 'f-name');
  if (d.page) { asked = t.closest('#tip') ? word : t; const was = leaf; leaf = +d.page; drawer = false; tip(); side(); if (!was) speak(`Rulebook page ${leaf} is open beside the step. Escape closes it.`); $('book').querySelector('.sheet').scrollTo(0, 0); return; }
  if (d.leaf) { if (d.leaf === '0') return shut(); leaf += d.leaf === '+' ? 1 : -1; side(); if (t.disabled) $('book').querySelector('.sheet').focus(); $('book').querySelector('.sheet').scrollTo(0, 0); return; }
  if (d.zoom) { zoom = Math.max(1, Math.min(3, zoom + (d.zoom === '+' ? .5 : -.5))); $('book').dataset.at = ''; return leafs(); }
  if (t.id === 'sel' || 'sel' in d) { drawer = !drawer; if (drawer) leaf = 0; side(); if (!drawer) $('sel').focus(); return; }
  if (d.go) return go(d.go);
  if (d.to) { const [s, el] = d.to.split('|'); if (drawer && innerWidth <= 1000) drawer = false; if (/^f-(age|gender|height|weight|eyes|hair|religion)$/.test(el)) opened.add('looks'); return go(s, el); }
  if ('later' in d) { note = null; side(); return $('step').querySelector('h2').focus({preventScroll: true}); }
  if (d.ct) { box = box === d.ct ? '' : d.ct; paint(); const r = $('pop')?.getBoundingClientRect(); if (r && r.bottom > innerHeight) scrollBy(0, Math.min(r.bottom - innerHeight + 16, Math.max(0, r.top - 200))); return; }
  if ('primer' in d) { primer = !primer; paint(true); $('step').querySelector('h2').focus(); return scrollTo(0, 0); }
  if ('guide' in d) { pref('guide', pref('guide') === 'off' ? 'on' : 'off'); return paint(); }
  if (d.open) { const was = t.getBoundingClientRect().top; item = item === d.open ? '' : d.open; paint(); const n = $('o-' + d.open)?.getBoundingClientRect().top; if (n !== undefined) scrollBy(0, n - was); return; }
  if (d.ask) { const [k, v] = d.ask.split('.'); b.ui[k] = b.ui[k] === v ? '' : v; keep(); return paint(); }
  if (d.cmp) { cmp = cmp.includes(d.cmp) ? cmp.filter(r => r !== d.cmp) : [...cmp, d.cmp].slice(0, 3); return paint(); }
  if (d.sm) { sm = d.sm; paint(); if ('jump' in d) $('means').scrollIntoView({block: 'start'}); return; }
  if ('cmpgo' in d) { comparing = true; paint(); $('step').querySelector('[data-cmpback]')?.focus(); return scrollTo(0, 0); } if ('cmpback' in d) { comparing = false; paint(); return $('step').querySelector('[data-cmpgo]')?.focus(); } if ('cmpoff' in d) { cmp = []; return paint(); }
  if (d.qk) { qk = d.qk; qg = 'All'; item = ''; return paint(); } if (d.qg) { qg = d.qg; return paint(); }
  if (d.sps) { sps = d.sps; spu = -1; item = ''; return paint(); } if (d.spu) { spu = +d.spu; item = ''; return paint(); } if ('able' in d) { able = false; return paint(); }
  if (d.learn) { const [c, n, f] = d.learn.split('|'); b.spells.push({n, c, f: +f}); redo(); return toast(`${n} learned.`); }
  if (d.gc) { gc = d.gc; gg = ''; item = ''; return paint(); } if (d.gg) { gg = d.gg; return paint(); } if ('allgear' in d) { cheap = skilled = false; return paint(); }
  if (d.buy) { const x = b.gear.find(g => g.n === d.buy); if (x) x.q = num(x.q) + 1; else b.gear.push(ware(d.buy)); redo(); return toast(`${d.buy} added.`, 'Undo', undo); }
  if (d.ged) { ged = ged === +d.ged ? -1 : +d.ged; paint(); if (ged >= 0) $(`f-gear.${ged}.n`)?.focus(); return; }
  if (d.group) { const more = SKILLS[d.group][1].find(s => !$('o-skill:' + s)); opened.add('g' + d.group); paint(); return $('o-skill:' + more)?.focus({preventScroll: true}); }
  if (d.bp) { b.bp = +d.bp; return redo(); }
  if (d.slot) { const [k, n] = d.slot.split('.'); b.slots[k] = +n; return redo(); }
  if (d.race) { b.race = d.race; return redo(); }
  if (d.human) { b.human.pick = d.human; return redo(); }
  if (d.addq) { const [k, n, r] = d.addq.split('|'); b[k].push({n, r: +r}); redo(); return toast(`${n} added.`); }
  if (d.rate) { const [k, i, r] = d.rate.split('.'); b[k][i].r = +r; return redo(); }
  if ('face' in d) { b.silhouette = d.face; return redo(); }
  if ('turn' in d) { b.silhouetteFlipped = !b.silhouetteFlipped; return redo(); }
  if (d.life) { b.life = d.life; return redo(); }
  if (d.add) { b[d.add].push(d.add === 'know' ? {n: '', r: 2} : d.add === 'langs' ? {n: '', r: 2, lit: false} : {n: '', i: 1, l: 1, a: 1}); redo(); return $(`f-${d.add}.${b[d.add].length - 1}.n`)?.focus(); }
  if (d.rm) { const [k, i] = d.rm.split('.'), [x] = b[k].splice(+i, 1); if (k === 'gear') ged = -1; redo(); return toast(`${x.n || 'Row'} removed.`, 'Undo', undo); }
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
    const n = $('og-n').value.trim(); if (!n) return $('og-n').focus();
    const x = ware(n), c = $('og-c').value.replace(/,/g, '').trim(); if (c) x.c = num(c); b.gear.push(x); if (!c && !x.c) ged = b.gear.length - 1; redo(); toast(`${x.n} added.`); $(ged >= 0 ? `f-gear.${ged}.c` : 'og-n').focus();
  }
  if (e.target.id === 'ownsp') { const n = $('os-n').value.trim(); if (!n) return $('os-n').focus(); b.spells.push({n, s: $('os-s').value, f: +$('os-f').value}); redo(); }
});

/* What is put on the list for a name: the book's numbers when it knows the thing, or just the name. */
function ware(n) {
  const is = t => t.toLowerCase() === n.toLowerCase(), W = WEAPONS.find(x => is(x[0])), A = ARMOR.find(x => is(x[0])), G = GOODS.find(x => is(x.n));
  return W ? {k: 'w', n: W[0], q: 1, c: W[5], d: W[1], p: W[2], g: W[3], t: W[4], m: W[6]} : A ? {k: 'a', n: A[0], q: 1, c: A[6], d: A[1], x: A[2], s: A[3], e: A[4], o: A[5], m: A[7]} : {n: G ? G.n : n, q: 1, c: G ? G.c : 0};
}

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
  const {ui, ...x} = JSON.parse(JSON.stringify(b)), was = t.textContent; t.disabled = true; t.textContent = 'Making the sheet…';
  try {
    const kit = await ready(), bytes = await makeSheet(x, work(x), homeText(x), kit, await art(x));
    const name = (x.name || 'NPC').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim() || 'NPC';
    const a = Object.assign(document.createElement('a'), {download: name + '.pdf', href: URL.createObjectURL(new Blob([bytes], {type: 'application/pdf'}))});
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    const bad = STEPS.filter(s => rulesOf(work(x), s[0]).length).map(s => s[1]); toast(bad.length ? `Sheet saved. Still to fix: ${bad.join(', ')}.` : 'Sheet saved.');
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
    else if (b && !dirty && cast.get(id)?.saved > (b.saved || 0) && !document.activeElement?.closest('#step')) { b = fill(cast.get(id)); w = work(b); fresh(); paint(); }
    paintCast();
  } catch (e) {
    trouble(e, 'Your NPCs can\'t be reached. Check your connection. This page keeps trying.');
    if (!loaded) setTimeout(load, 5000);
  }
}
if (store.isGm()) { paintCast(); book.start().finally(load); }
else { state(''); $('cast').innerHTML = '<h2>For the GM only</h2><p>Sign in as GM on the <a href="../">Family Trees page</a> first, then come back.</p>'; }
size(); document.fonts?.ready.then(size);
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => { if (!store.isGm()) return; if (document.hidden) flush(); else if (loaded) load(); });
}
