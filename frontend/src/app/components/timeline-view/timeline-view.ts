import { Component, ElementRef, Injector, computed, inject, signal, viewChild } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
  type AbstractControl,
  type ValidationErrors,
} from '@angular/forms';
import { Eye, EyeOff, LucideAngularModule, Pencil, Trash2 } from 'lucide-angular';
import { DatePicker, type DatePartsValue } from '../date-picker/date-picker';
import { focusFirstInvalid } from '../first-invalid';
import { Modal } from '../modal/modal';
import { ResultCount } from '../result-count/result-count';
import { WikiText } from '../wiki-text/wiki-text';
import {
  DYNASTY_EVENT_TYPES,
  type DynastyEvent,
  type DynastyEventType,
} from '../../models/dynasty-event';
import { type Audience, EVERYONE, audienceFields, audienceLabel, audienceMode } from '../../models/audience';
import { houseLabel } from '../../models/labels';
import { PlayersService } from '../../services/players.service';
import { NewsService } from '../../services/news.service';
import { VisibilityDialogService } from '../../services/visibility-dialog.service';
import { type Versions, tidyVersions } from '../../models/versions';
import { PlayerVersions } from '../player-versions/player-versions';
import { VisibilityPicker } from '../visibility-picker/visibility-picker';
import { TimelineDataService } from '../../services/timeline-data.service';
import type { PlayerPerson } from '../../models/person';
import { TreeDataService } from '../../services/tree-data.service';
import { ViewModeService } from '../../services/view-mode.service';

interface EraGroup {
  era: string;
  events: DynastyEvent[];
}

/** Collapses a (possibly partial) day/month/year into a single comparable number. Mirrors PersonForm's helper of the same name. */
function toComparable(year: number | null, month: number | null, day: number | null): number | null {
  if (year === null) return null;
  return year * 10000 + (month ?? 1) * 100 + (day ?? 1);
}

/** End cannot precede start. Reported on the group, not a single field — mirrors PersonForm's `chronologyValidator`. */
function chronologyValidator(group: AbstractControl): ValidationErrors | null {
  const start = toComparable(
    group.get('startYear')?.value as number | null,
    group.get('startMonth')?.value as number | null,
    group.get('startDay')?.value as number | null,
  );
  const end = toComparable(
    group.get('endYear')?.value as number | null,
    group.get('endMonth')?.value as number | null,
    group.get('endDay')?.value as number | null,
  );
  if (start === null || end === null) return null;
  return end < start ? { chronology: true } : null;
}

/**
 * Vertical timeline of events, grouped by era.
 *
 * Vertical rather than horizontal: event titles stay readable without rotation,
 * and a long reign scrolls naturally in a side panel.
 *
 * The two-way link with the tree runs entirely through `ViewModeService` — this
 * component holds no reference to `TreeView`. Clicking an event publishes its
 * related person ids for the tree to highlight; a person selected in the tree
 * arrives here as a filter on `filteredEvents`.
 */
