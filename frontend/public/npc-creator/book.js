/* The GM's own rulebook. The file is picked once and kept in this browser's own storage. It is
   never sent anywhere: it is opened, drawn and forgotten here. */
const book = (() => {
  const FIRST = 1; // The cover is a page of the file, but not of the printed numbering.
  let there = false, doc = null, task = null;
  const db = () => new Promise((ok, no) => { const r = indexedDB.open('npc-creator-book', 1); r.onupgradeneeded = () => r.result.createObjectStore('book'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const run = async (mode, fn) => {
    const d = await db();
    try { return await new Promise((ok, no) => { const t = d.transaction('book', mode), r = fn(t.objectStore('book')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); }
  };
  let lib = null;
  async function read(blob) {
    lib = await import('./lib/pdf.min.mjs').catch(() => { throw Error('load'); });
    lib.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.mjs', document.baseURI).href;
    return lib.getDocument({data: new Uint8Array(await blob.arrayBuffer()), wasmUrl: new URL('lib/', document.baseURI).href, useWasm: false, isEvalSupported: false}).promise;
  }
  const open = () => doc ||= run('readonly', s => s.get('pdf')).then(read).catch(e => { doc = null; throw e; });
  const close = () => { doc?.then(d => d.loadingTask.destroy()).catch(() => {}); doc = null; };
  /* Lays the page's own words over its picture: unseen, but there to be read out, searched and selected.
     A scanned page has none, and then the picture keeps its name instead. */
  async function write(canvas, page, scale) {
    const box = document.createElement('div'), viewport = page.getViewport({scale}); box.className = 'words'; box.style.setProperty('--total-scale-factor', scale);
    canvas.parentElement.querySelector('.words')?.remove(); canvas.parentElement.append(box);
    try { await new lib.TextLayer({textContentSource: page.streamTextContent(), container: box, viewport}).render(); } catch (e) { console.warn(e); }
    const words = box.textContent.trim() !== ''; canvas.toggleAttribute('aria-hidden', false); if (words) canvas.setAttribute('aria-hidden', 'true');
  }
  return {
    get there() { return there; },
    start: () => run('readonly', s => s.count('pdf')).then(n => { there = n > 0; }).catch(() => {}),
    /* Resolves to the number of pages, once the file has been read and kept. */
    async keep(f) {
      const d = await read(f), n = d.numPages; d.loadingTask.destroy();
      await run('readwrite', s => s.put(f, 'pdf')); navigator.storage?.persist?.().catch(() => {});
      close(); there = true; return n;
    },
    async forget() { await run('readwrite', s => s.delete('pdf')); close(); there = false; },
    pages: async () => (await open()).numPages - FIRST,
    /* Draws a printed page number, as wide as asked. A newer page asked for meanwhile wins. */
    async draw(canvas, n, wide) {
      task?.cancel(); const page = await (await open()).getPage(n + FIRST); if (!canvas.isConnected) return;
      const one = page.getViewport({scale: 1}), sharp = Math.min(devicePixelRatio || 1, 2), v = page.getViewport({scale: wide / one.width * sharp});
      const c = document.createElement('canvas'); c.width = v.width; c.height = v.height;
      const mine = task = page.render({canvasContext: c.getContext('2d'), canvas: c, viewport: v});
      try { await mine.promise; } catch (e) { if (e.name === 'RenderingCancelledException') return; throw e; }
      canvas.width = c.width; canvas.height = c.height; canvas.style.width = wide + 'px'; canvas.getContext('2d').drawImage(c, 0, 0);
      await write(canvas, page, wide / one.width);
    }
  };
})();
