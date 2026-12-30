import { Component, computed, inject, output, signal } from '@angular/core';
import type { Nation } from '../../models/nations';
import { NationsService } from '../../services/nations.service';
import { TimelineDataService } from '../../services/timeline-data.service';
import { TreeDataService } from '../../services/tree-data.service';
import { ViewModeService } from '../../services/view-mode.service';

/** Where the GM names the nations and the houses in each. Everything else picks from this. */
@Component({
  selector: 'app-nations-editor',
  imports: [],
  templateUrl: './nations-editor.html',
  styleUrl: './nations-editor.scss',
})
export class NationsEditor {
  private readonly nationsData = inject(NationsService);
  private readonly treeData = inject(TreeDataService);
  private readonly timelineData = inject(TimelineDataService);
  private readonly viewMode = inject(ViewModeService);

  readonly closed = output<void>();
  readonly nations = this.treeData.nationTree;
  readonly message = signal<string>('');

  private readonly counts = computed(() => {
    const counts = new Map<string, number>();
    for (const { house } of this.treeData.gmPeople()) counts.set(house, (counts.get(house) ?? 0) + 1);
    return counts;
  });

  peopleIn(house: string): number {
    return this.counts().get(house) ?? 0;
  }

  /** Turns down blanks and repeats, ignoring capitals and a leading "House". */
  private problem(name: string, taken: readonly string[]): string | null {
    const plain = (text: string) => text.trim().replace(/^house\s+/i, '').toLowerCase();
    if (plain(name) === '') return 'Enter a name.';
    return taken.some((other) => plain(other) === plain(name)) ? `There already is a ${name.trim()}.` : null;
  }

  private allHouses(): string[] {
    return this.nations().flatMap(({ houses }) => houses);
  }

  private save(nations: Nation[], done: string): void {
    this.nationsData.set(nations);
    this.message.set(`${done} Use Save at the top to keep it.`);
  }

  addNation(field: HTMLInputElement): void {
    const name = field.value.trim();
    const problem = this.problem(name, this.nations().map((nation) => nation.name));
    if (problem !== null) return this.message.set(problem);
    this.save([...this.nations(), { name, houses: [] }], `Added ${name}.`);
    field.value = '';
  }

  addHouse(nation: Nation, field: HTMLInputElement): void {
    const name = field.value.trim();
    const problem = this.problem(name, this.allHouses());
    if (problem !== null) return this.message.set(problem);
    this.save(
      this.nations().map((n) => (n.name === nation.name ? { ...n, houses: [...n.houses, name] } : n)),
      `Added ${name} to ${nation.name}.`,
    );
    field.value = '';
  }

  renameNation(nation: Nation, field: HTMLInputElement): void {
    const name = field.value.trim();
    if (name === nation.name) return;
    const others = this.nations().map((n) => n.name).filter((n) => n !== nation.name);
    const problem = this.problem(name, others);
    if (problem !== null) {
      field.value = nation.name;
      return this.message.set(problem);
    }
    const next = this.nations().map((n) => (n.name === nation.name ? { ...n, name } : n));
    this.viewMode.clearFilter();
    this.treeData.updateWhere((person) => person.nation === nation.name, { nation: name });
    this.timelineData.renameTag('nations', nation.name, name);
    this.save(next, `Renamed ${nation.name} to ${name}.`);
  }

  renameHouse(nation: Nation, house: string, field: HTMLInputElement): void {
    const name = field.value.trim();
    if (name === house) return;
    const problem = this.problem(name, this.allHouses().filter((other) => other !== house));
    if (problem !== null) {
      field.value = house;
      return this.message.set(problem);
    }
    const next = this.nations().map((n) =>
      n.name === nation.name ? { ...n, houses: n.houses.map((h) => (h === house ? name : h)) } : n,
    );
    this.viewMode.clearFilter();
    this.treeData.updateWhere((person) => person.house === house, { house: name });
    this.timelineData.renameTag('houses', house, name);
    this.save(next, `Renamed ${house} to ${name}.`);
  }

  /** Everyone in the house goes with it. */
  moveHouse(house: string, to: string): void {
    const next = this.nations().map((n) => ({
      ...n,
      houses: [...n.houses.filter((h) => h !== house), ...(n.name === to ? [house] : [])],
    }));
    this.viewMode.clearFilter();
    this.treeData.updateWhere((person) => person.house === house, { nation: to });
    this.save(next, `Moved ${house} to ${to}.`);
  }

  removeHouse(house: string): void {
    this.viewMode.clearFilter();
    this.save(
      this.nations().map((n) => ({ ...n, houses: n.houses.filter((h) => h !== house) })),
      `Removed ${house}.`,
    );
  }

  removeNation(nation: Nation): void {
    this.viewMode.clearFilter();
    this.save(this.nations().filter((n) => n.name !== nation.name), `Removed ${nation.name}.`);
  }
}
