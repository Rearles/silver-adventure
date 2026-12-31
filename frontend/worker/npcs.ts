import type { Env } from './env';
import { type Stored, keysUnder, readStored, writeStored } from './stored';

/** One file per NPC, so saving one can never disturb another. Only the GM's requests get here. */
const FOLDER = '_private/npcs/';
const DELETED = '_private/deleted-npcs/';
const PDFS = '_private/npc-pdfs/';
const SETTINGS = '_private/npc-tracker.json';
const MAX_LENGTH = 200_000;
const MAX_PDF = 25 * 1024 * 1024;
const KEPT_FOR = 30 * 24 * 60 * 60 * 1000;

/** What the tracker keeps beside the character itself. Saving the character never touches these. */
const BESIDE = ['track', 'done', 'tree'] as const;

export type Npc = Record<string, unknown> & {
  track?: Record<string, unknown>;
  done?: number;
  tree?: { id: string; wrote: Record<string, string> };
};

export const isNpcId = (id: string): boolean => /^[\w-]{1,64}$/.test(id);

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

async function readAll(env: Env, folder: string): Promise<[string, Npc][]> {
  const keys = await keysUnder(env, folder);
  const files = await Promise.all(keys.map((key) => readStored<Npc>(env, key)));
  return files.flatMap((file, i) => (file === null ? [] : [[keys[i].slice(folder.length), file.value] as [string, Npc]]));
}

export async function listNpcs(env: Env): Promise<Record<string, Npc>> {
  return Object.fromEntries(await readAll(env, FOLDER));
}

/** What was deleted in the last 30 days, by name only. Anything older is thrown away here. */
export async function listDeletedNpcs(env: Env): Promise<{ id: string; name: string }[]> {
  const all = await readAll(env, DELETED);
  const old = all.filter(([, npc]) => Date.now() - Number(npc['gone'] ?? 0) > KEPT_FOR);
  for (const [id, npc] of old) {
    for (const each of ['pdf', 'oldPdf']) {
      const file = npc.track?.[each];
      if (isObject(file) && isNpcId(String(file['id']))) await removePdf(env, String(file['id']));
    }
    await env.WORLD_BUCKET.delete(DELETED + id);
  }
  return all
    .filter((each) => !old.includes(each))
    .sort(([, a], [, b]) => Number(b['gone']) - Number(a['gone']))
    .map(([id, npc]) => ({ id, name: typeof npc['name'] === 'string' ? npc['name'] : '' }));
}

export const readNpc = (env: Env, id: string): Promise<Stored<Npc> | null> => readStored<Npc>(env, FOLDER + id);

/**
 * Changes one NPC, however many devices save at once. `change` gets what is stored now and
 * returns what to store, or null to leave it.
 */
export async function changeNpc(env: Env, id: string, change: (now: Npc) => Npc | null): Promise<Npc | null> {
  for (let tries = 0; tries < 5; tries++) {
    const now = await readNpc(env, id);
    if (now === null) return null;
    const next = change(now.value);
    if (next === null) return now.value;
    if (await writeStored(env, FOLDER + id, next, now.etag)) return next;
  }
  throw new Error('That NPC is being saved too often.');
}

function parsed(text: string): Record<string, unknown> | string {
  if (text.length > MAX_LENGTH) return 'That NPC is too large.';
  try {
    const value: unknown = JSON.parse(text);
    return isObject(value) ? value : 'That is not an NPC.';
  } catch {
    return 'That is not an NPC.';
  }
}

/**
 * Saves a whole NPC. A page that was open since before the tracker existed doesn't send what
 * the tracker keeps, so that stays as it was. Returns what is wrong with it, or null once saved.
 */
export async function saveNpc(env: Env, id: string, text: string): Promise<string | null> {
  const npc = parsed(text);
  if (typeof npc === 'string') return npc;
  const saved = await changeNpc(env, id, (now) => {
    const kept = Object.fromEntries(BESIDE.filter((key) => key in now).map((key) => [key, now[key]]));
    return { ...kept, ...npc };
  });
  if (saved === null) await writeStored(env, FOLDER + id, npc);
  return null;
}

/**
 * Saves only what changed: the character, some of the tracker's fields, or whether it is
 * finished. What isn't sent stays as it is.
 */
