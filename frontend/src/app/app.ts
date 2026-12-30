import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Eye, EyeOff, LucideAngularModule } from 'lucide-angular';
import { FilterBar } from './components/filter-bar/filter-bar';
import { GmDossier } from './components/gm-dossier/gm-dossier';
import { LinkPreviewCard } from './components/link-preview-card/link-preview-card';
import { LoginPage } from './components/login-page/login-page';
import { LoreLibrary } from './components/lore-library/lore-library';
import { PersonForm } from './components/person-form/person-form';
import { PlayerLogins } from './components/player-logins/player-logins';
import { TimelineView } from './components/timeline-view/timeline-view';
import { TreeView } from './components/tree-view/tree-view';
import { NewsList } from './components/news-list/news-list';
import { QuickReveal } from './components/quick-reveal/quick-reveal';
import { NewsService } from './services/news.service';
import { VisibilityDialog } from './components/visibility-dialog/visibility-dialog';
import { houseLabel } from './models/labels';
import { findMentions } from './models/mentions';
import { downloadTextFile } from './services/file-export';
import { LoreDataService } from './services/lore-data.service';
import { LoreUiService } from './services/lore-ui.service';
import { PlayersService } from './services/players.service';
import { SessionService } from './services/session.service';
import { TimelineDataService } from './services/timeline-data.service';
import { TreeDataService } from './services/tree-data.service';
import { VisibilityDialogService } from './services/visibility-dialog.service';
import { ViewModeService } from './services/view-mode.service';

/** `null` = closed; `{ id: null }` = adding; `{ id }` = editing that person. */
interface FormTarget {
  id: string | null;
}

function postWorld(path: string, body: string, token: string): Promise<Response> {
  return fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body,
  });
}

/**
 * Application shell: mode toggle, filter bar, tree, timeline, and the GM-only
 * panels.
 *
 * Everything reads its mode from `ViewModeService`, so one switch moves the whole
 * app. The GM dossier and the person form are behind `@if (isGmView())`, which
 * keeps them out of the component tree and the DOM in a player's view rather than
 * merely hiding them.
 */
