import { Injectable, computed, inject, signal } from '@angular/core';
import type { NewsItem, NewsKind } from '../models/news';
import { SessionService } from './session.service';
import { TreeDataService } from './tree-data.service';

/** What is new to the signed-in player. Kept by the site, so it follows them between devices. */
@Injectable({ providedIn: 'root' })
export class NewsService {
  private readonly session = inject(SessionService);
  private readonly treeData = inject(TreeDataService);
  private readonly _items = signal<NewsItem[]>([]);
  readonly items = this._items.asReadonly();

  private readonly marks = computed(
    () => new Map(this._items().map((item) => [`${item.kind}:${item.id}`, item.changed ? 'changed' : 'new to you'])),
  );

  /** One request at a time, so two quick taps can't overwrite each other on the server. */
  private queue: Promise<void> = Promise.resolve();
  private timer: ReturnType<typeof setTimeout> | null = null;

  markFor(kind: NewsKind, id: string): string | null {
    return this.marks().get(`${kind}:${id}`) ?? null;
  }

  /** People, events and pages usually arrive together: one look for all three. */
  loadSoon(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.send('GET'), 200);
  }

  markSeen(kind: NewsKind, id: string): void {
    if (this.markFor(kind, id) === null) return;
    this._items.update((items) => items.filter((item) => item.kind !== kind || item.id !== id));
    this.send('POST', { seen: [`${kind}:${id}`] });
  }

  markAllSeen(): void {
    this._items.set([]);
    this.send('POST', { seen: null });
  }

  reset(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this._items.set([]);
  }

  private send(method: 'GET' | 'POST', body?: unknown): void {
    const token = this.session.token();
    this.queue = this.queue.then(async () => {
      if (token === null || this.session.token() !== token) return;
      try {
        const response = await fetch(`/api/world/${encodeURIComponent(this.treeData.world())}/news`, {
          method,
          cache: 'no-store',
          headers: { Authorization: `Bearer ${token}` },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
        const { news } = (await response.json()) as { news?: NewsItem[] };
        if (method === 'GET' && this.session.token() === token && Array.isArray(news)) this._items.set(news);
      } catch {
        // Markers are a nicety: the next visit catches up.
      }
    });
  }
}
