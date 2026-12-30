import { type Audience, isVisibleTo, parentageAudience } from './audience';
import type { DynastyEvent } from './dynasty-event';
import type { LoreDoc } from './lore-doc';
import type { Person, PersonLike, PlayerPerson } from './person';
import { versionFor } from './versions';
import type { WorldFilter } from './world';

/**
 * Pure projection + filtering logic, deliberately free of Angular DI so it can
 * be unit-tested directly. The player projections here are the only sanctioned
 * way to build player-facing data.
 */

/** Drops the GM-only fields and settles which biography this player reads. */
function forPlayer(person: Person, playerId: string | null): PlayerPerson {
  const { gmNotes, bios, tags, visibleTo, parentageVisibleTo, ...shared } = person;
  void [gmNotes, tags, visibleTo, parentageVisibleTo];
  const notes = versionFor(shared.notes, bios, playerId);
  return notes === undefined ? shared : { ...shared, notes };
}

/** What this player may see, with every trace of who else may see it removed. */
function visibleItems<T extends Audience>(items: readonly T[], playerId: string | null): T[] {
  return items
    .filter((item) => isVisibleTo(item, playerId))
    .map((item) => {
      const { visibleTo, ...rest } = item;
      void visibleTo;
      return { ...rest, visibility: 'known' } as T;
    });
}

function idsVisibleTo(items: readonly (Audience & { id: string })[], playerId: string | null): Set<string> {
  return new Set(items.filter((item) => isVisibleTo(item, playerId)).map((item) => item.id));
}

/** Numbers values 0, 1, 2… in order, so a missing one leaves no gap. */
function denseRanks(values: readonly number[]): Map<number, number> {
  return new Map([...new Set(values)].sort((a, b) => a - b).map((value, rank) => [value, rank]));
}

/**
 * Projects the GM's full people pool down to what one player may see. With no
 * player id, only what everyone may see, with the shared biography.
 *
 *  1. People this player may not see are removed outright.
 *  2. `gmNotes`, `tags`, other players' biographies and the lists of who sees what
 *     are stripped from every survivor.
 *  3. Relationship ids are re-pointed at survivors only, and a person whose parents
 *     are concealed from this player loses `parentIds`. A dangling id would betray
 *     that a secret relative exists.
 *  4. `visibility` and `hideParentage` are cleared once applied. Left set, they would
 *     tell the player exactly what is being concealed.
 *  5. Generations and succession places are renumbered, so there is no empty
 *     "Generation 1" or missing second heir to wonder about.
 *
 * Projecting a second time changes nothing: the player's own browser does that.
 */
export function toPlayerPeople(
  people: readonly Person[],
  playerId: string | null,
): PlayerPerson[] {
  const visible = visibleItems(people, playerId);
  const visibleIds = new Set(visible.map((person) => person.id));
  const firstGeneration = people.reduce((min, person) => Math.min(min, person.generation), Infinity);
  const generations = denseRanks(visible.map((person) => person.generation));
  const succession = new Map<string, Map<number, number>>();
  for (const { house } of visible) {
    if (succession.has(house)) continue;
    const places = visible.filter((p) => p.house === house).flatMap((p) => p.successionOrder ?? []);
    succession.set(house, denseRanks(places));
  }

  return visible.map((person) => ({
    ...forPlayer(person, playerId),
    generation: firstGeneration + (generations.get(person.generation) ?? 0),
    ...(person.successionOrder === undefined
      ? {}
      : { successionOrder: 1 + (succession.get(person.house)?.get(person.successionOrder) ?? 0) }),
    parentIds: isVisibleTo(parentageAudience(person), playerId)
      ? person.parentIds.filter((id) => visibleIds.has(id))
      : [],
    spouseIds: person.spouseIds.filter((id) => visibleIds.has(id)),
    hideParentage: false,
  }));
}

/**
 * Projects events down to what one player may see. People, houses and nations the
 * player doesn't know about are dropped from the survivors, so a public wedding
 * cannot reveal a secret participant or a house nobody has mentioned.
 */
export function toPlayerEvents(
  events: readonly DynastyEvent[],
  people: readonly Person[],
  playerId: string | null,
): DynastyEvent[] {
  const known = people.filter((person) => isVisibleTo(person, playerId));
  const personIds = new Set(known.map((person) => person.id));
  // A house or nation with no people at all is no secret, just not filled in yet.
  const secret = (key: 'house' | 'nation', value: string) =>
    people.some((person) => person[key] === value) && !known.some((person) => person[key] === value);

  return visibleItems(events, playerId).map(({ versions, ...event }) => ({
    ...event,
    description: versionFor(event.description, versions, playerId),
    relatedPersonIds: event.relatedPersonIds.filter((id) => personIds.has(id)),
    houses: event.houses.filter((house) => !secret('house', house)),
    nations: event.nations.filter((nation) => !secret('nation', nation)),
  }));
}

