import { houseLabel } from '../../models/labels';
import { NgStyle } from '@angular/common';
import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import type { PersonLike } from '../../models/person';
import { LinkPreviewService } from '../../services/link-preview.service';
import { LoreDataService } from '../../services/lore-data.service';
import { LoreUiService } from '../../services/lore-ui.service';
import { TreeDataService } from '../../services/tree-data.service';
import { WikiText } from '../wiki-text/wiki-text';

const CARD_WIDTH = 320;

/**
 * The one floating hover-preview card (see `LinkPreviewService`), mounted
 * once in `app.html` so it always renders above everything else instead of
 * being clipped by whatever scroll container the hovered link lives in.
 *
 * Positioned from the hovered link's `getBoundingClientRect()` — there's no
 * `@angular/cdk` in this project to lean on for overlay placement, so this is
 * hand-rolled: below-and-left of the anchor, clamped so it doesn't run off
 * the right edge of the viewport.
 */
@Component({
  selector: 'app-link-preview-card',
  imports: [NgStyle, WikiText],
  templateUrl: './link-preview-card.html',
  styleUrl: './link-preview-card.scss',
  host: {
    '(document:pointerdown)': 'onPressAnywhere($event)',
    '(document:keydown.escape)': 'onEscape($event)',
  },
})
export class LinkPreviewCard {
  readonly houseLabel = houseLabel;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly preview = inject(LinkPreviewService);
  private readonly treeData = inject(TreeDataService);
  private readonly loreData = inject(LoreDataService);
  private readonly loreUi = inject(LoreUiService);

  readonly target = this.preview.target;
  private readonly card = viewChild<ElementRef<HTMLElement>>('card');

  constructor() {
    // Goes on top of everything, and inside the open panel its link is in: a panel makes
    // whatever is outside it unreachable.
    effect(() => {
      const card = this.card()?.nativeElement;
      const link = this.preview.anchor();
      if (card === undefined || link === null) return;
      const place = link.closest('dialog') ?? document.querySelector('app-root') ?? document.body;
      const host = this.host.nativeElement;
      if (host.parentElement !== place && !host.contains(link)) place.append(host);
      if (typeof card.showPopover === 'function' && !card.matches(':popover-open')) card.showPopover();
    });
  }

  /** Escape puts the card away and leaves the panel beneath it open. */
  onEscape(event: Event): void {
    if (this.target() === null || event.defaultPrevented) return;
    event.preventDefault();
    this.preview.hideNow();
  }

  readonly person = computed<PersonLike | undefined>(() => {
    const t = this.target();
    return t?.kind === 'person' ? this.treeData.displayPeople().find((p) => p.id === t.id) : undefined;
  });

  readonly lore = computed(() => {
    const t = this.target();
    return t?.kind === 'lore' ? this.loreData.displayLore().find((d) => d.id === t.id) : undefined;
  });

  readonly missingTitle = computed<string | undefined>(() => {
    const t = this.target();
    return t?.kind === 'missing' ? t.title : undefined;
  });

  readonly lifespan = computed<string>(() => {
    const p = this.person();
    if (p === undefined) return '';
    if (p.birthYear !== undefined && p.deathYear !== undefined) return `${p.birthYear}–${p.deathYear}`;
    if (p.birthYear !== undefined) return `b. ${p.birthYear}`;
    if (p.deathYear !== undefined) return `d. ${p.deathYear}`;
    return '';
  });

  readonly excerpt = computed<string>(() => {
    const body = this.lore()?.body ?? '';
    return body.length > 280 ? `${body.slice(0, 280)}…` : body;
  });

  readonly style = computed((): Record<string, string> => {
    const rect = this.preview.anchorRect();
    if (rect === null) return { display: 'none' };
    const maxLeft = Math.max(8, window.innerWidth - CARD_WIDTH - 8);
    const left = Math.min(rect.left, maxLeft);
    // Near the bottom of the screen the card opens upwards instead.
    const place: Record<string, string> =
      rect.bottom > window.innerHeight * 0.6
        ? { bottom: `${window.innerHeight - rect.top + 6}px` }
        : { top: `${rect.bottom + 6}px` };
    return { display: 'block', left: `${left}px`, ...place };
  });

  /** A finger never "leaves" the link, so a press elsewhere closes the card. */
  onPressAnywhere(event: Event): void {
    if (this.target() !== null && !this.host.nativeElement.contains(event.target as Node)) this.preview.hideNow();
  }

  onCardEnter(): void {
    this.preview.cancelHide();
  }

  onCardLeave(): void {
    this.preview.scheduleHide();
  }

  openLore(): void {
    const doc = this.lore();
    if (doc === undefined) return;
    // The pressed button goes with the card. Closing the page comes back to the link.
    this.preview.anchor()?.focus();
    this.preview.hideNow();
    this.loreUi.open(doc.id);
  }
}
