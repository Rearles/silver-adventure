/* The NPC Tracker: everybody the GM has made, how they stand to each player character and to the group,
   whom they work for, and their own PDF sheets. */
const RANKS = ['Henchman', 'Lieutenant', 'Leader', 'Supervillain'], KINDS = ['ia', 'ga', 'iv', 'gv'];
/* Every text of the tracker that the GM can write again under Settings. [key, text] */
const WORDS = [
  ['Finding somebody', [['title', 'NPC Tracker'], ['find', 'Find a name, house or kingdom'], ['more', 'More filters'], ['clear', 'Clear the filters'], ['f-pc', 'Player character'], ['f-type', 'Kind of relationship'], ['ia', 'Individual Allies'], ['ga', 'Group Allies'], ['iv', 'Individual Villains'], ['gv', 'Group Villains'], ['f-rank', 'Villain rank'], ['f-king', 'Kingdom'], ['f-house', 'House'], ['making', 'Still being made'], ['everybody', 'Everybody'], ['nofit', 'Nobody fits that.'], ['norate', 'Not rated yet'], ['unnamed', 'No name yet']]],
  ['Relationships', [['ties', 'Relationships'], ['scale', 'Loyalty runs from 1, a business associate, to 4, a bosom companion. Disloyalty runs from 1, dislikes them but won’t act, to 4, actively plotting.'], ['group', 'The Group'], ['notmet', 'Not met'], ['nogroup', 'None'], ['ally', 'Ally'], ['villain', 'Villain'], ['loy', 'Loyalty'], ['dis', 'Disloyalty'], ...[1, 2, 3, 4].flatMap(n => [['loy-' + n, String(n)], ['dis-' + n, String(n)]]), ['why', 'Why?']]],
  ['Whom they work for', [['orgs', 'House and rank'], ['own', 'Their own house'], ['works', 'Works for'], ['addorg', 'Add a house or group they work for'], ['norank', 'No villain rank'], ...RANKS.map(r => ['rank-' + r, r])]],
  ['The rest of the page', [['concept', 'Short description'], ['notes', 'Notes'], ['pdf', 'PDF sheet'], ['tree', 'Family tree'], ['log', 'Rating history'], ['nolog', 'Changes to ratings are listed here.'], ['was', 'Reason before: {reason}'], ['happened', 'What happened?']]]
];
const PLAIN = Object.fromEntries(WORDS.flatMap(g => g[1]));
const t = (k, v = {}) => (settings.words[k]?.trim() ? settings.words[k] : PLAIN[k]).replace(/\{(\w+)\}/g, (m, x) => v[x] ?? m), T = (k, v) => esc(t(k, v));

/* ---- who stands how to whom ---- */
const everyone = () => [...settings.people.filter(p => !p.gone), {id: 'group', name: t('group')}];
const tie = (d, id) => { const x = d.track?.ties?.[id]; return x && (x.kind === 'ally' || x.kind === 'villain') ? x : null; };
const rated = x => `${t(x.kind === 'ally' ? 'loy' : 'dis')} ${t((x.kind === 'ally' ? 'loy-' : 'dis-') + x.rating)}`;
const saidTie = (x, id) => x?.kind === 'ally' || x?.kind === 'villain' ? `${t(x.kind)}, ${rated(x)}` : t(id === 'group' ? 'nogroup' : 'notmet');
const homeOf = h => nations.find(n => n.houses.includes(h))?.name || '';
const houseName = h => /^house\b/i.test(h) ? h : 'House ' + h;
/* Every house or group they belong to: their own house first, then those they work for. */
const memberships = d => [...(d.house || d.track?.rank ? [{house: d.house || '', rank: d.track?.rank || '', own: true}] : []), ...(d.track?.orgs || [])].map(o => ({...o, king: homeOf(o.house)}));
const orgName = h => homeOf(h) ? houseName(h) : h;
const nameOfNpc = d => d.name?.trim() || t('unnamed');

