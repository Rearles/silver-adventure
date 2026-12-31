/* Every Age of Aether term gets dots under it. Pointing at it shows its reminder in a tooltip beside it. Pressing it
   opens the same reminder, with an example and this character's own dice, in a panel under the paragraph. */
let panel = null, tipFor = null, tipWait = 0;
const SKIP = 'h2,.tm,.nt,.pg,textarea,select,option,output,svg,.die,.q,#toast';
/* Typed words are never marked: whatever shows them wears the class nt (no terms). */
function markTerms(root, but) {
  const texts = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (walk.nextNode()) if (walk.currentNode.data.trim() && !walk.currentNode.parentElement.closest(SKIP)) texts.push(walk.currentNode);
  const seen = new Set([...root.querySelectorAll('.tm[data-t]')].map(x => x.dataset.t));
  for (const t of texts) {
    const hits = []; for (const [k, re] of TERMS) { if (k === but) continue; re.lastIndex = 0; for (let m; (m = re.exec(t.data));) hits.push([m.index, m.index + m[0].length, k]); }
    if (!hits.length) continue; hits.sort((a, z) => a[0] - z[0] || z[1] - a[1]);
    const inside = t.parentElement.closest('button,label,summary,a'), f = document.createDocumentFragment(); let e = 0;
    for (const [i, j, k] of hits) {
      if (i < e) continue; f.append(t.data.slice(e, i));
      // A button can't hold a button. There the word only shows its tooltip, and pressing does what the button says.
      const s = document.createElement(inside ? 'span' : 'button'); s.className = 'tm'; s.dataset.t = k; s.textContent = t.data.slice(i, j);
      if (!inside) { s.type = 'button'; s.setAttribute('aria-expanded', 'false'); if (seen.has(k)) s.tabIndex = -1; seen.add(k); } // once on each page is enough for the Tab key
      f.append(s); e = j;
    }
    f.append(t.data.slice(e)); t.replaceWith(f);
  }
  // Names from the lists that are also everyday words, marked by the page itself.
  for (const x of root.querySelectorAll('[data-name]')) { if (x.firstElementChild || !byName(x.dataset.name)) continue; const s = document.createElement(x.closest('button,label') ? 'span' : 'button'); s.className = 'tm'; s.dataset.t = x.dataset.name; s.textContent = x.textContent; if (s.tagName === 'BUTTON') { s.type = 'button'; s.setAttribute('aria-expanded', 'false'); } x.replaceChildren(s); }
}
/* Writes a name from the book's lists so that it gets its reminder. */
const nm = n => `<span class="nt" data-name="${esc(n)}">${esc(n)}</span>`;

const narrow = () => innerWidth < 700 || !matchMedia('(hover: hover)').matches;
function hideTip() { clearTimeout(tipWait); $('tip').hidden = true; tipFor?.removeAttribute('aria-describedby'); tipFor = null; }
function showTip(t) {
  const x = byName(t.dataset.t), el = $('tip'); if (!x || !t.isConnected) return; hideTip(); tipFor = t; t.setAttribute('aria-describedby', 'tip');
  el.innerHTML = `<b>${esc(x[0])}</b><br>${esc(x[2])}<br><span class="soft">${t.tagName === 'BUTTON' ? 'Press for more. ' : ''}Rulebook p. ${esc(x[4])}</span>`; el.hidden = false;
  const r = t.getClientRects()[0], w = el.offsetWidth, h = el.offsetHeight, up = r.top - h - 10 > 0;
  el.style.left = Math.max(8, Math.min(r.left - 16, document.documentElement.clientWidth - w - 8)) + 'px'; el.style.top = (up ? r.top - h - 8 : r.bottom + 8) + 'px';
}
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse' || narrow()) return; const t = e.target.closest?.('.tm');
  if (e.target.closest?.('#tip')) return clearTimeout(tipWait);
  clearTimeout(tipWait); if (t && t !== tipFor) tipWait = setTimeout(() => { if (panel?.el?.dataset.t !== t.dataset.t) showTip(t); }, 300); else if (!t && tipFor) tipWait = setTimeout(hideTip, 200);
});
document.addEventListener('focusin', e => { const t = e.target.closest?.('button.tm'); if (t && t.matches(':focus-visible') && !narrow() && t.getAttribute('aria-expanded') !== 'true') showTip(t); else if (tipFor && !t) hideTip(); });
addEventListener('scroll', () => { if (tipFor) hideTip(); }, {passive: true});

function closePanel(back = true) { if (!panel) return; const {el, from} = panel; panel = null; el.remove(); if (from?.isConnected) { from.setAttribute('aria-expanded', 'false'); if (back) from.focus({preventScroll: true}); } }
function fillPanel(k) {
  const x = byName(k), {el, trail} = panel, mine = b && w && FORYOU[x[0]]?.(b, w); el.dataset.t = k;
  const part = x[3] && PARTS.some(p => p[0] === x[3]) ? x[3] : '';
  el.innerHTML = `<div class="lead"><h3 tabindex="-1">${esc(x[0])}</h3><span class="ends">${trail.length ? `<button type="button" data-termback>Back to ${esc(trail.at(-1))}</button>` : ''}<button type="button" data-termclose aria-label="Close the reminder">Close</button></span></div><p>${esc(x[2])}</p>${EXAMPLES[x[0]] ? `<p><b class="nt">For example.</b> ${esc(EXAMPLES[x[0]])}</p>` : ''}${mine ? `<p><b class="nt">${document.documentElement.dataset.mine || 'For you:'}</b> ${esc(mine)}</p>` : ''}<p class="soft">${part ? `Explained under ${nameOf(part)}. ` : x[3] ? 'Explained under How checks work. ' : ''}${pg(x[4])}</p>`;
  markTerms(el, k);
}
function openPanel(t, quiet) {
  hideTip(); const k = t.dataset.t;
  if (t.closest('.pan')) { panel.trail.push(panel.el.dataset.t); fillPanel(k); panel.el.querySelector('h3').focus({preventScroll: true}); return; }
  if (panel?.from === t) return closePanel();
  closePanel(false);
  let home = t.closest('table,.facts,.gt,.lead3>p,.opt,.row,.srow') || t.closest('p,li,h3,h4,dl') || t.parentElement; if (home.tagName === 'TABLE' && home.parentElement.matches('.scroll')) home = home.parentElement;
  const el = document.createElement('div'); el.className = 'pan'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Reminder'); home.after(el);
  panel = {el, from: t, trail: []}; t.setAttribute('aria-expanded', 'true'); fillPanel(k); if (quiet) return; el.querySelector('h3').focus({preventScroll: true});
  const r = el.getBoundingClientRect(); if (r.bottom > innerHeight) scrollBy({top: Math.min(r.bottom - innerHeight + 16, r.top - 160)});
}
/* Escape closes the tooltip, then the panel. Says whether it did anything. */
function escapeTerm() { if (tipFor) { hideTip(); return true; } if (panel) { closePanel(); return true; } return false; }
function clickTerm(e) {
  const t = e.target.closest('button'); if (!t) return false;
  if (t.matches('.tm')) { openPanel(t); return true; }
  if ('termclose' in t.dataset) { closePanel(); return true; }
  if ('termback' in t.dataset) { fillPanel(panel.trail.pop()); panel.el.querySelector('h3').focus({preventScroll: true}); return true; }
  return false;
}
