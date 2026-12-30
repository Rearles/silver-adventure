/* 7. Resources: money, Lifestyle, what you own, everything you could buy, and contacts. */
const CATS = ['Weapons', 'Armor', ...new Set(GOODS.map(x => x.cat))], WEAPON = Object.fromEntries(WEAPONS.map(x => [x[0], x])), ARMSOF = Object.fromEntries(ARMS.flatMap(([k, p, line, l, all]) => Object.entries(l).map(([n, x]) => [n, {k, p, line, x, all}])));
const WAR = SKILLS.find(g => g[0] === 'Combat')[1], DISTANT = /Thrown|Proj|Pist|Long|Heavy/, call = n => n === 'Grenade, Thunder Bomb' ? 'Thunder Bomb' : n.replace(/^Grenade, (.*)/, '$1 Grenade');
const NEEDS = {Broadsword: [8, 2, 158], Mace: [8, 2, 159], Longbow: [10, 4, 162], Shortbow: [8, 4, 162]};
const TWOHANDS = ['Greataxe', 'Pickaxe', "Pioneer's Axe", 'Maul'], SMALLARMS = ['Dagger', 'Hammer', 'Tomahawk', 'Belt Pistol', 'Pocket Pistol'];
const mine = s => w.skills[s]?.base || w.skills[s]?.val > 0 ? w.skills[s].val : 0;
const toSkill = (s, t = s) => `<button type="button" class="link" data-to="skill|e-skill:${esc(s)}">${esc(t)}</button>`;
const moved = (s, n) => { const v = mine(s), from = v || 8, to = from + 2 * n; return `${v ? 'your' : 'a'} ${die(from)} is rolled as ${to < 2 ? 'nothing' : an(die(to))}`; };
/* A line of a gear text, with this character's own numbers in it. */
function full(t) {
  const own = {STR: () => die(w.attr.STR.val), 'STR+2': () => die(w.attr.STR.val + 4), STRM: () => w.attr.STR.val, QUI: () => die(w.attr.QUI.val), MOVE: () => w.move, 'MOVE*': () => Math.floor(w.move * 1.5)};
  return t.split(/(\[[^\]]+\]|\{[^}]+\})/).map(x => {
    if (x[0] === '[') return toSkill(x.slice(1, -1)); if (x[0] !== '{') return esc(x.replace(/'/g, '’'));
    const k = x.slice(1, -1), m = k.match(/^([+-]\d) (.+)$/); return own[k] ? own[k]() : m ? `${stepsOf(+m[1])} on ${toSkill(m[2])} (${moved(m[2], +m[1])})` : pg(k);
  }).join('');
}
const said = l => { const m = l.match(/^([^.?]{2,40}[.?]) (.+)$/); return `<p>${m ? `<b>${esc(m[1])}</b> ${full(m[2])}` : full(l)}</p>`; };
const saids = (...l) => l.flat().filter(Boolean).map(said).join('');
function hiding(n, by, why) {
  if (by === '') return 'Hiding it. The book gives no number for this one. Your GM picks one from something of about the same size. {139}';
  if (by === 'x') return 'Hiding it. It is too big to hide under clothes. {139}';
  const own = /Dagger|Pistol|Bullwhip|Weapon Chain|Shuriken|Throwing Knife/.test(n), size = Math.abs(by), pat = by > 0 ? size % 2 ? 'If you are patted down, only half of that counts.' : `If you are patted down, it is only +${size / 2} step${size === 2 ? '' : 's'}.` : `If you are patted down, it is −${size * 2} steps. A long coat halves the problem.`;
  if (!by) return `Conceal 0. It is neither easy nor hard to hide, because ${why}. You roll [Stealth] against the other person’s Perception. Under a long coat it is +1 step. {138, 139, 177}`;
  return `Conceal ${by > 0 ? '+' : '−'}${many(size, 'step')}. It is ${by > 0 ? 'easy' : 'hard'} to hide, because ${why}. When someone looks for it, you roll [Stealth] against their Perception, and ${moved('Stealth', by)}. ${pat} {138${own ? '' : ', 139'}${by < 0 ? ', 177' : ''}}`;
}
function seenWith(react, ok) {
  const t = {b: 'Nobody minds, and people won’t think twice about it.', w: 'They keep an eye on you.', c: 'They grow wary.', h: 'They expect trouble, and guards may interfere.', g: 'It is normal for a hunter, and strange at a party.'}[react];
  return `If people see it. ${t}${ok ? ` ${/^the frontier/.test(ok) ? 'On' : 'In'} ${ok}, it is ordinary.` : ''} {157}`;
}
function weaponText(n) {
  const {k, p, x: [react, ok, say, hide, why, more], all} = ARMSOF[n], [, d, ap, reach, note] = WEAPON[n], s = WEAPONSKILL[n], far = DISTANT.test(k), bomb = k === 'Grenades', heavy = k === 'Heavy Weapons', axe = n === 'Tomahawk', hit = axe ? 'd4' : d.replace(/ [BS]$/, ''), S = w.attr.STR.val;
  const small = SMALLARMS.includes(n), both = TWOHANDS.includes(n) || k === 'Polearms' || k === 'Longarms', swing = !both && !small && /^(Axes|Clubs)$/.test(k) && /^d\d+$/.test(hit);
  const harm = bomb || hit === 'Grape' || hit === 'Grenade' ? '' : !hit ? 'Damage. It does none.' : `Damage. ${hit === 'd10 / d8' ? 'd10 with the axe side, or d8 with the spear point.' : hit.includes('/') ? 'Up to 2d8, depending on the distance.' : `${hit}${/ S$/.test(d) ? ', and all of it is stun damage' : ''}.`}${/ B$/.test(d) && k !== 'Clubs' ? ' Half of it is wound damage and half stun damage. {94}' : ''} A good hit adds an exceptional attack die. Your own Health is ${w.health}, for comparison.`;
  const a = far || bomb ? 'DEX' : 'STR', two = far || bomb ? '' : `, or <b>${roll(s, 'DEX')}</b> with Dexterity`, hits = `<p><b>To hit.</b> ${s} and ${ATTRNAME[a]}, for you <b>${roll(s, a)}</b>${two}. ${mine(s) ? `You have the skill for it: ${s} ${die(mine(s))}.` : `You don’t have the ${s} skill, so you would roll your attribute alone, and a botch is much more likely. ${pg(42)} ${toSkill(s, 'Look at ' + s)}`}</p>`;
  const arm = +(note.match(/Armor \+(\d)/) || [])[1], mail = ap ? `AP ${ap}. ${ap} is taken off whatever the target’s armor rolls. If the armor rolls 5, it stops only ${5 - ap}. {87}` : arm ? `Against armor. It is bad at getting through. The target’s armor counts as ${arm} higher than it rolls. {87}` : '';
  let dist = '';
  if ((far || axe) && reach) {
    const st = reach.match(/^STR\/?(\d)?$/), m = st ? Math.floor(S / (st[1] || 1)) : parseInt(reach), x2 = /Proj/.test(k) ? 2 : 1, th = axe || /Thrown/.test(k);
    dist = `Range. ${st ? `It depends on your Strength. With your ${die(S)}, it is` : 'It is'} ${m} m without a penalty. Up to ${m * 2} m it is −${2 * x2} steps, and up to ${m * 3} m −${4 * x2} steps.${th ? ' It doesn’t fly farther than that.' : ` Up to ${m * 5} m, it is −${6 * x2} steps.`} {92${th ? ', 93' : ''}}`;
  } else if (!far && reach && reach !== '3 m') { const r = parseInt(reach); dist = `Reach. ${reach}, so you hit someone ${r > 1 ? `${r - 1} or ${r} m away. Someone right beside you is too close for it` : 'right beside you or 1 m away. That lets you hit people who can’t hit back yet'}. {157}`; }
  const hold = heavy || bomb || /Thrown|Proj/.test(k) ? '' : both ? 'In the hands. It needs both of them. With one hand it is −3 steps, and in a wrestling match it is no use at all. {94}' : small ? 'In the hands. It is small, so in a wrestling match it is only −2 steps, where larger weapons are −4. The other hand is free. {94}' : `In the hands. It takes one hand, so the other is free${/Pist/.test(k) ? '' : ' for a shield'}.${swing ? ` With both hands on it, the damage is +1 step: ${hit} becomes ${die(+hit.slice(1) + 2)}.` : ''} In a wrestling match it is −4 steps. {94}`;
  const min = NEEDS[n], able = min ? `Strong enough? It takes a Strength of d${min[0]}, because ${/bow/.test(n) ? 'the bow is hard to draw' : 'it is so heavy'}. With less, you are ${min[1]} steps worse with it. You have ${die(S)}, so ${S >= min[0] ? 'that is no problem' : 'this affects you'}. {${min[2]}}` : '';
  return `<p>${full(say)} ${pg(p)}</p>${hits}${saids(harm, mail, able, dist, more ? more.split('\n') : [], hold, hiding(call(n), hide, why), seenWith(react, ok), `${k === 'Grenades' ? 'All grenades' : 'All ' + k.toLowerCase()}. ${all}`)}`;
}
function armorText(n) {
  const [, d, dex, s, drain, hide] = ARMOR.find(x => x[0] === n), [k, say, pass, why, more] = ARMORWORDS[n], pen = -parseInt(s) || 0, dr = parseInt(drain) || 0, D = w.attr.DEX.val, cap = dex ? +dex.slice(1) : 0, shield = k === 'Shield', S = mine('Stealth');
  return `<p>${full(say)} ${pg('173, 174')}</p>${saids(
    shield ? `In play. When you parry or dodge an attack, you add ${d[1]} to the roll. It doesn’t help against guns or spells, which are too fast. {172}` : k === 'Head' ? d ? `In play. It only counts when someone aims for your head. Then it rolls ${d}, and that much damage is stopped. {172}` : 'In play. It only counts when someone aims for your eyes. {174}' : `In play. Each time you are hit, you roll ${d} for the armor, and that much damage is stopped. It doesn’t make you harder to hit. {87}`,
    more, shield && n !== 'Buckler' ? 'Set in front. You can also give up attacking and hold it against one side of the fight. Every attack from that side then has to go through the shield first. {172}' : '',
    pen ? `What it costs. −${many(pen, 'step')} on ${k === 'Head' ? 'noticing things and hiding' : 'Acrobatics, Athletics and Stealth'}${why ? `, because ${why}` : ''}. {173}` : '',
    cap ? `Dexterity. While you wear it, your Dexterity counts as ${dex} at most. You have ${die(D)}, so ${D > cap ? 'this would hold you back' : 'you lose nothing'}. {173}` : '',
    dr ? `Magic. Every spell you cast adds ${dr} more to your drain. ${w.S.magic > 2 ? 'You cast spells, so that matters for you.' : 'You don’t cast spells, so it makes no difference to you.'} {173}` : '',
    hide ? `Hiding it. ${pass}. When someone looks closely, you roll [Stealth] against their Perception, but your Stealth die counts as ${hide} at most.${S > +hide.slice(1) ? ` You have ${die(S)}, so this holds you back.` : ''} {173, 174}` : k === 'Head' && pass ? `Hiding it. ${pass}.` : '',
    `If people see it. ${k === 'Body' ? `People meet armor with fear, suspicion and hostility, because whoever wears it is a soldier or expects a fight. The heavier it is, the worse it gets.${hide && n !== 'Cuirass' ? ' As long as it passes for clothes, nobody knows.' : ''}` : `A helmet or a shield says that you expect a fight, and people are wary of that.${hide ? ' As long as it passes for an ordinary hat, nobody knows.' : ''}`} {172}`,
    shield ? '' : `Wearing more. ${ARMORALL}`)}`;
}
function goodText(x) {
  const l = MORE[x.n], all = GROUPWORDS[x.g], uses = [...new Set([...(l.join(' ') + (/^(Riding animals|Working animals|Vehicles|Flying)$/.test(x.g) ? all : '')).matchAll(/\[([^\]]+)\]|\{\+\d ([^}]+)\}/g)].map(m => m[1] || m[2]))].filter(s => s !== 'Stealth' && !mine(s));
  return `${saids(l)}${uses.length ? `<p class="soft">You don’t have ${listed(uses)} yet, so you would roll your attribute alone.</p>` : ''}${said(`${x.g}. ${all}`)}<p>${pg(x.p)}</p>`;
}
/* One line, one price and one explanation for anything that has a name in the lists. */
function thing(n) {
  if (WEAPON[n]) { const [, d, ap, reach, , c] = WEAPON[n]; return {c, line: [d && !/Gren|Grape/.test(d) ? 'Damage ' + d.replace(/ B$/, ', half of it stun').replace(/ S$/, ', all of it stun') : '', ap && 'AP ' + ap, reach && `${DISTANT.test(ARMSOF[n].k) || n === 'Tomahawk' ? 'range' : 'reach'} ${/STR/.test(reach) ? Math.floor(w.attr.STR.val / (reach.split('/')[1] || 1)) + ' m' : reach}`, !mine(WEAPONSKILL[n]) && `needs ${WEAPONSKILL[n]}, which you don’t have`].filter(Boolean).map(cap1).join('. ') || ARMSOF[n].x[2].split('. ')[0], text: () => weaponText(n)}; }
  const A = ARMOR.find(x => x[0] === n); if (A) { const pen = -parseInt(A[3]) || 0; return {c: w.each({k: 'a', n, c: A[6]}), line: `${ARMORWORDS[n][0] === 'Shield' ? `+${A[1][1]} when you parry or dodge` : A[1] ? 'Armor ' + A[1] : 'For the eyes'}${pen ? `, and −${many(pen, 'step')} on ${ARMORWORDS[n][0] === 'Head' ? 'noticing and hiding' : 'moving and hiding'}` : ''}`, text: () => armorText(n)}; }
  const G = GOODS.find(x => x.n === n); return G ? {c: w.each(G), line: esc(G.line), text: () => goodText(G)} : null;
}
/* What the money rule leaves room for. */
const mustSpend = () => Math.max(0, Math.round((w.left - w.keep) * 10) / 10);
const afterBuying = c => { const left = w.left - c, more = Math.max(0, left - w.keep); return left < 0 ? '' : `<b>After buying it</b> you have ${sc(left)}${more > 0 ? `, and ${sc(more)} of it must still be spent` : ''}.`; };
const noBuy = c => c > w.third ? `One thing may cost up to ${sc(w.third)}, a third of what you start with.` : c > w.left ? `It costs ${sc(c)}, and you have ${sc(Math.max(0, w.left))} left.` : '';
function ware1(n) {
  const x = thing(n), i = b.gear.findIndex(g => g.n === n), g = b.gear[i], q = g?.q || 0, no = noBuy(x.c), s = skillOf({n}), fit = b.ui.role && s && role().skill.includes(s);
  return entry('gear:' + n, n, x.line + (fit ? ` <small class="fitm">Fits a ${b.ui.role}</small>` : ''), `${q ? `<b class="tick">Yours${q > 1 ? ', ' + q : ''}</b><br>` : ''}${sc(x.c)}`, () => `${x.text()}${no ? `<p class="soft">${no}</p>` : `<p>${afterBuying(x.c)}</p>`}<div class="pick"><button type="button" class="${no ? '' : 'fill'} nt" data-buy="${esc(n)}"${no ? ` aria-disabled="true" data-why="${esc(no)}"` : ''}>Buy ${q ? 'another' : esc(n)}, ${sc(x.c)}</button>${q ? `<button type="button" class="nt" data-less="${i}">Give ${q > 1 ? 'one' : 'it'} back, ${sc(w.each(g))}</button>` : ''}</div>`);
}
function resources() {
  const [lo, hi] = [w.cash * .05, w.cash * .1], life = Object.entries(LIFE), far = life.filter(([n, c]) => b.life !== n && (c > w.left + w.life || !c)), tenths = R.tenths ?? 9;
  const own = [['Weapons', g => g.k === 'w'], ['Armor', g => g.k === 'a'], ['Everything else', g => !g.k]];
  return `<div class="stick">${facts(`<b>${sc(w.cash)}</b> to start`, `<b>${sc(w.spent)}</b> spent`, w.left < 0 ? `<b class="bad">${sc(-w.left)} too much</b>` : `<b>${sc(w.left)}</b> left${mustSpend() ? '' : ' as cash ✓'}`, mustSpend() ? `<b class="bad">${sc(mustSpend())}</b> more must be spent` : '').replace('<span></span>', '')}</div>
  <div class="card"><p>${tenths ? `At least <b>${sc(w.cash * tenths / 10)}</b> must be spent, so you may keep <b>${sc(w.keep)}</b>. ` : 'You may keep as much of it as you like. '}One thing may cost up to <b>${sc(w.third)}</b>. ${pg(27)}</p></div>
  <section id="e-life"><h3>Lifestyle</h3><p>Your home, food and clothes. The book suggests a twentieth to a tenth of your money, for you <b>${sc(lo)}</b> to <b>${sc(hi)}</b>. Only Classy and Luxurious have savings to draw on later. ${pg(141)}</p>
  <div class="opts c2">${life.filter(x => !far.includes(x)).map(([n, c]) => opt('', b.life === n, `${n}, ${c ? sc(c) : 'free'}`, LIFEWORDS[n], '', `data-life="${n}"`)).join('')}</div>${far.length ? `<p class="soft">Also: ${far.map(([n, c]) => c ? `${n} at ${sc(c)}, which is more than you have left` : `<button type="button" class="link" data-life="${n}">${n}</button>, which is free: ${LIFEWORDS[n].replace(/\.$/, '')}`).join('. And ')}.</p>` : ''}</section>
  <section id="e-yours"><h3>What you own</h3>${own.map(([t, is]) => { const l = b.gear.map((g, i) => [g, i]).filter(([g]) => is(g)); return l.length ? `<h4>${t}</h4><div>${l.map(([g, i]) => `<div class="row own"><span><b>${esc(g.n)}${g.q > 1 ? `, ${g.q}` : ''}</b><small>${g.own ? 'Your GM decides what it costs and does' : thing(g.n)?.line || ''}</small></span><span class="gr">${sc(g.q * w.each(g))}</span><span class="pick sm">${thing(g.n) ? `<button type="button" data-look="${esc(g.n)}" aria-label="Look at ${esc(g.n)}">Look</button>` : ''}<button type="button" data-rm="gear.${i}" aria-label="Give back ${esc(g.n)}">Give back</button></span></div>`).join('')}</div>` : ''; }).join('') || '<p class="soft">Nothing yet. Everything you can buy is in the lists below.</p>'}</section>
  ${shop()}${contacts()}`;
}
function shop() {
  const find = gfind.trim().toLowerCase(), hit = t => find.split(/\s+/).every(x => t.toLowerCase().includes(x)), most = Math.min(w.third, w.left), all = [];
  const add = (cat, g, n, c, t, s) => { if (offered(n)) all.push({cat, g, n, c, t: `${n} ${g} ${cat} ${t}`, s}); };
  for (const [k, , line, l] of ARMS) for (const n in l) add('Weapons', k, n, WEAPON[n][5], line + ' ' + l[n][2], WEAPONSKILL[n]);
  for (const k of ['Body', 'Head', 'Shield']) for (const x of ARMOR) if (ARMORWORDS[x[0]][0] === k) add('Armor', {Body: 'Body armor', Head: 'For the head', Shield: 'Shields'}[k], x[0], w.each({k: 'a', n: x[0], c: x[6]}), ARMORWORDS[x[0]][1]);
  for (const x of GOODS) add(x.cat, x.g, x.n, w.each(x), x.line + ' ' + MORE[x.n].join(' '), skillOf(x));
  const fit = x => { const l = role().skill, t = (GROUPWORDS[x.g] || '') + (MORE[x.n] || []).join(' '); return x.s ? l.includes(x.s) : l.some(s => t.includes(`[${s}]`) || new RegExp(`\\{\\+\\d ${s}\\}`).test(t)); };
  const cat = find ? '' : gcat || CATS[0], base = all.filter(x => find ? hit(x.t) : cat === 'fits' ? b.ui.role && fit(x) : x.cat === cat), armed = WAR.some(mine), useful = x => x.c <= most && (!x.s || mine(x.s) || !armed && WAR.includes(x.s)), show = (canbuy ? base.filter(useful) : base), groups = [...new Set(show.map(x => x.g))], gone = base.length - show.length, big = !find && show.length > 24 && groups.length > 2, g = groups.includes(ggroup) ? ggroup : '';
  return `<section id="e-shop"><h3>All weapons, armor and equipment</h3><div class="find"><input id="gfind" type="search" placeholder="Search by name or by use, such as climb or light" aria-label="Search by name or by use" value="${esc(gfind)}"><label class="chk"><input type="checkbox" data-canbuy${canbuy ? ' checked' : ''}><span>Only what I can afford and use</span></label></div>
  ${find ? '' : chips('gcat', [...(b.ui.role && role().skill.length ? [['fits', `Fits a ${b.ui.role}`]] : []), ...CATS.map(c => [c, c])], cat, 'Kind of thing')}${!armed && cat === 'Weapons' && canbuy ? '<p class="soft">You have no weapon skill yet, so every kind is shown. Without the skill you would roll your attribute alone.</p>' : ''}${big ? chips('ggroup', [['', 'Everything'], ...groups.map(x => [x, x])], g, 'Group') : ''}
  ${groups.filter(x => !g || x === g).map(x => `<div><div class="grp"><h4>${esc(x)}</h4></div>${show.filter(y => y.g === x).map(y => ware1(y.n)).join('')}</div>`).join('') || (gone ? '' : '<p class="soft none">Nothing matches.</p>')}
  ${gone ? `<p class="soft none">${many(gone, 'thing')} hidden, because you can’t afford ${gone === 1 ? 'it' : 'them'} or don’t have the skill. <button type="button" class="link" data-allgear>Show all</button></p>` : ''}
  <details class="card" data-d="ownthing"${opened.has('ownthing') ? ' open' : ''}><summary><span>Something that isn’t in the lists</span></summary><p>Agree with your GM on what it costs and does. A weapon with a special make, for example. ${pg('165 to 176')}</p><form id="addown" class="g2"><label class="nm">Name<input id="own-n" autocomplete="off" maxlength="80"></label><label class="nm">Price in sc<input id="own-c" inputmode="decimal" autocomplete="off"></label><div class="pick"><button>Add it</button></div></form></details></section>`;
}
const PRICES = {i: [10, 20, 50, 100], l: [10, 20, 50, 100], a: [1, 2, 5, 10]};
function contacts() {
  const sum = c => `${CONTACT[0][c.i]} × ${CONTACT[1][c.l]} × ${CONTACT[2][c.a]}`, free = w.credit;
  return `<section id="e-contacts"><h3>Contacts</h3><p>A contact has three ratings from 1 to 4: <b>Influence</b>, <b>Loyalty</b> and <b>Ability</b>. Their prices are <b>multiplied</b>, so a contact who is good at everything is very expensive. Your GM plays the contact, so agree on who it is together. ${pg('194 and 195')}</p>
  <p>${free ? `<b>${sc(free)}</b> worth of contacts is free.` : 'You are Antisocial, so no contact is free, and each costs double.'}</p>
  ${b.contacts.map((c, i) => `<div class="card contact" id="e-contact-${i}">${field(`contacts.${i}.n`, 'Name or trade', {ph: 'A trade is enough, such as a clerk or a smith'})}${Object.entries(CONTACTWORDS).map(([k, [t, say, l]]) => `<div><h4>${t}</h4><p>${say}</p><div class="pick" role="group" aria-label="${t}">${l.map((x, j) => `<button type="button" data-rate="${i}.${k}.${j + 1}" aria-pressed="${c[k] === j + 1}">${j + 1}, ${x} <small>(${k === 'a' ? '× ' + PRICES[k][j] : PRICES[k][j] + ' sc'})</small></button>`).join('')}</div></div>`).join('')}<div class="lead"><p>${sum(c)}${b.flaws.some(f => f.n === 'Antisocial') ? ' × 2' : ''} = <b>${sc(w.cPrice(c))}</b></p><button type="button" data-rm="contacts.${i}">Remove this contact</button></div></div>`).join('')}
  ${b.contacts.length ? facts(`All contacts <b>${sc(w.cSum)}</b>`, `<b>${sc(Math.min(free, w.cSum))}</b> of it is free`, `You pay <b>${sc(w.cPay)}</b>`) : ''}
  <div class="card line"><span>${b.contacts.length ? 'Ratings can rise and fall during the game.' : b.ui.leave ? 'Your free contact is left to your GM.' : 'You haven’t chosen a contact.'}</span><button type="button" data-add="contacts">Add a contact</button>${b.contacts.length || !free ? '' : `<button type="button" data-leave aria-pressed="${!!b.ui.leave}">Leave it to my GM</button>`}</div></section>`;
}
