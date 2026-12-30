import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { type Audience, type AudienceMode, audienceMode, isVisibleTo } from '../../models/audience';
import { PlayersService } from '../../services/players.service';

let instances = 0;

function sameAudience(a: Audience, b: Audience): boolean {
  return a.visibility === b.visibility && (a.visibleTo ?? []).join() === (b.visibleTo ?? []).join();
}

/** Everyone, no one, or a tick per player. Used wherever something can be hidden. */
@Component({
  selector: 'app-visibility-picker',
  imports: [],
  templateUrl: './visibility-picker.html',
  styleUrl: './visibility-picker.scss',
})
export class VisibilityPicker {
  readonly audience = input.required<Audience>();
  readonly legend = input.required<string>();
  readonly audienceChange = output<Audience>();

  readonly players = inject(PlayersService).players;
  readonly group = `vp-${(instances += 1)}`;
  readonly options: readonly { mode: AudienceMode; label: string }[] = [
    { mode: 'everyone', label: 'Everyone' },
    { mode: 'nobody', label: 'No one' },
    { mode: 'some', label: 'Only the players I choose' },
  ];

  private emitted: Audience | null = null;
  /** Kept apart from the value, so unticking the last player doesn't close the list. */
  readonly mode = linkedSignal<Audience, AudienceMode>({
    source: this.audience,
    computation: (audience, previous) =>
      previous !== undefined && this.emitted !== null && sameAudience(audience, this.emitted)
        ? previous.value
        : audienceMode(audience, this.players()),
  });

  readonly nobodyTicked = computed(
    () => !this.players().some((player) => isVisibleTo(this.audience(), player.id)),
  );

  sees(playerId: string): boolean {
    return isVisibleTo(this.audience(), playerId);
  }

  onMode(mode: AudienceMode): void {
    // Going from everyone to chosen players starts with all ticked: untick who shouldn't see it.
    const visibleTo = this.players().filter((player) => this.sees(player.id)).map((player) => player.id);
    this.mode.set(mode);
    this.emit(mode === 'everyone' ? { visibility: 'known' } : { visibility: 'hidden', visibleTo: mode === 'some' ? visibleTo : [] });
  }

  onPlayer(playerId: string, sees: boolean): void {
    const others = (this.audience().visibleTo ?? []).filter((id) => id !== playerId);
    this.emit({ visibility: 'hidden', visibleTo: sees ? [...others, playerId] : others });
  }

  private emit(audience: Audience): void {
    this.emitted = audience;
    this.audienceChange.emit(audience);
  }
}
