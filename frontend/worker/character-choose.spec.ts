import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createContext, runInContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

/* "Choose for me" in the Character Creator, checked against the same rules the page itself uses. */
const PUBLIC = join(import.meta.dirname, '../public');
const FILES = ['npc-creator/rules', 'npc-creator/spells', 'character-creator/gear', 'character-creator/words', 'character-creator/spellwords', 'character-creator/basics', 'character-creator/parts', 'character-creator/choose'];
const context = createContext({ document: { documentElement: { dataset: {} } }, console });
const NAMES = 'chooser, work, newBuild, tidy, judge, differences, ware, thingOf: n => GOODS.find(x => x.n === n), RACES, ROLES, ATTR, SKILLS, SOCIAL, SCHOOLS, GOODS, SPELLS, WEAPONS, FLAWS, SIGNS';
const { chooser, work, newBuild, tidy, judge, ware, RACES, ROLES, ATTR, SKILLS, GOODS, SPELLS, SIGNS } = runInContext(
  `${FILES.map((file) => readFileSync(join(PUBLIC, `${file}.js`), 'utf8')).join('\n')}\n;({ ${NAMES} })`,
  context,
) as any;

const BOOK = { bp: 15, twos: false, masters: 3, out: [] as string[], tenths: 9 };
/** More of them by hand: CHOOSE_MANY=400 npx vitest run character-choose */
const MANY = Number(process.env['CHOOSE_MANY'] ?? 40);
const ORDER = ['slots', 'race', 'qual', 'attr', 'magic', 'skill', 'res'];
const plain = (value: unknown) => JSON.parse(JSON.stringify(value));

/** Presses "Use this" in one part. Does nothing where nothing is offered. */
function use(build: any, part: string, rules: any, how: Record<string, unknown>) {
  if (!chooser.about(part, build, rules)) return { build, proposal: null };
  const before = plain(build);
  const proposal = chooser.propose(part, build, rules, how);
  expect(plain(build), 'the character itself is not touched before the player says yes').toEqual(before);
  if (proposal.no) return { build, proposal };
  const next = plain(build);
  chooser.use(part, proposal.to)(next);
  return { build: tidy(next), proposal };
}
const broken = (build: any, rules: any): string[] =>
  work(build, rules).issues.filter((x: any) => x.kind === 'rule').map((x: any) => `${x.step}: ${x.text}`);
/** What the player wrote or decided, which no suggestion may change. */
const theirs = (b: any) =>
  plain({ ...Object.fromEntries(['name', 'age', 'height', 'weight', 'gender', 'eyes', 'hair', 'religion', 'looks', 'person', 'story', 'family', 'secret', 'silhouette', 'race', 'assets', 'flaws', 'contacts'].map((k) => [k, b[k]])) });

function whole(race: string, role: string, magic: number, rules: any, more: (b: any) => void = () => {}) {
  let build = newBuild();
  build.bp = rules.bp;
  build.race = race;
  build.slots.race = RACES[race].slot;
  more(build);
  build = tidy(build);
  const mine = theirs(build);
  const proposals: Record<string, any> = {};
  for (const part of ORDER) {
    const done = use(build, part, rules, { role, magic });
    build = done.build;
    proposals[part] = done.proposal;
  }
  expect(theirs(build)).toEqual(mine);
  return { build, proposals };
}

const everyMix = (run: (race: string, role: string, magic: number) => void) => {
  for (const race of Object.keys(RACES)) for (const role of Object.keys(ROLES)) for (const magic of [1, 2, 3, 4, 5]) run(race, role, magic);
};

