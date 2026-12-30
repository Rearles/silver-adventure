import { Component, inject, input, output } from '@angular/core';
import type { Versions } from '../../models/versions';
import { PlayersService } from '../../services/players.service';

/** One text box per player, for a biography, an event or a lore page. */
@Component({
  selector: 'app-player-versions',
  imports: [],
  templateUrl: './player-versions.html',
  styleUrl: './player-versions.scss',
})
export class PlayerVersions {
  readonly versions = input.required<Versions>();
  readonly idPrefix = input.required<string>();
  /** What a player without a version reads, for the hint. */
  readonly common = input.required<string>();
  readonly versionsChange = output<Versions>();

  readonly players = inject(PlayersService).players;

  onInput(playerId: string, text: string): void {
    this.versionsChange.emit({ ...this.versions(), [playerId]: text });
  }
}
