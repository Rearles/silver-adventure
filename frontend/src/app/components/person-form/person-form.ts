import { Component, ElementRef, Injector, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
  type AbstractControl,
  type ValidationErrors,
} from '@angular/forms';
import { type Audience, EVERYONE, audienceFields, parentageAudience, parentageFields } from '../../models/audience';
import { npcDraft } from '../../models/npc';
import { CreatorsService } from '../../services/creators.service';
import type { ApprovedCharacter, MadeCharacter } from '../../services/gm-only';
import { PlayersService } from '../../services/players.service';
import { SessionService } from '../../services/session.service';
import { houseLabel } from '../../models/labels';
import type { GmNotes, Person } from '../../models/person';
import { SILHOUETTES, silhouetteUrl } from '../../models/silhouettes';
import { ViewModeService } from '../../services/view-mode.service';
import { TreeDataService } from '../../services/tree-data.service';
import { type Versions, tidyVersions } from '../../models/versions';
import { PlayerVersions } from '../player-versions/player-versions';
import { VisibilityPicker } from '../visibility-picker/visibility-picker';
import { focusFirstInvalid } from '../first-invalid';
import { ResultCount } from '../result-count/result-count';
import { DatePicker, type DatePartsValue } from '../date-picker/date-picker';

/** Collapses a (possibly partial) day/month/year into a single comparable number. */
function toComparable(year: number | null, month: number | null, day: number | null): number | null {
  if (year === null) return null;
  return year * 10000 + (month ?? 1) * 100 + (day ?? 1);
}

/** Death cannot precede birth. Reported on the group, not a single field. */
function chronologyValidator(group: AbstractControl): ValidationErrors | null {
  const birth = toComparable(
    group.get('birthYear')?.value as number | null,
    group.get('birthMonth')?.value as number | null,
    group.get('birthDay')?.value as number | null,
  );
  const death = toComparable(
    group.get('deathYear')?.value as number | null,
    group.get('deathMonth')?.value as number | null,
    group.get('deathDay')?.value as number | null,
  );
  if (birth === null || death === null) return null;
  return death < birth ? { chronology: true } : null;
}

/**
 * Reactive form for adding or editing a person.
 *
 * Parent and spouse links are held as signals rather than form controls: they are
 * search-and-pick chip lists, which a `FormArray` models awkwardly. Spouse
 * reciprocity is not handled here — `TreeDataService` normalises both halves of a
 * marriage on commit, so the form only records one side.
 */
