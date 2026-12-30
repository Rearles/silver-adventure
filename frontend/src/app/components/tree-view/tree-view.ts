import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { layoutTree } from '../../models/tree-layout';
import { TreeDataService } from '../../services/tree-data.service';
import { CreatorsService } from '../../services/creators.service';
import { NewsService } from '../../services/news.service';
import { VisibilityDialogService } from '../../services/visibility-dialog.service';
import { ViewModeService } from '../../services/view-mode.service';
import { PersonCard } from '../person-card/person-card';

/** Zoomed all the way out, the smallest cards' text should stay legible; zoomed all the way in, a single card should still fit the viewport comfortably. */
export const MIN_SCALE = 0.2;
/** A phone opens the tree no smaller than this, so names can be read straight away. */
const MIN_OPENING_SCALE = 0.6;
export const MAX_SCALE = 2.5;
/** Step applied per wheel notch or per click of the zoom buttons. */
export const SCALE_STEP = 0.08;

/** A standard mouse-wheel notch reports `deltaY` in units of ~100 — trackpads report the same
 *  gesture as many much smaller deltas, which is why the wheel handler normalizes against this
 *  instead of applying SCALE_STEP per event regardless of magnitude. */
const WHEEL_NOTCH_DELTA = 100;

function clampScale(value: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));
}

/**
 * Renders the family tree from the currently filtered pool.
 *
 * Geometry comes from `layoutTree`; this component only draws it. Connectors are
 * a single SVG layer underneath absolutely-positioned HTML cards, which keeps the
 * lines crisp while leaving the cards stylable with ordinary CSS.
 */
@Component({
  selector: 'app-tree-view',
  imports: [PersonCard],
  templateUrl: './tree-view.html',
  styleUrl: './tree-view.scss',
})
export class TreeView {
  readonly news = inject(NewsService);
  readonly visibilityDialog = inject(VisibilityDialogService);
  private readonly treeData = inject(TreeDataService);
  private readonly viewMode = inject(ViewModeService);
  private readonly injector = inject(Injector);

  /** Bubbled to the shell, which owns the form and dossier panels. */
  readonly editPerson = output<string>();
  readonly openDossier = output<string>();

  readonly isGmView = this.viewMode.isGmView;
  private readonly creators = inject(CreatorsService);
  readonly emptyWorldHint = computed(() => this.creators.words()?.emptyWorld ?? '');
  readonly selectedPersonId = this.viewMode.selectedPersonId;
  readonly highlightedPersonIds = this.viewMode.highlightedPersonIds;

  /** How tall the cards turned out, since a long name or larger letters take more lines. */
  private readonly heights = signal<ReadonlyMap<string, number>>(new Map());
  private readonly cards = viewChildren(PersonCard, { read: ElementRef });

  readonly layout = computed(() => layoutTree(this.treeData.filteredPeople(), this.heights()));

  /** The lines between the cards, in words. Names only people who are on this viewer's tree. */
  readonly ties = computed<ReadonlyMap<string, string>>(() => {
    const shown = new Map(this.treeData.filteredPeople().map(({ person }) => [person.id, person]));
    const listed = (ids: readonly string[], keep: (id: string) => boolean): string =>
      ids.filter((id) => shown.has(id) && keep(id)).map((id) => shown.get(id)!.name).join(' and ');
    return new Map(
      [...shown.values()].map((person) => {
        const parents = listed(person.parentIds, () => true);
        const spouses = listed(person.spouseIds, (id) => shown.get(id)!.generation === person.generation);
        return [
          person.id,
          [parents && `Child of ${parents}.`, spouses && `Married to ${spouses}.`].filter(Boolean).join(' '),
        ];
      }),
    );
  });

  /** Current zoom level of the tree canvas; 1 = 100%. Panning is native scroll, so it has no signal of its own. */
  private readonly _scale = signal<number>(1);
  readonly scale = this._scale.asReadonly();
  readonly zoomPercent = computed<number>(() => Math.round(this._scale() * 100));
  readonly isAtMinZoom = computed<boolean>(() => this._scale() <= MIN_SCALE);
  readonly isAtMaxZoom = computed<boolean>(() => this._scale() >= MAX_SCALE);

