/* The GM's pages for the players' characters. The site hands this folder out only to the GM. */
// Turns on the switch for "Choose for me". Set it when choose.js is there.
const CHOOSE = false;
// The names that the pages shared with the players' creator look for.
let R = {}, story = {}, list = [], gone = [], rec = null, b = null, w = null, settings = null, players = [], notes = '', page = '', loaded = false;
const locked = () => true, owner = () => nameFor(rec?.owner) || '';
const nameFor = id => players.find(p => p.id === id)?.name || '';
const whose = r => nameFor(r.owner) || 'nobody yet';
const names = r => tidy(r.build).name.trim() || 'No name yet';
const day = ms => { const d = new Date(ms), n = new Date(); return d.toDateString() === n.toDateString() ? 'today' : d.toLocaleDateString('en-US', {month: 'long', day: 'numeric', ...(d.getFullYear() === n.getFullYear() ? {} : {year: 'numeric'})}); };
/* The rule texts speak to the player. Here they speak about them. */
const about = t => t.replace(/^Your character/, 'The character').replace(/\bto your GM\b/g, 'to you').replace(/\bYour GM decides\b/, 'You decide').replace(/^You own/, 'They own').replace(/^You know/, 'They know').replace(/^You have/, 'They have').replace(/\byou roll your\b/, 'they roll their').replace(/\bYour\b/g, 'Their').replace(/\byour\b/g, 'their').replace(/\bYou\b/g, 'They').replace(/\byou\b(?! decide)/g, 'they');
const SIGNEDOUT = `Your sign-in has run out. <a href="${ROOT}" target="_blank" rel="noopener">Sign in again</a> in another tab, then try again here.`;
const bar_ = html => { $('bar').hidden = !html; $('bar').innerHTML = html; };
const failed = r => { if (r.ok) return false; if (r.status === 401) bar_(SIGNEDOUT); toast(r.status === 401 ? 'Not saved. Your sign-in has run out.' : r.status ? r.error : 'You are offline. Nothing was changed.'); return true; };
const on2 = (attr, now, options) => `<span class="sw">${options.map(([v, t]) => `<button type="button" ${attr}="${v}" aria-pressed="${String(v) === String(now)}">${t}</button>`).join('')}</span>`;

