/* What is showing, where it is kept, and what every press does. The nine parts work like those of the players'
   Character Creator, and share its smaller files. Around them stands the tracker. */
let R = {choose: true}, nations = [], cast = new Map(), gone = [], onTree = new Map(), settings = {people: [], words: {}}, rec = null, b = null, w = null;
let page = '', part = '', loaded = false;
let item = '', allRaces = false, comparing = [], quals = 'assets', qgroup = '', qfind = '', sfind = '', skills = 'all', opened = new Set(), school = '', spuse = -1, spfind = '', canlearn = true, gfind = '', gcat = '', ggroup = '', canbuy = true, tfind = '', tryN = 1, drawer = false, revisited = false;
/* The GM can change everything at any time. The players' pages ask this. */
const locked = () => false;

/* ---- saying things ---- */
let barText = '';
function bar_(html) { if (html === barText) return; barText = html; $('bar').hidden = !html; $('bar').innerHTML = html; }
const OFFLINE = 'You are offline. Your last changes are kept on this device and will be saved when you are back.';
const SIGNEDOUT = () => `Your sign-in has run out. Nothing is lost. Sign in again in another tab, and this page goes on by itself. <a href="${ROOT}" target="_blank" rel="noopener">Sign in</a>`;
const trouble = r => r.status === 401 || r.status === 404 && !r.error ? SIGNEDOUT() : r.status ? 'That could not be saved just now. Nothing is lost. The page keeps trying.' : OFFLINE;

/* ---- keeping an NPC ---- */
/* Their numbers and texts are saved apart from what the tracker knows, so that neither can undo the other. */
const BESIDE = ['track', 'done', 'tree', 'gone'], buildOf = d => Object.fromEntries(Object.entries(d).filter(([k]) => !BESIDE.includes(k)));
let past = [], now = '', lastKey = '', lastAt = 0, pend = {}, saving = null, wait = 0, tries = 0, touched = false;
const shot = () => { const {ui, saved, ...rest} = b; return JSON.stringify(rest); };
const settle = () => { past = []; now = b ? shot() : ''; lastKey = ''; };
const waiting = () => Object.keys(pend).length > 0;
/* Every change to the numbers and texts can be undone. Typing in one box counts as one change. */
function changed(key = '') {
  const s = shot();
  if (s !== now) { if (!key || key !== lastKey || Date.now() - lastAt > 8000) { past.push(now); if (past.length > 100) past.shift(); } now = s; lastKey = key; lastAt = Date.now(); }
  w = work(b, R); keep();
}
function later(patch) {
  pend = {...pend, ...patch, ...(patch.track ? {track: {...pend.track, ...patch.track}} : {})}; touched = true;
  store.keep(rec.id, pend); state('Saving…'); clearTimeout(wait); wait = setTimeout(flush, 800); top_();
}
function keep() { b.saved = Date.now(); const d = doc(); cast.set(rec.id, {...b, ...Object.fromEntries(BESIDE.filter(k => k in d).map(k => [k, d[k]]))}); later({build: b}); }
/* The tracker's side of an NPC. */
function track(patch) { const d = doc(); cast.set(rec.id, {...d, track: {...d.track, ...patch}}); later({track: patch}); }
/* The name, title, house or notes of an NPC, with or without numbers of their own. */
function plain(k, v) { if (b) { put(b, k, v); return changed(k); } cast.set(rec.id, {...doc(), [k]: v, saved: Date.now()}); later({build: buildOf(doc())}); }
function undo() { if (!past.length || !b) return; const ui = b.ui; b = tidy({...JSON.parse(past.pop()), ui}); now = shot(); lastKey = ''; w = work(b, R); keep(); paint(); toast('Your last change was undone.'); if (!past.length) $('home').focus(); }
async function flush() {
  clearTimeout(wait); if (saving) await saving; if (!waiting() || !rec) return true;
  const id = rec.id, sent = pend; pend = {};
  saving = store.call('npcs/' + id, 'PATCH', sent); const r = await saving; saving = null;
  if (r.ok) { tries = 0; if (!waiting()) { store.keep(id); state('Saved'); } bar_(''); return !waiting() || flush(); }
  pend = {...sent, ...pend, ...(sent.track || pend.track ? {track: {...sent.track, ...pend.track}} : {})}; state('Not saved');
  if (r.status === 404 && r.error) { bar_('This NPC was deleted somewhere else. Bring them back from the list of deleted NPCs in the tracker.'); return false; }
  if (r.status === 400) { bar_(esc(r.error)); return false; }
  bar_(trouble(r)); wait = setTimeout(flush, Math.min(30000, 4000 * ++tries)); return false;
}
/* Everything the site knows. What is being typed here is never replaced. */
async function load_() {
  const [a, n, s, p] = await Promise.all([store.call('npcs'), store.call('world/world/nations'), store.call('npc-tracker'), store.call('world/world')]);
  if (!a.ok) { bar_(a.status === 401 || a.status === 404 ? SIGNEDOUT() : `Your NPCs can’t be reached. Check your connection. <button type="button" data-again>Try again</button>`); return false; }
  if (!waiting() && !saving) {
    const old = rec && cast.get(rec.id); cast = new Map(Object.entries(a.npcs)); gone = a.deleted || [];
    if (rec && old && !cast.has(rec.id)) cast.set(rec.id, old); // deleted elsewhere: the next save says so
    else if (rec && b && cast.has(rec.id) && !document.activeElement?.matches('#main input,#main textarea') && JSON.stringify(tidy(buildOf(cast.get(rec.id)))) !== JSON.stringify(tidy(b))) { b = tidy(buildOf(cast.get(rec.id))); w = work(b, R); settle(); }
  }
  if (n.ok) nations = [...n.nations].sort((x, y) => x.name.localeCompare(y.name)); if (s.ok && !document.activeElement?.matches('[data-person],[data-word]')) settings = s; if (p.ok) onTree = new Map(p.people.map(x => [x.id, x]));
  if (!loaded) for (const [id, x] of store.kept()) if (cast.has(id)) { const r = await store.call('npcs/' + id, 'PATCH', x); if (r.ok) { cast.set(id, r.npc); store.keep(id); } } else store.keep(id);
  if (!waiting()) bar_(''); loaded = true; return true;
}
async function saveSettings() { const r = await store.call('npc-tracker', 'PUT', settings); if (!r.ok) { bar_(r.status === 400 ? esc(r.error) : trouble(r)); return false; } settings = {people: r.people, words: r.words}; bar_(''); state('Saved'); return true; }
const usedBy = f => { const x = [...cast].find(([i, d]) => i !== rec?.id && d.silhouette === f); return x ? nameOfNpc(x[1]) : [...onTree.values()].find(p => p.silhouette === f && p.id !== doc().tree?.id)?.name || ''; };

