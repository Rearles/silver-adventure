import { Directive, ElementRef, Injector, type OnDestroy, type OnInit, afterNextRender, inject, output } from '@angular/core';

/** Focuses the button of a menu that closed over `element`, or else the page's main part. */
function focusNearest(element: HTMLElement | null): void {
  const menu = element?.closest('[id]')?.id;
  const button = [...document.querySelectorAll<HTMLElement>('[aria-controls]')]
    .find((candidate) => candidate.getAttribute('aria-controls') === menu);
  for (const next of [button, document.querySelector<HTMLElement>('main')]) {
    next?.focus();
    if (next && document.activeElement === next) return;
  }
}

/**
 * Opens a `<dialog>` over the page for as long as it is in the template.
 *
 * The browser keeps the keyboard inside it and hands the focus back afterwards. This adds
 * what it leaves out: a place to land when the opener is gone, and when the pressed button
 * removes itself.
 */
@Directive({
  selector: 'dialog[appModal]',
  host: {
    tabindex: '-1',
    '(cancel)': 'onCancel($event)',
    '(close)': 'onClosedByBrowser($event)',
    '(pointerdown)': 'pressedOutside = isOutside($event)',
    '(click)': 'onClick($event)',
  },
})
export class Modal implements OnInit, OnDestroy {
  private readonly dialog = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private opener: HTMLElement | null = null;
  protected pressedOutside = false;

  /** Escape, or a press beside the panel. The template decides what closing means. */
  readonly dismissed = output<void>();

  ngOnInit(): void {
    this.opener = document.activeElement as HTMLElement | null;
    afterNextRender(
      () => {
        // jsdom has no showModal.
        if (typeof this.dialog.showModal === 'function') this.dialog.showModal();
        else this.dialog.setAttribute('open', '');
        this.dialog.focus();
      },
      { injector: this.injector },
    );
  }

  ngOnDestroy(): void {
    if (typeof this.dialog.close === 'function') this.dialog.close();
    const { opener } = this;
    // After the page has caught up: the opener may be on its way out too.
    setTimeout(() => {
      if (document.activeElement !== document.body) return;
      opener?.focus();
      if (document.activeElement === document.body) focusNearest(opener);
    });
  }

  /** A file chooser inside the dialog sends a `cancel` of its own. */
  protected onCancel(event: Event): void {
    if (event.target !== this.dialog) return;
    event.preventDefault();
    this.dismissed.emit();
  }

  /** A second Escape closes a dialog whatever the page says. */
  protected onClosedByBrowser(event: Event): void {
    if (event.target === this.dialog) this.dismissed.emit();
  }

  protected isOutside(event: MouseEvent): boolean {
    if (event.target !== this.dialog) return false;
    const { left, right, top, bottom } = this.dialog.getBoundingClientRect();
    return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
  }

  protected onClick(event: MouseEvent): void {
    if (this.pressedOutside && this.isOutside(event)) {
      this.dismissed.emit();
      return;
    }
    // A pressed button can remove itself, such as the cross on a name. Stay close by.
    const around: HTMLElement[] = [];
    for (let at = (event.target as HTMLElement).closest('button')?.parentElement; at; at = at.parentElement) {
      around.push(at);
      if (at === this.dialog) break;
    }
    if (around.length === 0) return;
    setTimeout(() => {
      if (document.activeElement !== document.body || !this.dialog.isConnected) return;
      const next = around.find((element) => element.isConnected) ?? this.dialog;
      next.tabIndex = -1;
      next.focus();
    }, 30);
  }
}