@Component({
  selector: 'app-root',
  imports: [
    FilterBar,
    LoginPage,
    PlayerLogins,
    GmDossier,
    LinkPreviewCard,
    LoreLibrary,
    LucideAngularModule,
    NewsList,
    PersonForm,
    QuickReveal,
    TimelineView,
    TreeView,
    VisibilityDialog,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  host: {
    '[class.player-mode]': 'isPlayerPreview()',
  },
})
export class App {
  private readonly viewMode = inject(ViewModeService);
  private readonly treeData = inject(TreeDataService);
  private readonly timelineData = inject(TimelineDataService);
  private readonly loreData = inject(LoreDataService);
  private readonly loreUi = inject(LoreUiService);
  private readonly session = inject(SessionService);
  private readonly playersService = inject(PlayersService);

  private readonly news = inject(NewsService);
  private readonly visibilityDialog = inject(VisibilityDialogService);

  readonly EyeIcon = Eye;
  readonly EyeOffIcon = EyeOff;

  readonly signedIn = computed(() => this.session.token() !== null);
  readonly signedInName = this.session.name;
  readonly isGm = this.session.isGm;
  readonly players = this.playersService.players;
  readonly viewingAs = this.viewMode.viewingAs;
  readonly showLogins = signal<boolean>(false);
  readonly showMentions = signal<boolean>(false);
  readonly showReveal = signal<boolean>(false);
  readonly showNews = signal<boolean>(false);
  readonly newsCount = computed(() => this.news.items().length);
  /** Texts that name something hidden from the player reading them. */
  readonly mentions = computed(() =>
    this.isGmView()
      ? findMentions(
          this.treeData.gmPeople(),
          this.timelineData.gmEvents(),
          this.loreData.gmLore(),
          this.players(),
        )
      : [],
  );

  readonly isGmView = this.viewMode.isGmView;
  readonly isPlayerPreview = this.viewMode.isPlayerPreview;
  /** Which half a small screen shows. Larger screens show both. */
  readonly pane = signal<'tree' | 'timeline'>('tree');
  readonly personSelected = computed(() => this.viewMode.selectedPersonId() !== null);
  readonly world = this.treeData.world;

  /**
   * The house's name when exactly one house is in focus.
   * TODO(rework-event-dates plan, next step): with true multi-select, 2+
   * houses selected together falls back to the unfiltered title below — how
   * a combined selection should read is next step's call, not decided here.
   */
  readonly pageTitle = computed<string>(() => {
    const houses = this.viewMode.filter().houses;
    return houses.length === 1 ? houseLabel(houses[0]) : 'Family trees';
  });

  /**
   * The eyebrow names the nation in focus, or a nation-count summary when
   * unfiltered — never the internal world/file id, which is not meant to be
   * player- or GM-facing text. Same 2+-selected caveat as `pageTitle`.
   */
  readonly eyebrow = computed<string>(() => {
    const selectedNations = this.viewMode.filter().nations;
    if (selectedNations.length === 1) return selectedNations[0];

    const nations = this.treeData.nations();
    if (nations.length === 0) return '';
    if (nations.length === 1) return nations[0];
    return `${nations.length} Nations`;
  });
  readonly loading = this.treeData.loading;
  readonly loadError = this.treeData.error;
  readonly hiddenPeopleCount = this.treeData.hiddenCount;

  readonly dirty = computed<boolean>(
    () => this.treeData.dirty() || this.timelineData.dirty() || this.loreData.dirty(),
  );

  readonly formTarget = signal<FormTarget | null>(null);
  readonly dossierPersonId = signal<string | null>(null);
  readonly statusMessage = signal<string | null>(null);
  readonly loreOpen = signal<boolean>(false);

  /** Open either via the header toggle, or because a `[[Wiki Link]]` click asked for a specific doc. */
  readonly showLore = computed<boolean>(() => this.loreOpen() || this.loreUi.openDocId() !== null);

  constructor() {
    // Tapping someone on the tree is how to read about them, and that is on the other half.
    effect(() => this.pane.set(this.personSelected() ? 'timeline' : 'tree'));

    // Asks what is new to a player whenever their people, events or pages have arrived.
    effect(() => {
      this.treeData.gmPeople();
      this.timelineData.gmEvents();
      this.loreData.gmLore();
      if (this.session.token() !== null && !this.session.isGm()) untracked(() => this.news.loadSoon());
    });

    // Tapping something is having seen it.
    effect(() => {
      const person = this.viewMode.selectedPersonId();
      const event = this.viewMode.selectedEventId();
      if (person !== null) this.news.markSeen('person', person);
      if (event !== null) this.news.markSeen('event', event);
    });

    // Runs on every sign-in and sign-out. Emptying everything first means nothing the
    // last person loaded can be shown to the next one.
    effect(() => {
      const token = this.session.token();
      untracked(() => {
        this.closePanels();
        this.viewMode.viewAs(null);
        for (const data of [this.treeData, this.timelineData, this.loreData]) {
          data.reset();
          if (token !== null) void data.load();
        }
        this.playersService.reset();
        this.news.reset();
        if (this.session.isGm()) void this.playersService.load();
      });
    });
  }

  private closePanels(): void {
    this.pane.set('tree');
    this.formTarget.set(null);
    this.dossierPersonId.set(null);
    this.showLogins.set(false);
    this.showMentions.set(false);
    this.showReveal.set(false);
    this.showNews.set(false);
    this.visibilityDialog.close();
    this.statusMessage.set(null);
    this.onCloseLore();
  }

  onViewAs(playerId: string): void {
    this.closePanels();
    this.viewMode.viewAs(playerId === '' ? null : playerId);
  }

  onSignOut(): void {
    this.session.clear();
  }

  private loadFailed(): boolean {
    return [this.treeData, this.timelineData, this.loreData].some((data) => data.error() !== null);
  }

  onAddPerson(): void {
    this.dossierPersonId.set(null);
    this.formTarget.set({ id: null });
  }

  onEditPerson(personId: string): void {
    this.dossierPersonId.set(null);
    this.formTarget.set({ id: personId });
  }

  onCloseForm(): void {
    this.formTarget.set(null);
  }

  onOpenDossier(personId: string): void {
    this.formTarget.set(null);
    this.dossierPersonId.set(personId);
  }

  onCloseDossier(): void {
    this.dossierPersonId.set(null);
  }

  onToggleLore(): void {
    this.loreOpen.update((open) => !open);
  }

  onCloseLore(): void {
    this.loreOpen.set(false);
    this.loreUi.close();
  }

  async onSaveWorld(): Promise<void> {
    const token = this.session.token();
    if (token === null) {
      this.statusMessage.set('Sign in as the GM to save.');
      return;
    }

    const stillLoading = [this.treeData, this.timelineData, this.loreData].some((data) => data.loading());
    if (stillLoading || this.loadFailed()) {
      this.statusMessage.set('Not saved: the current data has not finished loading.');
      return;
    }

    const world = this.treeData.world();
    const saved = [this.treeData, this.timelineData, this.loreData].map((data) => data.serialize());
    try {
      const [peopleRes, eventsRes, loreRes] = await Promise.all([
        postWorld(`/api/world/${encodeURIComponent(world)}`, saved[0], token),
        postWorld(`/api/world/${encodeURIComponent(world)}/events`, saved[1], token),
        postWorld(`/api/world/${encodeURIComponent(world)}/lore`, saved[2], token),
      ]);

      if (peopleRes.status === 401 || eventsRes.status === 401 || loreRes.status === 401) {
        // Unsaved edits are kept in this browser and come back after signing in.
        this.session.clear();
        return;
      }
      if (!peopleRes.ok || !eventsRes.ok || !loreRes.ok) {
        throw new Error(`people ${peopleRes.status}, events ${eventsRes.status}, lore ${loreRes.status}`);
      }

      [this.treeData, this.timelineData, this.loreData].forEach((data, i) => data.markSaved(saved[i]));
      this.statusMessage.set('Saved. Players can see it now.');
    } catch (cause) {
      this.statusMessage.set(cause instanceof Error ? `Save failed: ${cause.message}` : 'Save failed.');
    }
  }

  async onRevert(): Promise<void> {
    await this.treeData.revert();
    await this.timelineData.revert();
    await this.loreData.revert();
    this.statusMessage.set('Reverted to the last saved version.');
  }

  /** A local snapshot, independent of the live store — disaster-recovery copy, not the save path. */
  onExportBackup(): void {
    downloadTextFile(this.treeData.fileName(), this.treeData.serialize());
    downloadTextFile(this.timelineData.fileName(), this.timelineData.serialize());
    downloadTextFile(this.loreData.fileName(), this.loreData.serialize());
    this.statusMessage.set('Downloaded a local backup of the current people, events, and lore.');
  }

  onDismissStatus(): void {
    this.statusMessage.set(null);
  }
}