/**
 * Projects lore pages down to what one player may see. Every cross-reference list is
 * narrowed to survivors, so a public article can't out a secret person, event, or
 * sibling page just by linking to it.
 */
export function toPlayerLore(
  lore: readonly LoreDoc[],
  people: readonly Person[],
  events: readonly DynastyEvent[],
  playerId: string | null,
): LoreDoc[] {
  const personIds = idsVisibleTo(people, playerId);
  const eventIds = idsVisibleTo(events, playerId);
  const loreIds = idsVisibleTo(lore, playerId);

  return visibleItems(lore, playerId).map(({ versions, ...doc }) => ({
    ...doc,
    body: versionFor(doc.body, versions, playerId),
    relatedPersonIds: doc.relatedPersonIds.filter((id) => personIds.has(id)),
    relatedEventIds: doc.relatedEventIds.filter((id) => eventIds.has(id)),
    relatedLoreIds: doc.relatedLoreIds.filter((id) => loreIds.has(id)),
  }));
}

/**
 * `core` people match the active filter outright; `adjacent` people are pulled
 * in only because they marry or parent someone in the core set, and are
 * rendered visually secondary.
 */
export type FilterTier = 'core' | 'adjacent';

export interface FilteredPerson<T> {
  person: T;
  tier: FilterTier;
}

/**
 * Union match: a person qualifies if their nation is one of `filter.nations`
 * *or* their house is one of `filter.houses` — not both. Selecting several
 * nations/houses together is how "combine timelines" works (see `WorldFilter`).
 * Only called once at least one of the two arrays is non-empty (`applyOverlapFilter`
 * short-circuits the fully-unfiltered case before reaching here).
 */
function matchesFilter(person: PersonLike, filter: WorldFilter): boolean {
  return filter.nations.includes(person.nation) || filter.houses.includes(person.house);
}

/**
 * Filters the flat pool to a house/nation **without severing its edges**.
 *
 * Everyone matching the filter is `core`. Anyone directly connected to a core
 * person — spouse, parent, or child — is also returned, tagged `adjacent`, even
 * though they fail the filter themselves. This is the point of keeping one flat
 * pool: a strict filter would hide the in-marrying spouse from another house,
 * which is exactly the relationship a royal family chart exists to show.
 */
export function applyOverlapFilter<T extends PersonLike>(
  people: readonly T[],
  filter: WorldFilter,
): FilteredPerson<T>[] {
  if (filter.nations.length === 0 && filter.houses.length === 0) {
    return people.map((person) => ({ person, tier: 'core' as const }));
  }

  const coreIds = new Set(
    people.filter((person) => matchesFilter(person, filter)).map((person) => person.id),
  );

  const adjacentIds = new Set<string>();
  const include = (id: string): void => {
    if (!coreIds.has(id)) adjacentIds.add(id);
  };

  for (const person of people) {
    if (coreIds.has(person.id)) {
      // Reach outward from the core: partners and parents.
      for (const spouseId of person.spouseIds) include(spouseId);
      for (const parentId of person.parentIds) include(parentId);
    } else {
      // Reach inward: a non-core person parenting a core person is adjacent.
      if (person.parentIds.some((parentId) => coreIds.has(parentId))) {
        adjacentIds.add(person.id);
      }
      // A non-core person married to a core person is adjacent.
      if (person.spouseIds.some((spouseId) => coreIds.has(spouseId))) {
        adjacentIds.add(person.id);
      }
    }
  }

  const result: FilteredPerson<T>[] = [];
  for (const person of people) {
    if (coreIds.has(person.id)) {
      result.push({ person, tier: 'core' });
    } else if (adjacentIds.has(person.id)) {
      result.push({ person, tier: 'adjacent' });
    }
  }
  return result;
}

/** Distinct nation names present in the pool, sorted. */
export function collectNations(people: readonly PersonLike[]): string[] {
  return [...new Set(people.map((person) => person.nation))].filter(Boolean).sort();
}

/**
 * Distinct house names, optionally narrowed to one nation. Houses are listed
 * for the nation currently in focus so the picker stays short.
 */
export function collectHouses(
  people: readonly PersonLike[],
  nation: string | null,
): string[] {
  const scoped = nation === null ? people : people.filter((p) => p.nation === nation);
  return [...new Set(scoped.map((person) => person.house))].filter(Boolean).sort();
}
