import { Injectable, signal } from '@angular/core';
import type { SharedKind } from '../models/audience';

export interface VisibilityTarget {
  kind: SharedKind;
  id: string;
}

/** Lets any eye or lock button open the one "who sees this" dialog. */
@Injectable({ providedIn: 'root' })
export class VisibilityDialogService {
  private readonly _target = signal<VisibilityTarget | null>(null);
  readonly target = this._target.asReadonly();

  open(kind: VisibilityTarget['kind'], id: string): void {
    this._target.set({ kind, id });
  }

  close(): void {
    this._target.set(null);
  }
}
