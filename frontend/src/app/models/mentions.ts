import { isVisibleTo, type Audience } from './audience';
import type { DynastyEvent } from './dynasty-event';
import type { LoreDoc } from './lore-doc';
import type { Person } from './person';
import type { PlayerInfo } from './player';
import { versionFor } from './versions';

/** A text that names something its reader is not supposed to know about. */
export interface Mention {
  /** What is named: a person, an event or a lore page. */
  name: string;
  /** Where it is named, ready to show. */
  where: string;
  /** Players who read that text but can't see what it names. */
  players: string[];
}

interface Passage {
  where: string;
  audience: Audience;
  textFor: (playerId: string) => string;
}

const WORD = /[\p{L}\p{N}]/u;

/** Whole-word, case-insensitive: "Test person 1" is not in "Test person 12". Both already lower case. */
function names(text: string, name: string): boolean {
  for (let at = text.indexOf(name); at !== -1; at = text.indexOf(name, at + 1)) {
    if (!WORD.test(text.charAt(at - 1)) && !WORD.test(text.charAt(at + name.length))) return true;
  }
  return false;
}

/**
 * Finds places where a player can read the full name of something hidden from them.
 * Hiding a person can't rewrite the GM's prose, so the GM is told instead.
 */
export function findMentions(
  people: readonly Person[],
  events: readonly DynastyEvent[],
  lore: readonly LoreDoc[],
  players: readonly PlayerInfo[],
): Mention[] {
  const secrets = [
    ...people.map((person) => ({ name: person.name, item: person as Audience })),
    ...events.map((event) => ({ name: event.title, item: event as Audience })),
    ...lore.map((doc) => ({ name: doc.title, item: doc as Audience })),
  ].filter(({ name, item }) => item.visibility === 'hidden' && name.trim().length >= 3);
  if (secrets.length === 0) return [];

  const passages: Passage[] = [
    ...people.map((person) => ({
      where: `the biography or title of ${person.name}`,
      audience: person,
      textFor: (playerId: string) => `${person.title ?? ''}\n${versionFor(person.notes, person.bios, playerId) ?? ''}`,
    })),
    ...events.map((event) => ({
      where: `the event “${event.title}”`,
      audience: event,
      textFor: (playerId: string) =>
        [event.title, event.era, versionFor(event.description, event.versions, playerId)].join('\n'),
    })),
    ...lore.map((doc) => ({
      where: `the lore page “${doc.title}”`,
      audience: doc,
      textFor: (playerId: string) =>
        [doc.title, doc.subjectName, versionFor(doc.body, doc.versions, playerId)].join('\n'),
    })),
  ];

  const found: Mention[] = [];
  for (const passage of passages) {
    const readers = players
      .filter((player) => isVisibleTo(passage.audience, player.id))
      .map((player) => ({ player, text: passage.textFor(player.id).toLowerCase() }));
    for (const { name, item } of secrets) {
      const needle = name.trim().toLowerCase();
      const told = readers.filter(({ player, text }) => !isVisibleTo(item, player.id) && names(text, needle));
      if (told.length > 0) {
        found.push({ name, where: passage.where, players: told.map(({ player }) => player.name) });
      }
    }
  }
  return found;
}