@Component({
  selector: 'app-person-form',
  imports: [ReactiveFormsModule, DatePicker, PlayerVersions, ResultCount, VisibilityPicker],
  templateUrl: './person-form.html',
  styleUrl: './person-form.scss',
})
export class PersonForm {
  private readonly viewMode = inject(ViewModeService);
  private readonly treeData = inject(TreeDataService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly creators = inject(CreatorsService);
  private readonly players = inject(PlayersService);
  private readonly session = inject(SessionService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** `null` opens the form for a brand-new person. */
  readonly personId = input<string | null>(null);
  /** A character's PDF to start a new person from. */
  readonly pdf = input<File | null>(null);
  /** The same data, straight from one of the creators. */
  readonly made = input<MadeCharacter | null>(null);
  readonly closed = output<void>();
  readonly saved = output<string>();

  readonly form = this.formBuilder.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.maxLength(120)]],
      house: ['', [Validators.required, Validators.maxLength(80)]],
      nation: ['', [Validators.required, Validators.maxLength(80)]],
      title: [''],
      birthDay: this.formBuilder.control<number | null>(null, [Validators.min(1), Validators.max(31)]),
      birthMonth: this.formBuilder.control<number | null>(null, [Validators.min(1), Validators.max(12)]),
      birthYear: this.formBuilder.control<number | null>(null),
      deathDay: this.formBuilder.control<number | null>(null, [Validators.min(1), Validators.max(31)]),
      deathMonth: this.formBuilder.control<number | null>(null, [Validators.min(1), Validators.max(12)]),
      deathYear: this.formBuilder.control<number | null>(null),
      isAlive: [true],
      generation: [0, [Validators.required]],
      successionOrder: this.formBuilder.control<number | null>(null),
      silhouette: [''],
      silhouetteFlipped: [false],
      notes: [''],
      tags: [''],
    },
    { validators: chronologyValidator },
  );

  /** Each player's version while the form is open, by player id. */
  readonly bios = signal<Versions>({});

  /** Who sees this person, and who sees their parents. */
  readonly audience = signal<Audience>(EVERYONE);
  readonly parentage = signal<Audience>(EVERYONE);
  readonly houseLabel = houseLabel;
  readonly nations = this.treeData.nationTree;

  /** What the PDF held for the GM alone. It goes into the new person's GM notes. */
  private readonly gmNotes = signal<GmNotes | undefined>(undefined);
  /** What happened to the last PDF. */
  readonly pdfMessage = signal<string>('');

  readonly words = this.creators.words;
  /** Approved player characters. Whether one belongs on a family tree is the GM's choice alone. */
  readonly approved = signal<ApprovedCharacter[]>([]);

  readonly silhouettes = SILHOUETTES;
  readonly silhouetteUrl = silhouetteUrl;

  readonly parentIds = signal<string[]>([]);
  readonly spouseIds = signal<string[]>([]);
  readonly parentSearch = signal<string>('');
  readonly spouseSearch = signal<string>('');

  readonly isEditing = computed<boolean>(() => this.personId() !== null);
  readonly heading = computed<string>(() =>
    this.isEditing() ? 'Edit person' : 'Add Person',
  );

  /** A person may have at most two parents. */
  readonly parentsFull = computed<boolean>(() => this.parentIds().length >= 2);

  readonly parentResults = computed(() => {
    const chosen = new Set(this.parentIds());
    return this.treeData
      .searchByName(this.parentSearch(), this.personId() ?? undefined)
      .filter((candidate) => !chosen.has(candidate.id))
      .slice(0, 8);
  });

  readonly spouseResults = computed(() => {
    const chosen = new Set(this.spouseIds());
    return this.treeData
      .searchByName(this.spouseSearch(), this.personId() ?? undefined)
      .filter((candidate) => !chosen.has(candidate.id))
      .slice(0, 8);
  });

  constructor() {
    // Repopulate whenever the shell points the form at a different person.
    effect(() => {
      const id = this.personId();
      if (id === null) {
        this.resetForNew();
        const pdf = this.pdf();
        const made = this.made();
        untracked(() => void this.findApproved());
        if (pdf !== null) void this.fillFrom(pdf);
        else if (made !== null) this.fillWith(made, made.source);
        return;
      }
      const person = this.treeData.personById(id);
      if (person === undefined) {
        this.resetForNew();
        return;
      }
      this.form.reset({
        name: person.name,
        house: person.house,
        nation: person.nation,
        title: person.title ?? '',
        birthDay: person.birthDay ?? null,
        birthMonth: person.birthMonth ?? null,
        birthYear: person.birthYear ?? null,
        deathDay: person.deathDay ?? null,
        deathMonth: person.deathMonth ?? null,
        deathYear: person.deathYear ?? null,
        isAlive: person.isAlive,
        generation: person.generation,
        successionOrder: person.successionOrder ?? null,
        silhouette: person.silhouette ?? '',
        silhouetteFlipped: person.silhouetteFlipped ?? false,
        notes: person.notes ?? '',
        tags: (person.tags ?? []).join(', '),
      });
      this.audience.set(person);
      this.parentage.set(parentageAudience(person));
      this.bios.set({ ...person.bios });
      this.parentIds.set([...person.parentIds]);
      this.spouseIds.set([...person.spouseIds]);
      this.parentSearch.set('');
      this.spouseSearch.set('');
    });
  }

  private resetForNew(): void {
    // Starts in the nation and house being looked at, when it is just one.
    const filter = untracked(this.viewMode.filter);
    const tree = untracked(this.nations);
    const house = filter.houses.length === 1 ? filter.houses[0] : '';
    const nation =
      tree.find(({ houses }) => houses.includes(house))?.name ??
      (filter.nations.length === 1 ? filter.nations[0] : '');
    this.form.reset({
      name: '',
      house,
      nation,
      title: '',
      birthDay: null,
      birthMonth: null,
      birthYear: null,
      deathDay: null,
      deathMonth: null,
      deathYear: null,
      isAlive: true,
      generation: 0,
      successionOrder: null,
      silhouette: '',
      silhouetteFlipped: false,
      notes: '',
      tags: '',
    });
    this.gmNotes.set(undefined);
    this.pdfMessage.set('');
    this.audience.set(EVERYONE);
    this.parentage.set(EVERYONE);
    this.bios.set({});
    this.parentIds.set([]);
    this.spouseIds.set([]);
    this.parentSearch.set('');
    this.spouseSearch.set('');
  }

  onChoosePdf(field: HTMLInputElement): void {
    const file = field.files?.[0];
    field.value = '';
    if (file !== undefined) void this.fillFrom(file);
  }

  /** Only fills in the form. Nobody is added until the GM presses Add Person. */
  private async fillFrom(file: File): Promise<void> {
    this.pdfMessage.set('Reading the PDF...');
    let data: unknown;
    try {
      const { readCharacterPdf } = await import('../../services/character-pdf');
      data = await readCharacterPdf(file);
    } catch {
      this.pdfMessage.set('The PDF reader did not load. Check your connection and try again.');
      return;
    }
    this.fillWith(data, 'the PDF');
  }

  private async findApproved(): Promise<void> {
    try {
      const found = (await this.creators.gmOnly()?.approvedCharacters(this.session.token())) ?? [];
      const names = new Map(this.players.players().map(({ id, name }) => [id, name]));
      this.approved.set(found.map((one) => ({ ...one, owner: names.get(one.owner) ?? '' })));
    } catch {
      this.approved.set([]);
    }
  }

  async onChooseCharacter(id: string): Promise<void> {
    if (id === '') return;
    try {
      const made = await this.creators.gmOnly()!.readCharacter(id, this.session.token());
      this.fillWith(made, made.source);
    } catch {
      this.pdfMessage.set('That character could not be loaded. Check your connection and try again.');
    }
  }

  private fillWith(data: unknown, source: string): void {
    const npc = npcDraft(data, untracked(this.nations));
    if (npc === null) {
      this.pdfMessage.set(untracked(this.words)?.notOne ?? '');
      return;
    }
    const { name, title, house, nation, home, silhouette, silhouetteFlipped, gmNotes } = npc;
    this.form.patchValue({ name, title, nation, house, silhouette, silhouetteFlipped });
    this.gmNotes.set(gmNotes);
    this.audience.set({ visibility: 'hidden' });
    const twin = untracked(this.treeData.gmPeople)
      .some((person) => person.name.toLowerCase() === name.toLowerCase() && person.house === house);
    this.pdfMessage.set(
      [
        `Filled in ${name === '' ? untracked(this.words)?.nobody : name} from ${source}, hidden from all players.`,
        'The stats, looks and notes go into the GM notes.',
        house === '' ? (home === '' ? 'They have no house yet, so choose one.' : `${home} is not on this site, so choose a house.`) : '',
        twin ? `${houseLabel(house)} already has someone called ${name}. This adds a second one.` : '',
      ]
        .filter((line) => line !== '')
        .join(' '),
    );
  }

  housesOf(nation: string): string[] {
    return this.nations().find(({ name }) => name === nation)?.houses ?? [];
  }

  /** A house from another nation can't stay chosen. A nation's only house is chosen for you. */
  onNationChange(): void {
    const { nation, house } = this.form.controls;
    const houses = this.housesOf(nation.value);
    if (!houses.includes(house.value)) house.setValue(houses.length === 1 ? houses[0] : '');
  }

  nameFor(id: string): string {
    return this.treeData.nameFor(id);
  }

  addParent(id: string): void {
    if (this.parentsFull()) return;
    this.parentIds.update((current) => [...current, id]);
    this.parentSearch.set('');
  }

  removeParent(id: string): void {
    this.parentIds.update((current) => current.filter((parentId) => parentId !== id));
  }

  addSpouse(id: string): void {
    this.spouseIds.update((current) => [...current, id]);
    this.spouseSearch.set('');
  }

  removeSpouse(id: string): void {
    this.spouseIds.update((current) => current.filter((spouseId) => spouseId !== id));
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(this.host, this.injector);
      return;
    }

    const value = this.form.getRawValue();
    const tags = value.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag !== '');

    // Day/month are precision on top of a year; without a year they are meaningless,
    // so a lingering day/month left over from a cleared year field is dropped here.
    const birthDay = value.birthYear !== null ? value.birthDay : null;
    const birthMonth = value.birthYear !== null ? value.birthMonth : null;
    const deathDay = value.deathYear !== null ? value.deathDay : null;
    const deathMonth = value.deathYear !== null ? value.deathMonth : null;

    const draft: Omit<Person, 'id'> = {
      name: value.name.trim(),
      house: value.house.trim(),
      nation: value.nation.trim(),
      isAlive: value.isAlive,
      parentIds: this.parentIds(),
      spouseIds: this.spouseIds(),
      generation: value.generation,
      ...audienceFields(this.audience()),
      ...parentageFields(this.parentage()),
      ...(value.title.trim() !== '' ? { title: value.title.trim() } : {}),
      ...(value.birthYear !== null ? { birthYear: value.birthYear } : {}),
      ...(birthMonth !== null ? { birthMonth } : {}),
      ...(birthDay !== null ? { birthDay } : {}),
      ...(value.deathYear !== null ? { deathYear: value.deathYear } : {}),
      ...(deathMonth !== null ? { deathMonth } : {}),
      ...(deathDay !== null ? { deathDay } : {}),
      ...(value.successionOrder !== null ? { successionOrder: value.successionOrder } : {}),
      ...(tags.length > 0 ? { tags } : {}),
    };
    // `notes` is explicit `undefined` (never an omitted key) so an edit that clears
    // the field actually clears it: `updatePerson` merges via spread, and an omitted
    // key would leave the previous value in place instead of blanking it.
    const trimmedNotes = value.notes.trim();
    draft.notes = trimmedNotes !== '' ? trimmedNotes : undefined;

    draft.bios = tidyVersions(this.bios());
    // Same reason: picking "None" has to clear an earlier choice.
    draft.silhouette = value.silhouette !== '' ? value.silhouette : undefined;
    draft.silhouetteFlipped = value.silhouette !== '' && value.silhouetteFlipped ? true : undefined;

    const existingId = this.personId();
    if (existingId !== null) {
      // Preserve gmNotes: this form never touches them, the dossier owns them.
      this.treeData.updatePerson(existingId, draft);
      this.saved.emit(existingId);
    } else {
      const gmNotes = this.gmNotes();
      const created = this.treeData.addPerson(gmNotes === undefined ? draft : { ...draft, gmNotes });
      this.saved.emit(created.id);
    }
    this.closed.emit();
  }

  onBirthDateChange(value: DatePartsValue): void {
    this.form.controls.birthDay.setValue(value.day);
    this.form.controls.birthMonth.setValue(value.month);
    this.form.controls.birthYear.setValue(value.year);
  }

  onDeathDateChange(value: DatePartsValue): void {
    this.form.controls.deathDay.setValue(value.day);
    this.form.controls.deathMonth.setValue(value.month);
    this.form.controls.deathYear.setValue(value.year);
  }

  onCancel(): void {
    this.closed.emit();
  }

  onDelete(): void {
    const id = this.personId();
    if (id === null) return;
    this.treeData.deletePerson(id);
    this.closed.emit();
  }
}
