import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { runInThisContext } from 'node:vm';
import { expect, it } from 'vitest';

const at = (file: string) => join(import.meta.dirname, '../public/npc-creator', file);
const require = createRequire(import.meta.url);

/** The scripts share one page, so here they share one function. */
async function sheet(change: (build: any) => void): Promise<any> {
  const code = ["const SHEET = { word: 'NPC', maker: 'NPC creator', key: 'AetherNPC' };", ...['rules.js', 'sheet.js'].map((file) => readFileSync(at(file), 'utf8'))].join('\n');
  const { blank, work, makeSheet } = runInThisContext(`(PDFLib, fontkit, module) => {${code}\nreturn {blank, work, makeSheet}; }`)(
    require('pdf-lib'),
    require('@pdf-lib/fontkit'),
    undefined,
  );
  const font = (file: string) => new Uint8Array(readFileSync(at(file))).buffer;
  const build = blank();
  change(build);
  const bytes = await makeSheet(build, work(build), '', { roman: font('fell.ttf'), italic: font('fell-italic.ttf') });
  return require('pdf-lib').PDFDocument.load(bytes, { updateMetadata: false });
}

it('makes a PDF that screen readers can follow', async () => {
  const { PDFName } = require('pdf-lib');
  const pdf = await sheet((b) => {
    b.name = 'Test NPC';
    // Enough to run on to a second page
    for (let i = 0; i < 60; i += 1) b.gear.push({ n: `Test item ${i}`, q: 1, c: 1 });
  });
  const name = (key: string) => PDFName.of(key);
  const root = pdf.catalog.lookup(name('StructTreeRoot'));

  expect(pdf.getPageCount()).toBeGreaterThan(1);
  expect(pdf.catalog.lookup(name('Lang')).decodeText()).toBe('en');
  expect(pdf.catalog.lookup(name('MarkInfo')).toString()).toContain('/Marked true');
  expect(pdf.catalog.getOrCreateViewerPreferences().getDisplayDocTitle()).toBe(true);
  expect(pdf.getTitle()).toBe('Test NPC');

  // Every field has a spoken name of its own and a place in the outline.
  const tree = root.lookup(name('ParentTree')).lookup(name('Nums')).asArray().map(String);
  const said = pdf.getForm().getFields().map((field: any) => {
    const widget = field.acroField.getWidgets()[0].dict;
    const key = String(widget.lookup(name('StructParent')));
    expect(tree.filter((_: string, i: number) => i % 2 === 0)).toContain(key);
    return field.acroField.dict.lookup(name('TU')).decodeText();
  });
  expect(new Set(said).size).toBe(said.length);
  expect(said).toContain('Strength');
  expect(said).toContain('Gear 2 Item');

  const kinds: string[] = [];
  const walk = (part: any): void => {
    const kind = part.lookup(name('S'));
    if (kind) kinds.push(String(kind));
    for (const kid of part.lookup(name('K'))?.asArray?.() ?? []) walk(pdf.context.lookup(kid));
  };
  walk(root.lookup(name('K'), require('pdf-lib').PDFArray).lookup(0));
  expect(kinds).toEqual(expect.arrayContaining(['/Document', '/H1', '/Table', '/TH', '/Form']));
  expect(kinds.filter((kind) => kind === '/Form')).toHaveLength(said.length);
});
