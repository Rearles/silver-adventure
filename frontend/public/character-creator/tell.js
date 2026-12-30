// Saying things, asking things, and keeping the keyboard where it was. The players' pages and the GM's use the same.
let toastWait = 0;
const say = t => { $('told').textContent = ''; setTimeout(() => { $('told').textContent = t; }, 50); };
function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastWait); toastWait = setTimeout(() => { $('toast').classList.remove('on'); $('toast').textContent = ''; }, 7000); }
const state = t => { if ($('state').textContent !== t) $('state').textContent = t; };

/* A question that has to be answered first. Answers the pressed button's value, or '' for Escape. */
function ask(title, html, buttons) {
  const d = $('dlg'), was = keyOf(document.activeElement);
  d.innerHTML = `<form method="dialog"><h2 id="dlg-t" tabindex="-1">${title}</h2>${html}<div class="pick ends">${buttons.map(([v, t, cls]) => `<button value="${v}"${cls ? ` class="${cls}"` : ''}>${t}</button>`).join('')}</div></form>`;
  d.returnValue = ''; d.showModal(); d.querySelector('textarea,h2').focus();
  return new Promise(ok => { d.onclose = () => { const v = d.returnValue, typed = d.querySelector('textarea')?.value || ''; setTimeout(() => refocus(was)); ok(v && {v, typed}); }; });
}

/* Finds the same button or box again after a redraw, so that the keyboard stays where it was. */
function keyOf(el) {
  if (!el || el === document.body || el.id === 'main') return null; if (el.id) return ['#' + CSS.escape(el.id)];
  const d = [...el.attributes].filter(a => a.name.startsWith('data-') && !['data-why', 'data-t'].includes(a.name)), home = el.closest('[id^="e-"],[id^="c-"]'), out = [];
  if (d.length) { const s = el.tagName.toLowerCase() + d.map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join(''); out.push(s); }
  if (el.matches('.tm')) { const all = [...document.querySelectorAll('#main .tm')].filter(x => x.dataset.t === el.dataset.t); out.push([el.dataset.t, all.indexOf(el)]); }
  if (home) out.push(`#${CSS.escape(home.id)} [data-open]`, `#${CSS.escape(home.id)} button`); return out;
}
function refocus(keys) { for (const k of keys || []) { const el = Array.isArray(k) ? [...document.querySelectorAll('#main .tm')].filter(x => x.dataset.t === k[0])[k[1]] : document.querySelector(k); if (el) { el.focus({preventScroll: true}); return el; } } $('main').querySelector('h2')?.focus({preventScroll: true}); }
