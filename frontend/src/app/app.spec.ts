import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app';
import { SILHOUETTES, silhouetteUrl } from './models/silhouettes';
import { CreatorsService } from './services/creators.service';
import { SessionService } from './services/session.service';
import { TreeDataService } from './services/tree-data.service';
import { ViewModeService } from './services/view-mode.service';

/**
 * Integration tests for the one guarantee the whole app exists to provide:
 * nothing GM-only may reach the DOM in Player View.
 *
 * These drive the real component tree against a stubbed `fetch`, so they cover the
 * template gating rather than just the projection functions.
 */

const SECRET_TOKEN = 'ZZ_SECRET_MARKER_ZZ';
const HIDDEN_NAME = 'ZZ_HIDDEN_PERSON_ZZ';
const HIDDEN_EVENT = 'ZZ_HIDDEN_EVENT_ZZ';

const worldPeople = {
  people: [
    {
      id: 'p1',
      name: 'PersonA HouseC',
      house: 'HouseC',
      nation: 'NationA',
      title: 'King',
      silhouette: SILHOUETTES[0].id,
      silhouetteFlipped: true,
      isAlive: false,
      parentIds: [],
      spouseIds: [],
      generation: 0,
      visibility: 'known',
      hideParentage: false,
      notes: 'COMMON',
      bios: { a: 'FOR-A' },
      gmNotes: { secrets: SECRET_TOKEN, motivations: SECRET_TOKEN },
    },
    {
      id: 'p2',
      name: HIDDEN_NAME,
      house: 'HouseC',
      nation: 'NationA',
      isAlive: true,
      parentIds: ['p1'],
      spouseIds: [],
      generation: 1,
      visibility: 'hidden',
      hideParentage: false,
    },
    {
      id: 'p3',
      name: 'PersonB HouseA',
      house: 'HouseA',
      nation: 'NationA',
      isAlive: true,
      parentIds: ['p1'],
      spouseIds: [],
      generation: 1,
      visibility: 'known',
      hideParentage: true,
    },
  ],
};

const worldEvents = {
  events: [
    {
      id: 'e1',
      title: 'Coronation of PersonA',
      type: 'coronation',
      startYear: 1468,
      relatedPersonIds: ['p1'],
      nations: ['NationA'],
      houses: ['HouseC'],
      visibility: 'known',
    },
    {
      id: 'e2',
      title: HIDDEN_EVENT,
      type: 'other',
      startYear: 1470,
      relatedPersonIds: ['p1', 'p2'],
      nations: [],
      houses: [],
      visibility: 'hidden',
    },
  ],
};

const APPROVED = {
  id: 'c1',
  owner: 'ann',
  state: 'approved',
  build: { name: 'Test character', race: 'Elf', family: 'House HouseA', attr: {}, secret: 'FOR-THE-GM', story: 'BACKSTORY' },
};

function stubFetch(): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: unknown) => {
      const url = String(input);
      // Matches the live API paths (/api/world/:world and /api/world/:world/events),
      // not the old data/{world}[-events].json static files.
      const body = url.endsWith('/events')
        ? worldEvents
        : url.endsWith('/lore')
          ? { lore: [] }
          : url.endsWith('/nations')
            ? { nations: [{ name: 'NationB', houses: ['Empty', 'Other'] }] }
          : url === '/api/npcs/abc'
            ? { npc: { name: 'From the creator', house: 'HouseA', attr: {} } }
          : url === '/api/waiting'
            ? { open: true, characters: 2, premise: false }
          : url === '/api/characters' || url === '/api/characters/c1'
            ? {
                characters: [APPROVED, { ...APPROVED, id: 'c2', state: 'progress', build: { name: 'Not yet' } }],
                character: APPROVED,
              }
          : url === '/api/players'
            ? { players: ['Ann', 'Bob'].map((name) => ({ id: name.toLowerCase(), name, hasPassword: true })) }
            : worldPeople;
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }),
  );
}

