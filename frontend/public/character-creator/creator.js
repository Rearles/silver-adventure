/* What is showing, where it is kept, and what every press does. */
let R = {}, story = {state: 'writing'}, list = [], gone = [], rec = null, b = null, w = null;
let page = '', part = '', mode = ''; // mode: '' for the player, 'gm' while the GM changes it, 'suggest' while the GM prepares a suggestion
let item = '', allRaces = false, comparing = [], quals = 'assets', qgroup = '', qfind = '', sfind = '', skills = 'all', opened = new Set(), school = '', spuse = -1, spfind = '', canlearn = true, gfind = '', gcat = '', ggroup = '', canbuy = true, tfind = '', tryN = 1, note = '', drawer = false, revisited = false;
const isGm = store.isGm();
/* Only somebody making a character can change it. While it waits, is approved, or the GM has it, it can only be read. */
const locked = () => !mode && (!rec || rec.state === 'waiting' || rec.state === 'approved' || !!rec.held);
const owner = () => isGm ? '' : store.name();

/* ---- saying things ---- */
let toastWait = 0;
const say = t => { $('told').textContent = ''; setTimeout(() => { $('told').textContent = t; }, 50); };
function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastWait); toastWait = setTimeout(() => { $('toast').classList.remove('on'); $('toast').textContent = ''; }, 7000); }
const state = t => { if ($('state').textContent !== t) $('state').textContent = t; };
let barText = '';
function bar_(html) { if (html === barText) return; barText = html; $('bar').hidden = !html; $('bar').innerHTML = html; }
const OFFLINE = 'You are offline. Your last changes are kept on this device and will be saved when you are back.';
const SIGNEDOUT = () => `Your sign-in has run out. Nothing is lost. Sign in again in another tab, and this page goes on by itself. <a href="${ROOT}" target="_blank" rel="noopener">Sign in</a>`;
/* A question that has to be answered first. Answers the pressed button's value, or '' for Escape. */
function ask(title, html, buttons) {
  const d = $('dlg'), was = keyOf(document.activeElement);
  d.innerHTML = `<form method="dialog"><h2 id="dlg-t" tabindex="-1">${title}</h2>${html}<div class="pick ends">${buttons.map(([v, t, cls]) => `<button value="${v}"${cls ? ` class="${cls}"` : ''}>${t}</button>`).join('')}</div></form>`;
  d.returnValue = ''; d.showModal(); d.querySelector('textarea,h2').focus();
  return new Promise(ok => { d.onclose = () => { const v = d.returnValue, typed = d.querySelector('textarea')?.value || ''; setTimeout(() => refocus(was)); ok(v && {v, typed}); }; });
}

