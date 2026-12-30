import { Injectable, computed, inject, signal } from '@angular/core';
import { SessionService } from './session.service';

type GmOnly = typeof import('./gm-only');

/** The buttons to the Character Creator and its premise, and the numbers on them. */
@Injectable({ providedIn: 'root' })
export class CreatorsService {
  private readonly session = inject(SessionService);

  private readonly loaded = signal<GmOnly | null>(null);
  /** Null for a player, whose browser never loads it. */
  readonly gmOnly = computed(() => (this.session.isGm() ? this.loaded() : null));
  readonly words = computed(() => this.gmOnly()?.GM_WORDS ?? null);

  /** False until the GM opens the Character Creator for this player. */
  readonly open = signal(false);
  readonly waiting = signal(0);
  readonly premiseIsNew = signal(false);

  reset(): void {
    this.open.set(false);
    this.waiting.set(0);
    this.premiseIsNew.set(false);
  }

  /** Runs on every sign-in. */
  async load(): Promise<void> {
    const token = this.session.token();
    const headers = { Authorization: `Bearer ${token}` };
    if (this.session.isGm()) {
      this.loaded.set(await import('./gm-only'));
      // Lets this browser open the pages that are for the GM alone.
      void fetch('/api/gm-pages', { method: 'POST', headers }).catch(() => undefined);
    }
    try {
      const response = await fetch('/api/waiting', { cache: 'no-store', headers });
      const { open, characters, premise } = (await response.json()) as Record<string, unknown>;
      if (!response.ok || this.session.token() !== token) return;
      this.open.set(open === true);
      this.waiting.set(typeof characters === 'number' ? characters : 0);
      this.premiseIsNew.set(premise === true);
    } catch {
      // The buttons appear the next time the site can be reached.
    }
  }
}
