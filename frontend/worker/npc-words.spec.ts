import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const load = (file: string) => {
  const module = { exports: {} as any };
  runInNewContext(readFileSync(join(import.meta.dirname, '../public/npc-creator', file), 'utf8'), { module });
  return module.exports;
};
const rules = load('rules.js');
const words = load('words.js');
const skills: string[] = rules.SKILLS.flatMap(([, list]: [string, string[]]) => list);

it('explains every race, attribute, school, skill and lifestyle the rules know', () => {
  expect(Object.keys(words.RACEWORDS).sort()).toEqual(Object.keys(rules.RACES).sort());
  expect(Object.keys(words.ATTRWORDS).sort()).toEqual([...rules.ATTR].sort());
  expect(Object.keys(words.SCHOOLWORDS).sort()).toEqual([...rules.SCHOOLS].sort());
  expect(Object.keys(words.SKILLWORDS).sort()).toEqual([...skills].sort());
  expect(Object.keys(words.LIFEWORDS)).toEqual(Object.keys(rules.LIFE));
});

it('explains every asset and flaw, at exactly the ratings it has', () => {
  for (const [kind, list] of [['assets', rules.ASSETS], ['flaws', rules.FLAWS]]) {
    for (const [name, ratings] of list) {
      const [group, , , , levels] = words.QUALWORDS[name];
      expect(words.QUALGROUPS[kind][group], name).toBeTruthy();
      expect(levels ? Object.keys(levels).map(Number) : [ratings[0]], name).toEqual([...ratings]);
    }
  }
});

it('marks only things that exist, for the book’s roles', () => {
  for (const role of Object.values<any>(words.ROLES)) {
    for (const race of role.race) expect(rules.RACES[race]).toBeTruthy();
    for (const attr of role.attr) expect(rules.ATTR).toContain(attr);
    for (const skill of role.skill) expect(skills).toContain(skill);
    for (const school of role.school) expect(rules.SCHOOLS).toContain(school);
  }
});

it('speaks about the NPC, not to them', () => {
  const { RACEWORDS, ATTRWORDS, SCHOOLWORDS, SKILLWORDS, QUALWORDS, LIFEWORDS, SLOTWORDS, MAGICSLOT, SLOTEG } = words;
  const texts = JSON.stringify([RACEWORDS, ATTRWORDS, SCHOOLWORDS, SKILLWORDS, QUALWORDS, LIFEWORDS, SLOTWORDS, MAGICSLOT, SLOTEG]);
  // "You choose" is the GM. "Your character" and "your GM" could only be a player.
  expect(texts.match(/.{0,40}\b(your (character|GM|race|own magic|skills?|attributes?)|yourself)\b.{0,40}/i)?.[0]).toBeUndefined();
});

describe('the spell and gear lists', () => {
  const load = (file: string, names: string) => {
    const box: Record<string, any> = {};
    runInNewContext(readFileSync(join(import.meta.dirname, '../public/npc-creator', file), 'utf8') + `;out = {${names}}`, box);
    return box['out'];
  };
  const rules: { exports: any } = { exports: {} };
  runInNewContext(readFileSync(join(import.meta.dirname, '../public/npc-creator/rules.js'), 'utf8'), { module: rules });
  const R = rules.exports;

  it('puts every spell in a known class, use and reach, and explains it', () => {
    const { SPELLS, SPELLUSE, REACH, RESIST } = load('spells.js', 'SPELLS, SPELLUSE, REACH, RESIST');
    const seen = new Set<string>();
    for (const f of SPELLS) {
      expect(SPELLUSE[R.CLASS[f.c]]?.[f.u], f.line).toBeTruthy();
      expect(!f.r || RESIST[f.r], f.line).toBeTruthy();
      expect(f.does && f.play && f.p >= 103 && f.p <= 132, f.line).toBeTruthy();
      for (const v of f.v) {
        expect(REACH[v.a], v.n).toBeTruthy();
        expect(v.f >= 1 && v.f <= 6, v.n).toBe(true);
        expect(seen.has(f.c + v.n), v.n).toBe(false);
        seen.add(f.c + v.n);
      }
    }
    expect(SPELLS.length).toBe(132);
  });

  it('explains every choice on Slots', () => {
    const { SLOTWORDS, MAGICSLOT, SLOTEG } = load('words.js', 'SLOTWORDS, MAGICSLOT, SLOTEG');
    for (const row of Object.values<any>(SLOTWORDS)) expect(row.every(Boolean), row[0]).toBe(true);
    for (const n of [1, 2, 3, 4, 5]) {
      expect(MAGICSLOT[n], `magic ${n}`).toBeTruthy();
      for (const k of ['attr', 'skill', 'res']) expect(SLOTEG[k][n], k + n).toBeTruthy();
    }
  });

  it('has a price and an explanation for everything that can be bought', () => {
    const { ARMS, ARMORWORDS, GOODS, REACT } = load('gear.js', 'ARMS, ARMORWORDS, GOODS, REACT');
    const listed = ARMS.flatMap((a: any) => Object.keys(a[3]));
    expect([...listed].sort()).toEqual(R.WEAPONS.map((x: any) => x[0]).sort());
    for (const a of ARMS) for (const [n, l] of Object.entries<any>(a[3])) expect(REACT[l[0]] && l[2], n).toBeTruthy();
    expect(Object.keys(ARMORWORDS).sort()).toEqual(R.ARMOR.map((x: any) => x[0]).sort());
    for (const x of GOODS) expect(x.c > 0 && x.p >= 142 && x.line, x.n).toBeTruthy();
    expect(new Set(GOODS.map((x: any) => x.n)).size).toBe(179);
    const { MORE, GROUPWORDS } = load('gearwords.js', 'MORE, GROUPWORDS');
    for (const x of GOODS) expect(MORE[x.n]?.length && GROUPWORDS[x.g], x.n).toBeTruthy();
    // Every linked skill has to exist, or its link leads nowhere.
    const skills = R.SKILLS.flatMap((s: any) => s[1]);
    const texts = JSON.stringify([ARMS, ARMORWORDS, MORE, GROUPWORDS]);
    for (const m of texts.matchAll(/\[([A-Z][A-Za-z ]+)\]|\{[+-]\d ([A-Za-z ]+)\}/g)) expect(skills).toContain(m[1] || m[2]);
  });
});
