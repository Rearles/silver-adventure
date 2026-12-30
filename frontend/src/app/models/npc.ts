import type { Nation } from './nations';
import type { GmNotes } from './person';
import { SILHOUETTES } from './silhouettes';

/** What an NPC creator PDF fills in on the form for a new person. */
export interface NpcDraft {
  name: string;
  title: string;
  /** Both empty when the site has no such house. */
  house: string;
  nation: string;
  /** The house as the PDF names it, for telling the GM when it isn't on the site. */
  home: string;
  /** Empty when none was picked, or when the site doesn't have it. */
  silhouette: string;
  silhouetteFlipped: boolean;
  /** Everything else is for the GM only. */
  gmNotes: GmNotes;
}

type Entry = Record<string, unknown>;

const ATTRIBUTES: Record<string, string> = {
  STR: 'Strength',
  TOU: 'Toughness',
  DEX: 'Dexterity',
  QUI: 'Quickness',
  INT: 'Intelligence',
  WIL: 'Willpower',
  AWR: 'Awareness',
  CHA: 'Charisma',
};

/** Per race: base speed, then the steps it adds to attributes and skills. One step is 2 points. */
const RACES: Record<string, { speed: number; steps: Record<string, number> }> = {
  Minotaur: { speed: 4, steps: { STR: 2, TOU: 2, WIL: 2, CHA: -1, Wilderness: 1, Stealth: -1 } },
  Sasquatch: { speed: 3, steps: { STR: 1, DEX: -1, WIL: 2, AWR: 2, CHA: 1, Wilderness: 1, Stealth: 1 } },
  Clockgeist: { speed: 3, steps: { QUI: -1, INT: 2, WIL: 1, AWR: 1 } },
  Orc: { speed: 3, steps: { STR: 2, TOU: 2, INT: -1, WIL: 1, CHA: -1, Athletics: 2 } },
  Dwarf: { speed: 2, steps: { STR: 1, TOU: 2, QUI: -1, WIL: 1 } },
  Elf: { speed: 3, steps: { TOU: -1, DEX: 1, QUI: 1, CHA: 2 } },
  Gnome: { speed: 2, steps: { STR: -1, DEX: 1, INT: 2, WIL: -1, Perception: 1, Engineering: 1 } },
  Human: { speed: 3, steps: {} },
  Goblin: { speed: 2, steps: { STR: -1, TOU: -1, QUI: -1, AWR: 2, Acrobatics: 1, Stealth: 1 } },
  Sprite: { speed: 2, steps: { STR: -2, TOU: -1, DEX: 1, Stealth: 1, 'Thrown Weapons': -1 } },
};

const MASTERY: Record<number, string> = { 1: 'Adept', 2: 'Practitioner', 4: 'Master' };

const text = (value: unknown): string =>
  typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
const amount = (value: unknown): number => (Number.isFinite(Number(value)) ? Number(value) : 0);
const entry = (value: unknown): Entry =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Entry) : {};
const entries = (value: unknown): Entry[] => (Array.isArray(value) ? value.map(entry) : []);
const listed = (parts: string[], separator = ', '): string => parts.filter((part) => part !== '').join(separator);

/** 8 is d8, 14 is d12+d2 and 24 is 2d12. */
function die(points: number): string {
  if (points <= 12) return `d${points}`;
  const twelves = Math.floor(points / 12);
  const rest = points % 12;
  return `${twelves > 1 ? twelves : ''}d12${rest > 0 ? `+d${rest}` : ''}`;
}

/**
 * The numbers the GM needs at the table, as plain lines the GM can edit. The PDF carries
 * what was bought, so what the race adds is worked out here, the way the NPC creator does.
 */