async function createApp() {
  TestBed.inject(SessionService).set({ token: 'good', role: 'gm', name: 'GM' });
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  // What only the GM gets arrives a moment after signing in.
  await vi.waitFor(() =>
    expect(TestBed.inject(CreatorsService).words() !== null || !TestBed.inject(SessionService).isGm()).toBe(true),
  );
  await settle(fixture);
  return fixture;
}

async function settle(fixture: ComponentFixture<App>): Promise<void> {
  for (let i = 0; i < 5; i += 1) {
    await fixture.whenStable();
    fixture.detectChanges();
  }
}

/** Clicks the button whose title attribute matches, if present. */
function clickByTitle(root: HTMLElement, title: string): boolean {
  const button = root.querySelector<HTMLButtonElement>(`button[title="${title}"]`);
  if (button === null) return false;
  button.click();
  return true;
}

/** Has the GM look at the trees as a player with no biography of their own. */
function viewAsPlayer(): void {
  TestBed.inject(ViewModeService).viewAs('someone');
}

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    stubFetch();
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
  });

  it('creates the app and loads the world', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('h1')?.textContent).toContain('Family Trees');
    expect(root.textContent).toContain('PersonA HouseC');
  });

  it('shows hidden people as redacted records in GM View', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.textContent).toContain(HIDDEN_NAME);
    expect(root.querySelectorAll('.note-redacted').length).toBeGreaterThan(0);
  });

  it('removes hidden people entirely in Player View', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;

    viewAsPlayer();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(root.textContent).not.toContain(HIDDEN_NAME);
    expect(root.querySelectorAll('.note-redacted').length).toBe(0);
    // The known people are still on the chart.
    expect(root.textContent).toContain('PersonA HouseC');
    expect(root.textContent).toContain('PersonB HouseA');
  });

  it('removes hidden events in Player View but keeps known ones', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.textContent).toContain(HIDDEN_EVENT);

    viewAsPlayer();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(root.textContent).not.toContain(HIDDEN_EVENT);
    expect(root.textContent).toContain('Coronation of PersonA');
  });

  it('exposes the GM dossier in GM View, secrets included', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;

    expect(clickByTitle(root, 'GM notes')).toBe(true);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(root.querySelector('app-gm-dossier')).not.toBeNull();
    // The secret is present in the GM-facing DOM, as an input value.
    const values = [...root.querySelectorAll('input, textarea')].map(
      (element) => (element as HTMLInputElement | HTMLTextAreaElement).value,
    );
    expect(values.some((value) => value.includes(SECRET_TOKEN))).toBe(true);
  });

  it('never renders the dossier component, or any gmNotes value, in Player View', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;

    // Open the dossier first, so switching mode has something to tear down.
    clickByTitle(root, 'GM notes');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.querySelector('app-gm-dossier')).not.toBeNull();

    viewAsPlayer();
    await fixture.whenStable();
    fixture.detectChanges();

    // Not merely hidden — absent from the component tree.
    expect(root.querySelector('app-gm-dossier')).toBeNull();
    expect(root.querySelector('app-person-form')).toBeNull();

    // No GM string survives anywhere: text, attributes, or control values.
    expect(root.innerHTML).not.toContain(SECRET_TOKEN);
    const values = [...root.querySelectorAll('input, textarea')].map(
      (element) => (element as HTMLInputElement | HTMLTextAreaElement).value,
    );
    expect(values.some((value) => value.includes(SECRET_TOKEN))).toBe(false);
  });

  it('offers no GM affordances at all in Player View', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('button[title="GM notes"]')).not.toBeNull();

    viewAsPlayer();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(root.querySelector('button[title="GM notes"]')).toBeNull();
    expect(root.querySelector('button[title="Edit person"]')).toBeNull();
    expect(root.querySelector('button[title="Who sees this person"]')).toBeNull();
  });

  it('puts the lines of the tree in words, and names only people the reader can see', async () => {
    const fixture = await createApp();
    const words = () => [...fixture.nativeElement.querySelectorAll('app-person-card .sr-only')].map((p) => p.textContent.trim());

    expect(words()).toEqual(['Child of PersonA HouseC.', 'Child of PersonA HouseC.']);

    // One child is hidden, and the other's parents are.
    viewAsPlayer();
    await settle(fixture);
    expect(words()).toEqual([]);
  });

  it('says what is wrong in the person form, and goes to the first such field', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;
    document.body.append(root);

    const add = [...root.querySelectorAll<HTMLButtonElement>('header button')].find((b) => b.textContent?.trim() === '+ Person')!;
    add.focus();
    add.click();
    await settle(fixture);
    expect(root.querySelector('dialog')!.contains(document.activeElement)).toBe(true);

    root.querySelector<HTMLButtonElement>('.person-form [type="submit"]')!.click();
    await settle(fixture);
    const name = root.querySelector('#pf-name')!;
    expect(document.activeElement).toBe(name);
    expect(name.getAttribute('aria-invalid')).toBe('true');
    expect(root.querySelector('#' + name.getAttribute('aria-describedby'))?.textContent).toContain('A name is required.');

    // Escape
    root.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
    await settle(fixture);
    expect(root.querySelector('dialog')).toBeNull();
    await vi.waitFor(() => expect(document.activeElement).toBe(add));
    root.remove();
  });

  it('folds the buttons into a menu that closes once one is pressed', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;
    const menu = root.querySelector<HTMLButtonElement>('.menu-button')!;

    menu.click();
    await settle(fixture);
    expect(menu.getAttribute('aria-expanded')).toBe('true');
    [...root.querySelectorAll<HTMLButtonElement>('#header-actions button')].find((b) => b.textContent?.trim() === 'Lore')!.click();
    await settle(fixture);
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    expect(root.querySelector('dialog app-lore-library')).not.toBeNull();
  });

  it('does not badge concealed parentage in Player View', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;

    // GM View marks PersonB's concealed parentage so the GM can see the state.
    expect(root.querySelectorAll('.note-parentage').length).toBe(1);

    viewAsPlayer();
    await fixture.whenStable();
    fixture.detectChanges();

    // In Player View the badge would itself reveal whose parentage is secret.
    expect(root.querySelectorAll('.note-parentage').length).toBe(0);
    expect(root.textContent).toContain('PersonB HouseA');
  });

  it('shows the chosen silhouette, and an empty frame for anyone without one', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;
    const portraits = [...root.querySelectorAll('app-person-card .portrait')];

    expect(portraits.filter((img) => img.classList.contains('no-portrait')).length).toBe(2);
    const chosen = portraits.find((img) => !img.classList.contains('no-portrait'));
    expect(chosen?.getAttribute('src')).toBe(silhouetteUrl(SILHOUETTES[0].id));
    expect(chosen?.classList.contains('flipped')).toBe(true);
  });

  it('dims people an event does not involve, and clears the dimming again', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;

    // Nothing selected: nothing dimmed.
    expect(root.querySelectorAll('app-person-card.is-dimmed').length).toBe(0);

    const coronation = [...root.querySelectorAll<HTMLButtonElement>('.event .title')].find(
      (button) => button.textContent?.includes('Coronation of PersonA'),
    );
    coronation?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    // The coronation involves p1 only, so the other two cards dim back.
    expect(root.querySelectorAll('app-person-card.is-highlighted').length).toBe(1);
    expect(root.querySelectorAll('app-person-card.is-dimmed').length).toBe(2);

    // Clicking the same event again clears the selection.
    coronation?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(root.querySelectorAll('app-person-card.is-dimmed').length).toBe(0);
  });

  it('drops the rumoured parentage connector in Player View', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;

    // PersonB has hideParentage, so GM View draws a dashed "rumoured" link.
    expect(root.querySelectorAll('path.link-rumoured').length).toBe(1);

    viewAsPlayer();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(root.querySelectorAll('path.link-rumoured').length).toBe(0);
    // PersonB himself is still rendered — he just loses the line upward.
    expect(root.textContent).toContain('PersonB HouseA');
  });

  it('shows only the sign-in form, and loads nothing, before sign-in', async () => {
    const fixture = TestBed.createComponent(App);
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('app-login-page')).not.toBeNull();
    expect(root.querySelector('app-tree-view')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('gives a player no GM controls, and ignores a GM draft left in the browser', async () => {
    localStorage.setItem('player-site:people:world', JSON.stringify({ people: [{ ...worldPeople.people[1], visibility: 'known' }] }));
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: unknown) => {
        const kind = String(input).endsWith('/events') ? 'events' : String(input).endsWith('/lore') ? 'lore' : 'people';
        return new Response(JSON.stringify({ [kind]: kind === 'people' ? [worldPeople.people[2]] : [] }));
      }),
    );
    TestBed.inject(SessionService).set({ token: 'player', role: 'player', name: 'Test player' });
    const fixture = TestBed.createComponent(App);
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;

    expect(root.textContent).toContain('PersonB HouseA');
    expect(root.textContent).not.toContain(HIDDEN_NAME);
    expect(root.querySelector('.view-as')).toBeNull();
    expect(root.querySelector('.gm-controls')).toBeNull();
    expect(root.textContent).not.toMatch(/Save|Player logins|\+ Person/);
  });

  it("shows the GM each player's own biography when viewing as them", async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;
    const biographyFor = async (playerId: string | null) => {
      TestBed.inject(ViewModeService).viewAs(playerId);
      TestBed.inject(ViewModeService).selectPerson('p1');
      await settle(fixture);
      return root.querySelector('.bio')?.textContent?.trim();
    };

    expect(await biographyFor(null)).toBe('COMMON');
    expect(await biographyFor('a')).toBe('FOR-A');
    expect(await biographyFor('b')).toBe('COMMON');
  });

  it('lets the GM pick which players see a person, and shows each player the result', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;
    const card = [...root.querySelectorAll<HTMLElement>('app-person-card')].find((c) => c.textContent?.includes(HIDDEN_NAME));
    expect(card?.classList.contains('is-hidden-record')).toBe(true);
    clickByTitle(card as HTMLElement, 'Who sees this person');
    await settle(fixture);

    const inputs = () => [...root.querySelectorAll<HTMLInputElement>('app-visibility-dialog input')];
    expect(inputs().map((input) => input.checked)).toEqual([false, true, false]);
    inputs()[2].click();
    await settle(fixture);
    // Chosen players, none ticked yet: the list stays open.
    expect(inputs().map((input) => input.checked)).toEqual([false, false, true, false, false]);
    inputs()[4].click();
    await settle(fixture);
    expect(card?.textContent).toContain('hidden from Ann');

    for (const [player, sees] of [['bob', true], ['ann', false]] as const) {
      TestBed.inject(ViewModeService).viewAs(player);
      await settle(fixture);
      expect(root.innerHTML.includes(HIDDEN_NAME)).toBe(sees);
      expect(root.querySelector('app-visibility-dialog')).toBeNull();
    }
  });

  it('keeps the chosen players when the same choice is made in the person form', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;
    clickByTitle(root, 'Edit person');
    await settle(fixture);
    const picker = () => [...root.querySelectorAll<HTMLInputElement>('app-person-form app-visibility-picker input')];
    picker()[2].click();
    await settle(fixture);
    // From everyone to chosen players: all ticked, so the GM unticks who shouldn't see it.
    expect(picker().slice(3).map((input) => input.checked)).toEqual([true, true]);
    picker()[3].click();
    await settle(fixture);
    root.querySelector<HTMLButtonElement>('app-person-form button[type=submit]')?.click();
    await settle(fixture);
    expect(root.querySelector('app-person-card')?.textContent).toContain('hidden from Ann');
  });

  it('reveals straight away without saving, or losing, other edits', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;
    const app = fixture.componentInstance;
    const press = async (text: string) => {
      [...root.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === text)?.click();
      await settle(fixture);
    };
    await press('Reveal');
    const rows = () => [...root.querySelectorAll('app-quick-reveal li')].map((row) => row.textContent);
    expect(rows().length).toBe(3);
    root.querySelector<HTMLButtonElement>('app-quick-reveal .players button')?.click();
    await settle(fixture);

    const sent = vi.mocked(fetch).mock.calls.filter(([url, init]) => init?.method === 'POST' && url !== '/api/gm-pages');
    expect(sent.map(([url]) => url)).toEqual(['/api/world/world/audience']);
    expect(JSON.parse(String(sent[0][1]?.body))).toEqual({
      kind: 'person', id: 'p2', audience: { visibility: 'hidden', visibleTo: ['ann'] },
    });
    expect(root.textContent).toContain(`Ann can now see ${HIDDEN_NAME}`);
    expect(app.dirty()).toBe(false);
    TestBed.inject(ViewModeService).viewAs('ann');
    await settle(fixture);
    expect(root.textContent).toContain(HIDDEN_NAME);
  });

  it("marks what is new to a player, and clears the mark once they look", async () => {
    const seen: unknown[] = [];
    vi.stubGlobal('fetch', vi.fn(async (input: unknown, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/news') && init?.method === 'POST') seen.push(JSON.parse(String(init.body)));
      const body = url.endsWith('/news')
        ? { news: [{ kind: 'person', id: 'p1', changed: false }] }
        : url.endsWith('/events') ? { events: [] } : url.endsWith('/lore') ? { lore: [] } : { people: [worldPeople.people[0]] };
      return new Response(JSON.stringify(body));
    }));
    TestBed.inject(SessionService).set({ token: 'player', role: 'player', name: 'Test player' });
    const fixture = TestBed.createComponent(App);
    await settle(fixture);
    await new Promise((resolve) => setTimeout(resolve, 250));
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('app-person-card .mark')?.textContent).toBe('new to you');
    root.querySelector<HTMLElement>('app-person-card .card-body')?.click();
    await settle(fixture);
    expect(root.querySelector('.mark')).toBeNull();
    expect(seen).toEqual([{ seen: ['person:p1'] }]);
  });

  it('has a subtitle only while a nation is chosen, and offers only its houses', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;
    const viewMode = TestBed.inject(ViewModeService);
    const houses = () => [...root.querySelectorAll('.group')[1].querySelectorAll('.chip-btn')].map((chip) => chip.textContent?.trim());
    expect(root.querySelector('.realm')).toBeNull();
    expect(houses()).toEqual(['All', 'House Empty', 'House HouseA', 'House HouseC', 'House Other']);

    viewMode.jumpToHouse('HouseC');
    await settle(fixture);
    expect(root.querySelector('h1')?.textContent).toBe('House HouseC');
    expect(root.querySelector('.realm')).toBeNull();

    viewMode.jumpToNation('NationB');
    await settle(fixture);
    expect(root.querySelector('.realm')?.textContent).toBe('NationB');
    expect(houses()).toEqual(['All', 'House Empty', 'House Other']);

    // A player learns nothing of a nation where they know nobody.
    viewMode.viewAs('ann');
    await settle(fixture);
    expect(houses()).toEqual(['All', 'House HouseA', 'House HouseC']);
    expect(root.querySelector('app-filter-bar')?.textContent).not.toContain('NationB');
  });

  it('keeps the house in step with the nation in the person form', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;
    fixture.componentInstance.onAddPerson();
    await settle(fixture);
    const nation = root.querySelector<HTMLSelectElement>('#pf-nation')!;
    const house = root.querySelector<HTMLSelectElement>('#pf-house')!;
    const pick = async (select: HTMLSelectElement, value: string) => {
      select.value = value;
      select.dispatchEvent(new Event('change'));
      await settle(fixture);
    };
    await pick(nation, 'NationB');
    expect([...house.options].map((option) => option.value)).toEqual(['', 'Empty', 'Other']);
    await pick(house, 'Other');
    await pick(nation, 'NationA');
    expect(house.value).toBe('');
  });

  it('renames a house everywhere, and loads a backup as unsaved edits', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;
    const app = fixture.componentInstance;
    app.showNations.set(true);
    await settle(fixture);
    const field = root.querySelector<HTMLInputElement>('input[aria-label="Name of house HouseC"]')!;
    field.value = 'Renamed';
    field.dispatchEvent(new Event('change'));
    await settle(fixture);
    expect(root.querySelector('app-tree-view')?.textContent).toContain('House Renamed');
    const shown = [...root.querySelectorAll('app-person-card .house')].map((tag) => tag.textContent?.trim());
    expect(shown).toEqual(['House Renamed', 'House Renamed', 'House HouseA']);

    const load = async (content: string) => {
      await app.onImportBackup({ files: [new File([content], 'x.json')], value: '' } as unknown as HTMLInputElement);
      await settle(fixture);
    };
    await load('{"people":"no"}');
    expect(app.statusMessage()).toContain('not a backup');
    await load('{"nations":[{"name":"No list"}]}');
    expect(app.statusMessage()).toContain('not a backup');
    await load('{"nations":[{"name":"Imported","houses":["Fresh"]}]}');
    expect(root.querySelector('app-filter-bar')?.textContent).toContain('House Fresh');
    expect(root.querySelector('app-tree-view')?.textContent).toContain('House Renamed');
    expect(app.dirty()).toBe(true);
  });

  it('links to the NPC creator for the GM only', async () => {
    const fixture = await createApp();
    const links = () => fixture.nativeElement.querySelectorAll('a[href="npc-creator/"]').length;
    expect(links()).toBe(1);
    TestBed.inject(SessionService).set({ token: 'ann', role: 'player', name: 'Ann', playerId: 'ann' } as never);
    await settle(fixture);
    expect(links()).toBe(0);
  });

  it('fills in a new person when the NPC Creator sends one over', async () => {
    location.hash = '#npc=abc';
    const fixture = await createApp();
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector<HTMLInputElement>('#pf-name')?.value).toBe('From the creator');
    expect(root.querySelector<HTMLSelectElement>('#pf-house')?.value).toBe('HouseA');
    expect(root.querySelector('.from-pdf .hint')?.textContent).toContain('hidden from all players');
    expect(location.hash).toBe('');
  });

  it('adds an approved player character only when the GM picks one', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;
    const links = [...root.querySelectorAll('a')].map((a) => a.textContent?.trim());
    expect(links).toEqual(expect.arrayContaining(['Premise', 'Character Creator, 2 waiting', 'NPC Creator and Tracker']));
    [...root.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes('+ Person'))?.click();
    await settle(fixture);
    const pick = root.querySelector<HTMLSelectElement>('#pf-character')!;
    expect([...pick.options].map((o) => o.textContent?.trim())).toEqual(['Choose one', 'Test character, from Ann']);
    pick.value = 'c1';
    pick.dispatchEvent(new Event('change'));
    await settle(fixture);
    expect(root.querySelector<HTMLInputElement>('#pf-name')?.value).toBe('Test character');
    expect(root.querySelector('.from-pdf .hint')?.textContent).toContain('hidden from all players');
    root.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    await settle(fixture);
    const added = TestBed.inject(TreeDataService).gmPeople().find(({ name }) => name === 'Test character');
    expect(added?.visibility).toBe('hidden');
    expect(JSON.stringify(added)).not.toMatch(/FOR-THE-GM|BACKSTORY/);
  });

  it('adds a person from an NPC creator PDF, hidden, and leaves everyone else alone', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;
    const app = fixture.componentInstance;
    const treeData = TestBed.inject(TreeDataService);
    const before = structuredClone(treeData.gmPeople());
    const npc = { v: 1, home: 'House HouseA, NationA', build: { name: 'New person', notes: 'For the GM', attr: {} } };
    const data = [...JSON.stringify(npc)].map((c) => c.charCodeAt(0).toString(16).padStart(4, '0')).join('');
    const choose = async (info: string) => {
      const pdf =
        '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n' +
        `3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 9 9]>>endobj\n4 0 obj<<${info}>>endobj\n` +
        'trailer<</Size 5/Root 1 0 R/Info 4 0 R>>\n%%EOF';
      const file = new File([pdf], 'npc.pdf', { type: 'application/pdf' });
      await app.onImport({ files: [file], value: '' } as unknown as HTMLInputElement);
      await vi.waitFor(async () => {
        await settle(fixture);
        expect(root.querySelector('.from-pdf .hint')?.textContent).toMatch(/Filled in|holds no NPC/);
      }, 5000);
    };

    await choose('/Title(x)');
    expect(root.querySelector('.from-pdf .hint')?.textContent).toContain('holds no NPC');
    app.onCloseForm();
    await settle(fixture);
    await choose(`/AetherNPC<feff${data}>`);
    expect(treeData.gmPeople()).toEqual(before);

    root.querySelector('app-person-form form')!.dispatchEvent(new Event('submit'));
    await settle(fixture);
    const people = treeData.gmPeople();
    expect(people.slice(0, -1)).toEqual(before);
    expect(people.at(-1)).toMatchObject({
      name: 'New person',
      house: 'HouseA',
      nation: 'NationA',
      visibility: 'hidden',
      gmNotes: { notes: 'For the GM' },
    });
    expect(people.at(-1)?.notes).toBeUndefined();
    expect(app.statusMessage()).toContain('hidden from all players');
  });

  it('counts people in the same words whatever is selected', async () => {
    const fixture = await createApp();
    const root = fixture.nativeElement as HTMLElement;
    const count = () => root.querySelector('.count-core')?.textContent?.trim();
    expect(count()).toBe('3 people');
    TestBed.inject(ViewModeService).jumpToHouse('HouseC');
    await settle(fixture);
    expect(count()).toBe('2 people');
    TestBed.inject(ViewModeService).jumpToHouse('HouseA');
    await settle(fixture);
    expect(count()).toBe('1 person');
  });

  it('empties the page on sign-out', async () => {
    const fixture = await createApp();
    fixture.componentInstance.onSignOut();
    await settle(fixture);
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('app-login-page')).not.toBeNull();
    expect(root.innerHTML).not.toContain('PersonA');
    expect(localStorage.getItem('player-site:session')).toBeNull();
  });

  it('returns to the sign-in form when the session has expired', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"error":"Sign in first."}', { status: 401 })));
    const fixture = await createApp();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-login-page')).not.toBeNull();
  });

  it('refuses to save when the data did not load, so nothing is overwritten', async () => {
    const server = vi.fn(async (_url: unknown, _init?: RequestInit) => new Response('{}', { status: 500 }));
    vi.stubGlobal('fetch', server);
    const fixture = await createApp();
    await fixture.componentInstance.onSaveWorld();
    expect(server.mock.calls.some(([url, init]) => init?.method === 'POST' && url !== '/api/gm-pages')).toBe(false);
  });

  it('saves hidden people, GM notes and every biography', async () => {
    const fixture = await createApp();
    await fixture.componentInstance.onSaveWorld();
    const save = vi
      .mocked(fetch)
      .mock.calls.find(([url, init]) => url === '/api/world/world' && init?.method === 'POST');
    expect(String(save?.[1]?.body)).toContain(HIDDEN_NAME);
    expect(String(save?.[1]?.body)).toContain(SECRET_TOKEN);
  });
});
