import { expect, it } from 'vitest';
import type { Person } from '../src/app/models/person';
import { place } from './npc-tree';
import type { Npc } from './npcs';

const nations = [{ name: 'N', houses: ['A', 'B'] }] as Parameters<typeof place>[2];
const put = (npc: Npc, people: Person[], again = false, taken = new Set<string>()) => {
  const placing = place(npc, people, nations, taken, 'new', again);
  if (!('person' in placing)) throw new Error(placing.state);
  return { ...placing, npc: { ...npc, tree: { id: placing.person.id, wrote: placing.wrote } } as Npc };
};
const state = (npc: Npc, people: Person[]) => place(npc, people, nations, new Set(), 'new', false).state;
const npc: Npc = { name: 'Test person 1', house: 'A', title: 'Captain', secret: 'S' };

it('needs a name and a house from the list', () => {
  expect(state({ ...npc, name: ' ' }, [])).toBe('no name');
  expect(state({ ...npc, house: 'Elsewhere' }, [])).toBe('no house');
});

it('adds nobody twice', () => {
  const first = put(npc, []);
  expect(first.person).toMatchObject({ id: 'new', visibility: 'hidden', title: 'Captain', gmNotes: { secrets: 'S' } });
  expect(put(first.npc, first.people)).toMatchObject({ state: 'same', people: first.people });
  const later = put({ ...first.npc, title: 'Major' }, first.people);
  expect(later).toMatchObject({ state: 'updated', person: { title: 'Major' } });
  expect(later.people).toHaveLength(1);
});

it('fills only the blanks of somebody who was already there', () => {
  const there = { ...put(npc, []).person, id: 'old', title: 'Typed by the GM', gmNotes: { stats: 'Mine' } };
  const linked = put(npc, [there]);
  expect(linked.state).toBe('linked');
  expect(linked.person).toMatchObject({ id: 'old', title: 'Typed by the GM', gmNotes: { stats: 'Mine', secrets: 'S' } });
  expect(put({ ...linked.npc, title: 'Other' }, linked.people).person.title).toBe('Typed by the GM');
  // Another NPC of the same name already stands for them.
  expect(put(npc, [there], false, new Set(['old'])).state).toBe('made');
});

it('leaves somebody off whom the GM took off, until asked', () => {
  const first = put(npc, []);
  expect(state(first.npc, [])).toBe('gone');
  expect(put(first.npc, [], true).state).toBe('made');
});

it('changes nothing a player can see', () => {
  const first = put(npc, []);
  for (const seen of [{ visibility: 'known' }, { visibleTo: ['ann'] }] as Partial<Person>[]) {
    const later = put({ ...first.npc, name: 'Real name', title: 'Traitor', house: 'B', secret: 'New' }, [{ ...first.person, ...seen }]);
    expect(later.person).toMatchObject({ name: 'Test person 1', title: 'Captain', house: 'A', gmNotes: { secrets: 'New' } });
  }
});
