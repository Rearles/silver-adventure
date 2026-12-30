import { DurableObject } from 'cloudflare:workers';
import type { Env } from './env';

const MAX_FAILURES = 8;
const LOCKOUT_MS = 10 * 60 * 1000;

interface Failures {
  count: number;
  until: number;
}

/**
 * Two small jobs that need one shared place:
 *
 * - One instance per world tells open browsers that something was saved. It never
 *   sends the content, because each player may see something different: every
 *   browser fetches its own version with its own sign-in.
 * - The `sign-in` instance counts wrong passwords.
 */
export class WorldRoom extends DurableObject<Env> {
  async fetch(request: Request): Promise<Response> {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected a WebSocket upgrade', { status: 426 });
    }
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async announce(kind: 'people' | 'events' | 'lore' | 'nations'): Promise<void> {
    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.send(JSON.stringify({ kind }));
      } catch {
        // Already gone.
      }
    }
  }

  async isLockedOut(who: string): Promise<boolean> {
    const failures = await this.ctx.storage.get<Failures>(who);
    return failures !== undefined && failures.count >= MAX_FAILURES && failures.until > Date.now();
  }

  async recordFailure(who: string): Promise<void> {
    const failures = await this.ctx.storage.get<Failures>(who);
    const count = failures !== undefined && failures.until > Date.now() ? failures.count + 1 : 1;
    await this.ctx.storage.put<Failures>(who, { count, until: Date.now() + LOCKOUT_MS });
    // Forget everything once nobody has failed for a while.
    await this.ctx.storage.setAlarm(Date.now() + LOCKOUT_MS);
  }

  async clearFailures(who: string): Promise<void> {
    await this.ctx.storage.delete(who);
  }

  async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll();
  }

  // Browsers only listen, but the runtime expects these handlers.
  async webSocketMessage(): Promise<void> {}
  async webSocketClose(): Promise<void> {}
}