/* ---- keeping the character ---- */
let past = [], now = '', lastKey = '', lastAt = 0, dirty = false, saving = null, wait = 0, tries = 0;
const shot = () => { const {ui, ...rest} = b; return JSON.stringify(rest); };
const settle = () => { past = []; now = shot(); lastKey = ''; dirty = false; clearTimeout(wait); };
/* Every change can be undone. Typing in one box counts as one change. */
function changed(key = '') {
  const s = shot();
  if (s !== now) { if (!key || key !== lastKey || Date.now() - lastAt > 8000) { past.push(now); if (past.length > 100) past.shift(); } now = s; lastKey = key; lastAt = Date.now(); }
  w = work(b, R); keep();
}
function keep() {
  if (mode === 'suggest') return top_();
  dirty = true; store.keep(rec.id, {rev: rec.rev, build: b}); state('Saving…'); clearTimeout(wait); wait = setTimeout(flush, 900); top_();
}
function undo() { if (!past.length || locked()) return; const ui = b.ui; b = tidy({...JSON.parse(past.pop()), ui}); now = shot(); lastKey = ''; w = work(b, R); keep(); paint(); toast('Your last change was undone.'); if (!past.length) $('home').focus(); }
/* Takes over what the site knows about the open character. The build only when nothing here is newer. */
function took(c, build = false) { const same = rec?.id === c.id; rec = c; const i = list.findIndex(x => x.id === c.id); if (i >= 0) list[i] = c; else if (same) list.push(c); if (build) { b = tidy(c.build); w = work(b, R); settle(); } }
async function flush() {
  clearTimeout(wait); if (saving) { await saving; } if (!dirty || !rec || mode === 'suggest') return !dirty;
  const id = rec.id, sent = JSON.stringify(b); dirty = false;
  saving = store.call('characters/' + id, 'PUT', {rev: rec.rev, build: b}); const r = await saving; saving = null;
  if (rec?.id !== id) return false;
  if (r.ok) { tries = 0; took(r.character); if (!dirty && JSON.stringify(b) === sent) { store.keep(id); state('Saved'); } bar_(banner()); return true; }
  dirty = true; state('Not saved');
  if (r.status === 409 && r.character) { await twoVersions(r.character); return !dirty; }
  if (r.status === 423) { await refresh(true); return false; }
  if (r.status === 404) { bar_('This character was deleted somewhere else. Bring it back from the list of your characters.'); return false; }
  if (r.status === 403) { notOpen(); return false; }
  if (r.status === 400) { bar_(esc(r.error)); return false; }
  bar_(r.status === 401 ? SIGNEDOUT() : r.status ? 'That could not be saved just now. Nothing is lost. The page keeps trying.' : OFFLINE);
  wait = setTimeout(flush, Math.min(30000, 4000 * ++tries)); return false;
}
/* The same character was changed in two places. Whoever is here chooses, and the other one is kept. */
let choosing = false;
async function twoVersions(theirs) {
  if (choosing) return; choosing = true; const mineNow = JSON.parse(JSON.stringify(b)), other = tidy(theirs.build), l = differences(other, mineNow, R);
  if (!l.length) { rec = {...theirs}; choosing = false; dirty = true; keep(); return; }
  const a = await ask('Which one do you want to keep?', `<p>This character was changed on another device a moment ago. The one you don’t choose is kept for 30 days among your deleted characters.</p>${differenceTable(l, 'On the other device', 'Here')}`, [['here', 'Keep the one here', 'fill'], ['there', 'Keep the other one']]);
  choosing = false; if (!a) { bar_('This character is open in two places, and your last changes here are not saved. <button type="button" data-versions>Compare them</button>'); return; }
  const r = await store.act(rec.id, 'copy', {build: a.v === 'here' ? other : mineNow});
  if (!r.ok) { bar_(r.status ? 'The other version could not be kept just now, so nothing was changed. <button type="button" data-versions>Compare them</button>' : OFFLINE); return; }
  bar_(''); if (a.v === 'here') { took(theirs); dirty = true; keep(); } else { took(theirs, true); store.keep(rec.id); state('Saved'); } paint();
}
/* What the site has now: an answer, a decision, or a change made elsewhere. */
async function refresh(force) {
  if (!rec || saving || choosing || mode) return; const id = rec.id, r = await store.call('characters/' + id); if (rec?.id !== id || saving || choosing) return;
  if (r.status === 401) return bar_(SIGNEDOUT()); if (!r.ok) return r.status === 403 ? notOpen() : undefined;
  const was = JSON.stringify([rec.state, rec.held, rec.comments, rec.questions, rec.suggestion, rec.allowed]), c = r.character, wasState = rec.state;
  if (c.rev !== rec.rev && dirty && !c.held && c.state === rec.state) return twoVersions(c);
  if (c.rev !== rec.rev && dirty && JSON.stringify(tidy(c.build)) !== JSON.stringify(b)) store.act(id, 'copy', {build: b}); // The GM's version counts now. What was typed here is kept.
  const newer = c.rev !== rec.rev || (dirty && (c.held || c.state === 'approved' || c.state === 'waiting') && force);
  if (newer && !dirty && document.activeElement?.matches('#main input,#main textarea') && !c.held && c.state === rec.state) return;
  took(c, newer); if (newer) store.keep(id);
  if (newer || was !== JSON.stringify([c.state, c.held, c.comments, c.questions, c.suggestion, c.allowed])) { paint(); if (c.state !== wasState) toast(`Now: ${STATES[c.state][0]}.`); else if (!c.held) say('Your GM changed or answered something here.'); }
  bar_(banner()); if (c.news && !document.hidden) seenNews();
}
const seenNews = () => rec.news && !mode && store.act(rec.id, 'seen').then(r => { if (r.ok) took(r.character); });
const banner = () => mode === 'gm' ? 'You are changing this character. The player can read it, but not change it, until you are done. <button type="button" data-gmdone>Done</button>' : mode === 'suggest' ? 'You are preparing a suggestion. Nothing changes until the player uses it. <button type="button" data-suggestsend>Send this suggestion</button> <button type="button" data-gmdone>Leave without sending</button>'
  : !rec || !page.startsWith('c') ? '' : rec.held ? 'Your GM is changing something here. You can keep reading, and it will be yours again when they close it.' : rec.state === 'waiting' && part !== 'send' ? `This character is waiting for your GM’s approval. <button type="button" data-takeback="${rec.id}">Take it back</button>` : rec.state === 'approved' && part !== 'play' && part !== 'send' ? 'Your GM has approved this character. To change something now, ask your GM.' : '';

/* ---- drawing ---- */
/* Finds the same button or box again after a redraw, so that the keyboard stays where it was. */
function keyOf(el) {
  if (!el || el === document.body || el.id === 'main') return null; if (el.id) return ['#' + CSS.escape(el.id)];
  const d = [...el.attributes].filter(a => a.name.startsWith('data-') && !['data-why', 'data-t'].includes(a.name)), home = el.closest('[id^="e-"],[id^="c-"]'), out = [];
  if (d.length) { const s = el.tagName.toLowerCase() + d.map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join(''); out.push(s); }
  if (el.matches('.tm')) { const all = [...document.querySelectorAll('#main .tm')].filter(x => x.dataset.t === el.dataset.t); out.push([el.dataset.t, all.indexOf(el)]); }
  if (home) out.push(`#${CSS.escape(home.id)} [data-open]`, `#${CSS.escape(home.id)} button`); return out;
}
function refocus(keys) { for (const k of keys || []) { const el = Array.isArray(k) ? [...document.querySelectorAll('#main .tm')].filter(x => x.dataset.t === k[0])[k[1]] : document.querySelector(k); if (el) { el.focus({preventScroll: true}); return el; } } $('main').querySelector('h2')?.focus({preventScroll: true}); }
const words3 = () => ({bp: b.bp, twos: R.twos ? '' : ' Only one can be a 5 and only one a 1, unless your GM says otherwise.', race: b.race ? 'You have chosen. You can still compare, or choose another one. The number in your Race slot follows.' : `Look at the ones your Race slot of ${b.slots.race} can buy, and choose one. If you choose another, your slot changes with it.`,
  mast: w.mHave, mastpoints: w.mHave === 1 ? 'Point' : 'Points', spell: w.spHave, most: (R.tenths ?? 9) >= 7 ? ', and you must spend almost all of it' : (R.tenths ? `, and you must spend at least ${tenthsOf(R.tenths)} of it` : ''), spend: R.tenths === 0 ? '' : `Spend at least ${tenthsOf(R.tenths ?? 9)}.`});
