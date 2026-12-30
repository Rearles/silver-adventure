import { type ElementRef, type Injector, afterNextRender } from '@angular/core';

/** Takes the keyboard to the first field with a mistake, whose message is read out with it. */
export function focusFirstInvalid(host: ElementRef<HTMLElement>, injector: Injector): void {
  afterNextRender(
    () => host.nativeElement.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid]')?.focus(),
    { injector },
  );
}
