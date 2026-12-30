/* The rulebook in a tab of its own, at the page after the # in the address. The file is the one
   the GM chose in the creator, read from this browser's own storage. */
(async () => {
  const $ = id => document.getElementById(id), sheet = document.querySelector('.sheet'), canvas = sheet.querySelector('canvas');
  let page = 1, last = 0, zoom = 1;
  const asked = () => Math.floor(+location.hash.slice(1)) || 1;
  function show(top) {
    page = Math.max(1, Math.min(last, page)); history.replaceState(null, '', '#' + page);
    document.title = `Rulebook, p. ${page}`; $('at').value = page; for (const x of [canvas, sheet]) x.setAttribute('aria-label', `Rulebook page ${page}`);
    $('less').textContent = `‹ p. ${page - 1}`; $('more').textContent = `p. ${page + 1} ›`;
    $('less').disabled = page < 2; $('more').disabled = page >= last; $('out').disabled = zoom <= .5; $('in').disabled = zoom >= 3;
    if (top) sheet.scrollTo(0, 0);
    return book.draw(canvas, page, Math.floor(Math.min(sheet.clientWidth, 1000) * zoom)).then(() => { $('say').hidden = true; }, fail);
  }
  function fail(e) { console.error(e); $('say').hidden = false; $('say').textContent = 'This page could not be opened. Choose the PDF again on the first page of the NPC Creator.'; }
  const turn = n => { if (page + n < 1 || page + n > last) return; page += n; show(true); };
  await book.start();
  if (!book.there) { $('turn').hidden = true; $('say').textContent = 'No rulebook is kept in this browser yet. Choose your PDF on the first page of the NPC Creator, then open this again.'; return; }
  try { last = await book.pages(); } catch (e) { return fail(e); }
  $('less').onclick = () => turn(-1); $('more').onclick = () => turn(1);
  $('out').onclick = () => { zoom -= .25; show(); }; $('in').onclick = () => { zoom += .25; show(); };
  $('at').onchange = () => { page = Math.floor(+$('at').value) || page; show(true); };
  addEventListener('keydown', e => { if (e.target === $('at') || e.altKey || e.ctrlKey || e.metaKey || zoom > 1) return; if (e.key === 'ArrowLeft') turn(-1); if (e.key === 'ArrowRight') turn(1); });
  addEventListener('hashchange', () => { page = asked(); show(true); });
  let wait = 0; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(show, 200); });
  page = asked(); show();
})();