describe('Choose for me', () => {
  it('knows the same roles as the page', () => {
    expect(Object.keys(chooser.LEAN)).toEqual(Object.keys(ROLES));
  });

  it('breaks no rule for any race, role and Magic slot, and spends every point', () => {
    const wrong: string[] = [];
    let made = 0;
    everyMix((race, role, magic) => {
      const { build, proposals } = whole(race, role, magic, BOOK);
      const tag = `${race}, ${role}, Magic ${magic}`;
      if (proposals['slots'].no) {
        // Two slots at 5, or two at 1, can't be avoided here, so it says so instead.
        if (!(RACES[race].slot === magic && (magic === 5 || magic === 1))) wrong.push(`${tag}: no slots`);
        return;
      }
      made += 1;
      const w = work(build, BOOK);
      wrong.push(...broken(build, BOOK).map((x) => `${tag}: ${x}`));
      if (w.bpUsed !== 15 || w.aUsed !== w.aHave || w.sUsed !== w.sHave || w.mUsed !== w.mHave || w.spUsed !== w.spHave || w.kUsed !== w.kHave || w.lUsed !== w.lHave)
        wrong.push(`${tag}: left over ${[w.aHave - w.aUsed, w.sHave - w.sUsed, w.mHave - w.mUsed, w.spHave - w.spUsed, w.kHave - w.kUsed, w.lHave - w.lUsed]}`);
      if (w.left < 0 || w.left > w.keep + 0.001) wrong.push(`${tag}: ${w.left} sc left of ${w.cash}`);
      for (const p of Object.values(proposals)) for (const [what, , , why] of p?.changes ?? []) if (!why || /undefined|NaN/.test(why + what)) wrong.push(`${tag}: no reason for ${what}`);
      // Nothing the finished-character check would point at: a weapon without its skill, or spells without theirs.
      wrong.push(...judge({ ...build, name: 'x' }, BOOK).tell.filter((x: string[]) => /^You (own|know)/.test(x[0]!)).map((x: string[]) => `${tag}: ${x[0]}`));
    });
    expect(wrong.slice(0, 25)).toEqual([]);
    expect(made).toBe(368);
  });

  // The same "random" characters on every run.
  let seed = 7;
  const upTo = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
  const pick = <T>(list: T[]): T => list[upTo(list.length)]!;
  const { ASSETS, FLAWS, SPELLS: SPELL_LIST } = runInContext('({ ASSETS, FLAWS, SPELLS })', context) as any;
  function anybody(rules: any) {
    const b = newBuild();
    b.bp = rules.bp;
    b.race = pick(Object.keys(RACES).filter((r) => !rules.out.includes(r)));
    b.slots = { race: RACES[b.race].slot, magic: 1 + upTo(5), attr: 1 + upTo(5), skill: 1 + upTo(5), res: 1 + upTo(5) };
    b.human = { pick: pick(['', 'attr', 'skill', 'asset']), attr: pick(ATTR as string[]) };
    for (const [key, from] of [['assets', ASSETS], ['flaws', FLAWS]] as const)
      for (let n = upTo(4); n > 0; n -= 1) {
        const [name, ratings, , , choices] = pick(from as any[]);
        if (!b[key].some((q: any) => q.n === name)) b[key].push({ n: name, r: pick(ratings), ...(choices ? { pick: pick(choices) } : {}), ...(name === 'Incompetent' ? { note: 'Stealth' } : {}) });
      }
    if (upTo(3) === 0) b.extra.active = upTo(3);
    if (upTo(3) === 0) b.extra.mast = upTo(3);
    for (const a of ATTR) if (upTo(4) === 0) b.attr[a] = 4 + 2 * upTo(5);
    for (const s of (SKILLS as any[]).flatMap((g) => g[1])) if (upTo(12) === 0) b.skills[s] = 2 + 2 * upTo(6);
    if (upTo(2)) b.know.push({ n: 'Something typed', r: 2 + 2 * upTo(6) });
    if (upTo(3) === 0) b.langs.push({ n: 'Another typed', r: 4, lit: upTo(2) === 1 });
    if (upTo(4) === 0) b.langs.push({ n: SIGNS, r: 2 });
    if (upTo(3) === 0) b.life = pick(['Street', 'Average', 'Classy']);
    for (let n = upTo(4); n > 0; n -= 1) b.gear.push(ware(pick(GOODS as any[]).n));
    if (upTo(3) === 0) b.gear.push({ n: 'A thing of my own', q: 1, c: 10, own: true });
    if (upTo(3) === 0) b.contacts.push({ n: 'Somebody', i: 1 + upTo(3), l: 1 + upTo(2), a: 1 });
    if (upTo(3) === 0) { const f = pick(SPELL_LIST as any[]); b.spells.push({ n: f.v[0].n, c: f.c, f: f.v[0].f }); b.mast[pick(['Elementism', 'Sorcery', 'Spellcraft'])] = 1; }
    return tidy({ ...b, name: 'Typed', story: 'Typed too', looks: 'And this' });
  }
  /** Everything a player has put into a part, as numbers that may only go up when the rest is filled in. */
  const spent = (b: any): Record<string, number> => ({
    ...Object.fromEntries(Object.entries(work(b, BOOK).attr).map(([a, x]: any) => [a, x.base])),
    ...b.mast,
    ...b.skills,
    ...Object.fromEntries([...b.know, ...b.langs].filter((x: any) => x.n).map((x: any) => [`say ${x.n}`, x.r + (x.lit ? 1 : 0)])),
    ...Object.fromEntries(b.spells.map((x: any) => [`spell ${x.n}`, 1])),
    ...Object.fromEntries(b.gear.map((x: any) => [`gear ${x.n}`, x.q])),
    [`life ${b.life}`]: 1,
  });
  const SETTINGS = [BOOK, { ...BOOK, tenths: 5 }, { ...BOOK, tenths: 0 }, { ...BOOK, bp: 20, twos: true }, { ...BOOK, bp: 12, masters: 0 }, { ...BOOK, masters: 1, out: ['Elf', 'Goblin', 'Forcebolt', 'Heal', 'Charm', 'Identify', 'Belt Pistol', 'Buff Coat', "Adventurer's Kit", 'Potion, per force', 'Spyglass'] }];

  it.each(SETTINGS.map((rules, i) => [i, rules] as const))('adds no broken rule to a half-made character, with settings %i', (_, rules) => {
    const wrong: string[] = [];
    for (let i = 0; i < MANY; i += 1) {
      const build = anybody(rules);
      const mine = theirs(build);
      for (const part of ORDER) {
        const about = chooser.about(part, build, rules);
        if (!about) continue;
        for (const all of about.some && about.left ? [false, true] : [about.some]) {
          const role = pick(Object.keys(ROLES));
          const { build: next, proposal } = use(build, part, rules, { role, all });
          if (proposal.no) continue;
          const tag = `${i} ${part} ${role} ${all ? 'over' : 'rest'}`;
          const had = broken(build, rules).filter((x) => x.startsWith(part)).map((x) => x.replace(/[\d,.]+/g, '#'));
          // Slots, and exchanged Flaw points, change how many points the later parts have. That is listed for the player.
          // A spell that was out of reach before and still is only gets another reason.
          const same = (x: string) => had.includes(x.replace(/[\d,.]+/g, '#')) || build.spells.some((s: any) => x.includes(`: ${s.n} is force`) && had.some((y) => y.includes(`: ${s.n} `)));
          const now = broken(next, rules).filter((x) => x.startsWith(part) && !same(x));
          if (now.length) wrong.push(`${tag}: ${now} | had ${broken(build, rules)}`);
          if (JSON.stringify(theirs(next)) !== JSON.stringify(mine)) wrong.push(`${tag}: changed something of the player's`);
          const after = all ? {} : spent(next);
          if (!all) for (const [k, v] of Object.entries(spent(build))) if (k !== 'life ' && (after[k] ?? 0) < v) wrong.push(`${tag}: lowered ${k}`);
          const known = new Set([...build.gear, ...build.spells].map((x: any) => x.n));
          for (const x of [...next.gear, ...next.spells]) if (rules.out.includes(x.n) && !known.has(x.n)) wrong.push(`${tag}: ${x.n} isn't offered`);
          for (const x of next.gear) if (x.own && !known.has(x.n)) wrong.push(`${tag}: ${x.n} isn't in the book's lists`);
          for (const x of [...next.know, ...next.langs]) if (x.n && x.n !== SIGNS && !/typed/.test(x.n)) wrong.push(`${tag}: named ${x.n}`);
          if (next.gear.filter((x: any) => x.own).length !== build.gear.filter((x: any) => x.own).length) wrong.push(`${tag}: lost a thing of the player's own`);
          if (next.skills.Stealth > (build.skills.Stealth ?? 0) && build.flaws.some((f: any) => f.n === 'Incompetent')) wrong.push(`${tag}: raised the skill they are Incompetent in`);
        }
      }
    }
    expect(wrong.slice(0, 12)).toEqual([]);
  });

  it('never proposes Null or Conjurer by itself, and never a race', () => {
    for (const race of Object.keys(RACES)) for (const role of Object.keys(ROLES)) {
      const b = newBuild();
      b.race = race;
      b.slots.race = RACES[race].slot;
      const p = chooser.propose('slots', b, BOOK, { role });
      expect([2, 3, 4]).toContain(p.to.slots.magic);
      expect(p.to.race).toBe(race);
    }
    const nobody = newBuild();
    expect(chooser.about('race', nobody, BOOK)).toBeFalsy();
    expect(chooser.about('done', nobody, BOOK)).toBeFalsy();
    expect(chooser.about('send', nobody, BOOK)).toBeFalsy();
  });

  it('suggests only spells and gear that exist, and leaves the subjects to the player', () => {
    const spells = new Set((SPELLS as any[]).flatMap((f) => f.v.map((v: any) => v.n)));
    for (const list of Object.values(runInContext('chooser.SPELLFIRST', context) as Record<string, string[]>)) for (const n of list) expect(spells).toContain(n);
    const { build } = whole('Elf', 'Face', 3, BOOK);
    expect(build.know.length).toBeGreaterThan(0);
    expect(build.know.every((k: any) => k.n === '')).toBe(true);
    expect(build.langs[0].n).toBe('');
    expect(build.contacts).toEqual([]);
  });
});