/* ---- the family tree ---- */
const TREE = {made: h => `They are on the family tree of ${h} now, hidden from the players.`, linked: h => `Somebody of that name was already on the family tree of ${h}, so the two are joined.`};
async function toTree(again, quiet) {
  if (!await flush()) return ''; const id = rec.id, r = await store.call(`npcs/${id}/tree`, 'POST', {again});
  if (!r.ok) { if (!quiet) toast(r.status ? r.error || 'That did not work. Try again.' : OFFLINE); return ''; }
  if (r.id) { const p = await store.call('world/world'); if (p.ok) onTree = new Map(p.people.map(x => [x.id, x])); const d = cast.get(id); if (d) cast.set(id, {...d, tree: {...d.tree, id: r.id}}); }
  return TREE[r.state]?.(houseName(r.house || '')) || '';
}

/* ---- the rulebook ---- */
/* A page number opens the GM's own rulebook beside the page, once they have chosen its PDF. */
pg = p => book.there ? `<span class="pg">p. ${esc(p).replace(/\d+/g, n => `<button type="button" data-page="${n}" aria-label="Open rulebook page ${n}">${n}</button>`)}</span>` : `<span class="pg">Rulebook p. ${esc(p)}</span>`;
let leaf = 0, zoom = 1, asked = null;
function pickBook() {
  const f = Object.assign(document.createElement('input'), {type: 'file', accept: '.pdf,application/pdf'});
  f.onchange = async () => {
    if (!f.files[0]) return; toast('Reading your rulebook…');
    try { const n = await book.keep(f.files[0]); $('book').dataset.at = ''; paint(); leafs(); toast(n < 200 ? `Kept, but it has only ${many(n, 'page')}. Is it the core rulebook?` : 'Page numbers now open your rulebook.'); }
    catch (e) { console.error(e); toast(e.message === 'load' ? 'The page viewer did not load. Check your connection and try again.' : e.name === 'QuotaExceededError' ? 'This browser has no room for the file.' : 'That PDF could not be opened.'); }
  };
  f.click();
}
/* Beside the page where there is room. On a small screen it covers the page, and keeps the keyboard inside. */
function panelOf(el, on) {
  const over = on && innerWidth <= 1000, was = el.open && el.matches(':modal'); if (el.open && (!on || over !== was)) el.close();
  el.hidden = !on; if (!on || el.open) return; if (over) { el.showModal(); el.focus(); } else el.setAttribute('open', '');
}
function shut() { leaf = 0; leafs(); if (document.activeElement === document.body) (asked?.isConnected ? asked : $('main').querySelector(asked ? `[data-page="${asked.dataset.page}"]` : 'h2') || $('main').querySelector('h2'))?.focus({preventScroll: true}); }
/* Drawn again only when the page, the size or the room changes. */
function leafs() {
  const el = $('book'); panelOf(el, !!leaf); document.body.classList.toggle('read', !!leaf); if (!leaf) { el.innerHTML = ''; el.dataset.at = ''; return; }
  if (el.dataset.at === `${leaf}`) return; el.dataset.at = leaf;
  if (!el.firstChild) el.innerHTML = `<div class="lead"><h2></h2><span class="pick"><a class="btn" target="npc-rulebook">Open in a new tab</a><button type="button" data-leaf="0">Close</button></span></div><div class="shown" tabindex="0" role="region"><div class="leaf"><canvas role="img"></canvas></div><p class="soft" role="status"></p></div><div class="turns"><button type="button" data-leaf="-"></button><span><button type="button" data-zoom="-" aria-label="Smaller">−</button><button type="button" data-zoom="+" aria-label="Larger">+</button></span><button type="button" data-leaf="+"></button></div>`;
  const [back, on] = el.querySelectorAll('.turns [data-leaf]'), c = el.querySelector('canvas'), note = el.querySelector('.shown p'), room = el.querySelector('.shown'), n = leaf;
  el.querySelector('h2').textContent = `Your rulebook, p. ${n}`; el.querySelector('.btn').href = `book.html#${n}`; back.textContent = `‹ p. ${n - 1}`; back.disabled = n < 2; on.textContent = `p. ${n + 1} ›`; for (const x of [c, room]) x.setAttribute('aria-label', `Rulebook page ${n}`);
  const [less, more] = el.querySelectorAll('[data-zoom]'); less.disabled = zoom <= 1; more.disabled = zoom >= 3;
  const slow = setTimeout(() => { note.textContent = `Opening page ${n}…`; }, 250);
  book.draw(c, n, Math.floor(room.clientWidth * zoom)).then(() => book.pages()).then(p => { clearTimeout(slow); if (leaf === n) { note.textContent = ''; on.disabled = n >= p; } }, e => { clearTimeout(slow); console.error(e); if (leaf === n) note.textContent = 'This page could not be opened. Choose the PDF again under Settings.'; });
}
$('book').addEventListener('cancel', e => { if (e.target === $('book')) { e.preventDefault(); shut(); } });
$('book').addEventListener('close', () => { if (!$('book').hidden && !$('book').open) shut(); });

/* ---- drawing ---- */
const words3 = () => ({bp: b.bp, twos: b.bp <= 15 ? ' The book advises only one 5 and only one 1.' : '', race: b.race ? 'You have chosen. You can still compare, or choose another one. The number in their Race slot follows.' : `Look at the ones their Race slot of ${b.slots.race} can buy, and choose one. If you choose another, their slot changes with it.`,
  mast: w.mHave, mastpoints: w.mHave === 1 ? 'Point' : 'Points', spell: w.spHave, most: ', and the book has them spend almost all of it', spend: 'Spend at least nine tenths, if you follow the book.'});
