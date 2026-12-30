import { Component, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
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
import type { WorldNationsFile } from './models/nations';
import type { WorldEventsFile, WorldLoreFile, WorldPeopleFile } from './models/world';
import { Modal } from './components/modal/modal';
import { NationsEditor } from './components/nations-editor/nations-editor';
import { NationsService } from './services/nations.service';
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
  /** An NPC creator PDF to start the new person from. */
  pdf?: File;
  /** The same, straight from the NPC Creator. */
  npc?: unknown;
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
    Modal,
    NationsEditor,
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

  private readonly nationsData = inject(NationsService);
  /** Everything Save, Revert and a backup cover. */
  private readonly datasets = [this.treeData, this.timelineData, this.loreData, this.nationsData];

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
  readonly showNations = signal<boolean>(false);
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
  /** The header's buttons, folded away on small screens. */
  readonly menuOpen = signal<boolean>(false);
  private readonly menuButton = viewChild<ElementRef<HTMLElement>>('menuButton');
  readonly personSelected = computed(() => this.viewMode.selectedPersonId() !== null);
  readonly world = this.treeData.world;

  /** The house's name when exactly one house is chosen. */
  readonly pageTitle = computed<string>(() => {
    const houses = this.viewMode.filter().houses;
    return houses.length === 1 ? houseLabel(houses[0]) : 'Family Trees';
  });

  /** The chosen nations. Nothing at all when Nation is on All. */
  readonly eyebrow = computed<string>(() => this.viewMode.filter().nations.join(' and '));
  readonly loading = this.treeData.loading;
  readonly loadError = this.treeData.error;
  readonly hiddenPeopleCount = this.treeData.hiddenCount;

  readonly dirty = computed<boolean>(
    () => this.datasets.some((data) => data.dirty()),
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
        for (const data of this.datasets) {
          data.reset();
          if (token !== null) void data.load();
        }
        this.playersService.reset();
        this.news.reset();
        if (this.session.isGm()) void this.playersService.load();
      });
    });

    // Comes after the one above, which starts the loading that this waits for.
    effect(() => {
      if (this.session.isGm() && !this.datasets.some((data) => data.loading())) untracked(() => void this.takeNpc());
    });
  }

  /**
   * "Add to a family tree" in the NPC Creator comes here with the NPC's id. It waits for a
   * GM and for the houses, and then opens the form, filled in.
   */
  private async takeNpc(): Promise<void> {
    const id = /^#npc=([\w-]+)$/.exec(location.hash)?.[1];
    if (id === undefined) return;
    history.replaceState(null, '', location.pathname + location.search);
    try {
      const response = await fetch(`/api/npcs/${id}`, {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${this.session.token()}` },
      });
      if (!response.ok) throw new Error(String(response.status));
      const { npc } = (await response.json()) as { npc: { house?: string; nation?: string } };
      this.formTarget.set({ id: null, npc: { home: npc.house || npc.nation, build: npc } });
    } catch {
      this.statusMessage.set('That NPC could not be loaded. Go back to the NPC Creator and try again.');
    }
  }

  /** Leaves the keyboard on the menu's button, unless something opened over the page. */
  closeMenu(): void {
    if (!this.menuOpen()) return;
    this.menuButton()?.nativeElement.focus();
    this.menuOpen.set(false);
  }

  /** Choosing something closes the menu. Opening the list of players does not. */
  onMenuPress(event: Event): void {
    if ((event.target as HTMLElement).closest('button') !== null) this.closeMenu();
  }

  private closePanels(): void {
    this.menuOpen.set(false);
    this.pane.set('tree');
    this.formTarget.set(null);
    this.dossierPersonId.set(null);
    this.showLogins.set(false);
    this.showMentions.set(false);
    this.showReveal.set(false);
    this.showNations.set(false);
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
    return this.datasets.some((data) => data.error() !== null);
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

    const stillLoading = this.datasets.some((data) => data.loading());
    if (stillLoading || this.loadFailed()) {
      this.statusMessage.set('Not saved: the current data has not finished loading.');
      return;
    }

    const world = this.treeData.world();
    const saved = this.datasets.map((data) => data.serialize());
    try {
      const responses = await Promise.all(
        ['', '/events', '/lore', '/nations'].map((part, i) =>
          postWorld(`/api/world/${encodeURIComponent(world)}${part}`, saved[i], token),
        ),
      );

      if (responses.some(({ status }) => status === 401)) {
        // Unsaved edits are kept in this browser and come back after signing in.
        this.session.clear();
        return;
      }
      if (responses.some(({ ok }) => !ok)) {
        throw new Error(responses.map(({ status }) => status).join(', '));
      }

      this.datasets.forEach((data, i) => data.markSaved(saved[i]));
      this.statusMessage.set('Saved. Hidden things stay hidden.');
    } catch (cause) {
      this.statusMessage.set(cause instanceof Error ? `Save failed: ${cause.message}` : 'Save failed.');
    }
  }

  async onRevert(): Promise<void> {
    for (const data of this.datasets) await data.revert();
    this.statusMessage.set('Reverted to the last saved version.');
  }

  /** One file with everything, for safekeeping. */
  onExportBackup(): void {
    const everything = Object.assign({}, ...this.datasets.map((data) => JSON.parse(data.serialize())));
    downloadTextFile('family-trees-backup.json', `${JSON.stringify(everything, null, 2)}\n`);
    this.statusMessage.set('Downloaded a backup of everything.');
  }

  /** Tells the GM what is left to do, since a new person is not kept until Save. */
  onPersonSaved(id: string): void {
    if (this.formTarget()?.id !== null) return;
    const person = this.treeData.personById(id);
    if (person === undefined) return;
    const hidden = person.visibility === 'hidden' && person.visibleTo === undefined;
    this.statusMessage.set(
      `Added ${person.name}${hidden ? ', hidden from all players' : ''}. Press Save to keep them.`,
    );
  }

  /** An NPC creator PDF adds one person. Any other file is taken as a backup. */
  async onImport(field: HTMLInputElement): Promise<void> {
    const file = field.files?.[0];
    if (file !== undefined && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
      field.value = '';
      this.dossierPersonId.set(null);
      this.statusMessage.set(null);
      this.formTarget.set({ id: null, pdf: file });
      return;
    }
    await this.onImportBackup(field);
  }

  /** Replaces only what the file contains, and only on this screen until the GM saves. */
  async onImportBackup(field: HTMLInputElement): Promise<void> {
    const file = field.files?.[0];
    field.value = '';
    if (file === undefined) return;
    let backup: Partial<WorldPeopleFile & WorldEventsFile & WorldLoreFile & WorldNationsFile>;
    try {
      backup = JSON.parse(await file.text()) ?? {};
    } catch {
      backup = {};
    }
    const { people, events, lore, nations } = backup;
    const isList = (list: unknown, key: string): boolean =>
      Array.isArray(list) && list.every((item) => typeof item?.[key] === 'string');
    const parts = [
      { list: people, key: 'id', name: 'people', use: () => this.treeData.importAll(people!) },
      { list: events, key: 'id', name: 'events', use: () => this.timelineData.importAll(events!) },
      { list: lore, key: 'id', name: 'lore', use: () => this.loreData.importAll(lore!) },
      { list: nations, key: 'name', name: 'houses', use: () => this.nationsData.set(nations!) },
    ].filter(({ list }) => list !== undefined);
    if (parts.length === 0 || parts.some(({ list, key }) => !isList(list, key)) || nations?.some(({ houses }) => !Array.isArray(houses))) {
      this.statusMessage.set('That file is not a backup from this site. Nothing was changed.');
      return;
    }
    this.viewMode.clearFilter();
    for (const { use } of parts) use();
    const names = parts.map(({ name }) => name).join(', ');
    this.statusMessage.set(`Loaded ${names} from the file. Press Save to keep it, or Revert to go back.`);
  }

  onDismissStatus(): void {
    this.statusMessage.set(null);
  }
}