function partPage() {
  const i = PARTS.findIndex(p => p[0] === part), [k, , head, p, age, todo] = PARTS[i], f = words3(), fill = t => t.replace(/\{(\w+)\}/g, (m, x) => f[x] ?? ''), back = PARTS[i - 1], next = PARTS[i + 1], bad = revisited && k !== 'send' ? wrong(k) : [];
  const noMagic = k === 'magic' && w.S.magic < 3 && !w.mUsed && !b.spells.length && !w.mHave;
  return `<h2>${head}</h2>${talk(k)}${age && !noMagic ? `<div class="lead3"><p><b class="nt">In Age of Aether.</b> ${fill(age)}</p><p><b class="nt">What to do.</b> ${fill(todo)}</p><p class="soft">${pg(p)}</p></div>` : ''}${typeof chooseFor === 'function' && R.choose && !locked() ? chooseFor(k) : ''}${bad.length ? `<div class="fix"><h3>${many(bad.length, 'thing')} to fix here</h3>${bad.map(x => `<p>${esc(SAY(x.text))} ${howTo(x)}</p>`).join('')}</div>` : ''}<div id="body">${VIEW[k]()}</div>${k === 'send' ? '' : footLine(k)}
  <div class="next">${back ? `<button type="button" class="nt" data-go="${back[0]}">Back: ${back[1]}</button>` : '<button type="button" data-goto="map">Back: from 1 to 9</button>'}<span class="pick">${mode ? '' : `<button type="button" data-ask="${k}">Ask your GM</button>`}${next ? `<button type="button" class="fill nt" data-go="${next[0]}">Next: ${next[1]}</button>` : ''}</span></div>`;
}
function paint(fresh) {
  const main = $('main'), held = fresh ? null : keyOf(main.contains(document.activeElement) ? document.activeElement : null), y = scrollY, el = document.activeElement, sel = el?.matches?.('input[type=search],textarea,input:not([type])') ? [el.selectionStart, el.selectionEnd] : null;
  const pan = !fresh && panel ? [panel.from.dataset.t, [...main.querySelectorAll('.tm')].filter(x => x.dataset.t === panel.from.dataset.t).indexOf(panel.from), panel.el.contains(el)] : null; panel = null; hideTip();
  const inC = page === 'c'; let html;
  try { html = inC ? VIEW[part] ? partPage() : PAGES[part]() : PAGES[page](); } catch (e) { console.error(e); html = '<h2>This page could not be shown</h2><p>Nothing is lost. Go to another part, or load the page again.</p>'; }
  main.innerHTML = html; const h = main.querySelector('h2'); if (h) h.tabIndex = -1;
  if (locked() && inC && VIEW[part]) for (const x of main.querySelectorAll('#body :is(button,input,select,textarea)')) if (!x.matches('[data-open],[data-go],[data-to],[data-goto],[data-takeback],[data-pdf],[data-look],[type=search],.nt[data-open]') && !/^(races|compare|nocompare|quals|qgroup|skills|group|school|spuse|canlearn|allspells|gcat|ggroup|canbuy|allgear)$/.test(Object.keys(x.dataset)[0] || '')) x.disabled = true;
  if (!['premise', 'checks', 'steps', 'map', 'list'].includes(page)) markTerms(main); // The pages before step 1 explain their own words.
  top_();
  if (fresh) return;
  if (scrollY !== y) scrollTo(0, y);
  if (held) { const f = refocus(held); if (sel && f?.setSelectionRange && f.id === el.id) f.setSelectionRange(...sel); }
  if (pan) { const t = [...main.querySelectorAll('.tm')].filter(x => x.dataset.t === pan[0])[pan[1]]; if (t?.tagName === 'BUTTON') openPanel(t, !pan[2]); }
}
/* The bar at the top: the name, the nine parts, and what is left in each. */
function top_() {
  const inC = page === 'c' && b, nav = $('steps'), here = document.activeElement?.closest?.('#steps') ? document.activeElement.dataset.go : '';
  document.body.classList.toggle('open', !!inC); $('nm').hidden = !inC; if (inC) $('nm').textContent = b.name.trim() || 'No name yet';
  const f = inC && b.silhouette; $('face').hidden = !f; if (f) { $('face').src = `${ROOT}silhouettes/${encodeURIComponent(b.silhouette)}.webp`; $('face').className = b.silhouetteFlipped ? 'turn' : ''; }
  $('undo').hidden = !inC || !past.length || locked(); if (!inC) state('');
  nav.hidden = !inC; $('where').hidden = !inC;
  if (inC) {
    const i = PARTS.findIndex(p => p[0] === part);
    nav.innerHTML = PARTS.map(([k, t], n) => { const been = b.ui.seen.includes(k), bad = k === 'send' ? 0 : been ? wrong(k).length : 0, ok = k === 'send' ? rec.state === 'approved' : been && !bad && !untouched(k); return `<button type="button" data-go="${k}"${k === part ? ' aria-current="step"' : ''}><b>${ok ? '✓' : n + 1}</b>${t}${ok ? '<span class="away">, finished</span>' : ''}${bad ? `<i>${bad}</i><span class="away"> to fix</span>` : ''}</button>`; }).join('');
    $('where').innerHTML = `<span>${i < 0 ? {sheet: 'Character Sheet', play: 'Your checks', changes: 'Changes requested'}[part] || '' : `${i + 1} of 9: <b>${PARTS[i][1]}</b>`}</span><button type="button" id="all9" aria-expanded="${nav.classList.contains('all')}" aria-controls="steps">All nine</button>`;
    if (here) nav.querySelector(`[data-go="${here}"]`)?.focus({preventScroll: true});
  }
  const links = isGm ? [['gm', 'Back to player characters'], ['terms', 'Age of Aether terms']] : [['premise', 'Premise'], ['terms', 'Age of Aether terms']], cur = document.activeElement?.closest?.('#links') ? keyOf(document.activeElement) : null;
  $('links').innerHTML = links.map(([k, t]) => `<button type="button" data-goto="${k}"${page === k ? ' aria-current="page"' : ''}>${t}</button>`).join('') + (inC || rec && page === 'terms' ? `<button type="button" data-sheet aria-pressed="${drawer || part === 'sheet' && !!inC}">Character Sheet</button>` : '') + `<a href="${ROOT}">Family Trees</a>`; if (cur) refocus(cur);
  const on = drawer && inC && wideEnough() && !!VIEW[part]; $('drawer').hidden = !on; document.body.classList.toggle('drawn', on);
  if (on) { const y = $('drawer').scrollTop, k = $('drawer').contains(document.activeElement) ? keyOf(document.activeElement) : null; $('drawer').innerHTML = `<div class="lead"><h2>Character Sheet</h2><button type="button" data-sheet>Close</button></div>${sheet()}`; $('drawer').scrollTop = y; if (k) $('drawer').querySelector(k[0])?.focus({preventScroll: true}); }
  size();
}
const wideEnough = () => innerWidth > 1180;
const size = () => { const h = $('head').offsetHeight, low = innerWidth < 1000 || innerHeight < 560; document.body.style.setProperty('--hide', low ? -h + 'px' : '0px'); document.body.style.setProperty('--stick', $('top').offsetHeight - (low ? h : 0) + 'px'); };
let resizeWait = 0; addEventListener('resize', () => { clearTimeout(resizeWait); resizeWait = setTimeout(() => { if (page) top_(); }, 120); });

