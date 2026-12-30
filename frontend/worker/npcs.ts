import type { Env } from './env';

/** One file per NPC, so saving one can never disturb another. Only the GM's requests get here. */
const FOLDER = '_private/npcs/';
const MAX_LENGTH = 200_000;

export const isNpcId = (id: string): boolean => /^[\w-]{1,64}$/.test(id);

export async function listNpcs(env: Env): Promise<Record<string, unknown>> {
  const npcs: Record<string, unknown> = {};
  let cursor: string | undefined;
  do {
    const page = await env.WORLD_BUCKET.list({ prefix: FOLDER, cursor });
    await Promise.all(
      page.objects.map(async ({ key }) => {
        const npc = await readNpc(env, key.slice(FOLDER.length));
        if (npc !== null) npcs[key.slice(FOLDER.length)] = npc;
      }),
    );
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor !== undefined);
  return npcs;
}

export async function readNpc(env: Env, id: string): Promise<unknown> {
  const stored = await env.WORLD_BUCKET.get(FOLDER + id);
  return stored === null ? null : JSON.parse(await stored.text());
}

/** Returns what is wrong with it, or null once saved. */
export async function saveNpc(env: Env, id: string, text: string): Promise<string | null> {
  if (text.length > MAX_LENGTH) return 'That NPC is too large.';
  try {
    const npc = JSON.parse(text) as unknown;
    if (typeof npc !== 'object' || npc === null || Array.isArray(npc)) return 'That is not an NPC.';
  } catch {
    return 'That is not an NPC.';
  }
  await env.WORLD_BUCKET.put(FOLDER + id, text);
  return null;
}

export async function removeNpc(env: Env, id: string): Promise<void> {
  await env.WORLD_BUCKET.delete(FOLDER + id);
}
