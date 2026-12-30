import type { DynastyEvent } from './dynasty-event';
import type { LoreDoc } from './lore-doc';
import type { PlayerPerson } from './person';

export type NewsKind = 'person' | 'event' | 'lore';

/** Something a player hasn't looked at since it was shown to them or last changed. */
export interface NewsItem {
  kind: NewsKind;
  id: string;
  /** True for a change to something they had already seen. */
  changed: boolean;
}

/** What a player last saw of one item: its own content, and what it was connected to. */
export interface Fingerprint {
  content: string;
  links: string[];
}

/** A short code for a text (cyrb53). It only has to differ when the text does. */
function shortHash(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

const hashOf = (...fields: unknown[]): string => shortHash(JSON.stringify(fields.map((field) => field ?? null)));

/**
 * The codes for everything in one player's own view. Generation and succession numbers are
 * left out: they shift when someone else appears.
 */
export function fingerprints(
  people: readonly PlayerPerson[],
  events: readonly DynastyEvent[],
  lore: readonly LoreDoc[],
): Map<string, { kind: NewsKind; id: string } & Fingerprint> {
  const all = [
    ...people.map((p) => ({
      kind: 'person' as const,
      id: p.id,
      content: hashOf(
        p.name, p.title, p.house, p.nation, p.isAlive, p.notes, p.silhouette,
        p.birthYear, p.birthMonth, p.birthDay, p.deathYear, p.deathMonth, p.deathDay,
      ),
      links: [...p.parentIds, ...p.spouseIds],
    })),
    ...events.map((e) => ({
      kind: 'event' as const,
      id: e.id,
      content: hashOf(
        e.title, e.type, e.era, e.description,
        e.startYear, e.startMonth, e.startDay, e.endYear, e.endMonth, e.endDay,
      ),
      links: e.relatedPersonIds,
    })),
    ...lore.map((d) => ({
      kind: 'lore' as const,
      id: d.id,
      content: hashOf(d.title, d.type, d.subjectName, d.body),
      links: [...d.relatedPersonIds, ...d.relatedEventIds, ...d.relatedLoreIds],
    })),
  ];
  return new Map(all.map((item) => [`${item.kind}:${item.id}`, item]));
}

/**
 * Compares what a player sees now with what they last saw. A lost connection is not
 * reported: it would tell them that someone was hidden from them.
 */
export function findNews(
  now: ReturnType<typeof fingerprints>,
  seen: Readonly<Record<string, Fingerprint>>,
): NewsItem[] {
  return [...now].flatMap(([key, { kind, id, content, links }]): NewsItem[] => {
    const before = Object.hasOwn(seen, key) ? seen[key] : undefined;
    if (before === undefined) return [{ kind, id, changed: false }];
    const same = before.content === content && links.every((link) => before.links.includes(link));
    return same ? [] : [{ kind, id, changed: true }];
  });
}
