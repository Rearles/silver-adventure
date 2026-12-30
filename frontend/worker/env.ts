import type { WorldRoom } from './world-room';

/**
 * Settings available to the Worker. The bindings and PLAYERS come from
 * wrangler.jsonc. GM_PASSWORD and SESSION_SECRET are set with `wrangler secret put`
 * and must never be committed.
 */
export interface Env {
  WORLD_BUCKET: R2Bucket;
  WORLD_ROOM: DurableObjectNamespace<WorldRoom>;
  /** The built site: pages, scripts and pictures. */
  ASSETS: Fetcher;
  GM_PASSWORD: string;
  SESSION_SECRET: string;
  /** Comma-separated names of the players to start with. */
  PLAYERS?: string;
}
