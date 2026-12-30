import { type Fingerprint, type NewsItem, findNews, fingerprints } from '../src/app/models/news';
import type { Env } from './env';

/** No `.json` ending, so no world name can reach these. */
const seenPrefix = (world: string): string => `_private/seen/${world}/`;

type Seen = Record<string, Fingerprint>;

async function readSeen(env: Env, key: string): Promise<Seen | null> {
  const stored = await env.WORLD_BUCKET.get(key);
  return stored === null ? null : (JSON.parse(await stored.text()) as Seen);
}

/** On a player's first visit everything is new, so nothing is marked: it just becomes the start. */
export async function readNews(
  env: Env,
  world: string,
  playerId: string,
  now: ReturnType<typeof fingerprints>,
): Promise<NewsItem[]> {
  const key = seenPrefix(world) + playerId;
  const seen = await readSeen(env, key);
  if (seen !== null) return findNews(now, seen);
  await markSeen(env, world, playerId, now, null);
  return [];
}

/** Remembers the current state of the given items (`kind:id`), or of everything for null. */
export async function markSeen(
  env: Env,
  world: string,
  playerId: string,
  now: ReturnType<typeof fingerprints>,
  keys: readonly string[] | null,
): Promise<void> {
  const seen = (await readSeen(env, seenPrefix(world) + playerId)) ?? {};
  for (const key of keys ?? now.keys()) {
    const item = now.get(key);
    if (item !== undefined) seen[key] = { content: item.content, links: item.links };
  }
  await env.WORLD_BUCKET.put(seenPrefix(world) + playerId, JSON.stringify(seen));
}
