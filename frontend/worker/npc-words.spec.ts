import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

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

it('only suggests things that exist', () => {
  for (const suits of Object.values<any>(words.SUITS)) {
    for (const race of suits.race) expect(rules.RACES[race]).toBeTruthy();
    for (const skill of suits.skill) expect(skills).toContain(skill);
    for (const school of suits.school) expect(rules.SCHOOLS).toContain(school);
    expect(rules.SKILLS.map(([group]: [string]) => group)).toContain(suits.group);
  }
});