/* ---- where to go ---- */
const goto = h => { if (h === 'gm') { leave().then(ok => { if (ok) location.href = 'gm/' + (rec ? '#c/' + rec.id : ''); }); return; } if ('#' + h === (location.hash || '#')) return route(); location.hash = h; };
const go = s => goto(`${mode === 'suggest' ? 'suggest' : 'c'}/${rec.id}/${s}`);
let target = null, hold = 0;
async function leave() { if (mode === 'gm') { if (!await flush() && dirty) { toast('Not saved yet. Try again in a moment.'); return false; } clearInterval(hold); await store.act(rec.id, 'release'); } dirty = false; mode = ''; return true; }
const TITLES = {list: 'Your characters', premise: 'Premise', checks: 'What is different', steps: 'Steps', map: 'From 1 to 9', terms: 'Age of Aether terms', sheet: 'Character Sheet', play: 'Your checks', changes: 'Changes requested'};
async function route() {
  const [p = '', id = '', s = ''] = location.hash.slice(1).split('/'), was = [page, part]; $('links').classList.remove('on'); $('menu').setAttribute('aria-expanded', 'false'); $('steps').classList.remove('all'); $('toast').classList.remove('on'); $('toast').textContent = '';
  if (isGm && !p) return location.replace('gm/');
  if (p === 'c' || p === 'suggest') {
    if (rec?.id !== id || !b || p === 'suggest' && mode !== 'suggest') { if (!await open(id, p)) return; }
    if (part && VIEW[part] && was[0] === 'c' && s !== part && !locked()) { if (!b.ui.seen.includes(part)) { b.ui.seen.push(part); keep(); } }
    page = 'c'; const S = VIEW[s] || ['sheet', 'play', 'changes'].includes(s) ? s : b.ui.last; revisited = b.ui.seen.includes(S);
    if (part !== S) { item = ''; comparing = []; qfind = sfind = spfind = gfind = qgroup = ''; allRaces = false; } part = S;
    if (VIEW[S] && b.ui.last !== S && !locked()) { b.ui.last = S; keep(); }
  } else { if (rec && !await letGo()) return; page = PAGES[p] && !['sheet', 'play', 'changes'].includes(p) ? p : 'list'; part = ''; if (page === 'list') await lists(); }
  document.title = `${page === 'c' ? VIEW[part] ? nameOf(part) : TITLES[part] : TITLES[page]} · Character Creator`; bar_(banner());
  const el = target; target = null; if (el) { const m = el.match(/^e-((race|attr|skill|gear|assets|flaws|spell):.+)$/); if (m) { item = m[1]; if (m[2] === 'assets' || m[2] === 'flaws') { quals = m[2]; qgroup = ''; } if (m[2] === 'race') allRaces = RACES[m[1].slice(5)]?.slot !== b.slots.race; if (m[2] === 'skill') { skills = 'all'; sfind = ''; } } if (el === 'e-know' || el === 'e-langs') opened.add(el.slice(2)); }
  paint(true);
  if (was[0] !== page || was[1] !== part || el) { const x = el && $(el); if (x) { const f = x.querySelector('button,input,summary,h3') || x; if (f.tagName === 'H3') f.tabIndex = -1; f.focus({preventScroll: true}); x.scrollIntoView({block: 'start'}); } else { scrollTo(0, 0); if (was[0]) $('main').querySelector('h2')?.focus({preventScroll: true}); } }
  if (page === 'premise' && story.state === 'shown' && story.read !== 'yes' && !isGm) store.call('story', 'POST', {}).then(r => { if (r.ok) { story.read = 'yes'; } });
  if (page === 'c' && rec.news) seenNews();
}
/* A saved character is let go of when a page about all of them opens. */
async function letGo() { if (mode === 'gm' && !await leave()) return false; if (page === 'c' && !locked() && VIEW[part] && !b.ui.seen.includes(part)) { b.ui.seen.push(part); keep(); } if (dirty) await flush(); return true; }
async function open(id, how) {
  if (rec && dirty) await flush(); mode = '';
  const r = await store.call('characters/' + id); if (!r.ok) { page = 'list'; part = ''; rec = b = null; if (r.status === 403) { notOpen(); return false; } $('main').innerHTML = `<h2 tabindex="-1">${r.status === 404 ? 'This character isn’t here' : r.status === 401 ? 'Your sign-in has run out' : 'This could not be loaded'}</h2><p>${r.status === 404 ? 'It may have been deleted.' : r.status === 401 ? SIGNEDOUT() : 'Check your connection and try again.'}</p><div class="pick"><button type="button" data-goto="${isGm ? 'gm' : ''}">${isGm ? 'Back to player characters' : 'Your characters'}</button><button type="button" data-again>Try again</button></div>`; top_(); return false; }
  if (isGm) { const s = await store.call('characters'); await load('gm/rules.js', 'gm-rules'); R = rulesOf(s.settings, r.character.owner); mode = how === 'suggest' ? 'suggest' : 'gm'; if (mode === 'gm') { await store.act(id, 'hold'); clearInterval(hold); hold = setInterval(() => store.act(id, 'hold'), 60000); } }
  rec = null; opened = new Set(); school = ''; note = r.character.note || ''; took(r.character, true); if (!list.some(x => x.id === id)) list.push(rec);
  if (mode === 'suggest' && rec.suggestion) { b = tidy(rec.suggestion.build); w = work(b, R); settle(); }
  if (b.bp !== R.bp && !locked() && R.bp) { b.bp = R.bp; w = work(b, R); now = shot(); }
  state(mode === 'suggest' ? '' : 'Saved');
  const k = store.kept(id); if (k && !mode) { const x = tidy(k.build); if (JSON.stringify(x) === JSON.stringify(b)) store.keep(id); else if (!locked()) { b = x; w = work(b, R); now = shot(); dirty = true; if (k.rev === rec.rev) keep(); else setTimeout(() => twoVersions(r.character)); } }
  return true;
}
const load = (src, id) => $(id) ? null : new Promise(ok => { const s = Object.assign(document.createElement('script'), {src, id, onload: ok, onerror: ok}); document.head.append(s); });
async function lists() {
  const [a, z] = await Promise.all([store.call('characters'), store.call('story')]);
  if (a.status === 403 || z.status === 403) return notOpen(); if (a.ok) { list = a.characters.sort((x, y) => y.saved - x.saved); gone = a.deleted; R = a.rules || R; } if (z.ok) story = z; if (page !== 'c') bar_(a.status === 401 ? SIGNEDOUT() : a.ok ? '' : 'Your characters can’t be reached. Check your connection. <button type="button" data-again>Try again</button>');
  if (R.choose) await load('choose.js', 'choose-js');
}
function notOpen() { page = 'closed'; part = ''; b = w = rec = null; $('main').innerHTML = `<h2 tabindex="-1">Your GM hasn’t opened this yet</h2><p>Ask your GM about it, then come back.</p><p><a href="${ROOT}">Family Trees</a></p>`; $('steps').hidden = $('where').hidden = $('undo').hidden = $('nm').hidden = true; $('links').innerHTML = ''; bar_(''); }

