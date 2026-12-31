import type { Env } from '../env';
import { WorldRoom } from '../world-room';

/** Enough of Cloudflare, in memory, to run the real Worker code in tests. */
export function fakeEnv(settings: Pick<Env, 'GM_PASSWORD' | 'SESSION_SECRET' | 'PLAYERS'>) {
  const files = new Map<string, string>();
  /** The built site, by address. */
  const pages = new Map<string, string>();
  const rooms = new Map<string, WorldRoom>();
  const announcements: string[] = [];

  const newRoom = (): WorldRoom => {
    const values = new Map<string, unknown>();
    const ctx = {
      getWebSockets: () => [{ send: (message: string) => announcements.push(message) }],
      storage: {
        get: async (key: string) => values.get(key),
        put: async (key: string, value: unknown) => void values.set(key, value),
        delete: async (key: string) => values.delete(key),
        deleteAll: async () => values.clear(),
        setAlarm: async () => {},
      },
    };
    return new WorldRoom(ctx as unknown as DurableObjectState, env);
  };

  // Like R2: every saved version has a mark, and a save can insist on the version it read.
  const marks = new Map<string, string>();
  let saves = 0;

  const env = {
    ...settings,
    ASSETS: {
      fetch: async (request: Request) => {
        const path = new URL(request.url).pathname;
        return pages.has(path) ? new Response(pages.get(path)) : new Response('', { status: 404 });
      },
    },
    WORLD_BUCKET: {
      get: async (key: string) => (files.has(key) ? { text: async () => files.get(key), arrayBuffer: async () => new TextEncoder().encode(files.get(key)).buffer, etag: marks.get(key) ?? 'first' } : null),
      put: async (key: string, given: string | ArrayBuffer, options?: { onlyIf?: { etagMatches?: string } }) => {
        const value = typeof given === 'string' ? given : new TextDecoder().decode(given);
        const wanted = options?.onlyIf?.etagMatches;
        if (wanted !== undefined && wanted !== (marks.get(key) ?? 'first')) return null;
        files.set(key, value);
        marks.set(key, String((saves += 1)));
        return {};
      },
      delete: async (key: string) => void files.delete(key),
      // Two at a time, so that paging is tried out too.
      list: async ({ prefix, cursor }: { prefix: string; cursor?: string }) => {
        const keys = [...files.keys()].filter((key) => key.startsWith(prefix)).sort();
        const from = Number(cursor ?? 0);
        const objects = keys.slice(from, from + 2).map((key) => ({ key }));
        return from + 2 < keys.length
          ? { objects, truncated: true, cursor: String(from + 2) }
          : { objects, truncated: false };
      },
    },
    WORLD_ROOM: {
      idFromName: (name: string) => name,
      get: (name: string) => {
        if (!rooms.has(name)) rooms.set(name, newRoom());
        return rooms.get(name);
      },
    },
  } as unknown as Env;

  return { env, files, pages, announcements };
}
