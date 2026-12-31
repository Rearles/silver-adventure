// The filled-in Character Sheet as a PDF whose boxes can still be typed in.
const savePdf = (() => {
  let kit = null;
  const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = SHARED + u; s.onload = ok; s.onerror = () => no(Error('load')); document.head.append(s); });
  const file = u => fetch(SHARED + u).then(r => { if (!r.ok) throw Error('load'); return r.arrayBuffer(); });
  const ready = () => kit ||= Promise.all([script('pdf-lib.min.js'), script('fontkit.umd.min.js'), file('fell.ttf'), file('fell-italic.ttf')]).then(r => ({roman: r[2], italic: r[3]})).catch(e => { kit = null; throw e; });
  // Pictures go into the PDF as PNG. The tailpiece is the foot of the crest frame.
  async function png(name, [x, y, w, h] = [], flip, fade) {
    const im = new Image(); im.src = name === 'crest-frame' ? ROOT + 'art/crest-frame.webp' : `${ROOT}silhouettes/${name}.webp`; await im.decode().catch(() => { throw Error('load'); });
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w || im.naturalWidth; c.height = h || im.naturalHeight;
    if (flip) { g.translate(c.width, 0); g.scale(-1, 1); } g.drawImage(im, -(x || 0), -(y || 0));
    if (fade) { const f = g.createLinearGradient(0, 0, 0, fade); f.addColorStop(0, 'transparent'); f.addColorStop(1, '#000'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; g.fillRect(0, 0, c.width, c.height); }
    return new Uint8Array(await (await new Promise(ok => c.toBlob(ok, 'image/png'))).arrayBuffer());
  }
  const known = x => Object.values(FACES).flat().some(n => 'bache-' + n === x);
  /* What the sheet prints. The words for the GM only, and what this page remembers for itself, are left out. */
  const forSheet = b => { const {ui, secret, ...x} = JSON.parse(JSON.stringify(b)); x.notes = [x.looks && 'Appearance. ' + x.looks, x.person && 'Personality. ' + x.person, x.story, x.notes].filter(Boolean).join('\n\n'); return x; };
  return async (b, w) => {
    const fonts = await ready(), x = forSheet(b), [frame, tail, face] = await Promise.all([png('crest-frame'), png('crest-frame', [160, 650, 190, 158], false, 60), known(x.silhouette) ? png(x.silhouette, [], x.silhouetteFlipped) : null]);
    const bytes = await makeSheet(x, w, x.family, fonts, {frame, tail, face}), name = (x.name || SHEET.word).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').trim() || SHEET.word;
    const a = Object.assign(document.createElement('a'), {download: name + '.pdf', href: URL.createObjectURL(new Blob([bytes], {type: 'application/pdf'}))});
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
})();