/* ---- finding ---- */
const noFilter = () => ({q: '', pc: [], type: [], loy: [], dis: [], rank: [], king: '', house: ''});
let filter = noFilter();
const narrowed = f => f.pc.length + f.type.length + f.loy.length + f.dis.length > 0, further = f => f.type.length + f.loy.length + f.dis.length + f.rank.length + !!f.king + !!f.house;
/* The relationships that fit the filters. All filters have to fit one and the same relationship:
   Winnie and Loyalty 4 finds who is loyal to Winnie, not who knows Winnie and is loyal to somebody else. */
function hits(d, f) {
  return everyone().filter(({id}) => {
    const x = tie(d, id), group = id === 'group'; if (!x) return false; const ally = x.kind === 'ally';
    if (f.type.length && !f.type.includes((group ? 'g' : 'i') + (ally ? 'a' : 'v'))) return false;
    if (f.pc.length && !f.pc.includes(id) && !(group && f.type.some(y => y[0] === 'g'))) return false;
    return !((f.loy.length || f.dis.length) && !(ally ? f.loy : f.dis).includes(String(x.rating)));
  });
}
/* Null when they don't fit, or the relationships that do. The same goes for house, kingdom and rank. */
function match(d, f) {
  const O = memberships(d), q = f.q.trim().toLowerCase();
  if (q && ![d.name, d.title, d.track?.concept, d.race, ...O.flatMap(o => [o.house && orgName(o.house), o.king])].some(s => String(s || '').toLowerCase().includes(q))) return null;
  if ((f.rank.length || f.king || f.house) && !O.some(o => (!f.rank.length || f.rank.includes(o.rank)) && (!f.king || o.king === f.king) && (!f.house || o.house === f.house))) return null;
  const h = hits(d, f); return narrowed(f) && !h.length ? null : h;
}
const chosen = (key, l, label) => `<div class="fl"><b id="f-${key}">${label}</b><div class="pick sm" role="group" aria-labelledby="f-${key}">${l.map(([v, x]) => `<button type="button" data-filter="${key}|${esc(v)}" aria-pressed="${filter[key].includes(v)}">${esc(x)}</button>`).join('')}</div></div>`;
const select = (key, l, label) => `<label class="nm">${label}<select data-only="${key}"><option value="">Any</option>${l.map(([v, x]) => `<option value="${esc(v)}"${filter[key] === v ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;

const mug = d => d.silhouette ? `<img class="mug${d.silhouetteFlipped ? ' turn' : ''}" src="${ROOT}silhouettes/${esc(d.silhouette)}.webp" alt="">` : '<span class="mug" aria-hidden="true"></span>';
const made = d => !d.slots || !!d.done;
function rowOf([id, d], fit) {
  const p = made(d) ? null : progress(d), O = memberships(d), show = (narrowed(filter) ? fit : everyone().filter(x => tie(d, x.id)));
  const line = [d.title, d.race, ...O.map(o => [o.rank && t('rank-' + o.rank), o.house && orgName(o.house)].filter(Boolean).join(', '))].filter(Boolean).map(esc).join('. ') || esc(d.track?.concept || '');
  return `<section class="card npc" id="c-${esc(id)}">${mug(d)}<div class="grow"><h4><button type="button" class="link nt" data-goto="t/${esc(id)}">${esc(nameOfNpc(d))}</button></h4>${line ? `<p class="soft nt">${line}</p>` : ''}<p class="ties nt">${show.map(x => { const y = tie(d, x.id); return `<span class="${y.kind === 'ally' ? 'al' : 'vi'}"><b>${esc(x.name)}</b> ${esc(rated(y))}</span>`; }).join('') || (p ? '' : `<span class="soft">${T('norate')}</span>`)}</p></div>
  <div class="pick">${p ? `<button type="button" class="nt" data-goto="c/${esc(id)}/${p.next}">${p.n === 8 ? 'Finish them' : `Next: ${nameOf(p.next)}`}</button>` : d.track?.pdf ? `<a class="btn" href="${pdfLink(d.track.pdf)}" target="_blank" rel="noopener" aria-label="Open the PDF of ${esc(nameOfNpc(d))}">PDF</a>` : d.slots ? `<button type="button" data-goto="c/${esc(id)}/play" aria-label="Checks for ${esc(nameOfNpc(d))}">Checks</button>` : ''}</div></section>`;
}
function tracker() {
  const all = [...cast].sort(([, a], [, z]) => nameOfNpc(a).localeCompare(nameOfNpc(z))), fit = all.map(e => [e, match(e[1], filter)]).filter(x => x[1]), on = narrowed(filter) || further(filter) || filter.q, n = further(filter);
  const making = fit.filter(([[, d]]) => !made(d)).sort(([[, a]], [[, z]]) => (z.saved || 0) - (a.saved || 0)), done = fit.filter(([[, d]]) => made(d)), rows = l => l.map(([e, h]) => rowOf(e, h)).join('');
  const houses = nations.flatMap(x => x.houses.map(h => [h, houseName(h)])), others = [...new Set(all.flatMap(([, d]) => memberships(d).map(o => o.house)).filter(h => h && !homeOf(h)))].map(h => [h, h]);
  return `<div class="lead"><h2>${T('title')}</h2><div class="pick"><button type="button" data-pdfs>Add from PDFs</button><button type="button" class="fill" data-goto="new">New NPC</button></div></div>
  ${!all.length ? `<div class="card"><h3>Nobody is here yet</h3><p>Make an NPC, and they appear here with everything you know about them. When they have a house, they go on its family tree as well.</p><div class="pick"><button type="button" class="fill" data-goto="new">New NPC</button><button type="button" data-goto="checks">First, how the game works</button></div></div>` : `
  <div class="card finder"><input id="q" type="search" placeholder="${T('find')}" aria-label="${T('find')}" value="${esc(filter.q)}">${chosen('pc', everyone().map(p => [p.id, p.name]), T('f-pc'))}
  <details data-d="filters"${opened.has('filters') ? ' open' : ''}><summary><span>${T('more')}${n ? `, ${n} on` : ''}</span></summary><div class="fls">${chosen('type', KINDS.map(k => [k, t(k)]), T('f-type'))}${chosen('loy', ['1', '2', '3', '4'].map(x => [x, t('loy-' + x)]), T('loy'))}${chosen('dis', ['1', '2', '3', '4'].map(x => [x, t('dis-' + x)]), T('dis'))}${chosen('rank', RANKS.map(r => [r, t('rank-' + r)]), T('f-rank'))}<div class="g2">${select('king', nations.map(x => [x.name, x.name]), T('f-king'))}${select('house', [...houses, ...others], T('f-house'))}</div></div></details>
  ${on ? `<div class="lead"><span><b>${fit.length}</b> of ${many(all.length, 'NPC')}</span><button type="button" data-unfilter>${T('clear')}</button></div>` : ''}</div>
  ${making.length ? `<section><h3>${T('making')}</h3><div class="npcs">${rows(making)}</div></section>` : ''}
  ${done.length ? `<section><h3>${T('everybody')}, ${done.length}</h3><div class="npcs">${rows(done)}</div></section>` : ''}
  ${on && !fit.length ? `<div class="card line"><span>${T('nofit')}</span>${filter.q.trim() ? `<button type="button" data-byname>Add “<span class="nt">${esc(filter.q.trim())}</span>” as a new NPC</button>` : ''}</div>` : ''}`}
  ${gone.length ? `<details class="card" data-d="gone"${opened.has('gone') ? ' open' : ''}><summary><span>Deleted, ${gone.length}</span></summary><p class="soft">You can bring these back for 30 days.</p>${gone.map(x => `<div class="card line"><span class="nt"><b>${esc(x.name || t('unnamed'))}</b></span><button type="button" data-restore="${esc(x.id)}">Bring back</button></div>`).join('')}</details>` : ''}`;
}

/* ---- one NPC ---- */
/* The book's numbers for people who need no character of their own (p. 196). */
const QUICK = {minion: ['Minion', [['Checks and saves', 'd6 + d6'], ['Health', '8 to 12, or let them drop at the first damage']]], elite: ['Elite minion', [['What they fight with', 'd8 + d8'], ['Everything else', 'd6 + d6'], ['Health', '12']]], henchman: ['Henchman', [['Main skills and saves', 'd10 + d8'], ['Health', '14']]]};
const doc = () => cast.get(rec?.id) || {};
function tiesPart() {
  const d = doc(), row = p => {
    const x = tie(d, p.id), k = x?.kind === 'villain' ? 'dis' : 'loy', name = `<span class="nt">${esc(p.name)}</span>`, was = d.track?.ties?.[p.id];
    return `<div class="tie" id="e-tie-${esc(p.id)}"><h4>${name}</h4><div class="pick sm" role="group" aria-label="${esc(p.name)}">${[['none', t(p.id === 'group' ? 'nogroup' : 'notmet')], ['ally', t('ally')], ['villain', t('villain')]].map(([v, l]) => `<button type="button" data-tie="${esc(p.id)}|kind|${v}" aria-pressed="${(x?.kind || 'none') === v}">${esc(l)}</button>`).join('')}</div>
    ${x ? `<div class="pick sm" role="group" aria-label="${esc(t(k) + ', ' + p.name)}"><b>${T(k)}</b>${[1, 2, 3, 4].map(n => `<button type="button" data-tie="${esc(p.id)}|rating|${n}" aria-pressed="${x.rating === n}">${T(`${k}-${n}`)}</button>`).join('')}</div><label class="nm" data-wide>${T('why')}<textarea data-why-of="${esc(p.id)}" rows="2">${esc(was?.why)}</textarea></label>` : ''}</div>`;
  };
  return `<section id="e-ties"><h3>${T('ties')}</h3><p class="soft nt">${T('scale')}</p><div class="card tiesof">${everyone().map(row).join('')}</div></section>`;
}
const rankPick = (attr, v, label) => `<label class="nm">${T('f-rank')}<select ${attr} aria-label="${esc(label)}"><option value="">${T('norank')}</option>${RANKS.map(r => `<option value="${r}"${r === v ? ' selected' : ''}>${T('rank-' + r)}</option>`).join('')}</select></label>`;
function orgsPart() {
  const d = doc(), O = d.track?.orgs || [];
  return `<section id="e-orgs"><h3>${T('orgs')}</h3><div class="card"><div class="g2">${housePick(d)}${rankPick('data-rank="own"', d.track?.rank, 'Villain rank in their own house')}</div><p class="soft">Their own house puts them on its family tree.</p></div>
  ${O.map((o, i) => `<div class="card"><h4>${T('works')} <span class="nt">${esc(orgName(o.house))}</span></h4><div class="g2">${rankPick(`data-rank="${i}"`, o.rank, `Villain rank in ${orgName(o.house)}`)}<div class="pick low"><button type="button" data-unorg="${i}">Take it away</button></div></div></div>`).join('')}
  <form id="addorg" class="card"><label class="nm" for="org-n">${T('addorg')}</label><div class="find"><input id="org-n" list="houses" autocomplete="off" maxlength="80"><button>Add</button></div><datalist id="houses">${nations.flatMap(n => n.houses).map(h => `<option value="${esc(houseName(h))}">`).join('')}</datalist></form></section>`;
}
/* Where they are on the family trees, and what can be done about it. */
function treePart() {
  const d = doc(), at = d.tree && onTree.get(d.tree.id), H = d.house && houseName(d.house);
  const say = !d.house ? 'They have no house, so they aren’t on a family tree. Choose one under House and rank.'
    : !homeOf(d.house) ? `<span class="nt">${esc(H)}</span> isn’t among the website’s houses, so there is no tree for it. Add it there, under Nations and Houses.`
    : at ? `They are on the tree of <span class="nt">${esc(houseName(at.house))}</span>. ${at.visibility === 'hidden' && !at.visibleTo?.length ? 'No player sees them until you show them there.' : 'Players can see them there.'}${at.house !== d.house ? ` They weren’t moved to <span class="nt">${esc(H)}</span>. You can do that on the tree itself, because they have family there or players can see them.` : ''}`
    : d.tree ? 'You took them off the family tree.' : made(d) ? 'They aren’t on the tree yet.' : `When you finish them, they go on the tree of <span class="nt">${esc(H)}</span>. No player sees them until you show them there.`;
  return `<section id="e-tree"><h3>${T('tree')}</h3><div class="card line"><span>${say}</span>${d.house && homeOf(d.house) && !at && (made(d) || d.tree) ? `<button type="button" data-totree>Put them on the tree</button>` : at ? `<a class="btn" href="${ROOT}">Open Family Trees</a>` : ''}</div>${at ? `<p class="soft">${at.visibility === 'hidden' && !at.visibleTo?.length ? 'What you change here is brought over.' : 'Only your GM notes there still follow what you change here. The name, title and silhouette stay, because players can see those.'} What you wrote on the tree yourself is kept. Parents and partners are set there.</p>` : ''}</section>`;
}
const pdfLink = p => `pdfs/${esc(p.id)}/${encodeURIComponent(p.name.replace(/[\\/]+/g, ' '))}`;
function pdfPart() {
  const p = doc().track?.pdf, old = doc().track?.oldPdf;
  return `<section id="e-pdf"><h3>${T('pdf')}</h3><div class="card line"><span class="nt">${p ? esc(p.name) : b ? 'The sheet is made from their numbers. You can also attach a PDF of your own.' : 'No PDF is attached.'}</span><div class="pick">${p ? `<a class="btn fill" href="${pdfLink(p)}" target="_blank" rel="noopener">Open the PDF</a>` : ''}${b ? '<button type="button" data-pdf>Save PDF sheet</button>' : ''}<button type="button" data-attach>${p ? 'Replace it' : 'Attach a PDF'}</button>${old ? '<button type="button" data-oldpdf>Go back to the one before</button>' : ''}</div></div></section>`;
}
function logPart() {
  const l = doc().track?.log || [], who = id => settings.people.find(p => p.id === id)?.name || (id === 'group' ? t('group') : 'Somebody who left');
  return `<details class="card" data-d="log"${opened.has('log') ? ' open' : ''}><summary><span>${T('log')}${l.length ? `, ${l.length}` : ''}</span></summary>${l.length ? l.map(x => `<div class="has1 nt"><p><b>${esc(who(x.who))}</b> <span class="soft">${esc(new Date(x.at).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'}))}</span><br>${esc(saidTie(x.from, x.who))} → ${esc(saidTie(x.to, x.who))}</p>${x.was ? `<p class="soft">${T('was', {reason: x.was})}</p>` : ''}<input data-log="${x.at}" value="${esc(x.note)}" placeholder="${T('happened')}" aria-label="${T('happened')}"></div>`).join('') : `<p class="soft">${T('nolog')}</p>`}</details>`;
}
function npcPage() {
  const d = doc(), q = QUICK[d.track?.quick], p = b && !made(d) ? progress(d) : null, id = esc(rec.id), top = b ? best().slice(0, 3) : [];
  const O = memberships(d), under = [d.title, d.race, ...O.map(o => [o.rank && t('rank-' + o.rank), o.house && orgName(o.house)].filter(Boolean).join(', '))].filter(Boolean).map(esc).join('. ');
  return `<div class="lead">${d.silhouette ? mug(d) : ''}<div class="grow"><h2><span class="nt">${esc(nameOfNpc(d))}</span></h2>${under ? `<p class="nt">${under}</p>` : ''}</div><div class="pick">${b ? `<button type="button" class="fill" data-goto="c/${id}/play">Checks at the table</button><button type="button" data-goto="c/${id}/${b.ui.last}">Change their numbers</button>` : `<button type="button" data-numbers>Give them numbers of their own</button>`}</div></div>
  ${p ? `<div class="card line"><span><b>Still being made:</b> ${p.n} of 8 parts are finished.</span><button type="button" class="nt" data-goto="c/${id}/${p.next}">Next: ${nameOf(p.next)}</button></div>` : ''}
  ${b ? facts(`<b>Health</b> ${w.health}`, `<b>Initiative</b> ${esc(w.init)}`, w.race ? `<b>Movement Speed</b> ${w.move} m` : '', ...top.map(([s, a]) => `<b>${s}</b> ${roll(s, a)}`)) : q ? `<div class="card"><h3>${q[0]}</h3>${facts(...q[1].map(([k, v]) => `<b>${k}</b> ${v}`)).replace('card facts', 'facts')}<p>${pg(196)}</p></div>` : ''}
  ${b ? '' : `<div class="g2"><label class="nm">Name<input data-plain="name" value="${esc(d.name)}" autocomplete="off"></label><label class="nm">Title or role<input data-plain="title" value="${esc(d.title)}" autocomplete="off"></label></div>`}
  <label class="nm" data-wide>${T('concept')}<input data-track="concept" value="${esc(d.track?.concept)}" autocomplete="off" placeholder="Such as airship mechanic"></label>
  ${tiesPart()}${orgsPart()}${treePart()}${pdfPart()}
  <label class="nm" data-wide>${T('notes')}<textarea data-plain="notes" rows="4">${esc(b ? b.notes : d.notes)}</textarea></label>
  ${logPart()}
  <div class="next"><button type="button" data-goto="">Back to the tracker</button><span class="pick">${b ? `<button type="button" data-goto="new/${id}">Copy them</button>` : ''}<button type="button" data-delete="${id}">Delete</button></span></div>`;
}

/* ---- 9. Campaign ---- */
function campaign() {
  const cap = x => x.replace('>this NPC<', '>This NPC<');
  const d = doc(), j = judge(b, R), top = best().slice(0, 2), go = s => `<button type="button" class="nt" data-go="${s}">Go to ${partOf(s)[1]}</button>`, name = `<span class="nt">${esc(b.name.trim() || 'this NPC')}</span>`;
  return `<div class="lead3"><p><b class="nt">What to do.</b> Say how they stand to the player characters and whom they work for. You can leave anything open and change it during the campaign.</p><p class="soft">${pg('192 to 196')}</p></div>
  ${tiesPart()}${orgsPart()}
  <section><h3>Do the numbers fit the book?</h3>${j.stop.length ? `<div class="card"><p><b>${cap1(spelled(j.stop.length))} ${j.stop.length === 1 ? 'thing doesn’t' : 'things don’t'} follow the book.</b> That may be what you want. You can finish them either way.</p>${j.stop.map(x => `<div class="fixone"><p><b class="nt">${partOf(x.step)[1]}:</b> ${esc(SAY(x.text))} ${howTo(x)} ${x.page ? pg(x.page) : ''}</p>${go(x.step)}</div>`).join('')}</div>` : `<div class="card"><p>✓ ${cap(name)} follows the book. ${top.length ? `Best checks: ${listed(top.map(([s, a]) => `${s} and ${ATTRNAME[a]} <b>${roll(s, a)}</b>`))}.` : ''}</p></div>`}
  ${j.tell.length ? `<details class="card" data-d="tell"${opened.has('tell') ? ' open' : ''}><summary><span>Worth knowing at the table</span></summary>${j.tell.map(([x, y]) => `<p><b class="nt">${esc(x)}</b> ${y}</p>`).join('')}</details>` : ''}</section>
  <div class="sum" id="e-finish">${d.done ? `<h3>${cap(name)} is finished</h3><p>They are in the tracker${d.tree && onTree.has(d.tree.id) ? ' and on their family tree' : ''}. Whatever you change here is saved there too.</p><div class="pick"><button type="button" class="fill" data-goto="t/${esc(rec.id)}">Open them in the tracker</button></div>` : `<h3>Finish ${name}</h3><p>${d.house && homeOf(d.house) ? `They go into the tracker, and on the family tree of <b class="nt">${esc(houseName(d.house))}</b>. No player sees them until you show them there.` : 'They go into the tracker. They have no house, so they won’t be on a family tree.'}</p><div class="pick"><button type="button" class="fill" data-finish>Finish them</button></div>`}</div>`;
}
/* What doesn't follow the book, and what is worth knowing. The same idea as for a player's character, said about an NPC. */
function judge(b, R) {
  const w = work(b, R), stop = w.issues.filter(x => x.kind === 'rule'), tell = [], own = s => w.skills[s]?.val > 0, need = new Map();
  if (b.race === 'Human' && !b.human.pick) stop.push({kind: 'rule', step: 'race', text: 'The Human bonus isn’t chosen yet.', page: 20});
  if (!b.name.trim()) stop.push({kind: 'rule', step: 'done', text: 'They have no name yet.', page: 27});
  for (const g of b.gear) { const s = skillOf(g); if (s && !own(s)) need.set(s, [...need.get(s) || [], g.n]); }
  for (const [s, l] of need) tell.push([`They own ${listed(l.map(an))} but have no ${s} skill.`, 'Without it they roll the attribute alone.']);
  for (const s of SCHOOLS) if (!own(s) && b.spells.some(x => (x.s || CLASS[x.c]) === s)) tell.push([`They know spells of ${s} but don’t have its skill.`, 'Casting them would be an unskilled check.']);
  const mail = b.gear.some(g => g.k === 'a' && g.d && !/P/.test(g.d)); tell.push([`They have ${w.health} Health${mail ? '' : ' and no armor'}.`, 'For comparison, the book gives a henchman 14.']);
  return {w, stop, tell};
}

/* ---- a new NPC ---- */
const CARRY = [['base', 'Slots and race', 1], ['attr', 'Attributes', 1], ['skill', 'Skills and magic', 1], ['gear', 'Weapons, armor and gear', 1], ['qual', 'Assets and Flaws', 0], ['house', 'House', 1]];
let copyFrom = '';
function newPage() {
  const l = [...cast].filter(([, d]) => d.slots).sort(([, a], [, z]) => nameOfNpc(a).localeCompare(nameOfNpc(z)));
  return `<div class="lead"><h2>New NPC</h2><button type="button" data-goto="checks">First, how the game works</button></div><p>Most people the group meets need no character of their own. Choose the least that will do. You can always add more later.</p>
  <section><h3>Somebody important</h3><p>Built in nine parts like a player character, with more or fewer Build Points. ${pg(192)}</p><div class="g2">${STRENGTH.map(([n, t, x]) => `<button type="button" class="big1" data-make="${n}"><b>${t}</b><span>${x}</span><small>${n} Build Points</small></button>`).join('')}</div></section>
  <section><h3>A villain with a rank</h3><p>The same nine parts, with the rank already filled in. ${pg(196)}</p><div class="g3">${[['Lieutenant', 12, 'Runs a part of it for the Leader. 11 to 13'], ['Leader', 16, 'Heads an organization. 15 to 17, with Assets and Flaws'], ['Supervillain', 18, 'The one behind it all. 18 or more']].map(([r, n, x]) => `<button type="button" class="big1" data-make="${n}|${r}"><b>${T('rank-' + r)}</b><span>${x}</span><small>${n} Build Points to begin with</small></button>`).join('')}</div></section>
  <section><h3>Somebody who only needs a few numbers</h3><p>The book gives these ready-made, so there is nothing to build. ${pg(196)}</p><div class="g3">${Object.entries(QUICK).map(([k, [n, x]]) => `<button type="button" class="big1" data-quick="${k}"><b>${n}</b><span>${x.map(y => y.join(' ')).join('. ')}</span></button>`).join('')}</div></section>
  <section><h3>Other ways</h3><div class="card line"><span><b>Only a name.</b> For somebody the group has met and may meet again.</span><button type="button" data-quick="">Add a name</button></div><div class="card line"><span><b>From PDFs.</b> A sheet saved here comes back with all its numbers. Any other PDF is attached to a new NPC.</span><button type="button" data-pdfs>Choose PDFs</button></div>
  ${l.length ? `<form id="copy" class="card"><h4>Start from an NPC you have</h4><label class="nm">Whom to copy<select id="copy-of">${l.map(([i, d]) => `<option value="${esc(i)}"${i === copyFrom ? ' selected' : ''}>${esc(nameOfNpc(d))}</option>`).join('')}</select></label><div class="g3">${CARRY.map(([k, x, on]) => `<label class="chk"><input type="checkbox" name="${k}"${on ? ' checked' : ''}><span>${x}</span></label>`).join('')}</div><p class="soft">Name, title, looks, silhouette, contacts, notes and relationships always start blank.</p><button class="self">Start this NPC</button></form>` : ''}</section>`;
}

/* ---- settings ---- */
function settingsPage() {
  const l = settings.people;
  return `<h2>Settings</h2>
  <section><h3>Player characters</h3><p>NPCs are rated for each of these, and for the group. Every player with a login is here from the start. Write the character’s name if you prefer it. When somebody joins with a new character, add them instead of renaming, so that the old ratings stay with the old character.</p>
  <div class="card">${l.map((p, i) => `<div class="row pc"><input data-person="${i}" value="${esc(p.name)}" aria-label="Name of player character ${i + 1}" maxlength="80" autocomplete="off"${p.gone ? ' disabled' : ''}><button type="button" data-leaves="${i}">${p.gone ? 'Back in the game' : 'Left the game'}</button></div>`).join('') || '<p class="soft">Nobody yet.</p>'}<form id="addpc" class="find"><input id="pc-n" aria-label="Name of a new player character" placeholder="A new player character" maxlength="80" autocomplete="off"><button>Add</button></form></div></section>
  <section id="e-book"><h3>Your rulebook</h3><div class="card"><p>${book.there ? 'Page numbers open your rulebook beside the page. The PDF is kept only in this browser.' : 'Choose your rulebook PDF once, and every page number opens that page beside what you are doing. It is kept only in this browser, and never sent to this site.'}</p><div class="pick"><button type="button" data-book="pick">Choose ${book.there ? 'a different' : 'your rulebook'} PDF</button>${book.there ? '<button type="button" data-book="forget">Remove it from this browser</button>' : ''}</div></div></section>
  <section><h3>Wording of the tracker</h3><p>Write any of these again in your own words. An empty box brings back the original. Keep what stands in curly brackets.</p>${WORDS.map(([g, l], i) => `<details class="card" data-d="w${i}"${opened.has('w' + i) ? ' open' : ''}><summary><span>${g}</span></summary><div class="g2">${l.map(([k, x]) => `<label class="nm nt">${esc(/^(loy|dis)-\d$/.test(k) ? PLAIN[k.slice(0, 3)] + ' ' + x : x)}<input data-word="${k}" value="${esc(settings.words[k])}" placeholder="${esc(x)}" autocomplete="off"></label>`).join('')}</div></details>`).join('')}</section>`;
}