export function statLines(build: Entry): string {
  const assets = entries(build['assets']);
  const flaws = entries(build['flaws']);
  const rated = (name: string) =>
    assets.filter((asset) => asset['n'] === name).reduce((most, { r }) => Math.max(most, amount(r)), 0);
  const flaw = (name: string) => flaws.find(({ n }) => n === name);
  const race = Object.hasOwn(RACES, text(build['race'])) ? RACES[text(build['race'])] : undefined;
  const steps = (name: string) => race?.steps[name] ?? 0;
  const human = entry(build['human']);
  const humanAttribute = build['race'] === 'Human' && human['pick'] === 'attr' ? human['attr'] : '';

  const attributes: Record<string, number> = {};
  for (const key of Object.keys(ATTRIBUTES)) {
    const added = 2 * (steps(key) + (humanAttribute === key ? 1 : 0));
    const infirm = flaw('Infirm')?.['pick'] === key;
    const lowest = infirm ? Math.max(2, 2 - added) : Math.max(4, 4 - added);
    const exceptional = assets.find(({ n }) => n === 'Exceptional Attribute')?.['pick'] === key;
    const highest = infirm ? lowest : exceptional ? 14 : 12;
    attributes[key] = Math.min(highest, Math.max(lowest, amount(entry(build['attr'])[key]))) + added;
  }

  const health = attributes['TOU'] + attributes['WIL'] + Math.floor(rated('Tough') / 2);
  const initiative = [attributes['QUI'], attributes['AWR'], rated('Improved Initiative')].filter((n) => n > 0);
  const lost = flaw('Amputee')?.['pick'];
  const halfQuickness = Math.floor(attributes['QUI'] / 2);
  const slower = flaws.filter(({ n }) => n === 'Portly' || n === 'Small For Your Size').length;
  const oneLeg = lost === 'Leg' || lost === 'An arm and a leg';
  const speed = oneLeg ? Math.max(1, halfQuickness - 1) : (race?.speed ?? 0) + halfQuickness;
  const movement = lost === 'Two legs' ? 0 : Math.max(1, speed - slower);

  const bought = entry(build['skills']);
  const names = new Set([...Object.keys(bought), ...Object.keys(race?.steps ?? {})].filter((n) => !(n in ATTRIBUTES)));
  const skills = [...names]
    .map((name) => ({ name, points: amount(bought[name]) + 2 * steps(name) }))
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
  const aptitude = rated('Aptitude');
  const branches = aptitude > 0 && Array.isArray(build['branches']) ? build['branches'].map(text) : [];

  const quality = ({ n, r, pick, note }: Entry) => {
    const detail = listed([text(pick), text(note)]);
    return `${text(n)} ${text(r)}${detail === '' ? '' : ` (${detail})`}`;
  };
  const known = (list: unknown) =>
    entries(list)
      .filter(({ n }) => text(n) !== '')
      .map(({ n, r }) => `${text(n)} ${die(amount(r))}`);
  const gear = entries(build['gear']).filter(({ n }) => text(n) !== '');
  const counted = ({ n, q }: Entry) => (amount(q) > 1 ? `${text(q)} ` : '') + text(n);
  const labelled = (label: string, value: unknown) => (text(value) === '' ? '' : `${label} ${text(value)}`);
  const weapon = (item: Entry) =>
    listed([counted(item), text(item['d']), labelled('AP', item['p']), text(item['g']), text(item['t'])]);
  const armor = (item: Entry) =>
    listed([
      counted(item),
      text(item['d']),
      labelled('Dex', item['x']),
      labelled('skill', item['s']),
      labelled('drain', item['e']),
      labelled('conceal', item['o']),
    ]);

  const lines: [string, string][] = [
    ['Race', text(build['race'])],
    ['Build points', text(build['bp'])],
    ['Attributes', listed(Object.entries(ATTRIBUTES).map(([key, name]) => `${name} ${die(attributes[key])}`))],
    ['Health', String(health)],
    ['Movement', race === undefined ? '' : `${movement} m`],
    ['Initiative', initiative.map(die).join(' + ')],
    ['Skills', listed(skills.map(({ name, points }) => `${name} ${die(points)}`))],
    ['Branches', listed(branches.map((name) => `${name} ${die(10 + aptitude)}`))],
    ['Assets', listed(assets.map(quality))],
    ['Flaws', listed(flaws.map(quality))],
    [
      'Magic',
      listed(
        Object.entries(entry(build['mast'])).map(([school, level]) =>
          MASTERY[amount(level)] === undefined ? '' : `${school} ${MASTERY[amount(level)]}`,
        ),
      ),
    ],
    ['Spells', listed(entries(build['spells']).map(({ n, f }) => `${text(n)} (force ${text(f)})`))],
    ['Weapons', listed(gear.filter(({ k }) => k === 'w').map(weapon), '; ')],
    ['Armor', listed(gear.filter(({ k }) => k === 'a').map(armor), '; ')],
    ['Gear', listed(gear.filter(({ k }) => k !== 'w' && k !== 'a').map(counted))],
    ['Knowledge', listed(known(build['know']))],
    ['Languages', listed(known(build['langs']))],
    [
      'Contacts',
      listed(
        entries(build['contacts'])
          .filter(({ n }) => text(n) !== '')
          .map(({ n, i, l, a }) => `${text(n)} (influence ${text(i)}, loyalty ${text(l)}, ability ${text(a)})`),
      ),
    ],
    ['Lifestyle', text(build['life'])],
  ];
  return lines
    .filter(([, value]) => value !== '')
    .map(([label, value]) => `${label}: ${value}`)
    .join('\n');
}

/** Turns the data inside a PDF into a draft, or null when it isn't an NPC. */
export function npcDraft(data: unknown, nations: readonly Nation[]): NpcDraft | null {
  const { build: raw, home: rawHome } = entry(data);
  const build = entry(raw);
  if (typeof build['name'] !== 'string' || typeof build['attr'] !== 'object') return null;

  // "House Test, Test Kingdom", or whatever was typed for someone without a house.
  const home = text(rawHome);
  const plain = (name: string) => name.trim().replace(/^house\s+/i, '').toLowerCase();
  const found = nations
    .flatMap(({ name, houses }) => houses.map((house) => ({ house, nation: name })))
    .find(({ house }) => plain(house) === plain(home.split(',')[0]));

  const looks = [
    ['Race', 'race'],
    ['Age', 'age'],
    ['Gender', 'gender'],
    ['Height', 'height'],
    ['Weight', 'weight'],
    ['Eyes', 'eyes'],
    ['Hair', 'hair'],
    ['Religion', 'religion'],
  ].map(([label, key]) => (text(build[key]) === '' ? '' : `${label}: ${text(build[key])}`));
  const physicalDescription = listed(looks);
  const notes = text(build['notes']);
  const silhouette = SILHOUETTES.find(({ id }) => id === build['silhouette'])?.id ?? '';

  return {
    name: text(build['name']),
    title: text(build['title']),
    house: found?.house ?? '',
    nation: found?.nation ?? '',
    home,
    silhouette,
    silhouetteFlipped: silhouette !== '' && build['silhouetteFlipped'] === true,
    gmNotes: {
      stats: statLines(build),
      ...(physicalDescription === '' ? {} : { physicalDescription }),
      ...(notes === '' ? {} : { notes }),
    },
  };
}