function partPage() {
  const i = PARTS.findIndex(p => p[0] === part), [k, , head, p, age, todo] = PARTS[i], f = words3(), fill = x => x.replace(/\{(\w+)\}/g, (m, y) => f[y] ?? ''), back = PARTS[i - 1], next = PARTS[i + 1], bad = revisited && k !== 'camp' ? wrong(k) : [];
  const noMagic = k === 'magic' && w.S.magic < 3 && !w.mUsed && !b.spells.length && !w.mHave;
  return `<h2>${head}</h2>${age && !noMagic ? `<div class="lead3"><p><b class="nt">In Age of Aether.</b> ${fill(age)}</p><p><b class="nt">What to do.</b> ${fill(todo)}</p><p class="soft">${pg(p)}</p></div>` : ''}${typeof chooseFor === 'function' ? chooseFor(k) : ''}${bad.length ? `<div class="fix"><h3>${many(bad.length, 'thing')} here ${bad.length === 1 ? 'doesn’t' : 'don’t'} follow the book</h3>${bad.map(x => `<p>${esc(SAY(x.text))} ${howTo(x)}</p>`).join('')}</div>` : ''}<div id="body">${VIEW[k]()}</div>${k === 'camp' ? '' : footLine(k)}
  <div class="next">${back ? `<button type="button" class="nt" data-go="${back[0]}">Back: ${back[1]}</button>` : '<button type="button" data-goto="map">From 1 to 9</button>'}<span class="pick">${next ? `<button type="button" class="fill nt" data-go="${next[0]}">Next: ${next[1]}</button>` : ''}</span></div>`;
}
function paint(fresh) {
  const main = $('main'), held = fresh ? null : keyOf(main.contains(document.activeElement) ? document.activeElement : null), y = scrollY, el = document.activeElement, sel = el?.matches?.('input[type=search],textarea,input:not([type])') ? [el.selectionStart, el.selectionEnd] : null;
  const pan = !fresh && panel ? [panel.from.dataset.t, [...main.querySelectorAll('.tm')].filter(x => x.dataset.t === panel.from.dataset.t).indexOf(panel.from), panel.el.contains(el)] : null; panel = null; hideTip();
  if (!loaded) return;
  const inC = page === 'c'; let html;
  try { html = inC ? VIEW[part] ? partPage() : PAGES[part]() : PAGES[page](); } catch (e) { console.error(e); html = '<h2>This page could not be shown</h2><p>Nothing is lost. Go to another part, or load the page again.</p>'; }
  main.dataset.page = page; main.innerHTML = html; const h = main.querySelector('h2'); if (h) h.tabIndex = -1;
  if (['c', 'terms'].includes(page)) markTerms(main); // The pages before step 1 explain their own words.
  top_();
  if (fresh) return;
  if (scrollY !== y) scrollTo(0, y);
  if (held) { const f = refocus(held); if (sel && f?.setSelectionRange && f.id === el.id) f.setSelectionRange(...sel); }
  if (pan) { const t = [...main.querySelectorAll('.tm')].filter(x => x.dataset.t === pan[0])[pan[1]]; if (t?.tagName === 'BUTTON') openPanel(t, !pan[2]); }
}
/* The bar at the top: the name, the nine parts, and what is left in each. */
function top_() {
  const inC = page === 'c' && b, own = inC || page === 't', nav = $('steps'), here = document.activeElement?.closest?.('#steps') ? document.activeElement.dataset.go : '';
  document.body.classList.toggle('open', !!inC); $('nm').hidden = !own; if (own) $('nm').textContent = nameOfNpc(doc());
  const f = inC && b.silhouette; $('face').hidden = !f; if (f) { $('face').src = `${ROOT}silhouettes/${encodeURIComponent(b.silhouette)}.webp`; $('face').className = b.silhouetteFlipped ? 'turn' : ''; }
  $('undo').hidden = !own || !b || !past.length; if (!own && page !== 'settings') state('');
  nav.hidden = !inC; $('where').hidden = !inC;
  if (inC) {
    const i = PARTS.findIndex(p => p[0] === part);
    nav.innerHTML = PARTS.map(([k, t], n) => { const been = b.ui.seen.includes(k), bad = k === 'camp' ? 0 : been ? wrong(k).length : 0, ok = k === 'camp' ? !!doc().done : been && !bad && !untouched(k); return `<button type="button" data-go="${k}"${k === part ? ' aria-current="step"' : ''}><b>${ok ? '✓' : n + 1}</b>${t}${ok ? '<span class="away">, finished</span>' : ''}${bad ? `<i>${bad}</i><span class="away"> to fix</span>` : ''}</button>`; }).join('');
    $('where').innerHTML = `<span>${i < 0 ? {sheet: 'Character Sheet', play: 'Checks at the table'}[part] || '' : `${i + 1} of 9: <b>${PARTS[i][1]}</b>`}</span><button type="button" id="all9" aria-expanded="${nav.classList.contains('all')}" aria-controls="steps">All nine</button>`;
    if (here) nav.querySelector(`[data-go="${here}"]`)?.focus({preventScroll: true});
  }
  const links = [['', 'NPC Tracker'], ['new', 'New NPC'], ['terms', 'Terms'], ['settings', 'Settings']], cur = document.activeElement?.closest?.('#links') ? keyOf(document.activeElement) : null;
  $('links').innerHTML = links.map(([k, t]) => `<button type="button" data-goto="${k}"${page === (k || 'list') ? ' aria-current="page"' : ''}>${t}</button>`).join('') + (inC ? `<button type="button" data-sheet aria-pressed="${drawer || part === 'sheet' && !!inC}">Character Sheet</button>` : '') + `<a href="${ROOT}">Family Trees</a>`; if (cur) refocus(cur);
  const on = drawer && inC && wideEnough() && !!VIEW[part]; $('drawer').hidden = !on; document.body.classList.toggle('drawn', on);
  if (on) { const y = $('drawer').scrollTop, k = $('drawer').contains(document.activeElement) ? keyOf(document.activeElement) : null; $('drawer').innerHTML = `<div class="lead"><h2>Character Sheet</h2><button type="button" data-sheet>Close</button></div>${sheet()}`; $('drawer').scrollTop = y; if (k) $('drawer').querySelector(k[0])?.focus({preventScroll: true}); }
  size();
}
const wideEnough = () => innerWidth > 1180;
const size = () => { const h = $('head').offsetHeight, low = innerWidth < 1000 || innerHeight < 560; document.body.style.setProperty('--hide', low ? -h + 'px' : '0px'); document.body.style.setProperty('--stick', $('top').offsetHeight - (low ? h : 0) + 'px'); };
let resizeWait = 0; addEventListener('resize', () => { clearTimeout(resizeWait); resizeWait = setTimeout(() => { if (page) top_(); }, 120); });

