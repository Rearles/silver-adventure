import { Component, input } from '@angular/core';

/** Tells a screen reader how many matches a search box has, and everyone when there are none. */
@Component({
  selector: 'app-result-count',
  template: `
    @if (search().trim() !== '') {
      <span [class.sr-only]="count() > 0">
        {{ count() === 0 ? 'Nothing matches that.' : count() === 1 ? '1 match' : count() + ' matches' }}
      </span>
    }
  `,
  host: { role: 'status' },
})
export class ResultCount {
  readonly search = input.required<string>();
  readonly count = input.required<number>();
}