@Component({
  selector: 'app-timeline-view',
  imports: [Modal, ResultCount, PlayerVersions, VisibilityPicker, LucideAngularModule, ReactiveFormsModule, DatePicker, WikiText],
  templateUrl: './timeline-view.html',
  styleUrl: './timeline-view.scss',
})
export class TimelineView {
  private readonly timelineData = inject(TimelineDataService);
  private readonly treeData = inject(TreeDataService);
  private readonly viewMode = inject(ViewModeService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  readonly eventTypes = DYNASTY_EVENT_TYPES;
  readonly EyeIcon = Eye;
  readonly EyeOffIcon = EyeOff;
  readonly TrashIcon = Trash2;
  readonly EditIcon = Pencil;

  /** Distinguishes "no events exist yet" from "filters matched none". */
  readonly worldIsEmpty = computed<boolean>(() => this.timelineData.gmEvents().length === 0);

  readonly isGmView = this.viewMode.isGmView;
  readonly selectedEventId = this.viewMode.selectedEventId;
  readonly selectedPersonId = this.viewMode.selectedPersonId;
  readonly yearRange = this.viewMode.yearRange;
  readonly yearBounds = this.timelineData.yearBounds;
  readonly events = this.timelineData.filteredEvents;
  private readonly players = inject(PlayersService).players;
  readonly news = inject(NewsService);
  private readonly visibilityDialog = inject(VisibilityDialogService);

  readonly hiddenCount = this.timelineData.hiddenCount;
  readonly error = this.timelineData.error;

  readonly showAddForm = signal<boolean>(false);
  /** `null` while the open form is adding a new event; the event's id while editing an existing one. */
  readonly editingEventId = signal<string | null>(null);
  /** "Save changes" when editing, "Add event" when creating — same form, same submit handler either way. */
  readonly submitLabel = computed<string>(() => (this.editingEventId() === null ? 'Add event' : 'Save changes'));
  readonly formHeading = computed<string>(() => (this.editingEventId() === null ? 'New event' : 'Edit event'));

  /** Held as a signal rather than a form control, mirroring PersonForm's parent/spouse pickers — a search-and-pick chip list. */
  readonly relatedPersonIds = signal<string[]>([]);
  readonly personSearch = signal<string>('');

  readonly personResults = computed(() => {
    const chosen = new Set(this.relatedPersonIds());
    return this.treeData
      .searchByName(this.personSearch())
      .filter((candidate) => !chosen.has(candidate.id))
      .slice(0, 8);
  });

  /**
   * Nation/house timeline tags, same signal-not-form-control pattern as
   * `relatedPersonIds` above. Deliberately unscoped by the tree's current
   * nation/house filter (unlike `TreeDataService.houses`) — tagging an event
   * shouldn't be limited to whatever the GM happens to have the tree filtered
   * to right now.
   */
  readonly eventNations = signal<string[]>([]);
  readonly eventHouses = signal<string[]>([]);
  readonly nationTagSearch = signal<string>('');
  readonly houseTagSearch = signal<string>('');

  private readonly allHouses = computed<string[]>(() => this.treeData.nationTree().flatMap(({ houses }) => houses));

  readonly nationTagResults = computed(() => {
    const chosen = new Set(this.eventNations());
    const term = this.nationTagSearch().trim().toLowerCase();
    return this.treeData
      .nations()
      .filter((nation) => !chosen.has(nation) && (term === '' || nation.toLowerCase().includes(term)))
      .slice(0, 8);
  });

  readonly houseTagResults = computed(() => {
    const chosen = new Set(this.eventHouses());
    const term = this.houseTagSearch().trim().toLowerCase();
    return this.allHouses()
      .filter((house) => !chosen.has(house) && (term === '' || house.toLowerCase().includes(term)))
      .slice(0, 8);
  });

  /** Each player's own text while the form is open. */
  readonly versions = signal<Versions>({});
  readonly versionCount = computed(() => Object.keys(tidyVersions(this.versions()) ?? {}).length);

  /** Who sees the event in the open form. */
  readonly audience = signal<Audience>(EVERYONE);
  readonly houseLabel = houseLabel;

  startError(): string {
    const { startYear } = this.addForm.controls;
    return startYear.touched && startYear.invalid ? 'A start year is required.' : '';
  }

  endError(): string {
    return this.addForm.hasError('chronology') ? 'End date cannot precede start date.' : '';
  }

  whoSees(event: DynastyEvent): string {
    return audienceLabel(event, this.players());
  }

  hiddenFromAll(event: DynastyEvent): boolean {
    return audienceMode(event, this.players()) === 'nobody';
  }

  readonly addForm = this.formBuilder.nonNullable.group(
    {
      title: ['', [Validators.required]],
      type: ['other' as DynastyEventType],
      startDay: this.formBuilder.control<number | null>(null, [Validators.min(1), Validators.max(31)]),
      startMonth: this.formBuilder.control<number | null>(null, [Validators.min(1), Validators.max(12)]),
      startYear: [1500, [Validators.required]],
      endDay: this.formBuilder.control<number | null>(null, [Validators.min(1), Validators.max(31)]),
      endMonth: this.formBuilder.control<number | null>(null, [Validators.min(1), Validators.max(12)]),
      endYear: this.formBuilder.control<number | null>(null),
      era: [''],
      description: [''],
    },
    { validators: chronologyValidator },
  );

  /** Contiguous runs of the same era, so the spine gets readable section heads. */
  readonly grouped = computed<EraGroup[]>(() => {
    const groups: EraGroup[] = [];
    for (const event of this.events()) {
      const era = event.era ?? '';
      const last = groups.at(-1);
      if (last !== undefined && last.era === era) {
        last.events.push(event);
      } else {
        groups.push({ era, events: [event] });
      }
    }
    return groups;
  });

  /** The person tapped on the tree, as the current view sees them. */
  readonly selectedPerson = computed(() => {
    const pool: readonly PlayerPerson[] = this.isGmView()
      ? this.treeData.gmPeople()
      : this.treeData.playerPeople();
    return pool.find((person) => person.id === this.selectedPersonId());
  });

  readonly selectedPersonName = computed<string | null>(() => {
    const id = this.selectedPersonId();
    return id === null ? null : this.treeData.nameFor(id);
  });

  nameFor(personId: string): string {
    return this.treeData.nameFor(personId);
  }

  /** "1780" alone, or "1780–1785" when the event has an end year — mirrors PersonCard's birth–death formatting. */
  formatEventYears(event: DynastyEvent): string {
    return event.endYear === undefined ? `${event.startYear}` : `${event.startYear}–${event.endYear}`;
  }

  /** Clicking the selected event again clears the tree highlight. */
  onSelectEvent(event: DynastyEvent): void {
    this.viewMode.selectEvent(this.selectedEventId() === event.id ? null : event);
  }

  onClearPersonFilter(): void {
    this.viewMode.selectPerson(null);
  }

  onYearFromChange(raw: string): void {
    const parsed = raw === '' ? null : Number(raw);
    this.viewMode.setYearRange({
      from: parsed === null || Number.isNaN(parsed) ? null : parsed,
      to: this.yearRange().to,
    });
  }

  onYearToChange(raw: string): void {
    const parsed = raw === '' ? null : Number(raw);
    this.viewMode.setYearRange({
      from: this.yearRange().from,
      to: parsed === null || Number.isNaN(parsed) ? null : parsed,
    });
  }

  onClearYears(): void {
    this.viewMode.clearYearRange();
  }

  onToggleVisibility(event: DynastyEvent): void {
    this.visibilityDialog.open('event', event.id);
  }

  onDelete(event: DynastyEvent): void {
    this.timelineData.deleteEvent(event.id);
    // The pressed button goes with the event.
    this.heading()?.nativeElement.focus();
  }

  addRelatedPerson(id: string): void {
    this.relatedPersonIds.update((current) => [...current, id]);
    this.personSearch.set('');
  }

  removeRelatedPerson(id: string): void {
    this.relatedPersonIds.update((current) => current.filter((personId) => personId !== id));
  }

  addNationTag(nation: string): void {
    this.eventNations.update((current) => [...current, nation]);
    this.nationTagSearch.set('');
  }

  removeNationTag(nation: string): void {
    this.eventNations.update((current) => current.filter((n) => n !== nation));
  }

  addHouseTag(house: string): void {
    this.eventHouses.update((current) => [...current, house]);
    this.houseTagSearch.set('');
  }

  removeHouseTag(house: string): void {
    this.eventHouses.update((current) => current.filter((h) => h !== house));
  }

  onToggleAddForm(): void {
    this.showAddForm.update((open) => !open);
    if (this.showAddForm()) {
      this.editingEventId.set(null);
      const selected = this.selectedPersonId();
      const selectedPerson = selected === null ? undefined : this.treeData.personById(selected);
      // Pre-seeded with the tree-selected person, if any — still just a starting
      // point, not a requirement; the pickers below can add or remove freely.
      this.relatedPersonIds.set(selected === null ? [] : [selected]);
      this.personSearch.set('');
      this.eventNations.set(selectedPerson === undefined ? [] : [selectedPerson.nation]);
      this.eventHouses.set(selectedPerson === undefined ? [] : [selectedPerson.house]);
      this.nationTagSearch.set('');
      this.houseTagSearch.set('');
      this.addForm.reset({
        title: '',
        type: 'other',
        startDay: null,
        startMonth: null,
        startYear: this.yearBounds()?.max ?? 1500,
        endDay: null,
        endMonth: null,
        endYear: null,
        era: '',
        description: '',
      });
      this.audience.set(EVERYONE);
      this.versions.set({});
    }
  }

  /** Opens the same form pre-filled from an existing event, for `onSubmitEvent` to update instead of create. */
  onEditEvent(event: DynastyEvent): void {
    this.editingEventId.set(event.id);
    this.relatedPersonIds.set([...event.relatedPersonIds]);
    this.personSearch.set('');
    this.eventNations.set([...event.nations]);
    this.eventHouses.set([...event.houses]);
    this.nationTagSearch.set('');
    this.houseTagSearch.set('');
    this.addForm.reset({
      title: event.title,
      type: event.type,
      startDay: event.startDay ?? null,
      startMonth: event.startMonth ?? null,
      startYear: event.startYear,
      endDay: event.endDay ?? null,
      endMonth: event.endMonth ?? null,
      endYear: event.endYear ?? null,
      era: event.era ?? '',
      description: event.description ?? '',
    });
    this.audience.set(event);
    this.versions.set({ ...event.versions });
    this.showAddForm.set(true);
  }

  /** Creates a new event, or updates the one being edited — same form, same validation, same draft shape either way. */
  onSubmitEvent(): void {
    if (this.addForm.invalid) {
      this.addForm.markAllAsTouched();
      focusFirstInvalid(this.host, this.injector);
      return;
    }
    const value = this.addForm.getRawValue();

    // Day/month are precision on top of a year; without a year they are
    // meaningless — mirrors PersonForm's birth/death handling. startYear is
    // always present (required), so start day/month always apply when set.
    // Optional fields are set to `undefined` rather than omitted: updateEvent
    // merges the draft onto the existing event, so an *omitted* key would
    // silently leave a stale value in place instead of clearing it.
    const endDay = value.endYear !== null ? value.endDay : null;
    const endMonth = value.endYear !== null ? value.endMonth : null;

    const draft: Omit<DynastyEvent, 'id'> = {
      title: value.title.trim(),
      type: value.type,
      startYear: value.startYear,
      startMonth: value.startMonth ?? undefined,
      startDay: value.startDay ?? undefined,
      endYear: value.endYear ?? undefined,
      endMonth: endMonth ?? undefined,
      endDay: endDay ?? undefined,
      nations: this.eventNations(),
      houses: this.eventHouses(),
      relatedPersonIds: this.relatedPersonIds(),
      ...audienceFields(this.audience()),
      versions: tidyVersions(this.versions()),
      era: value.era.trim() !== '' ? value.era.trim() : undefined,
      description: value.description.trim() !== '' ? value.description.trim() : undefined,
    };

    const editingId = this.editingEventId();
    if (editingId === null) {
      this.timelineData.addEvent(draft);
    } else {
      this.timelineData.updateEvent(editingId, draft);
    }

    this.closeAddForm();
  }

  /** startYear is a required, non-nullable control — a cleared picker still writes `null` through
   *  so Validators.required catches it and the existing "A start year is required" error shows,
   *  even though the control's static type says it never holds null. */
  onStartDateChange(value: DatePartsValue): void {
    this.addForm.controls.startDay.setValue(value.day);
    this.addForm.controls.startMonth.setValue(value.month);
    this.addForm.controls.startYear.setValue(value.year as number);
    this.addForm.controls.startYear.markAsTouched();
  }

  onEndDateChange(value: DatePartsValue): void {
    this.addForm.controls.endDay.setValue(value.day);
    this.addForm.controls.endMonth.setValue(value.month);
    this.addForm.controls.endYear.setValue(value.year);
  }

  closeAddForm(): void {
    this.showAddForm.set(false);
    this.editingEventId.set(null);
    this.relatedPersonIds.set([]);
    this.personSearch.set('');
    this.eventNations.set([]);
    this.eventHouses.set([]);
    this.nationTagSearch.set('');
    this.houseTagSearch.set('');
  }
}