/* ---- where to go ---- */
const goto = h => { if ('#' + h === (location.hash || '#')) return route(); location.hash = h; };
const go = s => goto(`c/${rec.id}/${s}`);
let target = null, restore = 0;
const TITLES = {list: 'NPC Tracker', new: 'New NPC', settings: 'Settings', checks: 'How the game works', steps: 'Steps', map: 'From 1 to 9', terms: 'Age of Aether terms', sheet: 'Character Sheet', play: 'Checks at the table'};
async function route() {
  const [p = '', id = '', s = ''] = location.hash.slice(1).split('/'), was = [page, part, rec?.id]; $('links').classList.remove('on'); $('menu').setAttribute('aria-expanded', 'false'); $('steps').classList.remove('all'); $('toast').classList.remove('on'); $('toast').textContent = '';
  if (was[0] === 'list') restore = scrollY;
  if (p === 'c' || p === 't') {
    if (rec?.id !== id) { await letGo(); if (!openOne(id)) return; }
    if (p === 'c' && !b) return location.replace('#t/' + id);
    seenPart(was, s);
    page = p; if (p === 't') part = '';
    else {
      const S = Object.hasOwn(VIEW, s) || ['sheet', 'play'].includes(s) ? s : b.ui.last; revisited = b.ui.seen.includes(S);
      if (part !== S) { item = ''; comparing = []; qfind = sfind = spfind = gfind = qgroup = ''; allRaces = false; } part = S;
      if (VIEW[S] && b.ui.last !== S) { b.ui.last = S; keep(); }
    }
  } else { seenPart(was, ''); if (!['map', 'terms', 'checks', 'steps'].includes(p)) await letGo(); page = Object.hasOwn(PAGES, p) && !['sheet', 'play', 't'].includes(p) ? p : 'list'; part = ''; if (page === 'new') copyFrom = id; }
  document.title = `${page === 't' ? nameOfNpc(doc()) : page === 'c' ? VIEW[part] ? nameOf(part) : TITLES[part] : TITLES[page]} · NPC Creator`;
  const el = target; target = null; if (el) { const m = el.match(/^e-((race|attr|skill|gear|assets|flaws|spell):.+)$/); if (m) { item = m[1]; if (m[2] === 'assets' || m[2] === 'flaws') { quals = m[2]; qgroup = ''; } if (m[2] === 'race') allRaces = RACES[m[1].slice(5)]?.slot !== b.slots.race; if (m[2] === 'skill') { skills = 'all'; sfind = ''; } } if (el === 'e-know' || el === 'e-langs') opened.add(el.slice(2)); }
  paint(true);
  if (was[0] !== page || was[1] !== part || was[2] !== rec?.id || el) { const x = el && $(el); if (x) { const f = x.querySelector('button,input,select,summary,h3') || x; if (f.tagName === 'H3') f.tabIndex = -1; f.focus({preventScroll: true}); x.scrollIntoView({block: 'start'}); } else { const back = page === 'list' && was[0] === 't' && $('c-' + was[2])?.querySelector('button'); scrollTo(0, back ? restore : 0); if (was[0]) (back || $('main').querySelector('h2'))?.focus({preventScroll: true}); } }
}
/* A part that was open counts as looked at. From then on, what is wrong in it shows on its tab. */
function seenPart([p, s, id], next) { if (p === 'c' && b && rec?.id === id && VIEW[s] && s !== next && !b.ui.seen.includes(s)) { b.ui.seen.push(s); keep(); } }
/* Another NPC or the tracker opens. What changed on a finished NPC is brought to their family tree first. */
async function letGo() { if (!rec) return; const d = doc(), sync = touched && d.done && d.tree && d.house; const saved = await flush(); if (saved && sync) await toTree(false, true); if (saved) { rec = b = w = null; pend = {}; touched = false; settle(); } else { store.keep(rec.id, pend); clearTimeout(wait); late(rec.id, pend); rec = b = w = null; pend = {}; touched = false; } }
/* Saves that failed when the NPC was left go on being tried. */
function late(id, x) { setTimeout(async () => { if (rec?.id === id) return; const r = await store.call('npcs/' + id, 'PATCH', x); if (r.ok) { store.keep(id); bar_(''); } else if (r.status !== 404 || !r.error) late(id, x); }, 8000); }
const load = (src, id) => $(id) ? null : new Promise((ok, no) => { const s = Object.assign(document.createElement('script'), {src, id, onload: ok, onerror: () => { s.remove(); no(Error('load')); }}); document.head.append(s); });
function openOne(id) {
  const d = cast.get(id); if (!d) { page = 'none'; part = ''; $('main').innerHTML = '<h2 tabindex="-1">This NPC isn’t here</h2><p>They may have been deleted. You can bring them back from the tracker for 30 days.</p><div class="pick"><button type="button" data-goto="">NPC Tracker</button></div>'; top_(); return false; }
  rec = {id}; b = d.slots ? tidy(buildOf(d)) : null; w = b && work(b, R); opened = new Set([...opened].filter(x => /^(filters|gone|w\d+)$/.test(x))); school = ''; pend = {}; touched = false; settle(); state('Saved');
  const k = store.kept().find(([i]) => i === id); if (k) { pend = k[1]; if (pend.track) cast.set(id, {...d, track: {...d.track, ...pend.track}}); if (pend.build && b) { b = tidy(pend.build); w = work(b, R); settle(); } flush(); }
  return true;
}

/* ---- making NPCs ---- */
const newId = () => crypto.randomUUID();
async function add(d, where, quiet) {
  const id = newId(), x = {...d, saved: Date.now()}, r = await store.call('npcs/' + id, 'PUT', x);
  if (!r.ok) { if (!quiet) toast(r.status ? r.error || 'That did not work. Sign in again, then try once more.' : OFFLINE); return ''; }
  cast.set(id, x); if (where) goto(where.replaceAll('*', id)); return id;
}
/* The Build Points begin shared out evenly, so that nothing is over budget before the GM has chosen anything. */
const even = bp => Object.fromEntries(['attr', 'skill', 'race', 'magic', 'res'].map((k, i) => [k, Math.min(5, Math.floor(bp / 5) + (i < bp % 5 ? 1 : 0))]));
const fresh = (bp, extra = {}) => ({...tidy({...newBuild(), bp, slots: even(bp)}), ...extra});
function copyOf(id, on) {
  const x = tidy(buildOf(cast.get(id))), n = newBuild(), seen = [], take = (keys, ...tabs) => { for (const k of keys) n[k] = x[k]; seen.push(...tabs.filter(y => x.ui.seen.includes(y))); };
  n.ui = {seen, last: 'slots', role: x.ui.role};
  if (on('base')) take(['bp', 'slots', 'race', 'human'], 'slots', 'race'); if (on('attr')) take(['attr'], 'attr'); if (on('skill')) take(['mast', 'spells', 'skills', 'branches', 'know', 'langs'], 'magic', 'skill'); if (on('gear')) take(['gear', 'life'], 'res'); if (on('qual')) take(['assets', 'flaws', 'extra'], 'qual'); if (on('house')) take(['house', 'nation']);
  return tidy(n);
}

