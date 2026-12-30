import { Injectable, computed, inject, signal } from '@angular/core';
import type { DynastyEvent } from '../models/dynasty-event';
import {
  EMPTY_WORLD_FILTER,
  UNBOUNDED_YEARS,
  type WorldFilter,
  type YearRange,
} from '../models/world';
import { SessionService } from './session.service';

export type ViewMode = 'gm' | 'player';

/**
 * The one shared switchboard for view mode, filtering, and cross-component
 * selection.
 *
 * The tree, the timeline, and dossier access all read from here, so they can
 * never drift out of sync — there is deliberately no second toggle to keep in
 * step. It injects only `SessionService` (a plain token holder, no data-fetch
 * dependencies of its own) — never the tree/timeline data stores — so there's
 * no cycle risk; callers still hand it the little they need (an event's
 * related person ids, for instance) rather than it reaching into the stores.
 */
@Injectable({ providedIn: 'root' })
export class ViewModeService {
  private readonly session = inject(SessionService);

  private readonly _viewingAs = signal<string | null>(null);
  /** The player whose view the GM is checking, or null for the GM's own view. */
  readonly viewingAs = this._viewingAs.asReadonly();

  readonly mode = computed<ViewMode>(() =>
    this.session.isGm() && this._viewingAs() === null ? 'gm' : 'player',
  );
  readonly isGmView = computed(() => this.mode() === 'gm');
  readonly isPlayerPreview = computed(() => this.mode() === 'player');

  private readonly _filter = signal<WorldFilter>(EMPTY_WORLD_FILTER);
  readonly filter = this._filter.asReadonly();

  private readonly _yearRange = signal<YearRange>(UNBOUNDED_YEARS);
  readonly yearRange = this._yearRange.asReadonly();

  private readonly _selectedPersonId = signal<string | null>(null);
  /** Selecting a person narrows the timeline to that person's events. */
  readonly selectedPersonId = this._selectedPersonId.asReadonly();

  private readonly _selectedEventId = signal<string | null>(null);
  readonly selectedEventId = this._selectedEventId.asReadonly();

  private readonly _highlightedPersonIds = signal<ReadonlySet<string>>(new Set<string>());
  /** People the tree should highlight and scroll to, set by clicking an event. */
  readonly highlightedPersonIds = this._highlightedPersonIds.asReadonly();

  /**
   * Shows the GM what one player sees, or returns to the GM's view with null. Selection
   * and filters are cleared: they may point at things the player can't see.
   */
  viewAs(playerId: string | null): void {
    this._viewingAs.set(playerId);
    this.clearSelection();
    this.clearFilter();
  }

  setFilter(filter: WorldFilter): void {
    this._filter.set(filter);
  }

  /** Shows one nation, or everything for null. Houses are parts of nations, so they start over. */
  jumpToNation(nation: string | null): void {
    this._filter.set(nation === null ? EMPTY_WORLD_FILTER : { nations: [nation], houses: [] });
  }

  /** Narrows to one house, or back to the whole of the chosen nations for null. */
  jumpToHouse(house: string | null): void {
    this._filter.update(({ nations }) => ({ nations, houses: house === null ? [] : [house] }));
  }

  /** Combining: adds or removes one nation. The houses listed change with it, so they start over. */
  toggleNation(nation: string): void {
    this._filter.update(({ nations }) => ({
      nations: nations.includes(nation) ? nations.filter((n) => n !== nation) : [...nations, nation],
      houses: [],
    }));
  }

  toggleHouse(house: string): void {
    this._filter.update((current) => ({
      ...current,
      houses: current.houses.includes(house)
        ? current.houses.filter((h) => h !== house)
        : [...current.houses, house],
    }));
  }

  clearFilter(): void {
    this._filter.set(EMPTY_WORLD_FILTER);
  }

  setYearRange(range: YearRange): void {
    this._yearRange.set(range);
  }

  clearYearRange(): void {
    this._yearRange.set(UNBOUNDED_YEARS);
  }

  /** Tree → timeline: selecting a person filters the timeline to their events. */
  selectPerson(personId: string | null): void {
    this._selectedPersonId.set(personId);
    // A fresh person selection supersedes any event-driven highlight.
    this._selectedEventId.set(null);
    this._highlightedPersonIds.set(new Set<string>());
  }

  /** Timeline → tree: selecting an event highlights the people it involves. */
  selectEvent(event: Pick<DynastyEvent, 'id' | 'relatedPersonIds'> | null): void {
    if (event === null) {
      this._selectedEventId.set(null);
      this._highlightedPersonIds.set(new Set<string>());
      return;
    }
    this._selectedEventId.set(event.id);
    this._highlightedPersonIds.set(new Set(event.relatedPersonIds));
  }

  clearSelection(): void {
    this._selectedPersonId.set(null);
    this._selectedEventId.set(null);
    this._highlightedPersonIds.set(new Set<string>());
  }
}
