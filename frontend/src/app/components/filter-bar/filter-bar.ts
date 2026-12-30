import { Component, computed, inject, signal } from '@angular/core';
import { houseLabel } from '../../models/labels';
import { TreeDataService } from '../../services/tree-data.service';
import { ViewModeService } from '../../services/view-mode.service';

/**
 * Nation/house filter for the tree and timeline.
 *
 * Writes to the shared `ViewModeService`, so the tree and the timeline react
 * together. It reports the adjacent count explicitly, because "12 people + 3
 * related from outside" explains the dimmed cards on the chart far better than
 * a single total would.
 */
@Component({
  selector: 'app-filter-bar',
  imports: [],
  templateUrl: './filter-bar.html',
  styleUrl: './filter-bar.scss',
})
export class FilterBar {
  private readonly treeData = inject(TreeDataService);
  private readonly viewMode = inject(ViewModeService);

  readonly filter = this.viewMode.filter;
  readonly nations = this.treeData.nations;
  readonly houses = this.treeData.houses;

  /** Makes a plain click add to the selection. */
  readonly combining = signal<boolean>(false);

  readonly coreCount = computed<number>(
    () => this.treeData.filteredPeople().filter((entry) => entry.tier === 'core').length,
  );
  readonly adjacentCount = computed<number>(
    () => this.treeData.filteredPeople().filter((entry) => entry.tier === 'adjacent').length,
  );
  readonly houseLabel = houseLabel;

  /** The two choices as drop-down lists, for small screens. */
  readonly lists = computed(() => [
    {
      label: 'Nation',
      names: this.nations(),
      chosen: this.filter().nations,
      text: (name: string) => name,
      pick: (name: string | null) =>
        name !== null && this.combining() ? this.viewMode.toggleNation(name) : this.viewMode.jumpToNation(name),
    },
    {
      label: 'House',
      names: this.houses(),
      chosen: this.filter().houses,
      text: houseLabel,
      pick: (name: string | null) =>
        name !== null && this.combining() ? this.viewMode.toggleHouse(name) : this.viewMode.jumpToHouse(name),
    },
  ]);

  onPick(pick: (name: string | null) => void, list: HTMLSelectElement): void {
    if (list.value !== 'several') pick(list.value === '' ? null : list.value.slice(1));
  }

  /**
   * Plain click jumps (replaces the selection with just this nation, or clears
   * everything for the "All" chip); Ctrl/Cmd-click toggles it into/out of the
   * current selection instead, so several timelines can be viewed combined.
   */
  onNationClick(event: MouseEvent, nation: string | null): void {
    if (nation !== null && (this.combining() || event.ctrlKey || event.metaKey)) {
      this.viewMode.toggleNation(nation);
    } else {
      this.viewMode.jumpToNation(nation);
    }
  }

  onHouseClick(event: MouseEvent, house: string | null): void {
    if (house !== null && (this.combining() || event.ctrlKey || event.metaKey)) {
      this.viewMode.toggleHouse(house);
    } else {
      this.viewMode.jumpToHouse(house);
    }
  }

  onClear(): void {
    this.viewMode.clearFilter();
  }
}