/* ---- PDFs ---- */
const files = many => new Promise(ok => { const f = Object.assign(document.createElement('input'), {type: 'file', accept: '.pdf,application/pdf', multiple: many}); f.onchange = () => ok([...f.files]); f.oncancel = () => ok([]); f.click(); });
async function upload(file) { if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') return 'isn’t a PDF'; if (file.size > 25 * 1024 * 1024) return 'is over 25 MB'; const id = newId(), r = await store.call('npc-pdfs/' + id, 'PUT', file); return r.ok ? {id, name: file.name} : r.status ? 'could not be uploaded' : 'could not be uploaded, because you are offline'; }
/* The numbers inside a sheet that this page made, or null for any other PDF. */
async function numbersIn(file) {
  await load(SHARED + 'pdf-lib.min.js', 'pdf-lib');
  try {
    const d = await PDFLib.PDFDocument.load(await file.arrayBuffer(), {updateMetadata: false}), info = d.context.lookup(d.context.trailerInfo.Info), {home = '', build} = JSON.parse(info.lookup(PDFLib.PDFName.of(SHEET.key)).decodeText());
    if (typeof build.name !== 'string' || typeof build.attr !== 'object') return null; const plainly = x => x.trim().replace(/^house\s+/i, '').toLowerCase(), h = nations.flatMap(n => n.houses).find(h => plainly(h) === plainly(home.split(',')[0]));
    const {track, done, tree, gone, ...x} = build;
    // The sheet prints the looks and the story in front of the notes. Here each has its own box again.
    const front = [x.looks && 'Appearance. ' + x.looks, x.person && 'Personality. ' + x.person, x.story].filter(Boolean).join('\n\n'); if (front && String(x.notes).startsWith(front)) x.notes = x.notes.slice(front.length).trim();
    return tidy({...x, family: '', house: h || x.house || '', nation: h ? homeOf(h) : ''});
  } catch { return null; }
}
/* The same NPC again, apart from what a PDF doesn't hold. */
const alike = (x, d) => { const text = y => JSON.stringify({...tidy(buildOf(y)), ui: 0, saved: 0, house: '', nation: '', family: '', secret: ''}); return !!d.slots && text(x) === text(d); };
async function fromPdfs() {
  const l = await files(true); if (!l.length) return; const bad = [], twin = []; let n = 0, i = 0;
  for (const f of l) {
    toast(`Reading ${++i} of ${l.length}…`); let x; try { x = await numbersIn(f); } catch { return toast('The PDF reader did not load. Check your connection and try again.'); }
    if (x && [...cast.values()].some(d => alike(x, d))) { twin.push(nameOfNpc(x)); continue; }
    const pdf = await upload(f); if (typeof pdf === 'string') { bad.push(`${f.name} ${pdf}`); continue; }
    if (await add({...(x || {name: f.name.replace(/\.pdf$/i, ''), title: '', notes: '', house: '', nation: ''}), track: {pdf}, done: Date.now()}, '', true)) n++; else { bad.push(`${f.name} could not be saved`); store.call('npc-pdfs/' + pdf.id, 'DELETE'); }
  }
  if (page !== 'list') goto(''); else paint(); toast([n && `${many(n, 'NPC')} added.`, twin.length && `Already here: ${twin.join(', ')}.`, bad.length && `Not added: ${bad.join(', ')}.`].filter(Boolean).join(' '));
}
async function attach() {
  const [f] = await files(false), id = rec?.id; if (!f || !id) return; toast('Uploading…'); const pdf = await upload(f); if (typeof pdf === 'string') return toast(`${f.name} ${pdf}.`); if (rec?.id !== id) return;
  const {pdf: was, oldPdf: old} = doc().track || {}; track({pdf, oldPdf: was || null}); if (old) store.call('npc-pdfs/' + old.id, 'DELETE'); paint(); toast('The PDF is attached.');
}

/* ---- changing the numbers ---- */
/* Makes a change. When it breaks a rule that wasn't broken before, "weigh" shows what would follow first. */
async function edit(fn, {weigh, yes = 'Change it', keepIt = 'Keep it as it is', after} = {}) {
  const c = JSON.parse(JSON.stringify(b)); fn(c); const n = tidy(c);
  if (weigh) {
    const was = new Set(w.issues.map(ruleKey)), z = work(n, R), bad = z.issues.filter(x => x.kind === 'rule' && !was.has(ruleKey(x)));
    if (bad.length) { const a = await ask(weigh, `${differenceTable(differences(b, n, R), 'Now', 'After')}<h3>What wouldn’t follow the book then</h3><ul>${bad.map(x => `<li>${esc(SAY(x.text))}</li>`).join('')}</ul><p>You may want that, and you can undo it afterwards.</p>`, [['yes', yes, 'fill'], ['', keepIt]]); if (a?.v !== 'yes') return; }
  }
  b = n; changed(); paint(); after?.(); tellPoints();
}
/* The numbers of this part, read out after a change. */
function tellPoints() {
  switch (part) {
    case 'slots': return say(`${w.bpUsed} of ${b.bp} Build Points spent.`);
    case 'qual': return say(w.net < 0 ? `${w.aHave} Attribute Points.` : `${w.have - w.exUsed} extra Flaw points left.`);
    case 'attr': return say(`${w.aHave - w.aUsed} Attribute Points left. Health ${w.health}.`);
    case 'magic': return say(`${w.mHave - w.mUsed} School Mastery Points and ${w.spHave - w.spUsed} Spell Points left.`);
    case 'skill': return say(`${w.sHave - w.sUsed} Active Skill Points, ${w.kHave - w.kUsed} Knowledge Skill Points and ${w.lHave - w.lUsed} Language Skill Points left.`);
    case 'res': return say(`${sc(w.left)} left.`);
  }
}
const setRace = r => c => { c.race = r; c.slots.race = RACES[r].slot; if (r !== 'Human') c.human.pick = ''; };
const setSlot = (k, n) => c => {
  const was = c.slots[k]; if (c.ui.swap) { const o = SLOTS.find(s => s !== k && c.slots[s] === n); if (o) c.slots[o] = was; }
  c.slots[k] = n; if (c.race && RACES[c.race].slot !== c.slots.race) c.race = '';
};
const useWay = l => c => { const order = [...SLOTS].sort((x, y) => c.slots[y] - c.slots[x]); order.forEach((s, i) => { c.slots[s] = l[i]; }); c.ui.swap = true; if (c.race && RACES[c.race].slot !== c.slots.race) c.race = ''; };
function step(k, s) {
  if (k === 'bp') return c => { c.bp = Math.max(5, Math.min(25, num(c.bp) + s)); };
  if (k.startsWith('attr.')) { const a = k.slice(5), v = w.attr[a].base + 2 * s; return c => { c.attr[a] = v; }; }
  if (k.startsWith('extra.')) return c => { c.extra[k.slice(6)] = Math.max(0, num(c.extra[k.slice(6)]) + s); };
  if (k.startsWith('skills.')) { const n = k.slice(7); return c => { const v = num(c.skills[n]) + 2 * s; if (v > 0) c.skills[n] = v; else delete c.skills[n]; }; }
  return c => put(c, k, num(at(c, k)) + 2 * s);
}

/* A press on anything. Each kind of button names what it does in one data attribute. */
const PRESS = {
  goto: v => goto(v), go: v => go(v), to: v => { const [s, el] = v.split('|'); if (s === part) { target = el; route(); } else { target = el; go(s); } },
  open: (v, t) => { const y = t.getBoundingClientRect().top; item = item === v ? '' : v; paint(); const n = document.querySelector(`[data-open="${CSS.escape(v)}"]`)?.getBoundingClientRect().top; if (n !== undefined) scrollBy(0, n - y); },
  races: v => { allRaces = v === 'all'; paint(); }, compare: v => { comparing = comparing.length ? [comparing[0], v].filter((x, i, l) => l.indexOf(x) === i) : [v]; if (comparing.length === 1) allRaces = true; paint(comparing.length > 1); if (comparing.length > 1) { scrollTo(0, 0); $('main').querySelector('h2').focus(); } else toast(`Now press Compare on another race.`); }, nocompare: () => { comparing = []; paint(); },
  race: v => { const was = b.race; if (was === v) return; comparing = []; edit(setRace(v), {weigh: was ? `Change ${was} to ${v}?` : '', yes: `Change to ${v}`, keepIt: `Stay ${an(was)}`, after: () => toast(`They are ${an(v)}. Their Race slot is ${RACES[v].slot}.`)}); }, human: v => edit(c => { c.human.pick = v; }),
  bp: v => edit(c => { c.bp = +v; }), change: v => { item = item === 'own:' + v ? '' : 'own:' + v; paint(); },
  slot: v => { const [k, n] = v.split('.'); edit(setSlot(k, +n), {weigh: k === 'race' && b.race && RACES[b.race].slot !== +n ? `Take ${b.race} away?` : ''}); }, way: v => edit(useWay(v.split(' ').map(Number))), role: v => edit(c => { c.ui.role = c.ui.role === v ? '' : v; }),
  quals: v => { quals = v; qgroup = ''; item = ''; paint(); }, qgroup: v => { qgroup = v; paint(); }, takeq: v => { const [k, n, r] = v.split('|'); edit(c => { const x = c[k].find(y => y.n === n); x ? x.r = +r : c[k].push({n, r: +r}); }, {after: () => toast(`${n} is taken, at ${r}.`)}); },
  mast: v => { const [s, n] = v.split('.'); edit(c => { c.mast[s] = +n; }, {weigh: +n < w.mast[s] ? `Lower ${s}?` : ''}); }, school: v => { school = v; spuse = -1; item = ''; paint(); }, spuse: v => { spuse = +v; item = ''; paint(); }, allspells: () => { canlearn = false; paint(); },
  learn: v => { const [c, n, f] = v.split('|'); edit(x => { x.spells.push({n, c, f: +f}); }, {after: () => toast(`${n} is learned.`)}); }, skills: v => { skills = v; paint(); }, group: v => { opened.add('g' + v); paint(); },
  life: v => edit(c => { c.life = v; }), gcat: v => { gcat = v; ggroup = ''; item = ''; paint(); }, ggroup: v => { ggroup = v; paint(); }, allgear: () => { canbuy = false; paint(); },
  buy: v => edit(c => { const x = c.gear.find(g => g.n === v); x ? x.q++ : c.gear.push(ware(v)); }, {after: () => toast(`${v} is on their list.`)}), less: v => edit(c => { const g = c.gear[v]; g.q > 1 ? g.q-- : c.gear.splice(v, 1); }),
  look: v => { canbuy = false; gfind = v; item = 'gear:' + v; paint(); const e = $('e-gear:' + v); e?.scrollIntoView({block: 'center'}); e?.querySelector('button').focus({preventScroll: true}); }, rate: v => { const [i, k, n] = v.split('.'); edit(c => { c.contacts[i][k] = +n; }); }, leave: () => edit(c => { c.ui.leave = !c.ui.leave; }),
  add: v => { const k = v === 'signs' ? 'langs' : v; if (k !== 'contacts') opened.add(k); edit(c => { c[k].push(v === 'know' ? {n: '', r: 2} : v === 'signs' ? {n: SIGNS, r: 2} : v === 'langs' ? {n: '', r: 2, lit: false} : {n: '', i: 1, l: 1, a: 1}); c.ui.leave = false; }, {after: () => { const i = b[k].length - 1; ($(`e-contact-${i}`) && k === 'contacts' ? $(`e-contact-${i}`).querySelector('input') : document.querySelector(`[data-k="${k}.${i}.n"]`) || document.querySelector(`[data-up="${k}.${i}.r"]`))?.focus(); }}); },
  rm: v => { const [k, i] = v.split('.'), x = b[k][i]; edit(c => c[k].splice(+i, 1), {weigh: k === 'assets' || k === 'flaws' ? `Give up ${x.n}?` : '', yes: 'Give it up', keepIt: 'Keep it', after: () => toast(`${x.n || 'It'} is off their list. Undo brings it back.`)}); },
  face: v => edit(c => { c.silhouette = v; }), turn: () => edit(c => { c.silhouetteFlipped = !c.silhouetteFlipped; }), try: v => { tryN = +v; paint(); },
  up: v => edit(step(v, 1)), dn: v => edit(step(v, -1)),
  sheet: () => { if (wideEnough() && page === 'c' && VIEW[part]) { drawer = !drawer; top_(); if (drawer) $('drawer').querySelector('button').focus(); else $('links').querySelector('[data-sheet]')?.focus(); } else go('sheet'); },
  pdf: async (v, x) => { const was = x.textContent; x.disabled = true; x.textContent = 'Making the sheet…'; try { await savePdf({...b, family: [b.house && houseName(b.house), b.house ? homeOf(b.house) : b.nation].filter(Boolean).join(', ')}, w); toast('The PDF sheet is saved.'); } catch (e) { console.error(e); toast(e.message === 'load' ? 'The sheet maker did not load. Check your connection and try again.' : 'The sheet could not be made.'); } x.disabled = false; x.textContent = was; x.focus(); },
  again: () => location.reload(), print: () => print(),
  /* the tracker */
  filter: v => { const [k, x] = v.split('|'); filter[k] = filter[k].includes(x) ? filter[k].filter(y => y !== x) : [...filter[k], x]; paint(); found(); },
  unfilter: () => { filter = noFilter(); paint(); $('q')?.focus(); found(); },
  tie: v => {
    const [id, k, x] = v.split('|'), ties = {...doc().track?.ties}, c = ties[id] || {kind: 'none', rating: 1, why: ''}, n = {kind: k === 'kind' ? x : c.kind, rating: k === 'rating' ? +x : c.rating || 1}; if (n.kind === c.kind && n.rating === c.rating) return;
    const from = {kind: c.kind, rating: c.rating}, log = [...doc().track?.log || []], l = log[0], at = Date.now(), same = (p, q) => p.kind === q.kind && (p.kind === 'none' || p.rating === q.rating);
    // Several presses in a row are one change of mind, so they make one line in the history.
    if (l && l.who === id && !l.note && at - l.at < 60000) { log[0] = {...l, to: n}; if (same(l.from, n)) log.shift(); } else log.unshift({at, who: id, from, to: n, was: c.why || '', note: ''});
    ties[id] = {...n, why: c.why || ''}; track({ties, log: log.slice(0, 200)}); paint(); say(saidTie(n, id));
  },
  unorg: v => { const l = [...doc().track?.orgs || []], [x] = l.splice(+v, 1); track({orgs: l}); paint(); toast(`They no longer work for ${orgName(x.house)}.`); },
  pdfs: () => fromPdfs(), attach: () => attach(), oldpdf: () => { const {pdf, oldPdf} = doc().track; track({pdf: oldPdf, oldPdf: pdf}); paint(); toast('The PDF from before is back.'); },
  totree: async () => { const x = await toTree(true); paint(); toast(x || 'That did not work. Try again.'); },
  finish: async (v, x) => {
    x.disabled = true; if (!b.ui.seen.includes('camp')) b.ui.seen.push('camp'); const at = Date.now(); keep(); cast.set(rec.id, {...doc(), done: at}); later({done: at});
    if (!await flush()) { x.disabled = false; return toast('Not saved yet. It is tried again by itself.'); }
    const said = b.house && homeOf(b.house) ? await toTree(true) : ''; goto('t/' + rec.id); setTimeout(() => toast(`${nameOfNpc(doc())} is in the tracker. ${said}`), 300);
  },
  make: (v, x) => { const [bp, rank] = v.split('|'); x.disabled = true; add(fresh(+bp, rank ? {track: {rank}} : {}), 'c/*/slots').then(id => { if (!id) x.disabled = false; }); },
  quick: (v, x) => { x.disabled = true; add({name: '', title: '', house: '', nation: '', notes: '', track: {...(v ? {quick: v} : {}), ...(v === 'henchman' ? {rank: 'Henchman'} : {})}, done: Date.now()}, 't/*').then(id => { if (!id) x.disabled = false; else setTimeout(() => document.querySelector('[data-plain="name"]')?.focus(), 100); }); },
  byname: () => add({name: filter.q.trim(), title: '', house: '', nation: '', notes: '', track: {}, done: Date.now()}, 't/*').then(id => { if (id) filter = noFilter(); }),
  numbers: async () => { const d = doc(); if (!await flush()) return toast('Not saved yet. Try again in a moment.'); const bp = {Lieutenant: 12, Leader: 16, Supervillain: 18}[d.track?.rank] || 15; b = tidy({...fresh(bp), ...buildOf(d), slots: even(bp)}); w = work(b, R); settle(); keep(); track({quick: ''}); cast.set(rec.id, {...doc(), done: undefined}); later({done: null}); go('slots'); },
  delete: async v => {
    const d = cast.get(v), a = await ask(`Delete ${esc(nameOfNpc(d))}?`, `<p>You can bring them back for 30 days.${d.tree && onTree.has(d.tree.id) ? ' They stay on their family tree.' : ''}</p>`, [['yes', 'Delete', 'fill'], ['', 'Keep']]); if (a?.v !== 'yes') return;
    if (rec?.id === v && !await flush()) return toast('Not saved yet. Try again in a moment.'); const r = await store.call('npcs/' + v, 'DELETE'); if (!r.ok) return toast(r.status ? 'That did not work. Try again.' : OFFLINE);
    store.keep(v); cast.delete(v); gone = [{id: v, name: d.name || ''}, ...gone]; if (rec?.id === v) { rec = b = w = null; pend = {}; touched = false; } opened.add('gone'); goto(''); setTimeout(() => toast(`${nameOfNpc(d)} is deleted. You can bring them back at the end of the tracker.`), 200);
  },
  restore: async v => { const r = await store.call(`npcs/${v}/restore`, 'POST', {}); if (!r.ok) return toast(r.status ? 'That did not work. Try again.' : OFFLINE); await load_(); paint(true); $('c-' + v)?.querySelector('button').focus(); toast('They are back.'); },
  /* settings */
  leaves: async v => { const p = settings.people[v]; p.gone ? delete p.gone : p.gone = true; if (await saveSettings()) paint(); },
  /* the rulebook */
  book: v => { if (v === 'pick') pickBook(); else book.forget().then(() => { leaf = 0; leafs(); paint(); toast('The rulebook was removed from this browser.'); }, () => toast('It could not be removed.')); },
  page: (v, x) => { asked = x; const was = leaf; leaf = +v; if (drawer) { drawer = false; top_(); } hideTip(); leafs(); if (!was) say(`Rulebook page ${leaf} is open beside the page. Escape closes it.`); $('book').querySelector('.shown').scrollTo(0, 0); },
  leaf: v => { if (v === '0') return shut(); leaf += v === '+' ? 1 : -1; leafs(); $('book').querySelector('.shown').scrollTo(0, 0); }, zoom: v => { zoom = Math.max(1, Math.min(3, zoom + (v === '+' ? .5 : -.5))); $('book').dataset.at = ''; leafs(); }
};
const found = () => say(page === 'list' ? many($('main').querySelectorAll('.npc').length, 'NPC') + ' shown.' : '');
document.addEventListener('click', e => {
  const x = e.target.closest('button'), head = !x && e.target.closest('.gt'); if (clickTerm(e)) return;
  if (e.target.closest('#book .btn')) return setTimeout(shut); // It moves to its own tab, and the room goes back to the page.
  if (head && !e.target.closest('.tm,.num,a') && !getSelection().toString()) return head.querySelector('[data-open]')?.click();
  if (!x || x.disabled || x.closest('#dlg')) return; if (x.getAttribute('aria-disabled') === 'true') { toast(x.dataset.why); return; }
  if (x.id === 'home') return goto(''); if (x.id === 'undo') return undo();
  if (x.id === 'menu') { const on = $('links').classList.toggle('on'); x.setAttribute('aria-expanded', on); size(); return; }
  if (x.id === 'all9') { const on = $('steps').classList.toggle('all'); x.setAttribute('aria-expanded', on); size(); return; }
  const soft = x.dataset.soft;
  for (const k in x.dataset) if (PRESS[k]) { PRESS[k](x.dataset[k], x); if (soft) toast(`Done, although the book says otherwise. ${soft}`); return; }
  if (typeof choosePress === 'function') choosePress(x);
});
const SEARCH = {q: v => { filter.q = v; }, qfind: v => { qfind = v; }, sfind: v => { sfind = v; }, spfind: v => { spfind = v; item = ''; }, gfind: v => { gfind = v; item = ''; }, tfind: v => { tfind = v; }};
document.addEventListener('input', e => {
  const x = e.target, d = x.dataset; if (SEARCH[x.id]) { SEARCH[x.id](x.value); clearTimeout(SEARCH.wait); SEARCH.wait = setTimeout(() => { paint(); say(many($('main').querySelectorAll('.g,.terms>div,.npc').length, 'entry', 'entries') + ' shown.'); }, 120); return; }
  if (!rec || x.type === 'checkbox' || x.tagName === 'SELECT') return;
  if (d.track) return track({[d.track]: x.value}); if (d.plain) { plain(d.plain, x.value); return top_(); }
  if (d.whyOf) return track({ties: {...doc().track?.ties, [d.whyOf]: {...doc().track?.ties?.[d.whyOf], why: x.value}}});
  if (d.log) return track({log: doc().track.log.map(l => String(l.at) === d.log ? {...l, note: x.value} : l)});
  if (d.k && b) { put(b, d.k, x.value); changed(d.k); }
});
document.addEventListener('change', async e => {
  const x = e.target, d = x.dataset; if (x.closest('#dlg')) return;
  if (d.only) { filter[d.only] = x.value; paint(); return found(); }
  if (d.person) { const p = settings.people[d.person]; if (!x.value.trim()) { x.value = p.name; return toast('Everyone needs a name.'); } p.name = x.value.trim(); return saveSettings(); }
  if (d.word) { settings.words = {...settings.words, [d.word]: x.value.trim()}; return saveSettings(); }
  if (!rec) return;
  if ('home' in d) { const h = x.value; if (b) return edit(c => { c.house = h; c.nation = homeOf(h); }); cast.set(rec.id, {...doc(), house: h, nation: homeOf(h)}); later({build: buildOf(doc())}); return paint(); }
  if (d.rank) { if (d.rank === 'own') track({rank: x.value}); else track({orgs: doc().track.orgs.map((o, i) => i === +d.rank ? {...o, rank: x.value} : o)}); return paint(); }
  if (!b) return;
  if ('canlearn' in d) { canlearn = x.checked; return paint(); } if ('canbuy' in d) { canbuy = x.checked; return paint(); } if ('swap' in d) return edit(c => { c.ui.swap = x.checked; });
  if (d.branch) return edit(c => { c.branches = c.branches.filter(y => y !== d.branch); if (x.checked) c.branches.push(d.branch); });
  if (d.k && (x.type === 'checkbox' || x.tagName === 'SELECT')) edit(c => put(c, d.k, x.type === 'checkbox' ? x.checked : x.value));
});
document.addEventListener('toggle', e => { const d = e.target.dataset?.d; if (!d) return; const had = opened.has(d); e.target.open ? opened.add(d) : opened.delete(d); if (d === 'face' && e.target.open && !had) paint(); }, true);
document.addEventListener('submit', async e => {
  const f = e.target; if (f.method === 'dialog') return; e.preventDefault();
  if (f.id === 'addown') { const n = $('own-n').value.trim(), c = num($('own-c').value.replace(/,/g, '')); if (!n) { $('own-n').focus(); return toast('Give it a name first.'); } edit(x => { x.gear.push({...ware(n), n, c, own: true, k: undefined}); }, {after: () => toast(`${n} is on their list. You decide what it costs and does.`)}); }
  if (f.id === 'addorg') {
    const v = $('org-n').value.trim(), h = nations.flatMap(n => n.houses).find(h => [h, houseName(h)].some(x => x.toLowerCase() === v.toLowerCase())) || v, l = doc().track?.orgs || []; if (!h) { $('org-n').focus(); return toast('Choose a house, or type a name.'); }
    if (l.some(o => o.house.toLowerCase() === h.toLowerCase())) return toast('They already work for them.'); track({orgs: [...l, {house: h, rank: ''}]}); paint(); document.querySelector(`[data-rank="${l.length}"]`)?.focus();
  }
  if (f.id === 'addpc') { const n = $('pc-n').value.trim(); if (!n) return $('pc-n').focus(); settings.people.push({id: newId(), name: n}); if (await saveSettings()) { $('pc-n').value = ''; paint(); $('pc-n').focus(); } else settings.people.pop(); }
  if (f.id === 'copy') { copyFrom = ''; add(copyOf($('copy-of').value, k => f.elements[k].checked), 'c/*/slots'); }
});
document.addEventListener('keydown', e => { if (e.key !== 'Escape' || $('dlg').open) return; if (escapeTerm()) return; if (leaf) { e.preventDefault(); return shut(); } if ($('links').classList.contains('on')) { $('menu').click(); return $('menu').focus(); } if ($('steps').classList.contains('all')) { $('all9').click(); return $('all9').focus(); } if (drawer && $('drawer').contains(document.activeElement)) PRESS.sheet(); });

/* ---- start ---- */
addEventListener('hashchange', route);
addEventListener('pagehide', () => { if (waiting()) flush(); });
addEventListener('online', () => { if (waiting()) flush(); });
addEventListener('resize', () => { if (leaf) { $('book').dataset.at = ''; leafs(); } });
/* What was changed on another device comes in by itself, but never while something is being typed. */
const catchUp = async () => { if (!loaded || document.hidden || saving || $('dlg').open) return; if (waiting()) return flush(); const typing = () => document.activeElement?.matches('#main input,#main textarea,#main select'); if (typing()) return; const was = JSON.stringify([[...cast], gone, settings, nations]); if (await load_() && !typing() && was !== JSON.stringify([[...cast], gone, settings, nations])) paint(); };
setInterval(catchUp, 45000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (waiting()) flush(); } else catchUp(); });
(async () => {
  if (!store.isGm()) { $('main').innerHTML = `<h2>Sign in first</h2><p>Sign in as the GM on the <a href="${ROOT}">Family Trees page</a>, then come back here.</p>`; return size(); }
  if (!await load_()) { $('main').innerHTML = '<h2>Your NPCs could not be loaded</h2>'; return size(); }
  await book.start(); await route(); size(); document.fonts?.ready.then(size);
})();
