import { Component, inject, signal } from '@angular/core';
import { SessionService } from '../../services/session.service';

@Component({
  selector: 'app-login-page',
  templateUrl: './login-page.html',
  styleUrl: './login-page.scss',
})
export class LoginPage {
  private readonly session = inject(SessionService);

  readonly error = signal<string | null>(null);
  readonly busy = signal<boolean>(false);

  async onSubmit(event: Event, name: string, password: string): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set(await this.session.signIn(name, password));
    this.busy.set(false);
  }
}