  /**
   * Distinguishes "the world has no one at all" from "the filter matched no
   * one" — an empty tree needs different guidance in each case, and the
   * former is expected right after wiping or starting a new world.
   */
  readonly worldIsEmpty = computed<boolean>(() => this.treeData.count() === 0);

  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  /** Movement (px) below which a pointerdown→pointerup is still treated as a click, not a drag. */
  private static readonly DRAG_THRESHOLD = 4;

  /** In-progress drag-to-pan gesture; imperative-only, never read from the template. */
  private dragState: {
    pointerId: number;
    startX: number;
    startY: number;
    startScrollLeft: number;
    startScrollTop: number;
    moved: boolean;
  } | null = null;

  /** Fingers or pointers currently down, by pointer id. Two of them pinch. */
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private pinch: { distance: number; scale: number; canvasX: number; canvasY: number } | null = null;

  /** True only while a drag has actually moved past the threshold — drives the grab/grabbing cursor. */
  private readonly _isDragging = signal<boolean>(false);
  readonly isDragging = this._isDragging.asReadonly();

  /** Consumed by the next `onSelect` so the card under the pointer isn't also selected right after a drag. */
  private suppressNextSelect = false;

  constructor() {
    // Watches the cards themselves, so the reader's own text settings count as well.
    effect((onCleanup) => {
      const cards = this.cards().map(({ nativeElement }) => nativeElement as HTMLElement);
      if (typeof ResizeObserver === 'undefined' || cards.length === 0) return;
      const observer = new ResizeObserver(() => {
        const people = untracked(this.layout).nodes;
        if (people.length !== cards.length) return;
        const measured = new Map(people.map(({ person }, i) => [person.id, cards[i].offsetHeight]));
        const before = untracked(this.heights);
        if ([...measured].some(([id, height]) => before.get(id) !== height)) this.heights.set(measured);
      });
      for (const card of cards) observer.observe(card);
      onCleanup(() => observer.disconnect());
    });

    // Opens a tree wider than the screen zoomed out a little, and centred, once.
    let opened = false;
    effect(() => {
      const { nodes, width } = this.layout();
      const host = this.scroller()?.nativeElement;
      if (opened || nodes.length === 0 || host === undefined || host.clientWidth === 0) return;
      opened = true;
      const scale = Math.max(MIN_OPENING_SCALE, Math.min(1, host.clientWidth / width));
      this.applyScale(scale, width / 2, 0, host.clientWidth / 2, 0);
    });

    // Timeline → tree: centre the first person an event refers to. Also
    // re-centres whenever `scale()` changes while a highlight is active,
    // since `target.x/y/width/height` come from `layoutTree()` in unscaled
    // canvas coordinates and must be scaled here to land in `scrollLeft`/
    // `scrollTop`, which operate in the sizer's scaled coordinate space.
    effect(() => {
      const highlighted = this.highlightedPersonIds();
      if (highlighted.size === 0) return;

      const target = this.layout().nodes.find((node) => highlighted.has(node.person.id));
      const host = this.scroller()?.nativeElement;
      const scale = this._scale();
      if (target === undefined || host === undefined) return;

      const left = (target.x + target.width / 2) * scale - host.clientWidth / 2;
      const top = (target.y + target.height / 2) * scale - host.clientHeight / 2;

      // Deferred past render: if `scale()` just changed, the sizer's scaled
      // dimensions (and thus the valid scroll range) only land in the DOM
      // after Angular re-renders — scrolling before that lets the browser
      // clamp this against the stale, pre-zoom scroll range (see zoomTo()).
      afterNextRender(
        () => {
          // Must not throw where Element.scrollTo is missing (jsdom, older
          // browsers) — fall back to setting the scroll offsets directly.
          if (typeof host.scrollTo === 'function') {
            host.scrollTo({ left, top, behavior: 'smooth' });
          } else {
            host.scrollLeft = left;
            host.scrollTop = top;
          }
        },
        { injector: this.injector },
      );
    });
  }

  isHighlighted(personId: string): boolean {
    return this.highlightedPersonIds().has(personId);
  }

