import type { DynastyEvent } from './dynasty-event';
import type { LoreDoc } from './lore-doc';
import type { Person } from './person';

/** Shape of `data/{world}.json`. */
export interface WorldPeopleFile {
  people: Person[];
}

/** Shape of `data/{world}-events.json`. */
export interface WorldEventsFile {
  events: DynastyEvent[];
}

/** Shape of `data/{world}-lore.json`. */
export interface WorldLoreFile {
  lore: LoreDoc[];
}

/**
 * Which slice of the flat pool the tree and timeline are currently showing.
 *
 * Houses belong to nations. With no house chosen, everyone in the chosen nations is
 * shown. A chosen house narrows that to the house. Several of either can be combined, and
 * two empty lists mean everything.
 */
export interface WorldFilter {
  nations: string[];
  houses: string[];
}

export const EMPTY_WORLD_FILTER: WorldFilter = { nations: [], houses: [] };

/** Inclusive year bounds for the timeline. `null` means unbounded. */
export interface YearRange {
  from: number | null;
  to: number | null;
}

export const UNBOUNDED_YEARS: YearRange = { from: null, to: null };

/** The one test for a filter, shared by people and events. */
export function matchesFilter(
  filter: WorldFilter,
  nations: readonly string[],
  houses: readonly string[],
): boolean {
  if (filter.houses.length > 0) return houses.some((house) => filter.houses.includes(house));
  return filter.nations.length === 0 || nations.some((nation) => filter.nations.includes(nation));
}
