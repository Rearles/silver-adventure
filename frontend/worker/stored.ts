import type { Env } from './env';

/** A JSON file in the bucket, with the mark that says which version of it was read. */
export interface Stored<T> {
  value: T;
  etag: string;
}

export async function readStored<T>(env: Env, key: string): Promise<Stored<T> | null> {
  const file = await env.WORLD_BUCKET.get(key);
  return file === null ? null : { value: JSON.parse(await file.text()) as T, etag: file.etag };
}

/**
 * Saves a JSON file. With `over`, it is saved only if nobody else saved it since that version
 * was read. Returns false when somebody did.
 */
export async function writeStored(env: Env, key: string, value: unknown, over?: string): Promise<boolean> {
  const done = await env.WORLD_BUCKET.put(
    key,
    JSON.stringify(value),
    over === undefined ? undefined : { onlyIf: { etagMatches: over } },
  );
  return done !== null;
}

/** Every key that starts with `prefix`, however many pages the list has. */
export async function keysUnder(env: Env, prefix: string): Promise<string[]> {
  const keys: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await env.WORLD_BUCKET.list({ prefix, cursor });
    keys.push(...page.objects.map(({ key }) => key));
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor !== undefined);
  return keys;
}
