import { Component, computed, inject, output, signal } from '@angular/core';
import {
  type Audience,
  EVERYONE,
  type SharedKind,
  audienceMode,
  isVisibleTo,
  parentageAudience,
} from '../../models/audience';
import { LoreDataService } from '../../services/lore-data.service';
import { PlayersService } from '../../services/players.service';
import { SessionService } from '../../services/session.service';
import { TimelineDataService } from '../../services/timeline-data.service';
import { TreeDataService } from '../../services/tree-data.service';

interface Secret {
  key: string;
  kind: SharedKind;
  id: string;
  name: string;
  label: string;
  audience: Audience;
}

/**
 * For use during a game: everything that isn't shown to everyone, with a button per
 * player. A tap reaches the player at once, without saving other unfinished edits.
 */
@Component({
  selector: 'app-quick-reveal',
  imports: [],
  templateUrl: './quick-reveal.html',
  styleUrl: './quick-reveal.scss',
})
export class QuickReveal {
  private readonly treeData = inject(TreeDataService);
  private readonly timelineData = inject(TimelineDataService);
  private readonly loreData = inject(LoreDataService);
  private readonly session = inject(SessionService);

  readonly closed = output<void>();
  readonly players = inject(PlayersService).players;
  readonly search = signal<string>('');
  readonly message = signal<string>('');
  readonly busy = signal<boolean>(false);
  /** Stay listed after being shown to everyone, so a slip can be undone. */
  private readonly touched = signal<ReadonlySet<string>>(new Set<string>());

  private readonly secrets = computed<Secret[]>(() => {
    const row = (kind: SharedKind, id: string, name: string, label: string, audience: Audience): Secret => ({
      key: `${kind}:${id}`, kind, id, name, label, audience,
    });
    return [
      ...this.treeData.gmPeople().map((p) => row('person', p.id, p.name, 'person', p)),
      ...this.treeData
        .gmPeople()
        .filter((p) => p.parentIds.length > 0)
        .map((p) => row('parents', p.id, `${p.name}'s parents`, 'who they are', parentageAudience(p))),
      ...this.timelineData.gmEvents().map((e) => row('event', e.id, e.title, 'event', e)),
      ...this.loreData.gmLore().map((d) => row('lore', d.id, d.title, 'lore', d)),
    ].filter((secret) => secret.audience.visibility === 'hidden' || this.touched().has(secret.key));
  });

  readonly anySecrets = computed(() => this.secrets().length > 0);
  readonly results = computed(() => {
    const needle = this.search().trim().toLowerCase();
    return this.secrets()
      .filter((secret) => secret.name.toLowerCase().includes(needle))
      .slice(0, 40);
  });

  sees(secret: Secret, playerId: string): boolean {
    return isVisibleTo(secret.audience, playerId);
  }

  isForEveryone(secret: Secret): boolean {
    return audienceMode(secret.audience, this.players()) === 'everyone';
  }

  onPlayer(secret: Secret, playerId: string, name: string): Promise<void> {
    const show = !this.sees(secret, playerId);
    const now = this.players().filter(({ id }) => this.sees(secret, id)).map(({ id }) => id);
    const visibleTo = show ? [...now, playerId] : now.filter((id) => id !== playerId);
    return this.apply(
      secret,
      { visibility: 'hidden', visibleTo },
      show ? `${name} can now see ${secret.name}.` : `${secret.name} is hidden from ${name} again.`,
    );
  }

  onEveryone(secret: Secret): Promise<void> {
    return this.apply(secret, EVERYONE, `Everyone can now see ${secret.name}.`);
  }

  private async apply(secret: Secret, audience: Audience, done: string): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const response = await fetch(`/api/world/${encodeURIComponent(this.treeData.world())}/audience`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.session.token()}` },
        body: JSON.stringify({ kind: secret.kind, id: secret.id, audience }),
      });
      if (response.status === 401) return this.session.clear();
      if (!response.ok) {
        const { error } = (await response.json()) as { error?: string };
        this.message.set(error ?? 'That did not work. Try again.');
        return;
      }
      this.touched.update((keys) => new Set([...keys, secret.key]));
      if (secret.kind === 'person') this.treeData.setAudience(secret.id, audience, true);
      if (secret.kind === 'parents') this.treeData.setParentageAudience(secret.id, audience, true);
      if (secret.kind === 'event') this.timelineData.setAudience(secret.id, audience, true);
      if (secret.kind === 'lore') this.loreData.setAudience(secret.id, audience, true);
      this.message.set(done);
    } catch {
      this.message.set('Could not reach the site. Nothing was changed.');
    } finally {
      this.busy.set(false);
    }
  }
}
