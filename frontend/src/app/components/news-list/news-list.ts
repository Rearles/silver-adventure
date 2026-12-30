import { Component, computed, inject, output } from '@angular/core';
import type { NewsItem } from '../../models/news';
import { LoreDataService } from '../../services/lore-data.service';
import { LoreUiService } from '../../services/lore-ui.service';
import { NewsService } from '../../services/news.service';
import { TimelineDataService } from '../../services/timeline-data.service';
import { TreeDataService } from '../../services/tree-data.service';
import { ViewModeService } from '../../services/view-mode.service';

/** Everything a player hasn't looked at yet. Tapping one goes to it. */
@Component({
  selector: 'app-news-list',
  imports: [],
  templateUrl: './news-list.html',
  styleUrl: './news-list.scss',
})
export class NewsList {
  private readonly news = inject(NewsService);
  private readonly treeData = inject(TreeDataService);
  private readonly timelineData = inject(TimelineDataService);
  private readonly loreData = inject(LoreDataService);
  private readonly loreUi = inject(LoreUiService);
  private readonly viewMode = inject(ViewModeService);

  readonly closed = output<void>();
  /** The event's text is on the timeline, which a small screen may not be showing. */
  readonly eventOpened = output<void>();

  readonly rows = computed(() =>
    this.news.items().flatMap((item) => {
      const name =
        item.kind === 'person'
          ? this.treeData.displayPeople().find(({ id }) => id === item.id)?.name
          : item.kind === 'event'
            ? this.timelineData.displayEvents().find(({ id }) => id === item.id)?.title
            : this.loreData.displayLore().find(({ id }) => id === item.id)?.title;
      return name === undefined ? [] : [{ item, name }];
    }),
  );

  onOpen(item: NewsItem): void {
    this.closed.emit();
    // The filters could be hiding it.
    this.viewMode.clearFilter();
    this.viewMode.clearYearRange();
    if (item.kind === 'person') this.viewMode.selectPerson(item.id);
    if (item.kind === 'lore') this.loreUi.open(item.id);
    if (item.kind === 'event') {
      this.eventOpened.emit();
      this.viewMode.selectPerson(null);
      this.viewMode.selectEvent(this.timelineData.displayEvents().find(({ id }) => id === item.id) ?? null);
    }
  }

  onAllSeen(): void {
    this.news.markAllSeen();
    this.closed.emit();
  }
}