export async function patchNpc(env: Env, id: string, text: string): Promise<[number, string] | Npc> {
  const patch = parsed(text);
  if (typeof patch === 'string') return [400, patch];
  const { build, track, done } = patch;
  const wrong = [build, track].some((each) => each !== undefined && !isObject(each));
  if (wrong || (done !== undefined && done !== null && typeof done !== 'number')) return [400, 'That is not an NPC.'];
  const saved = await changeNpc(env, id, (now) => {
    const beside = Object.fromEntries(BESIDE.filter((key) => key in now).map((key) => [key, now[key]])) as Npc;
    const next: Npc = isObject(build) ? { ...build, ...beside } : { ...now };
    if (isObject(build)) for (const key of BESIDE) if (!(key in beside)) delete next[key];
    if (isObject(track)) next.track = { ...now.track, ...track };
    if (done === null) delete next.done;
    if (typeof done === 'number') next.done = done;
    return next;
  });
  return saved ?? [404, 'There is no such NPC.'];
}

/** Puts it aside for 30 days. */
export async function removeNpc(env: Env, id: string): Promise<void> {
  const npc = await readNpc(env, id);
  if (npc === null) return;
  await writeStored(env, DELETED + id, { ...npc.value, gone: Date.now() });
  await env.WORLD_BUCKET.delete(FOLDER + id);
}

export async function restoreNpc(env: Env, id: string): Promise<boolean> {
  const npc = await readStored<Npc>(env, DELETED + id);
  if (npc === null) return false;
  const { gone: _gone, ...rest } = npc.value;
  // Somebody may have saved it again in the meantime, from a page that was still open.
  if ((await readNpc(env, id)) === null) await writeStored(env, FOLDER + id, rest);
  await env.WORLD_BUCKET.delete(DELETED + id);
  return true;
}

/* The NPCs' own PDF sheets. */

/** Returns what is wrong with it, or null once saved. */
export async function savePdf(env: Env, id: string, file: ArrayBuffer): Promise<string | null> {
  if (file.byteLength > MAX_PDF) return 'That file is over 25 MB.';
  const start = new TextDecoder('latin1').decode(file.slice(0, 1024));
  if (!start.includes('%PDF-')) return 'That is not a PDF.';
  await env.WORLD_BUCKET.put(PDFS + id, file, { httpMetadata: { contentType: 'application/pdf' } });
  return null;
}

export async function removePdf(env: Env, id: string): Promise<void> {
  await env.WORLD_BUCKET.delete(PDFS + id);
}

/** A PDF as a page of its own, so that it opens at once in the browser's viewer. */
export async function openPdf(env: Env, id: string): Promise<Response | null> {
  const file = isNpcId(id) ? await env.WORLD_BUCKET.get(PDFS + id) : null;
  if (file === null) return null;
  return new Response(await file.arrayBuffer(), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline',
      'Cache-Control': 'private, no-cache',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/* The tracker's own settings: the player characters and the GM's own wording. */

export interface TrackerSettings {
  /** `gone` keeps the ratings of a character who left the game. */
  people: { id: string; name: string; gone?: true }[];
  words: Record<string, string>;
}

/** Every player with a login is there from the start, and a new one appears by itself. */
export async function readTracker(env: Env, players: readonly { id: string; name: string }[]): Promise<TrackerSettings> {
  const saved = (await readStored<TrackerSettings>(env, SETTINGS))?.value ?? { people: [], words: {} };
  const missing = players.filter(({ id }) => !saved.people.some((person) => person.id === id));
  return { people: [...saved.people, ...missing.map(({ id, name }) => ({ id, name }))], words: saved.words };
}

export async function saveTracker(env: Env, body: Record<string, unknown> | null): Promise<string | null> {
  const people = Array.isArray(body?.['people']) ? (body['people'] as unknown[]) : null;
  const words = body?.['words'];
  if (people === null || people.length > 60 || !isObject(words)) return 'That did not work. Try again.';
  const clean = people.filter(isObject).map(({ id, name, gone }) => ({
    id: String(id),
    name: String(name).trim().slice(0, 80),
    ...(gone === true ? { gone: true as const } : {}),
  }));
  if (clean.some(({ id, name }) => !isNpcId(id) || id === 'group' || name === '')) return 'Everyone needs a name.';
  const kept = Object.fromEntries(
    Object.entries(words)
      .filter(([key, text]) => key.length < 40 && typeof text === 'string' && text.trim() !== '')
      .slice(0, 300)
      .map(([key, text]) => [key, String(text).slice(0, 600)]),
  );
  await writeStored(env, SETTINGS, { people: clean, words: kept });
  return null;
}
