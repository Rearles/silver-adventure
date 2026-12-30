import { Component, inject, output, signal } from '@angular/core';
import { PlayersService } from '../../services/players.service';

/** Where the GM names the players and sets their passwords. */
@Component({
  selector: 'app-player-logins',
  templateUrl: './player-logins.html',
  styleUrl: './player-logins.scss',
})
export class PlayerLogins {
  private readonly service = inject(PlayersService);

  readonly players = this.service.players;
  readonly closed = output<void>();
  readonly message = signal<string | null>(null);
  /** The player whose removal is waiting for a second click. */
  readonly removing = signal<string | null>(null);

  async onSave(event: Event, id: string | null, name: HTMLInputElement, password: HTMLInputElement): Promise<void> {
    event.preventDefault();
    const newPassword = password.value !== '';
    const error = await this.service.save(id, name.value, password.value);
    if (error === null) {
      this.message.set(newPassword ? `Saved. ${name.value.trim()} can sign in with the new password.` : 'Saved.');
      password.value = '';
      if (id === null) name.value = '';
    } else {
      this.message.set(error);
    }
  }

  async onRemove(id: string): Promise<void> {
    if (this.removing() !== id) {
      this.removing.set(id);
      return;
    }
    this.removing.set(null);
    this.message.set((await this.service.remove(id)) ?? 'Removed. That login no longer works.');
  }
}
