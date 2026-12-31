import type { Nation } from '../src/app/models/nations';
import { npcDraft } from '../src/app/models/npc';
import type { GmNotes, Person } from '../src/app/models/person';
import type { Npc } from './npcs';

/** What an NPC gives to its person on the family tree. An empty text gives nothing. */
export function treeFields(npc: Npc, nations: readonly Nation[]): Record<string, string> & { house: string; nation: string } {
  const typed = (key: string) => (typeof npc[key] === 'string' ? (npc[key] as string).trim() : '');
  // An NPC without numbers has a name and a house, and nothing to work out.
  const draft = npcDraft({ home: typed('house'), build: npc }, nations);
  const home = nations.find(({ houses }) => houses.includes(typed('house')));
  const about = (...parts: [string, string][]) =>
    parts.filter(([, text]) => text !== '').map(([label, text]) => (label === '' ? text : `${label}: ${text}`)).join('\n\n');
  const concept = typeof npc.track?.['concept'] === 'string' ? npc.track['concept'].trim() : '';
  return {
    name: typed('name'),
    title: typed('title'),
    house: home === undefined ? '' : typed('house'),
    nation: home?.name ?? '',
    silhouette: draft?.silhouette ?? '',
    stats: draft?.gmNotes.stats ?? '',
    physicalDescription: about(['', draft?.gmNotes.physicalDescription ?? ''], ['', typed('looks')]),
    secrets: typed('secret'),
    notes: about(['', concept], ['Personality', typed('person')], ['Backstory', typed('story')], ['', typed('notes')]),
  };
}

const isSeen = ({ visibility, visibleTo }: Person): boolean => visibility === 'known' || (visibleTo ?? []).length > 0;

const PLAIN = ['name', 'title', 'silhouette'] as const;
const GM_ONLY = ['stats', 'physicalDescription', 'secrets', 'notes'] as const;

/**
 * Brings a person up to date with the NPC. Only a field that is empty, or that still says what
 * the NPC wrote there last time, is changed. Whatever the GM typed on the tree stays. Once a player
 * can see the person, only the GM's own notes still follow, so nothing is revealed by itself.
 */
export function updatePerson(person: Person, fields: Record<string, string>, wrote: Record<string, string>): Person {
  const next: Person = { ...person, gmNotes: { ...person.gmNotes } };
  const may = (now: string | undefined, key: string) => (now ?? '').trim() === '' || now === wrote[key];
  for (const key of isSeen(person) ? [] : PLAIN) {
    if (!may(person[key], key) || (key === 'name' && fields[key] === '')) continue;
    if (fields[key] === '') delete (next as Partial<Person>)[key];
    else next[key] = fields[key];
  }
  const notes = next.gmNotes as GmNotes;
  for (const key of GM_ONLY) {
    if (!may(person.gmNotes?.[key], key)) continue;
    if (fields[key] === '') delete notes[key];
    else notes[key] = fields[key];
  }
  if (Object.keys(notes).length === 0) delete next.gmNotes;
  return next;
}

/** A new person whom no player sees until the GM reveals them. */
export const newPerson = (id: string, npc: Npc, fields: Record<string, string>): Person =>
  updatePerson(
    {
      id,
      name: fields['name'],
      house: fields['house'],
      nation: fields['nation'],
      isAlive: true,
      parentIds: [],
      spouseIds: [],
      generation: 0,
      visibility: 'hidden',
      hideParentage: false,
      ...(fields['silhouette'] !== '' && npc['silhouetteFlipped'] === true ? { silhouetteFlipped: true } : {}),
    },
    fields,
    {},
  );

export type Placing =
  | { state: 'made' | 'linked' | 'updated' | 'same'; people: Person[]; person: Person; wrote: Record<string, string> }
  /** They were on the tree, and the GM took them off. */
  | { state: 'gone' }
  | { state: 'no name' | 'no house' };

const alike = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Puts an NPC on their house's family tree. Somebody of the same name who is already in that
 * house is taken to be the same person. `again` puts back somebody whom the GM took off.
 */
export function place(
  npc: Npc,
  people: readonly Person[],
  nations: readonly Nation[],
  taken: ReadonlySet<string>,
  id: string,
  again: boolean,
): Placing {
  const fields = treeFields(npc, nations);
  if (fields['name'] === '') return { state: 'no name' };
  if (fields.house === '') return { state: 'no house' };
  const linked = people.find((person) => person.id === npc.tree?.id);
  if (linked === undefined && npc.tree !== undefined && !again) return { state: 'gone' };
  const found =
    linked ??
    people.find((person) => alike(person.name, fields['name']) && person.house === fields.house && !taken.has(person.id));
  const wrote = fields as Record<string, string>;
  if (found === undefined) {
    const person = newPerson(id, npc, fields);
    return { state: 'made', people: [...people, person], person, wrote };
  }
  let person = updatePerson(found, fields, linked === undefined ? {} : (npc.tree?.wrote ?? {}));
  // Somebody with a family stays where that family is.
  const alone =
    found.parentIds.length === 0 &&
    found.spouseIds.length === 0 &&
    !people.some((other) => other.parentIds.includes(found.id) || other.spouseIds.includes(found.id));
  if (found.house !== fields.house && alone && !isSeen(found)) person = { ...person, house: fields.house, nation: fields.nation };
  // What the GM changed on the tree must not count as written by the NPC.
  const kept: Record<string, string> = {};
  for (const key of PLAIN) if ((person[key] ?? '') === fields[key]) kept[key] = fields[key];
  for (const key of GM_ONLY) if ((person.gmNotes?.[key] ?? '') === fields[key]) kept[key] = fields[key];
  if (JSON.stringify(person) === JSON.stringify(found)) {
    return { state: linked === undefined ? 'linked' : 'same', people: [...people], person: found, wrote: kept };
  }
  return {
    state: linked === undefined ? 'linked' : 'updated',
    people: people.map((other) => (other.id === found.id ? person : other)),
    person,
    wrote: kept,
  };
}