/* ---- changing the character ---- */
/* Makes a change. When it breaks a rule that wasn't broken before, "weigh" shows what would follow first. */
async function edit(fn, {weigh, yes = 'Change it', keepIt = 'Keep it as it is', after} = {}) {
  if (locked()) return; const c = JSON.parse(JSON.stringify(b)); fn(c); const n = tidy(c);
  if (weigh) {
    const was = new Set(w.issues.map(ruleKey)), z = work(n, R), bad = z.issues.filter(x => x.kind === 'rule' && !was.has(ruleKey(x)));
    if (bad.length) { const a = await ask(weigh, `${differenceTable(differences(b, n, R), 'Now', 'After')}<h3>What you would have to fix then</h3><ul>${bad.map(x => `<li>${esc(SAY(x.text))}</li>`).join('')}</ul><p>You can undo it afterwards.</p>`, [['yes', yes, 'fill'], ['', keepIt]]); if (a?.v !== 'yes') return; }
  }
  b = n; changed(); paint(); after?.(); tellPoints();
}
/* The numbers of this part, read out after a change. */
function tellPoints() {
  const t = {slots: () => `${w.bpUsed} of ${b.bp} Build Points spent.`, qual: () => w.net < 0 ? `${w.aHave} Attribute Points.` : `${w.have - w.exUsed} extra Flaw points left.`, attr: () => `${w.aHave - w.aUsed} Attribute Points left. Health ${w.health}.`, magic: () => `${w.mHave - w.mUsed} School Mastery Points and ${w.spHave - w.spUsed} Spell Points left.`, skill: () => `${w.sHave - w.sUsed} Active Skill Points, ${w.kHave - w.kUsed} Knowledge Skill Points and ${w.lHave - w.lUsed} Language Skill Points left.`, res: () => `${sc(w.left)} left.`}[part]; if (t) say(t());
}
const setRace = r => c => { c.race = r; c.slots.race = RACES[r].slot; if (r !== 'Human') c.human.pick = ''; };
const setSlot = (k, n) => c => {
  const was = c.slots[k]; if (c.ui.swap) { const o = SLOTS.find(s => s !== k && c.slots[s] === n); if (o) c.slots[o] = was; }
  c.slots[k] = n; if (c.race && RACES[c.race].slot !== c.slots.race) c.race = '';
};
const useWay = l => c => { const order = [...SLOTS].sort((x, y) => c.slots[y] - c.slots[x]); order.forEach((s, i) => { c.slots[s] = l[i]; }); c.ui.swap = true; if (c.race && RACES[c.race].slot !== c.slots.race) c.race = ''; };
function step(k, s) {
  if (k.startsWith('attr.')) { const a = k.slice(5), v = w.attr[a].base + 2 * s; return c => { c.attr[a] = v; }; }
  if (k.startsWith('extra.')) return c => { c.extra[k.slice(6)] = Math.max(0, num(c.extra[k.slice(6)]) + s); };
  if (k.startsWith('skills.')) { const n = k.slice(7); return c => { const v = num(c.skills[n]) + 2 * s; if (v > 0) c.skills[n] = v; else delete c.skills[n]; }; }
  return c => put(c, k, num(at(c, k)) + 2 * s);
}
async function start(btn) { if (story.state !== 'shown') return goto('premise'); btn.disabled = true; const n = newBuild(); n.bp = R.bp || 15; const r = await store.call('characters', 'POST', {build: n}); btn.disabled = false; if (!r.ok) return toast(r.error || 'That did not work. Try again.'); list.unshift(r.character); goto(`c/${r.character.id}/slots`); }
async function act(id, action, body, done) { if (rec?.id === id && dirty && !await flush()) return toast('Not saved yet. Try again in a moment.'); const r = await store.act(id, action, body); if (r.status === 409 && r.character) { took(r.character, true); paint(); return toast('It was changed somewhere else a moment ago. Look at it again first.'); } if (!r.ok) return toast(r.status ? r.error : OFFLINE); if (rec?.id === id) took(r.character, r.character.rev !== rec.rev); else { const i = list.findIndex(x => x.id === id); if (i >= 0) list[i] = r.character; } bar_(banner()); paint(); if (done) toast(done); return r; }

