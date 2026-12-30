import { Injectable, inject, signal } from '@angular/core';
import type { Nation, WorldNationsFile } from '../models/nations';
import { SessionService } from './session.service';

/** The GM's list of nations and houses, including houses nobody has been added to yet. */
@Injectable({ providedIn: 'root' })
export class NationsService {
  private readonly session = inject(SessionService);
  private readonly _nations = signal<Nation[]>([]);
  private readonly _dirty = signal<boolean>(false);
  private readonly _loading = signal<boolean>(false);
  private readonly _error = signal<string | null>(null);
  private world = 'world';

  readonly nations = this._nations.asReadonly();
  readonly dirty = this._dirty.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  /** Players never load this: a house they haven't heard of would be a giveaway. */
  async load(world = 'world', discardLocalEdits = false): Promise<void> {
    this.world = world;
    this._error.set(null);
    if (!this.session.isGm()) return;

    const draft = discardLocalEdits ? null : this.readDraft();
    if (draft !== null) {
      this._nations.set(draft);
      this._dirty.set(true);
      return;
    }
    const token = this.session.token();
    this._loading.set(true);
    try {
      const list = await this.fetchList();
      if (this.session.token() !== token) return;
      this._nations.set(list);
      this._dirty.set(false);
      this.clearDraft();
    } catch (cause) {
      this._error.set(cause instanceof Error ? cause.message : String(cause));
    } finally {
      if (this.session.token() === token) this._loading.set(false);
    }
  }

  /** Another of the GM's devices saved the list. */
  async refresh(): Promise<void> {
    const token = this.session.token();
    if (this._dirty() || !this.session.isGm()) return;
    try {
      const list = await this.fetchList();
      if (!this._dirty() && this.session.token() === token) this._nations.set(list);
    } catch {
      // The next load catches up.
    }
  }

  set(nations: Nation[]): void {
    this._nations.set(nations);
    this._dirty.set(true);
    try {
      localStorage.setItem(this.draftKey(), this.serialize());
    } catch {
      // A full or unavailable localStorage must not break editing.
    }
  }

  serialize(): string {
    const file: WorldNationsFile = { nations: this._nations() };
    return `${JSON.stringify(file, null, 2)}\n`;
  }

  markSaved(saved: string): void {
    if (this.serialize() !== saved) return;
    this._dirty.set(false);
    this.clearDraft();
  }

  revert(): Promise<void> {
    this.clearDraft();
    return this.load(this.world, true);
  }

  reset(): void {
    this._nations.set([]);
    this._dirty.set(false);
    this._error.set(null);
    this._loading.set(false);
  }

  private async fetchList(): Promise<Nation[]> {
    const response = await fetch(`/api/world/${encodeURIComponent(this.world)}/nations`, {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${this.session.token()}` },
    });
    if (response.status === 401) this.session.clear();
    if (!response.ok) throw new Error(`the houses responded ${response.status}`);
    const { nations } = (await response.json()) as Partial<WorldNationsFile>;
    if (!Array.isArray(nations)) throw new Error('the houses could not be read');
    return nations;
  }

  private draftKey(): string {
    return `player-site:nations:${this.world}`;
  }

  private readDraft(): Nation[] | null {
    try {
      const raw = localStorage.getItem(this.draftKey());
      const list = raw === null ? null : (JSON.parse(raw) as WorldNationsFile).nations;
      return Array.isArray(list) ? list : null;
    } catch {
      return null;
    }
  }

  private clearDraft(): void {
    try {
      localStorage.removeItem(this.draftKey());
    } catch {
      // Ignore.
    }
  }
}