const asks = r => r.questions.filter(q => q.answer === undefined);
const PAGE = {
  list() {
    const row = (r, p) => { const x = progress2(r), q = asks(r).length; return `<tr id="c-${r.id}"><td><b>${esc(p)}</b></td><th scope="row">${esc(x.name || 'No name yet')}<small class="soft">${esc(x.who) || 'Nothing chosen yet'}</small></th><td>${stateOf(r)}<small class="soft">${r.state === 'progress' ? `${x.n} of 9 finished, ` : ''}changed ${day(r.saved)}</small>${q ? `<b>${many(q, 'question')} for you</b>` : ''}</td><td><button type="button"${r.state === 'waiting' || q ? ' class="fill"' : ''} data-goto="c/${r.id}" aria-label="${r.state === 'waiting' ? 'Review' : q ? 'Look and answer' : 'Open'} ${esc(x.name || 'the character with no name')}, ${esc(p)}">${r.state === 'waiting' ? 'Review' : q ? 'Look and answer' : 'Open'}</button></td></tr>`; };
    const order = r => (r.state === 'waiting' ? 0 : asks(r).length ? 1 : 2), read = p => story.readBy[p.id] ? 'has read the premise' : 'hasn’t read the premise';
    const own = p => list.filter(r => r.owner === p.id).sort((x, y) => order(x) - order(y) || y.saved - x.saved), lost = list.filter(r => !r.owner), left = list.filter(r => r.owner && !nameFor(r.owner));
    const shut = players.filter(p => !settings.players[p.id]?.open);
    return `<div class="lead"><h2>Player characters</h2><button type="button" data-new="">New player character</button></div>
    ${!story.visible ? `<div class="card line"><span><b>Your players can’t start yet.</b> They read a premise from you first.</span><button type="button" data-goto="premise">Write the premise</button></div>` : ''}
    ${shut.length ? `<div class="card line"><span><b>${shut.length === players.length ? 'No player sees the Character Creator yet.' : `The Character Creator is still closed for ${esc(listed(shut.map(p => p.name)))}.`}</b> You open it for each player under Settings.</span><button type="button" data-goto="settings">Settings</button></div>` : ''}
    <table class="plist"><thead><tr><th scope="col">Player</th><th scope="col">Character</th><th scope="col">State</th><th scope="col"><span class="away">Open</span></th></tr></thead><tbody>${players.map(p => own(p).map(r => row(r, p.name)).join('') || `<tr><td><b>${esc(p.name)}</b></td><th scope="row" class="soft">None yet</th><td><span class="stat">Not started</span><small class="soft">${read(p)}</small></td><td><button type="button" data-new="${p.id}">Start one for ${esc(p.name)}</button></td></tr>`).join('')}${lost.map(r => row(r, 'Nobody yet')).join('')}${left.map(r => row(r, 'A removed player')).join('')}</tbody></table>
    <p class="soft">You can open every character while it is being made. Players see only their own, and don’t see this list.</p>
    ${gone.length ? `<h3>Deleted</h3><p class="soft">These can be brought back for 30 days.</p>${gone.map(r => `<div class="card line"><span><b>${esc(names(r))}</b>, ${esc(whose(r))}</span><button type="button" data-restore="${r.id}">Bring back<span class="away"> ${esc(names(r))}</span></button></div>`).join('')}` : ''}`;
  },
  premise() {
    const d = story.draft, same = story.shown && story.shown.premise === d.premise && story.shown.know === d.know;
    return `<h2>What your players read before building</h2><p>Every player with the Character Creator sees this, the same for all of them. They read it before 1. Slots, and can open it again at any time.</p>
    <p><b>${story.visible ? same ? 'Players can read this now.' : 'Players see an earlier version. What you changed since isn’t shown yet.' : story.shown ? 'Hidden. Players see that you are changing it.' : 'Not shown yet. Players see that you are still writing it.'}</b></p>
    <label class="nm">The premise<textarea class="big" id="premise" placeholder="The basic premise of your story">${esc(d.premise)}</textarea></label>
    <label class="nm">What you need to know about the story<textarea class="big" id="know" placeholder="What the characters would know, and what sort of characters fit">${esc(d.know)}</textarea></label>
    <div id="spoil">${spoil()}</div>
    <div class="pick"><button type="button" class="fill" data-story="show">${story.visible ? 'Show the changes to the players' : 'Show it to the players'}</button><button type="button" data-story="${story.visible ? '' : 'hide'}">${story.visible ? 'Save, but keep showing the earlier version' : 'Save, but keep it hidden'}</button>${story.visible ? '<button type="button" data-story="hide">Hide it from the players</button>' : ''}<button type="button" data-preview>See it as a player</button></div>
    <h3>Who has read it</h3><table class="tbl"><tbody>${players.map(p => { const t = story.readBy[p.id]; return `<tr><th scope="row">${esc(p.name)}</th><td>${!t ? 'Not yet' : story.shown && t < story.shown.at ? `Read an earlier version, ${day(t)}` : `Read ${day(t)}`}</td></tr>`; }).join('')}</tbody></table>
    <p class="soft">Until you show it, players can’t start 1. Slots. When you change it later, they see “new” on the Premise button.</p>`;
  },
  settings() {
    const e = settings.everyone, n = e.out.length;
    return `<h2>Settings</h2><p>Every change here is saved at once.</p><section><h3>For each player</h3>${players.map(p => { const s = settings.players[p.id] || {}, t = s.tenths ?? 9; return `<section class="pl" aria-labelledby="p-${p.id}"><h4 id="p-${p.id}">${esc(p.name)}</h4><div class="r">
      <div><b>Character Creator</b>${on2('data-openfor', s.open ? 1 : 0, [[0, 'Closed'], [1, 'Open']]).replaceAll('data-openfor="', `data-openfor="${p.id}.`)}</div>
      ${CHOOSE ? `<div><b>Choose for me</b>${on2('data-choosefor', s.choose ? 1 : 0, [[0, 'Off'], [1, 'On']]).replaceAll('data-choosefor="', `data-choosefor="${p.id}.`)}</div>` : ''}
      <div><label for="t-${p.id}"><b>Money that must be spent</b></label><span><span class="range"><input type="range" id="t-${p.id}" data-tenths="${p.id}" min="0" max="9" value="${t}" aria-valuetext="${tenthsOf(t)}"><b>${cap1(tenthsOf(t))}</b></span><small class="soft">Of 5,000 sc, ${(500 * t).toLocaleString('en-US')} must be spent and ${(5000 - 500 * t).toLocaleString('en-US')} may be kept.</small></span></div></div></section>`; }).join('') || '<p>There are no player logins yet.</p>'}
    <p class="soft">While it is closed, a player sees no sign of the Character Creator. Nine tenths is the book’s rule (p. 27). The limit of a third for any single thing stays. A player sees only their own number, and never that yours differ.</p></section>
    <section><h3>For everyone</h3>
    <div class="set"><div><b>Build Points</b><br><span class="soft">The book gives players 15. ${pg(17)}</span></div>${count2('bp', e.bp, 5, 25, 'Build Points')}</div>
    <div class="set"><div><b>Two slots at 5, or two at 1</b><br><span class="soft">The book forbids both, unless the GM allows it. ${pg(18)}</span></div>${on2('data-twos', e.twos ? 1 : 0, [[0, 'Not allowed'], [1, 'Allowed']])}</div>
    <div class="set"><div><b>Schools at Master for a Conjurer</b><br><span class="soft">The book suggests at most 3. ${pg(24)}</span></div>${on2('data-masters', e.masters ? 3 : 0, [[3, 'At most 3'], [0, 'No limit']])}</div>
    <div class="set"><div><b>Races, Assets, Flaws, spells and gear to leave out</b><br><span class="soft">Players never see what you leave out, or that you did.</span></div><span>${n ? many(n, 'thing') + ' left out' : 'Nothing'} <button type="button" data-goto="out">Change</button></span></div>
    <div class="set"><div><b>Characters each player can keep</b></div>${count2('max', e.max, 1, 20, 'Characters each player can keep')}</div>
    <p class="soft">Changing a setting never alters a character you have already approved.</p></section>`;
  },
  out() {
    const f = find.trim().toLowerCase(), hit = n => !f || n.toLowerCase().includes(f), groups = [['Races', Object.keys(RACES)], ['Assets', ASSETS.map(x => x[0])], ['Flaws', FLAWS.map(x => x[0])], ['Spells', SPELLS.flatMap(x => x.v.map(v => v.n))], ['Weapons', WEAPONS.map(x => x[0])], ['Armor', ARMOR.map(x => x[0])], ['Equipment', GOODS.map(x => x.n)]];
    return `<h2>What to leave out</h2><p>Take the tick away from anything that doesn’t fit your campaign. Players won’t find it anywhere. Characters that already have it keep it.</p><input type="search" id="find" placeholder="Find a name" aria-label="Find a name" value="${esc(find)}">
    ${groups.map(([t, l]) => { const s = [...new Set(l)].filter(hit).sort(); const off = s.filter(n => settings.everyone.out.includes(n)).length; return s.length ? `<details data-d="${t}"${f || opened.has(t) ? ' open' : ''}><summary><span>${t}${off ? `, ${off} left out` : ''}</span></summary>${opened.has(t) || f ? `<div class="outs">${s.map(n => `<label><input type="checkbox" data-out="${esc(n)}"${settings.everyone.out.includes(n) ? '' : ' checked'}><span>${esc(n)}</span></label>`).join('')}</div>` : ''}</details>` : ''; }).join('') || '<p>Nothing matches.</p>'}
    <div class="next"><button type="button" data-goto="settings">Back to Settings</button><span></span></div>`;
  },
  review() {
    const j = judge(b, R, rec.allowed), p = whose(rec), P = rec.owner ? p : 'The player', q = asks(rec), done = rec.questions.filter(x => x.answer !== undefined), waiting = rec.state === 'waiting', approved = rec.state === 'approved', x = progress2(rec), said = [['Appearance', b.looks], ['Personality', b.person], ['Backstory', b.story], ['Family or noble house', b.family]].filter(y => y[1].trim()), para = t => `<p class="q">${esc(t).replace(/\n/g, '<br>')}</p>`;
    const kept = j.rules.filter(y => rec.allowed.includes(ruleKey(y)));
    return `<div class="lead">${face(b)}<div class="grow"><h2>${esc(names(rec))}</h2><p>${esc(rec.owner ? p : 'For nobody yet')}${x.who ? ', ' + esc(x.who) : ''} ${stateOf(rec)}${rec.state === 'progress' ? ` ${x.n} of 9 finished` : ''}</p></div><div class="pick"><button type="button" data-pdf>Save PDF sheet</button><button type="button" data-edit>Change it myself</button>${rec.owner && !approved ? '<button type="button" data-suggest>Suggest a change</button>' : ''}</div></div>
    ${q.map(y => `<section class="card heavy"><h3>${esc(P)} asks about ${partOf(y.step)[1]}</h3>${para(y.text)}<label class="nm">Your answer<textarea rows="3" id="a-${y.id}" data-draft="a-${y.id}" placeholder="${esc(P)} sees this at the top of ${partOf(y.step)[1]}">${esc(drafts['a-' + y.id] || '')}</textarea></label><div class="pick"><button type="button" class="fill" data-answer="${y.id}">Send the answer</button></div></section>`).join('')}
    <div class="g2"><section class="card"><h3>Rules check</h3>${j.stop.length ? j.stop.map((y, i) => `<div class="fixone"><p><b>${partOf(y.step)[1]}:</b> ${esc(about(SAY(y.text)))} ${y.page ? pg(y.page) : ''}</p>${/no name yet|isn’t chosen yet|^Choose a/.test(y.text) ? '' : `<button type="button" data-allow="${i}">Allow it</button>`}</div>`).join('') : '<p>✓ Everything fits the rules.</p>'}
      ${kept.map((y, i) => `<div class="fixone"><p>✓ You allowed: ${esc(about(SAY(y.text)))}</p><button type="button" data-unallow="${i}">Take that back</button></div>`).join('')}
      ${j.may.map(y => `<p>${partOf(y.step)[1]}: ${esc(about(SAY(y.text)))}</p>`).join('')}<p>${sc(w.cash - w.left)} of ${sc(w.cash)} spent. The limit here is ${tenthsOf(R.tenths)}.</p>${j.tell.map(y => `<p>${esc(about(y[0]))} ${esc(about(y[1]))}</p>`).join('')}</section>
    <section class="card"><h3>From ${esc(rec.owner ? p : 'the player')}</h3>${rec.note ? para(rec.note) : '<p class="soft">No note.</p>'}${b.secret.trim() ? `<p><b>For you only:</b></p>${para(b.secret)}` : ''}${done.length ? `<details data-d="old"${opened.has('old') ? ' open' : ''}><summary><span>${many(done.length, 'answered question')}</span></summary>${done.map(y => `<p><b>${partOf(y.step)[1]}.</b> ${esc(y.text)}</p><p>You answered: ${esc(y.answer)}</p>`).join('')}</details>` : ''}${rec.suggestion ? `<p><b>Your suggestion is waiting for an answer.</b></p>` : ''}</section></div>
    ${sheet()}
    ${said.length ? `<div class="g2">${said.map(([t, v]) => `<section class="card"><h3>${t}</h3>${para(v)}</section>`).join('')}</div>` : ''}
    ${approved ? `<section class="sum"><h3>Approved</h3><p>${esc(P)} can read it, print it and play it. It isn’t on a family tree. If it belongs on one, you add it.</p><div class="pick"><a class="btn" href="${ROOT}#character=${rec.id}">Add to a family tree</a><button type="button" data-open-again>Open it for changes again</button></div></section>`
      : `<section class="card"><h3>Your answer</h3>${rec.state === 'changes' ? `<p>You asked for changes. ${esc(P)} is working on them.</p>${rec.comments.map(c => `<p><b>${partOf(c.step)[1]}.</b> ${esc(c.text)}</p>`).join('')}` : waiting ? '' : `<p>${esc(P)} is still making this character. You can comment or approve it anyway.</p>`}
      ${comments.map((c, i) => `<div class="cmt"><label class="nm">Comment on<select data-cs="${i}" id="cs-${i}">${PARTS.slice(0, 8).map(([k, t]) => `<option value="${k}"${c.step === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label class="nm">What should change<textarea rows="2" data-ct="${i}" id="ct-${i}" placeholder="${esc(P)} sees this beside that part">${esc(c.text)}</textarea></label></div>`).join('')}
      <div class="pick"><button type="button" data-more>Add another comment</button></div><div class="pick"><button type="button" class="fill" data-approve>Approve</button><button type="button" data-changes>Request these changes</button></div></section>`}
    <section class="card"><label class="nm">Your own notes<textarea rows="3" id="notes" data-draft="notes">${esc(drafts.notes ?? notes)}</textarea></label><p class="soft">Only you see these.</p><div class="pick"><button type="button" data-notes>Save the notes</button></div></section>
    <div class="next"><button type="button" data-goto="">Back to player characters</button><span class="pick"><button type="button" data-give>${rec.owner ? 'Give it to another player' : 'Give it to a player'}</button><button type="button" data-delete>Delete</button></span></div>`;
  }
};
const progress2 = r => { const was = R; R = rulesOf(settings, r.owner); const x = progress(r); R = was; return x; };
const count2 = (k, n, lo, hi, t) => `<span class="num" role="group" aria-label="${t}"><button type="button" data-count="${k}.-1" aria-label="One less"${n <= lo ? ' disabled' : ''}>−</button><b>${n}</b><button type="button" data-count="${k}.1" aria-label="One more"${n >= hi ? ' disabled' : ''}>+</button></span>`;
const spoil = () => story.spoilers?.length ? `<div class="card lim"><h3>Check for spoilers</h3><p>This names something that is hidden from some of your players:</p><ul>${story.spoilers.map(s => `<li><b>${esc(s.name)}</b>, hidden from ${esc(listed(s.players))}</li>`).join('')}</ul></div>` : '';

/* What is typed and not sent yet stays while the page is redrawn. */
let find = '', opened = new Set(), drafts = {}, comments = [{step: 'slots', text: ''}], typing = false, id = '';
function draw(fresh) {
  const main = $('main'), el = document.activeElement, held = fresh ? null : keyOf(main.contains(el) ? el : null), sel = el?.matches?.('textarea,input[type=search]') ? [el.selectionStart, el.selectionEnd] : null, y = scrollY;
  let html; try { html = PAGE[page](); } catch (e) { console.error(e); html = '<h2>This page could not be shown</h2><p>Nothing is lost. Load the page again.</p>'; }
  main.innerHTML = html; const h = main.querySelector('h2'); if (h) h.tabIndex = -1;
  for (const x of main.querySelectorAll('.sheet button')) x.disabled = true;
  document.title = `${{list: 'Player characters', premise: 'Premise', settings: 'Settings', out: 'What to leave out', review: b ? names(rec) : ''}[page]} · Character Creator`;
  const links = [['', 'Player characters', 'list'], ['premise', 'Premise', 'premise'], ['settings', 'Settings', 'settings']];
  $('links').innerHTML = links.map(([h, t, k]) => `<button type="button" data-goto="${h}"${page === k ? ' aria-current="page"' : ''}>${t}</button>`).join('') + `<a href="${ROOT}npc-creator/">NPC Creator</a><a href="${ROOT}">Family Trees</a>`;
  size(); if (fresh) { scrollTo(0, 0); return; }
  if (scrollY !== y) scrollTo(0, y); if (held) { const f = refocus(held); if (sel && f?.setSelectionRange && f.id === el.id) f.setSelectionRange(...sel); }
}
const size = () => { const h = $('head').offsetHeight, low = innerWidth < 1000 || innerHeight < 560; document.body.style.setProperty('--hide', low ? -h + 'px' : '0px'); document.body.style.setProperty('--stick', $('top').offsetHeight - (low ? h : 0) + 'px'); };
addEventListener('resize', size);

async function fetchAll() {
  const [c, s, p] = await Promise.all([store.call('characters'), store.call('story'), store.call('players')]), bad = [c, s, p].find(r => !r.ok);
  if (bad) { bar_(bad.status === 401 ? SIGNEDOUT : 'The site can’t be reached. Check your connection. <button type="button" data-again>Try again</button>'); return false; }
  bar_(''); list = c.characters; gone = c.deleted; settings = c.settings; players = p.players; if (!typing) story = s; else Object.assign(story, {readBy: s.readBy, visible: s.visible, shown: s.shown}); return loaded = true;
}
const goto = h => { if ('#' + h === (location.hash || '#')) route(); else location.hash = h; };
let here = null;
async function route() {
  const h = location.hash.slice(1), [p, x = ''] = h.split('/');
  if (typing && here !== null && h !== here) { const a = await ask('Leave without saving?', '<p>What you wrote in the premise isn’t saved yet.</p>', [['yes', 'Leave', ''], ['', 'Stay here', 'fill']]); if (a?.v !== 'yes') { history.replaceState(null, '', '#' + here); return; } typing = false; }
  $('links').classList.remove('on'); $('toast').classList.remove('on'); $('toast').textContent = ''; $('menu').setAttribute('aria-expanded', 'false');
  const first = here === null; here = h; if (!await fetchAll() && !loaded) { $('main').innerHTML = '<h2 tabindex="-1">This could not be loaded</h2>'; return; }
  if (p === 'c') {
    const r = await store.call('characters/' + x); if (!r.ok) { page = 'list'; draw(true); toast(r.status === 404 ? 'That character isn’t here any more.' : r.error); return; }
    if (id !== x) { drafts = {}; comments = [{step: 'slots', text: ''}]; } id = x; notes = r.notes; look(r.character); page = 'review';
  } else { page = Object.hasOwn(PAGE, p) && p !== 'review' ? p : 'list'; rec = b = w = null; }
  draw(true); if (!first) $('main').querySelector('h2')?.focus({preventScroll: true});
}
function look(c) { rec = c; R = rulesOf(settings, c.owner); b = tidy(c.build); w = work(b, R); const i = list.findIndex(r => r.id === c.id); if (i >= 0) list[i] = c; }
async function act(action, body, said) {
  const r = await store.act(rec.id, action, body);
  if (r.status === 409 && r.character) { look(r.character); draw(); toast('It was changed a moment ago. This is the newest version, so look at it again first.'); return null; }
  if (failed(r)) return null; if (r.character) look(r.character); draw(); toast(said); return r;
}
async function saveSettings(said = 'Saved.') { const r = await store.call('character-settings', 'PUT', settings); if (failed(r)) await fetchAll(); else toast(said); draw(); }
const forOne = id => settings.players[id] ||= {open: false, choose: false, tenths: 9};
const refocusTitle = () => { scrollTo(0, 0); $('main').querySelector('h2')?.focus({preventScroll: true}); };

const PRESS = {
  goto: v => goto(v), again: () => route(),
  new: async (v, t) => { t.disabled = true; const n = newBuild(); n.bp = settings.everyone.bp; const r = await store.call('characters', 'POST', {build: n, ...(v ? {owner: v} : {})}); t.disabled = false; if (!failed(r)) location.href = `../#c/${r.character.id}/slots`; },
  restore: async v => { if (failed(await store.act(v, 'restore'))) return; await fetchAll(); draw(); refocusTitle(); toast('It is back.'); },
  story: async v => {
    const r = await store.call('story', 'PUT', {premise: $('premise').value, know: $('know').value, then: v}); if (failed(r)) return; typing = false; story = r; await fetchAll(); draw(); $('state').textContent = '';
    toast((v === 'show' ? 'Your players can read it now.' : v === 'hide' ? 'Saved. Players can’t read it.' : 'Saved. Players still see the earlier version.') + (story.spoilers?.length ? ' It names something hidden. Look above the buttons.' : ''));
  },
  preview: () => { const own = t => esc(t).split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join(''), p = $('premise').value.trim(), k = $('know').value.trim(); ask('Before you build your character', `<p>Your GM wrote this for all of you. Read it first, so that your character fits the story.</p>${p ? `<h3>The premise</h3>${own(p)}` : ''}${k ? `<h3>What you need to know about the story</h3>${own(k)}` : ''}${p || k ? '' : '<p>Nothing is written yet.</p>'}`, [['', 'Close', 'fill']]); },
  openfor: v => { const [i, n] = v.split('.'); forOne(i).open = n === '1'; saveSettings(n === '1' ? `${nameFor(i)} can use the Character Creator now.` : `The Character Creator is closed for ${nameFor(i)}. Their characters are kept.`); },
  choosefor: v => { const [i, n] = v.split('.'); forOne(i).choose = n === '1'; saveSettings(); },
  twos: v => { settings.everyone.twos = v === '1'; saveSettings(); }, masters: v => { settings.everyone.masters = +v; saveSettings(); },
  count: v => { const [k, n] = v.split('.'); settings.everyone[k] += +n; saveSettings(); },
  pdf: async (v, t) => { const was = t.textContent; t.disabled = true; t.textContent = 'Making the sheet…'; try { await savePdf(b, w); toast('The PDF sheet is saved.'); } catch (e) { console.error(e); toast('The sheet could not be made. Check your connection and try again.'); } t.disabled = false; t.textContent = was; t.focus(); },
  edit: () => { location.href = `../#c/${rec.id}/${b.ui.last || 'slots'}`; }, suggest: () => { location.href = `../#suggest/${rec.id}/${b.ui.last || 'slots'}`; },
  answer: async v => { const t = $('a-' + v).value; if (!t.trim()) { $('a-' + v).focus(); return toast('Write your answer first.'); } delete drafts['a-' + v]; if (await act('answer', {question: v, text: t}, 'Your answer is sent.')) $('main').querySelector('h2').focus(); else drafts['a-' + v] = t; },
  allow: v => act('allow', {rule: ruleKey(judge(b, R, rec.allowed).stop[v]), yes: true}, 'Allowed for this character.'),
  unallow: v => act('allow', {rule: ruleKey(judge(b, R, rec.allowed).rules.filter(y => rec.allowed.includes(ruleKey(y)))[v]), yes: false}, 'It counts as a broken rule again.'),
  more: () => { comments.push({step: 'slots', text: ''}); draw(); $('ct-' + (comments.length - 1)).focus(); },
  changes: async () => { const l = comments.filter(c => c.text.trim()); if (!l.length) { $('ct-0').focus(); return toast('Write what should change first.'); } if (await act('changes', {rev: rec.rev, comments: l}, 'Sent. It is theirs to change again.')) { comments = [{step: 'slots', text: ''}]; draw(); refocusTitle(); } },
  approve: async () => { const n = judge(b, R, rec.allowed).stop.length, left = comments.some(c => c.text.trim()); if (n || left || rec.state !== 'waiting') { const a = await ask('Approve this character?', `${rec.state !== 'waiting' ? '<p>It hasn’t been sent to you yet, so the player may still be working on it.</p>' : ''}${n ? `<p>The rules check still lists ${many(n, 'thing')}.</p>` : ''}${left ? '<p>The comments you wrote won’t be sent.</p>' : ''}`, [['yes', 'Approve', 'fill'], ['', 'Not yet']]); if (a?.v !== 'yes') return; } if (await act('approve', {rev: rec.rev}, 'Approved. The player can print it and play.')) { comments = [{step: 'slots', text: ''}]; refocusTitle(); } },
  openAgain: async () => { if (await act('open', {}, 'It can be changed again.')) refocusTitle(); },
  notes: async () => { const t = $('notes').value, r = await store.act(rec.id, 'notes', {text: t}); if (!failed(r)) { notes = t; delete drafts.notes; toast('Your notes are saved.'); } },
  give: async () => { const l = players.filter(p => p.id !== rec.owner), a = l.length ? await ask('Give it to whom?', '<p>It appears among that player’s characters, and nowhere else.</p>', [...l.map(p => [p.id, esc(p.name)]), ['', 'Cancel']]) : toast('There is no other player.'); if (a?.v) act('give', {owner: a.v}, `It is ${nameFor(a.v)}’s now.`); },
  delete: async () => { const a = await ask(`Delete ${esc(names(rec))}?`, `<p>${rec.owner ? 'It disappears for the player too. ' : ''}It can be brought back for 30 days.</p>`, [['yes', 'Delete', 'fill'], ['', 'Keep it']]); if (a?.v !== 'yes') return; if (failed(await store.call('characters/' + rec.id, 'DELETE'))) return; goto(''); toast('Deleted.'); }
};
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || t.disabled || t.closest('dialog')) return;
  if (t.id === 'home') return goto(''); if (t.id === 'menu') { t.setAttribute('aria-expanded', $('links').classList.toggle('on')); return size(); }
  for (const k in t.dataset) if (PRESS[k]) return PRESS[k](t.dataset[k], t);
});
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'premise' || t.id === 'know') { story.draft[t.id] = t.value; typing = true; $('state').textContent = 'Not saved yet'; }
  else if (t.id === 'find') { find = t.value; clearTimeout(PRESS.wait); PRESS.wait = setTimeout(() => draw(), 150); }
  else if (d.draft) drafts[d.draft] = t.value; else if (d.ct) comments[d.ct].text = t.value;
  else if (d.tenths) { t.setAttribute('aria-valuetext', tenthsOf(+t.value)); t.nextElementSibling.textContent = cap1(tenthsOf(+t.value)); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.tenths) { forOne(d.tenths).tenths = +t.value; saveSettings(); } if (d.cs) comments[d.cs].step = t.value;
  if (d.out) { const l = settings.everyone.out; settings.everyone.out = t.checked ? l.filter(n => n !== d.out) : [...l, d.out]; saveSettings(t.checked ? `${d.out} is offered again.` : `${d.out} is left out.`); }
});
document.addEventListener('toggle', e => { const d = e.target.dataset?.d; if (!d || find) return; const had = opened.has(d); e.target.open ? opened.add(d) : opened.delete(d); if (page === 'out' && e.target.open && !had) draw(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('dlg').open && $('links').classList.contains('on')) { $('menu').click(); $('menu').focus(); } });
addEventListener('hashchange', () => { if (location.hash.slice(1) !== here) route(); });
addEventListener('beforeunload', e => { if (typing) e.preventDefault(); });
setInterval(async () => { if (document.hidden || typing || $('dlg').open) return; if (page === 'list') { if (await fetchAll()) draw(); } else if (page === 'review') { const r = await store.call('characters/' + rec.id); if (r.ok && page === 'review' && r.character.id === rec.id && JSON.stringify(r.character) !== JSON.stringify(rec)) { look(r.character); draw(); say('This character has changed.'); } } }, 20000);
(async () => {
  if (!store.isGm()) { $('main').innerHTML = `<h2>Sign in first</h2><p>Sign in on the <a href="${ROOT}">Family Trees page</a>, then come back here.</p>`; return; }
  await route(); document.fonts?.ready.then(size);
})();