  /**
   * With an event selected, everyone it does not involve dims back, so the
   * people it touches read immediately. No selection means no dimming.
   */
  isDimmed(personId: string): boolean {
    const highlighted = this.highlightedPersonIds();
    return highlighted.size > 0 && !highlighted.has(personId);
  }

  /** Clicking the selected person again clears the selection. */
  onSelect(personId: string): void {
    if (this.suppressNextSelect) {
      this.suppressNextSelect = false;
      return;
    }
    this.viewMode.selectPerson(this.selectedPersonId() === personId ? null : personId);
  }

  /**
   * Starts tracking a possible drag-to-pan gesture. Left button/primary touch/pen only, and never
   * for a pointerdown on the GM icon buttons beside a person card — capturing
   * the pointer here would swallow the click that button is about to receive.
   */
  onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    if (event.isPrimary) this.pointers.clear();
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.pointers.size === 2) {
      this.startPinch();
      return;
    }
    if ((event.target as HTMLElement | null)?.closest('.gm-controls')) return;
    const host = this.scroller()?.nativeElement;
    if (host === undefined) return;

    this.dragState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startScrollLeft: host.scrollLeft,
      startScrollTop: host.scrollTop,
      moved: false,
    };
    this.suppressNextSelect = false;
  }

  /** Below the drag threshold this is a no-op, so a plain click still reaches `onSelect` untouched. */
  onPointerMove(event: PointerEvent): void {
    if (this.pointers.has(event.pointerId)) {
      this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    }
    if (this.pinch !== null) {
      this.movePinch(this.pinch);
      return;
    }
    const drag = this.dragState;
    const host = this.scroller()?.nativeElement;
    if (drag === null || host === undefined || event.pointerId !== drag.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(dx, dy) < TreeView.DRAG_THRESHOLD) return;

    if (!drag.moved) {
      drag.moved = true;
      // Only now: capturing on press would send a plain click to the scroller, not the card.
      host.setPointerCapture(event.pointerId);
    }
    this._isDragging.set(true);
    host.scrollLeft = drag.startScrollLeft - dx;
    host.scrollTop = drag.startScrollTop - dy;
  }

  /** Ends the gesture; a real drag arms `suppressNextSelect` so the trailing click doesn't also select a card. */
  onPointerUp(event: PointerEvent): void {
    this.pointers.delete(event.pointerId);
    if (this.pinch !== null) {
      this.pinch = null;
      this.ignoreTrailingClick();
      return;
    }
    const drag = this.dragState;
    if (drag === null || event.pointerId !== drag.pointerId) return;

    if (drag.moved) this.ignoreTrailingClick();
    if (drag.moved) this.scroller()?.nativeElement.releasePointerCapture(event.pointerId);
    this.dragState = null;
    this._isDragging.set(false);
  }

  /** Only the click that ends this gesture. A key pressed later still selects. */
  private ignoreTrailingClick(): void {
    this.suppressNextSelect = true;
    setTimeout(() => (this.suppressNextSelect = false), 50);
  }

  /** Where the two fingers are, relative to the scroller, and how far apart. */
  private pinchGeometry(host: HTMLElement): { x: number; y: number; distance: number } {
    const [a, b] = [...this.pointers.values()];
    const rect = host.getBoundingClientRect();
    return {
      x: (a.x + b.x) / 2 - rect.left,
      y: (a.y + b.y) / 2 - rect.top,
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  }

  private startPinch(): void {
    const host = this.scroller()?.nativeElement;
    if (host === undefined) return;
    this.dragState = null;
    this._isDragging.set(false);
    const { x, y, distance } = this.pinchGeometry(host);
    const scale = this._scale();
    this.pinch = {
      distance,
      scale,
      canvasX: (host.scrollLeft + x) / scale,
      canvasY: (host.scrollTop + y) / scale,
    };
  }

  /** Keeps the spot first pinched under the fingers, so a pinch pans as well. */
  private movePinch(pinch: NonNullable<TreeView['pinch']>): void {
    const host = this.scroller()?.nativeElement;
    if (host === undefined || this.pointers.size < 2) return;
    const { x, y, distance } = this.pinchGeometry(host);
    this.applyScale(clampScale((pinch.scale * distance) / pinch.distance), pinch.canvasX, pinch.canvasY, x, y);
  }

  /**
   * Scroll wheel zooms (this canvas has no other use for it — panning is
   * drag, not wheel-scroll), keeping the point under the cursor visually
   * fixed rather than zooming toward the canvas origin.
   *
   * The step is scaled to how far this particular event moved relative to a
   * standard mouse-wheel notch, rather than applying a flat SCALE_STEP per
   * event: a mouse notch reports `deltaY` around ±100, but a trackpad reports
   * the same zoom gesture as a stream of much smaller deltas, so applying the
   * full step to every one of those made trackpad zooming wildly oversensitive.
   * Clamping the fraction to ±1 also caps a single fast wheel flick at one step.
   */
  onWheel(event: WheelEvent): void {
    const host = this.scroller()?.nativeElement;
    if (host === undefined) return;
    event.preventDefault();

    const rect = host.getBoundingClientRect();
    const fraction = Math.min(1, Math.max(-1, -event.deltaY / WHEEL_NOTCH_DELTA));
    this.zoomTo(this._scale() + fraction * SCALE_STEP, event.clientX - rect.left, event.clientY - rect.top);
  }

  /** Zoom-in-button click: steps in, anchored on the current viewport's centre. */
  zoomIn(): void {
    this.zoomByStep(1);
  }

  /** Zoom-out-button click: steps out, anchored on the current viewport's centre. */
  zoomOut(): void {
    this.zoomByStep(-1);
  }

  /** Back to 100%, still anchored on the current viewport's centre rather than jumping to the canvas origin. */
  resetZoom(): void {
    const host = this.scroller()?.nativeElement;
    if (host === undefined) return;
    this.zoomTo(1, host.clientWidth / 2, host.clientHeight / 2);
  }

  /** Shows the whole tree at once, as far as the smallest zoom allows. */
  fitAll(): void {
    const host = this.scroller()?.nativeElement;
    if (host === undefined) return;
    const { width, height } = this.layout();
    const scale = clampScale(Math.min(1, host.clientWidth / width, host.clientHeight / height));
    this.applyScale(scale, width / 2, height / 2, host.clientWidth / 2, host.clientHeight / 2);
  }

  private zoomByStep(direction: 1 | -1): void {
    const host = this.scroller()?.nativeElement;
    if (host === undefined) return;
    this.zoomTo(this._scale() + direction * SCALE_STEP, host.clientWidth / 2, host.clientHeight / 2);
  }

  /**
   * Core zoom math shared by wheel and button zooming: re-anchors scroll so
   * the canvas point under `(anchorViewportX, anchorViewportY)` — host-viewport
   * pixels — stays visually fixed as `scale()` moves to `clampScale(nextScaleRaw)`.
   */
  private zoomTo(nextScaleRaw: number, anchorViewportX: number, anchorViewportY: number): void {
    const host = this.scroller()?.nativeElement;
    if (host === undefined) return;

    const previousScale = this._scale();
    const nextScale = clampScale(nextScaleRaw);
    if (nextScale === previousScale) return;

    // The anchor point in unscaled canvas coordinates — this is what stays
    // fixed on screen as `scale()` changes.
    const canvasX = (host.scrollLeft + anchorViewportX) / previousScale;
    const canvasY = (host.scrollTop + anchorViewportY) / previousScale;

    this.applyScale(nextScale, canvasX, canvasY, anchorViewportX, anchorViewportY);
  }

  /** Sets the zoom so that one canvas point sits at one spot in the viewport. */
  private applyScale(
    nextScale: number,
    canvasX: number,
    canvasY: number,
    anchorViewportX: number,
    anchorViewportY: number,
  ): void {
    const host = this.scroller()?.nativeElement;
    if (host === undefined) return;
    this._scale.set(nextScale);

    // The sizer's width/height (and thus the scrollable range) only reflect
    // the new scale after Angular re-renders — deferring past that render is
    // what keeps this assignment from being silently clamped to the old size.
    afterNextRender(
      () => {
        host.scrollLeft = canvasX * nextScale - anchorViewportX;
        host.scrollTop = canvasY * nextScale - anchorViewportY;
      },
      { injector: this.injector },
    );
  }
}