/* A press on anything. Each kind of button names what it does in one data attribute. */
const PRESS = {
  goto: v => goto(v), go: v => go(v), to: v => { const [s, el] = v.split('|'); if (s === part) { target = el; route(); } else { target = el; go(s); } },
  open: (v, t) => { const y = t.getBoundingClientRect().top; item = item === v ? '' : v; paint(); const n = document.querySelector(`[data-open="${CSS.escape(v)}"]`)?.getBoundingClientRect().top; if (n !== undefined) scrollBy(0, n - y); },
  races: v => { allRaces = v === 'all'; paint(); }, compare: v => { comparing = comparing.length ? [comparing[0], v].filter((x, i, l) => l.indexOf(x) === i) : [v]; if (comparing.length === 1) allRaces = true; paint(comparing.length > 1); if (comparing.length > 1) { scrollTo(0, 0); $('main').querySelector('h2').focus(); } else toast(`Now press Compare on another race.`); }, nocompare: () => { comparing = []; paint(); },
  race: v => { const was = b.race; if (was === v) return; comparing = []; edit(setRace(v), {weigh: was ? `Change ${was} to ${v}?` : '', yes: `Change to ${v}`, keepIt: `Stay ${an(was)}`, after: () => toast(`You are ${an(v)}. Your Race slot is ${RACES[v].slot}.`)}); }, human: v => edit(c => { c.human.pick = v; }),
  slot: v => { const [k, n] = v.split('.'); edit(setSlot(k, +n), {weigh: k === 'race' && b.race && RACES[b.race].slot !== +n ? `Take ${b.race} away?` : ''}); }, way: v => edit(useWay(v.split(' ').map(Number))), role: v => edit(c => { c.ui.role = c.ui.role === v ? '' : v; }),
  quals: v => { quals = v; qgroup = ''; item = ''; paint(); }, qgroup: v => { qgroup = v; paint(); }, takeq: v => { const [k, n, r] = v.split('|'); edit(c => { const x = c[k].find(y => y.n === n); x ? x.r = +r : c[k].push({n, r: +r}); if (n === 'Bland') void 0; }, {after: () => toast(`${n} is yours, at ${r}.`)}); },
  mast: v => { const [s, n] = v.split('.'); edit(c => { c.mast[s] = +n; }, {weigh: +n < w.mast[s] ? `Lower ${s}?` : ''}); }, school: v => { school = v; spuse = -1; item = ''; paint(); }, spuse: v => { spuse = +v; item = ''; paint(); }, allspells: () => { canlearn = false; paint(); },
  learn: v => { const [c, n, f] = v.split('|'); edit(x => { x.spells.push({n, c, f: +f}); }, {after: () => toast(`${n} is learned.`)}); }, skills: v => { skills = v; paint(); }, group: v => { opened.add('g' + v); paint(); },
  life: v => edit(c => { c.life = v; }), gcat: v => { gcat = v; ggroup = ''; item = ''; paint(); }, ggroup: v => { ggroup = v; paint(); }, allgear: () => { canbuy = false; paint(); },
  buy: v => edit(c => { const x = c.gear.find(g => g.n === v); x ? x.q++ : c.gear.push(ware(v)); }, {after: () => toast(`${v} is yours.`)}), less: v => edit(c => { const g = c.gear[v]; g.q > 1 ? g.q-- : c.gear.splice(v, 1); }),
  look: v => { canbuy = false; gfind = v; item = 'gear:' + v; paint(); const e = $('e-gear:' + v); e?.scrollIntoView({block: 'center'}); e?.querySelector('button').focus({preventScroll: true}); }, rate: v => { const [i, k, n] = v.split('.'); edit(c => { c.contacts[i][k] = +n; }); }, leave: () => edit(c => { c.ui.leave = !c.ui.leave; }),
  add: v => { const k = v === 'signs' ? 'langs' : v; if (k !== 'contacts') opened.add(k); edit(c => { c[k].push(v === 'know' ? {n: '', r: 2} : v === 'signs' ? {n: SIGNS, r: 2} : v === 'langs' ? {n: '', r: 2, lit: false} : {n: '', i: 1, l: 1, a: 1}); c.ui.leave = false; }, {after: () => { const i = b[k].length - 1; ($(`e-contact-${i}`) && k === 'contacts' ? $(`e-contact-${i}`).querySelector('input') : document.querySelector(`[data-k="${k}.${i}.n"]`) || document.querySelector(`[data-up="${k}.${i}.r"]`))?.focus(); }}); },
  rm: v => { const [k, i] = v.split('.'), x = b[k][i]; edit(c => c[k].splice(+i, 1), {weigh: k === 'assets' || k === 'flaws' ? `Give up ${x.n}?` : '', yes: 'Give it up', keepIt: 'Keep it', after: () => toast(`${x.n || 'It'} is off your list. Undo brings it back.`)}); },
  face: v => edit(c => { c.silhouette = v; }), turn: () => edit(c => { c.silhouetteFlipped = !c.silhouetteFlipped; }), try: v => { tryN = +v; paint(); },
  up: v => edit(step(v, 1)), dn: v => edit(step(v, -1)),
  sheet: () => { if (wideEnough() && page === 'c' && VIEW[part]) { drawer = !drawer; top_(); if (drawer) $('drawer').querySelector('button').focus(); else $('links').querySelector('[data-sheet]')?.focus(); } else go('sheet'); },
  new: () => story.state !== 'shown' || story.read !== 'yes' || !list.length ? goto('premise') : goto('map'), start: (v, t) => start(t),
  delete: async v => { const p = progress(list.find(x => x.id === v)), a = await ask(`Delete ${esc(p.name || 'this character')}?`, '<p>You and your GM can bring it back for 30 days.</p>', [['yes', 'Delete', 'fill'], ['', 'Keep it']]); if (a?.v !== 'yes') return; const r = await store.call('characters/' + v, 'DELETE'); if (!r.ok) return toast(r.status ? r.error : OFFLINE); store.keep(v); if (rec?.id === v) rec = b = null; await lists(); paint(true); $('main').querySelector('h2').focus(); toast('Deleted. You can bring it back below.'); },
  restore: async v => { const r = await store.act(v, 'restore'); if (!r.ok) return toast(r.status ? r.error : OFFLINE); await lists(); paint(true); $('main').querySelector('h2').focus(); toast('It is back.'); },
  takeback: v => act(v, 'back', {}, 'It is yours to change again.'),
  send: async () => { if (dirty && !await flush()) return toast('Not saved yet. Try again in a moment.'); const a = $('note')?.value || ''; const r = await act(rec.id, 'send', {rev: rec.rev, note: a}, 'Sent. Your GM will look at it.'); if (r) { note = ''; scrollTo(0, 0); $('main').querySelector('h2').focus(); } },
  ask: async (v, t) => { const a = await ask(v === 'send' ? 'Write to your GM' : `Ask your GM about ${partOf(v)[1]}`, `<label class="nm">Your question<textarea rows="4" maxlength="2000"></textarea></label><p>Your GM can see your character as it is now. The answer will appear at the top of this part.</p>`, [['yes', 'Send', 'fill'], ['', 'Cancel']]); if (a?.v === 'yes') { if (!a.typed.trim()) return toast('Nothing was written, so nothing was sent.'); act(rec.id, 'ask', {step: v, text: a.typed}, 'Sent. The answer will appear at the top of this part.'); } },
  may: v => { const x = judge(b, R, rec.allowed).stop[v]; act(rec.id, 'ask', {step: x.step, text: `May I keep this? ${SAY(x.text)}`}, 'You asked your GM to allow it.'); },
  suggestion: async v => { const was = shot(), r = await act(rec.id, 'suggestion', {use: !!v}, v ? 'The suggestion is used. Undo brings yours back.' : 'Yours stays as it is.'); if (r && v) { past = [was]; top_(); } },
  versions: () => dirty && refresh(), again: () => route(), print: () => print(),
  pdf: async (v, t) => { const was = t.textContent; t.disabled = true; t.textContent = 'Making the sheet…'; try { await savePdf(b, w); toast('The PDF sheet is saved.'); } catch (e) { console.error(e); toast(e.message === 'load' ? 'The sheet maker did not load. Check your connection and try again.' : 'The sheet could not be made.'); } t.disabled = false; t.textContent = was; t.focus(); },
  gmdone: () => goto('gm'), suggestsend: async () => { if (!differences(tidy(rec.build), b, R).length) return toast('Nothing is different yet.'); const a = await ask('Send this suggestion?', `${differenceTable(differences(tidy(rec.build), b, R), 'Now', 'Suggested')}<label class="nm">Why, in your words<textarea rows="3" maxlength="2000" placeholder="Optional"></textarea></label>`, [['yes', 'Send it', 'fill'], ['', 'Not yet']]); if (a?.v !== 'yes') return; const r = await store.act(rec.id, 'suggest', {build: b, text: a.typed}); r.ok ? goto('gm') : toast(r.error); }
};
document.addEventListener('click', e => {
  const t = e.target.closest('button'), head = !t && e.target.closest('.gt'); if (clickTerm(e)) return;
  if (head && !e.target.closest('.tm,.num,a') && !getSelection().toString()) return head.querySelector('[data-open]')?.click();
  if (!t || t.disabled || t.closest('dialog')) return; if (t.getAttribute('aria-disabled') === 'true') { toast(t.dataset.why); return; }
  if (t.id === 'home') return goto(isGm ? 'gm' : ''); if (t.id === 'undo') return undo();
  if (t.id === 'menu') { const on = $('links').classList.toggle('on'); t.setAttribute('aria-expanded', on); size(); return; }
  if (t.id === 'all9') { const on = $('steps').classList.toggle('all'); t.setAttribute('aria-expanded', on); size(); return; }
  for (const k in t.dataset) if (PRESS[k]) return PRESS[k](t.dataset[k], t);
  if (typeof choosePress === 'function') choosePress(t);
});
const SEARCH = {qfind: v => { qfind = v; }, sfind: v => { sfind = v; }, spfind: v => { spfind = v; item = ''; }, gfind: v => { gfind = v; item = ''; }, tfind: v => { tfind = v; }};
document.addEventListener('input', e => {
  const t = e.target; if (SEARCH[t.id]) { SEARCH[t.id](t.value); clearTimeout(SEARCH.wait); SEARCH.wait = setTimeout(() => { paint(); say(many($('main').querySelectorAll('.g,.terms>div').length, 'entry', 'entries') + ' shown.'); }, 150); return; }
  if (t.id === 'note') { note = t.value; return; }
  const k = t.dataset?.k; if (!k || !b || locked() || t.type === 'checkbox' || t.tagName === 'SELECT') return; put(b, k, t.value); changed(k);
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset; if (!b || t.closest('dialog')) return;
  if ('canlearn' in d) { canlearn = t.checked; return paint(); } if ('canbuy' in d) { canbuy = t.checked; return paint(); } if ('swap' in d) return edit(c => { c.ui.swap = t.checked; });
  if (d.branch) return edit(c => { c.branches = c.branches.filter(x => x !== d.branch); if (t.checked) c.branches.push(d.branch); });
  if (d.k && (t.type === 'checkbox' || t.tagName === 'SELECT')) edit(c => put(c, d.k, t.type === 'checkbox' ? t.checked : t.value));
});
document.addEventListener('toggle', e => { const d = e.target.dataset?.d; if (!d) return; const had = opened.has(d); e.target.open ? opened.add(d) : opened.delete(d); if (d === 'face' && e.target.open && !had) paint(); }, true);
document.addEventListener('submit', e => {
  if (e.target.id !== 'addown') return; e.preventDefault(); const n = $('own-n').value.trim(), c = num($('own-c').value.replace(/,/g, '')); if (!n) { $('own-n').focus(); return toast('Give it a name first.'); }
  edit(x => { x.gear.push({...ware(n), n, c, own: true, k: undefined}); }, {after: () => toast(`${n} is yours. Your GM decides what it costs and does.`)});
});
document.addEventListener('keydown', e => { if (e.key !== 'Escape' || $('dlg').open) return; if (escapeTerm()) return; if ($('links').classList.contains('on')) { $('menu').click(); return $('menu').focus(); } if ($('steps').classList.contains('all')) { $('all9').click(); return $('all9').focus(); } if (drawer && $('drawer').contains(document.activeElement)) PRESS.sheet(); });

/* ---- start ---- */
addEventListener('hashchange', route);
addEventListener('pagehide', () => { if (dirty && mode !== 'suggest') flush(); if (mode === 'gm') store.act(rec.id, 'release'); });
addEventListener('online', () => { if (dirty) flush(); else if (page === 'c') refresh(); });
setInterval(() => { if (document.hidden || !store.signedIn()) return; if (page === 'c') { if (!dirty) refresh(); } else if (page === 'list') lists().then(() => page === 'list' && !document.activeElement?.closest('#main button') && paint()); else if (story.state !== 'shown') store.call('story').then(r => { if (r.ok && r.state !== story.state && page === 'premise') { story = r; paint(); } }); }, 30000);
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (dirty) flush(); } else if (page === 'c') { if (dirty) flush(); else refresh(); } });
(async () => {
  if (!store.signedIn()) { $('main').innerHTML = `<h2>Sign in first</h2><p>Sign in on the <a href="${ROOT}">Family Trees page</a>, then come back here.</p>`; return size(); }
  if (!isGm) { await lists(); if (page === 'closed') return size(); }
  await route(); size(); document.fonts?.ready.then(size);
})();
