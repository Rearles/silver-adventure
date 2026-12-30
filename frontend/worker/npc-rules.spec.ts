import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';
import { statLines } from '../src/app/models/npc';

/* The NPC Creator is plain scripts, and the family trees repeat a few of its sums. */
it('works out the same numbers as the NPC Creator', () => {
  const module = { exports: {} as any };
  runInNewContext(readFileSync(join(import.meta.dirname, '../public/npc-creator/rules.js'), 'utf8'), { module });
  const { blank, work, die, RACES, ASSETS, FLAWS, SKILLS, ATTR, ATTRNAME } = module.exports;

  // The same "random" NPCs on every run.
  let seed = 1;
  const upTo = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  const pick = <T>(list: T[]): T => list[upTo(list.length)];

  for (let i = 0; i < 500; i += 1) {
    const build = blank();
    build.race = pick(Object.keys(RACES));
    build.human = { pick: pick(['attr', 'skill']), attr: pick(ATTR) };
    for (const attribute of ATTR) build.attr[attribute] = 2 + 2 * upTo(7);
    for (const [key, from] of [['assets', ASSETS], ['flaws', FLAWS]] as const) {
      for (let n = 0; n < 4; n += 1) {
        const [name, ratings, , , choices] = pick(from as any[]);
        build[key].push({ n: name, r: pick(ratings), ...(choices ? { pick: pick(choices) } : {}) });
      }
    }
    for (const skill of SKILLS.flatMap(([, list]: [string, string[]]) => list)) {
      if (upTo(3) === 0) build.skills[skill] = 2 + 2 * upTo(6);
    }

    const sheet = work(build);
    const lines = statLines(build).split('\n');
    expect(lines).toContain(`Health: ${sheet.health}`);
    expect(lines).toContain(`Movement: ${sheet.move} m`);
    expect(lines).toContain(`Initiative: ${sheet.init}`);
    expect(lines).toContain(
      `Attributes: ${ATTR.map((a: string) => `${ATTRNAME[a]} ${die(sheet.attr[a].val)}`).join(', ')}`,
    );
    const skills = lines.find((line) => line.startsWith('Skills: '))?.slice(8).split(', ') ?? [];
    const known = Object.entries<any>(sheet.skills).filter(([, { val }]) => val > 0);
    expect(skills.sort()).toEqual(known.map(([name, { val }]) => `${name} ${die(val)}`).sort());
  }
});
