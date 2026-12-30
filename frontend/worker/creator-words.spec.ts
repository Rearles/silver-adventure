import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInThisContext } from 'node:vm';
import { expect, it } from 'vitest';

const at = (file: string) => join(import.meta.dirname, '../public', file);
const read = (file: string) => readFileSync(at(file), 'utf8');

/** The players' page is plain scripts that share one page, so here they share one function. */
const load = (files: string[], names: string) =>
  runInThisContext(`(document, module) => {${files.map(read).join('\n')}\nreturn {${names}}; }`)(
    { documentElement: { dataset: {} } },
    undefined,
  );
const own = (file: string) => `character-creator/${file}`;
const C = load(
  ['npc-creator/rules.js', 'npc-creator/spells.js', own('gear.js'), own('words.js'), own('spellwords.js'), own('terms.js'), own('basics.js')],
  `RACES, ATTR, SCHOOLS, SKILLS, ASSETS, FLAWS, LIFE, WEAPONS, ARMOR, SPELLS, POOL, CLOTHES, work, RACEWORDS, ATTRWORDS, SCHOOLWORDS, SKILLWORDS,
   QUALWORDS, LIFEWORDS, ARMS, ARMORWORDS, GOODS, SPELLYOU, TERMS, SAY, newBuild, tidy, judge, ruleKey, differences, ware`,
);
const theirs = load(['npc-creator/rules.js', 'npc-creator/gear.js'], 'GOODS');
const sorted = (list: string[]) => [...list].sort();

it('has a text for everything the rules know', () => {
  expect(sorted(Object.keys(C.RACEWORDS))).toEqual(sorted(Object.keys(C.RACES)));
  expect(sorted(Object.keys(C.ATTRWORDS))).toEqual(sorted(C.ATTR));
  expect(sorted(Object.keys(C.SCHOOLWORDS))).toEqual(sorted(C.SCHOOLS));
  expect(sorted(Object.keys(C.SKILLWORDS))).toEqual(sorted(C.SKILLS.flatMap(([, list]: any) => list)));
  for (const [name] of [...C.ASSETS, ...C.FLAWS]) expect(C.QUALWORDS[name], name).toBeTruthy();
  for (const life of Object.keys(C.LIFE)) expect(C.LIFEWORDS[life], life).toBeTruthy();
  const arms = C.ARMS.flatMap(([, , , list]: any) => Object.keys(list));
  for (const [name] of C.WEAPONS) expect(arms, name).toContain(name);
  for (const [name] of C.ARMOR) expect(C.ARMORWORDS[name], name).toBeTruthy();
});

it('sells the same things at the same prices as the GM’s own creator', () => {
  const price = (list: any[]) => sorted(list.map((x) => `${x.n}, ${x.c} sc, p. ${x.p}`));
  expect(price(C.GOODS)).toEqual(price(theirs.GOODS));
});

it('sends a player nothing that mentions the GM’s creator, and none of the rejected names', () => {
  const files = readdirSync(at('character-creator')).filter((file) => /\.(js|html|css)$/.test(file));
  for (const file of [...files.map(own), ...['rules.js', 'spells.js', 'faces.js', 'sheet.js'].map((f) => `npc-creator/${f}`)]) {
    expect(read(file).match(/.{0,40}npc.{0,40}/i)?.[0], file).toBeUndefined();
  }
});

it('gives a reminder to every term, and none to words from other games', () => {
  for (const [name, , text, , page] of C.TERMS) {
    expect(text, name).toBeTruthy();
    expect(Number.parseInt(String(page), 10), name).toBeGreaterThan(0);
  }
  const names = C.TERMS.map(([name]: any) => name.toLowerCase());
  for (const word of ['d8', 'gm', 'npc', 'session', 'player']) expect(names).not.toContain(word);
});

it('writes every rule to the player, not about somebody', () => {
  // Characters that break rules in every part
  for (let i = 1; i <= 5; i += 1) {
    const build = C.newBuild();
    Object.assign(build, { race: Object.keys(C.RACES)[i], slots: { race: 5, magic: i, attr: 5, skill: i, res: i }, life: '' });
    build.assets = C.ASSETS.slice(i * 6, i * 6 + 6).map(([n, r]: any) => ({ n, r: r[0] }));
    build.skills = Object.fromEntries(C.SKILLS.flatMap(([, list]: any) => list).map((s: string) => [s, 12]));
    build.mast = Object.fromEntries(C.SCHOOLS.map((s: string) => [s, 4]));
    build.gear = C.WEAPONS.map(([n]: any) => ({ ...C.ware(n), q: 9 }));
    const { rules } = C.judge(C.tidy(build), { bp: 15, tenths: 9 });
    expect(rules.length).toBeGreaterThan(5);
    for (const rule of rules) expect(C.SAY(rule.text)).not.toMatch(/\bNPCs?\b|\b(he|she|they)\b/i);
  }
});

it('asks for as many tenths of the money as the GM says, at every Resources slot', () => {
  for (const slot of [1, 2, 3, 4, 5]) {
    const cash = C.POOL.res[slot];
    for (let tenths = 0; tenths <= 9; tenths += 1) {
      const least = (cash * tenths) / 10;
      const broken = (spent: number) => {
        const build = C.newBuild();
        build.slots.res = slot;
        build.life = 'Street';
        // Three things, so that none of them costs over a third
        build.gear = [1, 2, 3, 4].map((n) => ({ n: `Test ${n}`, q: 1, c: spent / 4, own: true }));
        return C.work(build, { tenths }).issues.some((x: any) => x.kind === 'rule' && /kept as cash/.test(x.text));
      };
      expect(broken(least), `slot ${slot}, ${tenths} tenths`).toBe(false);
      if (tenths > 0) expect(broken(least - 4), `slot ${slot}, just under ${tenths} tenths`).toBe(true);
    }
  }
});

it('charges a Portly character a tenth more for armor and clothing, and for nothing else (p. 63)', () => {
  expect(sorted(C.CLOTHES)).toEqual(sorted(C.GOODS.filter((x: any) => x.cat === 'Clothing').map((x: any) => x.n)));
  const cost = (n: string, flaws: any[]) => C.work({ ...C.newBuild(), flaws, gear: [C.ware(n)] }).gear;
  const portly = [{ n: 'Portly', r: 2 }];
  expect([cost('Buff Coat', []), cost('Buff Coat', portly)]).toEqual([500, 550]);
  expect([cost('Fancy Suit', []), cost('Fancy Suit', portly)]).toEqual([100, 110]);
  expect(cost('Belt Pistol', portly)).toBe(cost('Belt Pistol', []));
});

it('keeps a damaged file from stopping the page', () => {
  for (const broken of [{}, { slots: 'x', gear: [null, 3, { q: 'a' }], attr: null, ui: 7, langs: [] }, { spells: [{ n: 'x' }], know: 'no' }]) {
    expect(C.judge(C.tidy(broken), { bp: 15 }).stop.length).toBeGreaterThan(0);
  }
});

it('counts a rule as the same one when only its numbers change', () => {
  const text = (n: string) => C.ruleKey({ step: 'res', text: `${n} sc left. Only 500 sc can be kept as cash.` });
  expect(text('1,360')).toBe(text('900'));
});
