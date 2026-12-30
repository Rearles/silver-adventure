import type { Env } from '../env';
import { WorldRoom } from '../world-room';

/** Enough of Cloudflare, in memory, to run the real Worker code in tests. */
export function fakeEnv(settings: Pick<Env, 'GM_PASSWORD' | 'SESSION_SECRET' | 'PLAYERS'>) {
  const files = new Map<string, string>();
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

  const env = {
    ...settings,
    WORLD_BUCKET: {
      get: async (key: string) => (files.has(key) ? { text: async () => files.get(key) } : null),
      put: async (key: string, value: string) => void files.set(key, value),
    },
    WORLD_ROOM: {
      idFromName: (name: string) => name,
      get: (name: string) => {
        if (!rooms.has(name)) rooms.set(name, newRoom());
        return rooms.get(name);
      },
    },
  } as unknown as Env;

  return { env, files, announcements };
}
