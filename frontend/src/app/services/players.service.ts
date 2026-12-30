import { Injectable, inject, signal } from '@angular/core';
import type { PlayerInfo } from '../models/player';
import { SessionService } from './session.service';

/** The GM's list of player logins. */
@Injectable({ providedIn: 'root' })
export class PlayersService {
  private readonly session = inject(SessionService);
  private readonly _players = signal<PlayerInfo[]>([]);
  readonly players = this._players.asReadonly();

  load(): Promise<string | null> {
    return this.request('/api/players', 'GET');
  }

  /** Adds a player when `id` is null. A blank password leaves the current one alone. */
  save(id: string | null, name: string, password: string): Promise<string | null> {
    return this.request('/api/players', 'POST', { id, name, password });
  }

  remove(id: string): Promise<string | null> {
    return this.request(`/api/players/${encodeURIComponent(id)}`, 'DELETE');
  }

  reset(): void {
    this._players.set([]);
  }

  /** Returns a message to show, or null when it worked. */
  private async request(path: string, method: string, body?: unknown): Promise<string | null> {
    try {
      const response = await fetch(path, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.session.token()}` },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      const result = (await response.json()) as { players?: PlayerInfo[]; error?: string };
      if (response.status === 401) this.session.clear();
      if (!response.ok || result.players === undefined) return result.error ?? 'That did not work. Try again.';
      this._players.set(result.players);
      return null;
    } catch {
      return 'Could not reach the site. Try again.';
    }
  }
}
