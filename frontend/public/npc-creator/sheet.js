// Draws a finished character as a fillable PDF in the player site's look: parchment, IM Fell type, black cut paper.
// The layout is this page's own, not a copy of the publisher's sheet. Art and its sources: CREDITS.md in the repository.
// Each page that uses it says what the sheet is called and what it is marked as, in SHEET.
async function makeSheet(b, w, home, fonts, art = {}) {
  const {PDFDocument, StandardFonts, rgb, PDFHexString, PDFName, PDFOperator, TextAlignment} = PDFLib;
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const fell = await pdf.embedFont(fonts.roman, {subset: true}), ital = await pdf.embedFont(fonts.italic, {subset: true});
  /* The fields need a whole font in plain Latin encoding, or PDF readers can't redraw what is typed into them. pdf-lib only
     writes whole fonts another way, so this font is written out by hand and borrows its letter codes from a built-in one. */
  const base = await pdf.embedFont(StandardFonts.TimesRoman), fk = fontkit.create(new Uint8Array(fonts.roman)), k = 1000 / fk.unitsPerEm;
  const cp = [...new TextDecoder('windows-1252').decode(Uint8Array.from({length: 224}, (_, i) => i + 32))].map(c => c.codePointAt(0)), adv = cp.map(c => fk.hasGlyphForCodePoint(c) ? Math.round(fk.glyphForCodePoint(c).advanceWidth * k) : 0), wd8 = new Map(cp.map((c, i) => [c, adv[i]]));
  const box = fk.bbox, desc = pdf.context.register(pdf.context.obj({Type: 'FontDescriptor', FontName: 'IMFellDoublePica', Flags: 32, FontBBox: [box.minX, box.minY, box.maxX, box.maxY].map(n => Math.round(n * k)), ItalicAngle: 0, Ascent: Math.round(fk.ascent * k), Descent: Math.round(fk.descent * k), CapHeight: Math.round((fk.capHeight || fk.ascent * .7) * k), StemV: 80,
    FontFile2: pdf.context.register(pdf.context.flateStream(new Uint8Array(fonts.roman), {Length1: fonts.roman.byteLength}))}));
  const typed = Object.create(base, {name: {value: 'Fell'}, ref: {value: pdf.context.register(pdf.context.obj({Type: 'Font', Subtype: 'TrueType', BaseFont: 'IMFellDoublePica', Encoding: 'WinAnsiEncoding', FirstChar: 32, LastChar: 255, Widths: adv, FontDescriptor: desc}))},
    widthOfTextAtSize: {value: (t, z) => [...t].reduce((n, c) => n + (wd8.get(c.codePointAt(0)) || 0), 0) * z / 1000}, heightAtSize: {value: (z, o) => fell.heightAtSize(z, o)}, sizeAtHeight: {value: h => fell.sizeAtHeight(h)}});
  let wide = null; // only for letters outside plain Latin
  const c = h => rgb(...[0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255));
  const PAPER = c('e2d0a5'), PANEL = c('fffaf0'), DEEP = c('d3be8c'), INK = c('1d1915'), LINE = c('63573a'), HAIR = c('7d6d44'), SOFT = c('4c4333');
  const W = 612, H = 792, M = 40, GAP = 20, CW = (W - 2 * M - GAP) / 2;
  const pic = async u => u ? pdf.embedPng(u) : null, frame = await pic(art.frame), face = await pic(art.face), tail = await pic(art.tail);
  const fitIn = (p, im, x, y, w0, h0) => { const z = Math.min(w0 / im.width, h0 / im.height), a = im.width * z, d = im.height * z; p.drawImage(im, {x: x + (w0 - a) / 2, y: y + (h0 - d) / 2, width: a, height: d}); };
  const form = pdf.getForm();
  let page;
  const pages = [];
  /* The outline screen readers follow: what is a heading, a table or a field, and in which order. `at` is the part being
     written; whatever is drawn while it is empty counts as decoration and is skipped. */
  const obj = o => pdf.context.obj(o), root = obj({Type: 'StructTreeRoot'}), marks = new Map(), owners = [];
  const part = (S, up, more = {}) => { const K = obj([]), ref = pdf.context.register(obj({Type: 'StructElem', S, P: up.ref, K, ...more})); up.K.push(ref); return {ref, K}; };
  const top = {ref: pdf.context.register(root), K: obj([])}, doc = part('Document', top);
  let at = null;
  const inside = async (S, up, fn, more) => { const was = at; at = part(S, up, more); await fn(at); at = was; };
  const mark = (draw, to = null) => {
    const own = marks.get(page), id = own.length;
    page.pushOperators(to ? PDFOperator.of('BDC', ['/Span', `<</MCID ${id}>>`]) : PDFOperator.of('BMC', ['/Artifact']));
    draw(); page.pushOperators(PDFOperator.of('EMC'));
    if (to) { own.push(to.ref); to.K.push(obj({Type: 'MCR', Pg: page.ref, MCID: id})); }
  };
  const rect = o => mark(() => page.drawRectangle(o));
  const newPage = () => {
    page = pdf.addPage([W, H]); pages.push(page); marks.set(page, []); page.node.set(PDFName.of('Tabs'), PDFName.of('S'));
    rect({x: 0, y: 0, width: W, height: H, color: PAPER});
    rect({x: 20, y: 20, width: W - 40, height: H - 40, borderWidth: 1.8, borderColor: INK});
    rect({x: 24, y: 24, width: W - 48, height: H - 48, borderWidth: .5, borderColor: INK});
    if (tail) mark(() => fitIn(page, tail, W / 2 - 40, 27, 80, 36));
  };
  // A printer's swelled rule: thin at the ends, thick in the middle
  const swell = (x, y, wd, t = 2.4) => mark(() => page.drawSvgPath(`M0 0Q${wd / 2} ${-t} ${wd} 0Q${wd / 2} ${t} 0 0Z`, {x, y, color: INK}));
  const text = (s, x, y, size, font = fell, color = INK) => mark(() => page.drawText(s, {x, y, size, font, color}), at);
  const line = (x1, y1, x2, y2, t = .6, color = LINE) => mark(() => page.drawLine({start: {x: x1, y: y1}, end: {x: x2, y: y2}, thickness: t, color}));
  const fits = s => { try { base.encodeText(s.replace(/\n/g, ' ')); return [...s].every(c => c === '\n' || wd8.get(c.codePointAt(0))); } catch { return false; } };
  // The label is what a screen reader says, so each is different: "Weapons 2 Damage"
  async function field(label, val, x, y, wd, ht, o = {}) {
    val = String(val ?? '');
    let font = typed;
    if (val && !fits(val)) font = wide ||= await pdf.embedFont(fonts.roman, {subset: false});
    const f = form.createTextField(label);
    f.acroField.dict.set(PDFName.of('TU'), PDFHexString.fromText(label));
    let size = o.size || 10;
    if (o.lines) f.enableMultiline();
    else {
      const room = wd - 6;
      while (size > 6 && font.widthOfTextAtSize(val, size) > room) size -= .5;
      if (o.center || o.right) f.setAlignment(o.right ? TextAlignment.Right : TextAlignment.Center);
    }
    f.addToPage(page, {x, y, width: wd, height: ht, borderWidth: 0, textColor: INK, backgroundColor: o.paper ? PAPER : PANEL, font});
    f.setFontSize(size);
    f.setText(val);
    f.updateAppearances(font);
    const own = part('Form', at || doc), it = f.acroField.Kids().get(0); own.K.push(obj({Type: 'OBJR', Pg: page.ref, Obj: it})); owners.push([it, own.ref]);
  }

  newPage();
  // The crest frame holds the silhouette, or stands empty as it does on the player site
  const FX = 36, FY = 556, FW = 128, FH = 199, tx = FX + FW + 16, tw = W - M - tx;
  if (frame) mark(() => page.drawImage(frame, {x: FX, y: FY, width: FW, height: FH}));
  if (face) mark(() => fitIn(page, face, FX + FW * .345, FY + FH * .335, FW * .275, FH * .35), part('Figure', doc, {Alt: PDFHexString.fromText('Silhouette portrait')}));
  await field('Name', b.name, tx, H - 88, tw, 38, {paper: true, size: 30});
  swell(tx, H - 91, tw);
  await field('House and nation', home, tx, H - 113, tw * .62, 18, {paper: true, size: 13}); await field('Title', b.title, tx + tw * .62, H - 113, tw * .38, 18, {paper: true, size: 13, right: true});
  let y = H - 142;
  const facts = [[['Race', b.race, 1.1], ['Age', b.age, .8], ['Gender', b.gender, 1]], [['Height', b.height, 1.1], ['Weight', b.weight, .8], ['Lifestyle', b.life, 1]], [['Eyes', b.eyes, 1.1], ['Hair', b.hair, .8], ['Religion', b.religion, 1]]];
  for (const row of facts) {
    const tot = row.reduce((n, r) => n + r[2], 0); let x = tx;
    for (const [l, v, k] of row) {
      const wd = tw * k / tot, lw = ital.widthOfTextAtSize(l, 11.5) + 4, end = x + wd - (l === row[2][0] ? 0 : 10);
      await inside('P', doc, async () => { text(l, x, y + 4, 11.5, ital, SOFT); await field(l, v, x + lw, y + 1, end - x - lw, 16, {paper: true, size: 11.5}); }); line(x + lw, y, end, y, .5, LINE);
      x += wd;
    }
    y -= 23;
  }
  // Working numbers, beside the frame
  y -= 26;
  const boxes = [['Health', w.health, 1], ['Stun', '', .8], ['Wound', '', .8], ['Movement', w.move + ' m', 1.15], ['Initiative', w.init, 1.7], ['Focus', '', .8], ['Advance', '', .95]];
  const bt = boxes.reduce((n, r) => n + r[2], 0); let bx = tx;
  for (const [l, v, k] of boxes) {
    const wd = tw * k / bt;
    rect({x: bx, y, width: wd, height: 40, borderWidth: .7, borderColor: LINE, color: PANEL});
    await inside('P', doc, async () => {
      text(l, bx + (wd - ital.widthOfTextAtSize(l, 10.5)) / 2, y + 28, 10.5, ital, SOFT);
      await field(l, v, bx + 2, y + 3, wd - 4, 22, {size: 14, center: true});
    });
    bx += wd;
  }
  // Attributes on black, like the cut paper. The dice stay dark on light, because PDF readers tint fields pale blue.
  y = FY - 62;
  const aw = (W - 2 * M) / 8;
  rect({x: M, y, width: W - 2 * M, height: 54, color: INK});
  rect({x: M + 2.5, y: y + 2.5, width: W - 2 * M - 5, height: 49, borderWidth: .5, borderColor: HAIR});
  for (let i = 0; i < 8; i++) {
    const a = ATTR[i], x = M + i * aw, l = ATTRNAME[a];
    rect({x: x + 5, y: y + 6, width: aw - 10, height: 28, color: PANEL});
    await inside('P', doc, async () => {
      text(l, x + (aw - fell.widthOfTextAtSize(l, 11)) / 2, y + 38, 11, fell, DEEP);
      await field(l, die(w.attr[a].val), x + 5, y + 6, aw - 10, 28, {size: 20, center: true});
    });
  }
  y -= 23;
  await inside('P', doc, async () => { text('Special', M, y + 4, 11.5, ital, SOFT); await field('Special', w.special, M + 40, y + 1, W - 2 * M - 40, 16, {paper: true, size: 11.5}); }); line(M + 40, y, W - M, y, .5);

  // Everything else flows down two columns and on to more pages
  let col = 0, topY = y - 8, cy = topY; const low = 66;
  const next = () => { if (col === 0) col = 1; else { newPage(); col = 0; topY = H - 36; } cy = topY; };
  const cx = () => M + col * (CW + GAP);
  // Said once. Where a list goes on in the next column, the repeated title and column names are decoration.
  const heading = (title, again) => { const t = SHEET.names?.[title] || title; const was = at; at = again ? null : part('H1', doc); text(t, cx(), cy - 17, 18); at = was; swell(cx(), cy - 23, CW, 2); cy -= 26; };
  async function table(title, cols, rows, spare = 0) {
    const all = [...rows, ...Array.from({length: spare}, () => cols.map(() => ''))];
    const rh = 16, tot = cols.reduce((n, c) => n + c[1], 0);
    let list = doc;
    const head = again => {
      heading(title, again);
      let x = cx();
      if (!cols[0][0]) return;
      const row = again ? null : part('TR', list = part('Table', doc));
      for (const [l, k] of cols) { at = row && part('TH', row, {A: obj({O: 'Table', Scope: 'Column'})}); text(l, x + 3, cy - 9, 10, ital, SOFT); x += CW * k / tot; }
      at = null; cy -= 13;
    };
    if (cy - 39 - rh * Math.min(3, all.length) < low) next();
    head();
    let odd = false, n = 0;
    for (const r of all) {
      if (cy - rh < low) { next(); head(true); odd = false; }
      const row = list === doc ? doc : part('TR', list); n++;
      if (odd = !odd) rect({x: cx(), y: cy - rh, width: CW, height: rh, color: PANEL});
      let x = cx();
      for (let i = 0; i < cols.length; i++) { const wd = CW * cols[i][1] / tot; await inside(row === doc ? 'P' : 'TD', row, () => field(cols[i][0] ? `${title} ${n} ${cols[i][0]}` : title, r[i], x + 1, cy - rh + 1, wd - 2, rh - 2, {size: 11, paper: !odd})); x += wd; }
      cy -= rh; line(cx(), cy, cx() + CW, cy, .4, HAIR);
    }
    cy -= 8;
  }
  const page_ = p => p ? 'p. ' + p : '', find = (l, n) => l.find(x => x[0] === n) || [];
  const sk = [];
  for (const [, list] of SKILLS) for (const s of list) if (w.skills[s].val) { sk.push([s, die(w.skills[s].val)]); if (s === w.top) for (const x of w.branches) sk.push(['    ' + x.n, die(x.val)]); }
  await table('Skills', [['Skill', 4], ['Die', 1.2]], sk, 4);
  const q = (l, from) => l.map(x => { const d = find(from, x.n), note = [x.pick, x.note].filter(Boolean).join(', '); return [x.n + (note ? ` (${note})` : ''), x.r, d[3] || '', page_(d[2])]; });
  const wrap = (s, size, room) => { const out = ['']; for (const w of s.split(' ')) { const t = (out.at(-1) + ' ' + w).trim(); if (fell.widthOfTextAtSize(t, size) > room) out.push(w); else out[out.length - 1] = t; } return out; };
  async function qualities(title, rows) {
    if (!rows.length) return;
    const head = again => heading(title, again); let k = 0;
    if (cy - 70 < low) next();
    head();
    for (const [n, r, note, p] of rows) {
      const ls = wrap(note + ' ' + p, 10, CW - 6), h = 16 + ls.length * 11 + 4;
      if (cy - h < low) { next(); head(true); }
      const one = title.slice(0, -1) + ' ' + ++k; at = part('P', doc);
      rect({x: cx(), y: cy - 16, width: CW, height: 16, color: PANEL}); await field(one, n, cx() + 1, cy - 15, CW - 32, 14, {size: 11}); await field(one + ' rating', r, cx() + CW - 30, cy - 15, 28, 14, {size: 11, center: true});
      ls.forEach((l, i) => text(l, cx() + 3, cy - 26 - i * 11, 10, fell, SOFT)); at = null;
      cy -= h; line(cx(), cy, cx() + CW, cy, .4, HAIR);
    }
    cy -= 8;
  }
  await qualities('Assets', q(b.assets, ASSETS));
  await qualities('Flaws', q(b.flaws, FLAWS));
  await table('Weapons', [['Weapon', 2], ['Damage', 1.1], ['AP', .5], ['Range', .9], ['Special', 1.8]], b.gear.filter(g => g.k === 'w').map(g => [(g.q > 1 ? g.q + ' ' : '') + g.n, g.d, g.p, g.g, g.t]), 1);
  await table('Armor', [['Name', 2], ['Roll', .9], ['Dex', .7], ['Skill', .7], ['Drain', .7], ['Conceal', .9]], b.gear.filter(g => g.k === 'a').map(g => [g.n, g.d, g.x, g.s, g.e, g.o]), 1);
  if (b.spells.length || w.mUsed) {
    await table('Magic', [['School', 2], ['Mastery', 1.6], ['Highest force', 1.4], ['Skill', 1]], SCHOOLS.filter(s => w.mast[s]).map(s => [s, LEVELS[w.mast[s]][0], w.mast[s] === 4 ? 'none' : LEVELS[w.mast[s]][2], die(w.skills[s].val)]));
    await table('Spells', [['Spell', 2.6], ['School', 1.6], ['Class', 1.8], ['Force', .7]], b.spells.map(x => [x.n, x.s || CLASS[x.c], x.c || '', x.f]), 1);
    await table('Drain', [['', 1]], [['']]);
  }
  await table('Knowledge', [['Subject', 4], ['Die', 1.2]], b.know.filter(k => k.n || k.r).map(k => [k.n, die(+k.r)]), 1);
  await table('Languages', [['Language', 3], ['Die', 1], ['Reads', 1]], b.langs.map((l, i) => [l.n || (i ? '' : 'Native'), die(+l.r), l.lit || w.edu === 4 || w.edu === 2 && !i ? 'Yes' : 'No']));
  await table('Gear', [['Item', 4], ['Number', 1.2], ['Price each', 1.2]], b.gear.filter(g => !g.k).map(g => [g.n, g.q, sc(w.each(g))]), 3);
  if (b.contacts.length) await table('Contacts', [['Name', 2.6], ['Influence', 1.1], ['Loyalty', 1], ['Ability', 1]], b.contacts.map(c => [c.n, c.i, c.l, c.a]));
  await table('Money', [['Cash', 1], ['Savings bonus', 1]], [[sc(Math.max(0, w.left)), b.life === 'Classy' || b.life === 'Luxurious' ? (POOL.save[w.S.res] >= 0 ? '+' : '') + POOL.save[w.S.res] + ' steps' : 'none']]);
  // Notes take what they need, a page-width of the column at a time
  const need = Math.max(60, Math.min(600, (String(b.notes).split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / 44)), 0) + 1) * 14));
  if (cy - need - 30 < low) next();
  heading('Notes'); rect({x: cx(), y: cy - need, width: CW, height: need, color: PANEL});
  await field('Notes', b.notes, cx() + 2, cy - need + 1, CW - 4, need - 3, {lines: true, size: 11}); line(cx(), cy - need, cx() + CW, cy - need, .4, HAIR);

  pages.forEach((p, i) => { page = p; const s = `${b.name || SHEET.word}, page ${i + 1} of ${pages.length}`; try { text(s, M, 33, 10, ital, SOFT); } catch { text(`Page ${i + 1} of ${pages.length}`, M, 33, 10, ital, SOFT); } });
  // Readers look here for the fonts when someone types into a field
  form.acroForm.dict.set(PDFName.of('DR'), pdf.context.obj({Font: {Fell: typed.ref, ...(wide ? {[wide.name]: wide.ref} : {})}}));
  pdf.setTitle(b.name || SHEET.word, {showInWindowTitleBar: true}); pdf.setLanguage('en'); pdf.setCreator(SHEET.maker); pdf.setProducer(SHEET.maker);
  // Ties each piece of text and each field on the pages to its place in the outline
  const nums = [];
  pages.forEach((p, i) => { p.node.set(PDFName.of('StructParents'), obj(i)); nums.push(i, pdf.context.register(obj(marks.get(p)))); });
  owners.forEach(([it, ref], i) => { pdf.context.lookup(it).set(PDFName.of('StructParent'), obj(pages.length + i)); nums.push(pages.length + i, ref); });
  root.set(PDFName.of('K'), top.K); root.set(PDFName.of('ParentTree'), pdf.context.register(obj({Nums: nums}))); root.set(PDFName.of('ParentTreeNextKey'), obj(pages.length + owners.length));
  pdf.catalog.set(PDFName.of('StructTreeRoot'), top.ref); pdf.catalog.set(PDFName.of('MarkInfo'), obj({Marked: true}));
  // The build travels inside the file, so another page can read it back without retyping.
  const info = pdf.context.lookup(pdf.context.trailerInfo.Info);
  info.set(PDFName.of(SHEET.key), PDFHexString.fromText(JSON.stringify({v: 1, home, build: b})));
  return pdf.save({updateFieldAppearances: false});
}
