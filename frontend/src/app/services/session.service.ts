import { Injectable, computed, signal } from '@angular/core';

const STORAGE_KEY = 'player-site:session';

interface Session {
  token: string;
  role: 'gm' | 'player';
  name: string;
}

/**
 * Who is signed in on this browser. This only decides what to draw: the Worker checks
 * the token on every request and decides what to send.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly session = signal<Session | null>(readStored());

  readonly token = computed(() => this.session()?.token ?? null);
  readonly name = computed(() => this.session()?.name ?? '');
  readonly isGm = computed(() => this.session()?.role === 'gm');

  /** Returns a message to show, or null once signed in. */
  async signIn(name: string, password: string): Promise<string | null> {
    try {
      const response = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, password }),
      });
      const body = (await response.json()) as Session & { error?: string };
      if (!response.ok) return body.error ?? 'Could not sign in.';
      this.set({ token: body.token, role: body.role, name: body.name });
      return null;
    } catch {
      return 'Could not reach the site. Check your connection and try again.';
    }
  }

  set(session: Session): void {
    this.session.set(session);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Without storage, a reload just asks for the password again.
    }
  }

  clear(): void {
    // Also closes the pages that only the GM's browser may open.
    if (this.isGm()) void fetch('/api/sign-out', { method: 'POST' })?.catch(() => undefined);
    this.session.set(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing was stored.
    }
  }
}

function readStored(): Session | null {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Session | null;
    return typeof stored?.token === 'string' ? stored : null;
  } catch {
    return null;
  }
}
