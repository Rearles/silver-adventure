/* What "Choose for me" looks like: a button in each part it can help with, and under it the suggestion with a reason for every change.
   Nothing about the character changes before "Use this" is pressed, and that is one step for Undo. */
let chooseFor, choosePress;
/* The suggestions come from the players' page, which says "you" to the player. Here that is the NPC, except where
   the GM is the one who chooses or writes. */
const about = s => s.split(/(as you chose|[Yy]ou name (?:the subjects|it|them) yourself|you named|so choose the rest yourself)/).map((x, i) => i % 2 ? x : x.replace(/\bYour\b/g, 'Their').replace(/\byour\b/g, 'their').replace(/\b(costs|gives|suits) you\b/g, '$1 them').replace(/\bYou\b/g, 'They').replace(/\byou\b/g, 'they')).join('');
(() => {
  let open = '', all = false, magic = 0, char = '';
  const name = () => b.ui.role, TURN = {slots: 'Magic slot', race: 'Human bonus', qual: 'Extra Flaw points', attr: 'Attribute', magic: 'School or spell', skill: 'Skill', res: 'What they own'};
  const chip = (v, t, on) => `<button type="button" data-choose="${v}" aria-pressed="${!!on}">${esc(t)}</button>`;
  /* Starting over is the only way when nothing is left to hand out. Filling in is the first choice when something is chosen already. */
  const over = o => !o.some || !o.left || all;
  const made = (k, o) => chooser.propose(k, b, R, {role: name(), all: o.some && over(o), magic: k === 'slots' ? magic : 0});
  function suggestion(k, o) {
    const roles = `<p id="ch-role"><b>What are they good at?</b> The book’s own roles, p. 27. The suggestion follows from it, and you can change it here.</p><div class="pick sm" role="group" aria-labelledby="ch-role">${Object.keys(ROLES).map(r => chip('role.' + r, r, r === name())).join('')}</div>`;
    if (!name()) return `${roles}<p>Choose one to see a suggestion. If none of them fits, Jack-of-all-trades gives them a bit of everything.</p><div class="pick"><button type="button" data-choose="close">Keep it as it is</button></div>`;
    const m = k === 'slots' ? magic || Math.max(chooser.LEAN[name()].magic || 0, w.S.magic) : 0, p = made(k, o);
    const slots = k !== 'slots' ? '' : `<p id="ch-magic"><b>Magic.</b> How much of it is up to you. Each one is explained below, under Magic.</p><div class="pick sm" role="group" aria-labelledby="ch-magic">${[...new Set([2, 3, 4, w.S.magic])].sort().map(n => chip('magic.' + n, `${n}: ${MAGIC[n]}`, n === m)).join('')}</div>`;
    const how = o.some && o.left ? `<div class="pick sm" role="group" aria-label="How much of this part">${chip('rest', 'Fill in what is left', !all)}${chip('all', 'Start this part over', all)}</div>` : o.some ? '<p>Everything here is already spent. This would start the part over.</p>' : '';
    const keep = '<button type="button" data-choose="close">Keep it as it is</button>';
    if (p.no || !p.changes.length) return `${roles}${slots}${o.left ? how : ''}<p>${p.no && about(p.no) || 'There is nothing to change: this part already is what would be suggested.'}</p><div class="pick">${keep}</div>`;
    const names = k === 'skill' && p.to.know.some(x => !x.n.trim()) || k === 'skill' && p.to.langs.some(x => !x.n.trim());
    return `${roles}${slots}${how}<div class="scroll"><table class="tbl stack"><caption class="away">What would change</caption><thead><tr><th scope="col">${TURN[k]}</th><th scope="col">Now</th><th scope="col">After</th><th scope="col">Why</th></tr></thead><tbody>${p.changes.map(([what, x, y, why]) => `<tr><th scope="row">${esc(about(what))}</th><td>${esc(x)}</td><td><b>${esc(y)}</b></td><td>${esc(about(why))}</td></tr>`).join('')}</tbody></table></div>
    <p class="soft">${p.notes.map(about).map(esc).join(' ')}</p>${names ? '<p>The names of their subjects and languages stay empty. They belong to their story, so you write them.</p>' : ''}
    ${p.fix.length ? `<h4>What wouldn’t follow the book then</h4><ul>${p.fix.map(x => `<li><span class="nt">${nameOf(x.step)}:</span> ${esc(SAY(x.text))}</li>`).join('')}</ul>` : ''}
    <div class="pick"><button type="button" class="fill" data-choose="use">Use this</button>${keep}</div>`;
  }
  chooseFor = k => {
    if (char !== rec?.id) { char = rec?.id; open = ''; all = false; magic = 0; }
    const o = chooser.about(k, b, R); if (!o) return '';
    const on = open === k; return `<section class="choose"><button type="button" class="self" data-choose="open" aria-expanded="${on}">Choose for me</button>${on ? `<div class="card heavy"><h3>A suggestion for ${nameOf(k)}</h3>${suggestion(k, o)}</div>` : ''}</section>`;
  };
  const back = () => document.querySelector('[data-choose="open"]')?.focus({preventScroll: true});
  const read = () => { const o = chooser.about(part, b, R), p = o && name() && made(part, o); say(!name() ? 'Choose what they are good at first.' : p.no && about(p.no) || `The suggestion has ${many(p.changes.length, 'change')}.`); };
  choosePress = t => {
    const v = t.dataset.choose; if (!v || locked()) return;
    if (v === 'open') { open = open === part ? '' : part; all = false; magic = 0; paint(); if (open) read(); return; }
    if (v === 'close') { open = ''; paint(); back(); return; }
    if (v.startsWith('role.')) { b.ui.role = v.slice(5); magic = 0; keep(); paint(); return read(); }
    if (v.startsWith('magic.')) { magic = +v.slice(6); paint(); return read(); }
    if (v === 'rest' || v === 'all') { all = v === 'all'; paint(); return read(); }
    if (v === 'use') { const o = chooser.about(part, b, R), p = made(part, o); open = ''; all = false; edit(chooser.use(part, p.to), {after: () => { back(); toast('The suggestion is used. Undo brings back what was there.'); }}); }
  };
})();
