import { STARTING_NATIONS } from './starting-nations';
import { beforeEach, describe, expect, it } from 'vitest';
import worker from './index';
import { fakeEnv } from './testing/fake-env';

/** Runs the real Worker against an in-memory store. */
describe('the site API', () => {
  let site: ReturnType<typeof fakeEnv>;
  let gm: string;

  const call = async (path: string, token = '', method = 'GET', body?: unknown) => {
    const response = await worker.fetch(
      new Request(`https://site.test${path}`, {
        method,
        headers: token === '' ? {} : { Authorization: `Bearer ${token}` },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
      site.env,
    );
    const text = await response.text();
    return { status: response.status, text, body: text.startsWith('{') ? JSON.parse(text) : null };
  };
  const signIn = async (name: string, password: string) =>
    (await call('/api/auth', '', 'POST', { name, password })).body?.token as string | undefined;
  const setPassword = (id: string, name: string, password: string) =>
    call('/api/players', gm, 'POST', { id, name, password });

  const person = {
    id: 'p1',
    name: 'Test person',
    house: 'A',
    nation: 'N',
    isAlive: true,
    parentIds: [],
    spouseIds: ['p2'],
    generation: 0,
    visibility: 'known',
    hideParentage: false,
    notes: 'COMMON',
    bios: { ann: 'FOR-ANN', bob: 'FOR-BOB' },
    gmNotes: { secrets: 'SECRET' },
    tags: ['TAG'],
  };
  const hidden = { ...person, id: 'p2', name: 'HIDDEN', visibility: 'hidden' };

  beforeEach(async () => {
    site = fakeEnv({ GM_PASSWORD: 'gm-password', SESSION_SECRET: 'key', PLAYERS: 'Ann, Bob' });
    gm = (await signIn('GM', 'gm-password')) as string;
    await call('/api/world/world', gm, 'POST', { people: [person, hidden] });
    await setPassword('ann', 'Ann', 'ann-password');
    await setPassword('bob', 'Bob', 'bob-password');
  });

  it('sends nothing about the world without a sign-in', async () => {
    for (const path of ['/api/world/world', '/api/world/world/events', '/api/world/world/lore', '/api/players']) {
      expect(await call(path)).toMatchObject({ status: 401, body: { error: 'Sign in first.' } });
      expect((await call(path, 'x.y')).status).toBe(401);
    }
  });

  it('sends each player only their own biography', async () => {
    const ann = await call('/api/world/world', await signIn('ann', 'ann-password'));
    expect(ann.text).toContain('FOR-ANN');
    expect(ann.text).not.toMatch(/FOR-BOB|COMMON|SECRET|HIDDEN|TAG|bios|p2/);

    const bob = await call('/api/world/world', await signIn('Bob', 'bob-password'));
    expect(bob.text).toContain('FOR-BOB');
    expect(bob.text).not.toMatch(/FOR-ANN|COMMON|SECRET|HIDDEN|TAG|bios|p2/);

    expect((await call('/api/world/world', gm)).body.people).toEqual([person, hidden]);
  });

  it('sends people, events and pages only to the players chosen', async () => {
    const forAnn = { visibility: 'hidden', visibleTo: ['ann'] };
    const event = { title: 'EVENT', type: 'other', startYear: 1, nations: [], houses: [], relatedPersonIds: ['p2'] };
    const page = { type: 'topic', title: 'PAGE', body: '', relatedPersonIds: ['p2'], relatedEventIds: ['e2'], relatedLoreIds: ['l2'] };
    await call('/api/world/world', gm, 'POST', { people: [person, { ...person, id: 'p2', name: 'FRIEND', ...forAnn }] });
    await call('/api/world/world/events', gm, 'POST', {
      events: [{ ...event, id: 'e1', visibility: 'known' }, { ...event, id: 'e2', title: 'SECRET-EVENT', ...forAnn }],
    });
    await call('/api/world/world/lore', gm, 'POST', {
      lore: [{ ...page, id: 'l1', visibility: 'known' }, { ...page, id: 'l2', title: 'SECRET-PAGE', ...forAnn }],
    });

    const ann = await signIn('Ann', 'ann-password');
    const bob = await signIn('Bob', 'bob-password');
    for (const [path, own] of [['', 'FRIEND'], ['/events', 'SECRET-EVENT'], ['/lore', 'SECRET-PAGE']]) {
      const annSees = (await call(`/api/world/world${path}`, ann)).text;
      expect(annSees).toContain(own);
      expect(annSees).not.toMatch(/visibleTo|"hidden"/);
      const bobSees = (await call(`/api/world/world${path}`, bob)).text;
      expect(bobSees).not.toMatch(/FRIEND|SECRET-|visibleTo|"hidden"|p2|e2|l2/);
    }
  });

  it('sends each player their own version of an event and a page', async () => {
    const versions = { ann: 'FOR-ANN' };
    const event = { id: 'e1', title: 'E', type: 'other', startYear: 1, description: 'COMMON', nations: [], houses: [], relatedPersonIds: [], visibility: 'known', versions };
    const page = { id: 'l1', type: 'topic', title: 'L', body: 'COMMON', relatedPersonIds: [], relatedEventIds: [], relatedLoreIds: [], visibility: 'known', versions };
    await call('/api/world/world/events', gm, 'POST', { events: [event] });
    await call('/api/world/world/lore', gm, 'POST', { lore: [page] });
    const ann = await signIn('Ann', 'ann-password');
    const bob = await signIn('Bob', 'bob-password');
    for (const path of ['/events', '/lore']) {
      const annReads = (await call(`/api/world/world${path}`, ann)).text;
      expect(annReads).toContain('FOR-ANN');
      expect(annReads).not.toMatch(/COMMON|versions/);
      const bobReads = (await call(`/api/world/world${path}`, bob)).text;
      expect(bobReads).toContain('COMMON');
      expect(bobReads).not.toMatch(/FOR-ANN|versions/);
    }
  });

  const reveal = (token: string | undefined, id: string, audience: unknown, kind = 'person') =>
    call('/api/world/world/audience', token, 'POST', { kind, id, audience });

  it('reveals one thing to one player, and only for the GM', async () => {
    const ann = await signIn('Ann', 'ann-password');
    const toAnn = { visibility: 'hidden', visibleTo: ['ann'] };
    expect((await reveal(ann, 'p2', toAnn)).status).toBe(403);
    expect((await reveal(gm, 'p2', toAnn)).status).toBe(200);
    expect((await call('/api/world/world', gm)).body.people).toEqual([person, { ...hidden, visibleTo: ['ann'] }]);
    expect((await call('/api/world/world', ann)).text).toContain('HIDDEN');
    expect((await call('/api/world/world', await signIn('Bob', 'bob-password'))).text).not.toContain('HIDDEN');

    expect((await reveal(gm, 'not-saved-yet', toAnn)).status).toBe(404);
    for (const wrong of [null, {}, { visibility: 'x' }, { visibility: 'hidden', visibleTo: 'ann' }]) {
      expect((await reveal(gm, 'p2', wrong)).status).toBe(400);
    }
    expect((await reveal(gm, 'p2', toAnn, 'toString')).status).toBe(400);
  });

  it('marks what is new or changed for a player until they have seen it', async () => {
    const ann = await signIn('Ann', 'ann-password');
    const bob = await signIn('Bob', 'bob-password');
    const news = async (token?: string) => (await call('/api/world/world/news', token)).body?.news;
    const see = (token: string | undefined, seen: string[] | null) => call('/api/world/world/news', token, 'POST', { seen });
    const save = (...people: unknown[]) => call('/api/world/world', gm, 'POST', { people });

    // The first visit is where counting starts.
    expect(await news(ann)).toEqual([]);
    expect(await news(bob)).toEqual([]);
    expect((await call('/api/world/world/news')).status).toBe(401);

    await reveal(gm, 'p2', { visibility: 'hidden', visibleTo: ['ann'] });
    // p1 is married to p2, which Ann only now learns.
    expect(await news(ann)).toEqual([{ kind: 'person', id: 'p1', changed: true }, { kind: 'person', id: 'p2', changed: false }]);
    expect(await news(bob)).toEqual([]);
    await see(ann, ['person:p2', 'person:unknown']);
    expect(await news(ann)).toEqual([{ kind: 'person', id: 'p1', changed: true }]);
    await see(ann, null);
    expect(await news(ann)).toEqual([]);

    // Only the player whose version changed hears of it.
    await save({ ...person, bios: { ann: 'FOR-ANN', bob: 'REWRITTEN' }, tags: [], gmNotes: {} }, { ...hidden, visibleTo: ['ann'] });
    expect(await news(ann)).toEqual([]);
    expect(await news(bob)).toEqual([{ kind: 'person', id: 'p1', changed: true }]);

    // Hiding someone again must not draw attention to who they were connected to.
    await reveal(gm, 'p2', { visibility: 'hidden' });
    expect(await news(ann)).toEqual([]);
  });

  it('keeps the list of houses for the GM', async () => {
    expect((await call('/api/world/world/nations', gm)).body).toEqual({ nations: STARTING_NATIONS });
    const nations = [{ name: 'N', houses: ['A', 'UNHEARD-OF'] }];
    await call('/api/world/world/nations', gm, 'POST', { nations });
    expect((await call('/api/world/world/nations', gm)).body).toEqual({ nations });
    const ann = await signIn('Ann', 'ann-password');
    expect((await call('/api/world/world/nations', ann)).body).toEqual({ nations: [] });
    expect((await call('/api/world/world/nations', ann, 'POST', { nations: [] })).status).toBe(403);
  });

  it('never reads what the old site left in the same bucket', async () => {
    site.files.set('old.json', JSON.stringify({ people: [{ ...person, name: 'OLD' }] }));
    for (const token of [gm, await signIn('Ann', 'ann-password')]) {
      expect((await call('/api/world/old', token)).body).toEqual({ people: [] });
    }
    expect([...site.files.keys()].filter((key) => !/^(player-site|_private)\//.test(key))).toEqual(['old.json']);
  });

  it('keeps NPCs for the GM alone', async () => {
    for (const id of ['a', 'b', 'c']) {
      expect((await call(`/api/npcs/${id}`, gm, 'PUT', { name: `NPC ${id}` })).status).toBe(200);
    }
    await call('/api/npcs/b', gm, 'DELETE');
    expect((await call('/api/npcs', gm)).body).toEqual({
      npcs: { a: { name: 'NPC a' }, c: { name: 'NPC c' } },
      deleted: [{ id: 'b', name: 'NPC b' }],
    });
    expect((await call('/api/npcs/a', gm)).body).toEqual({ npc: { name: 'NPC a' } });
    expect((await call('/api/npcs/b', gm)).status).toBe(404);
    expect((await call('/api/npcs/a%2Fb', gm, 'PUT', {})).status).toBe(400);
    expect((await call('/api/npcs/d', gm, 'PUT', [])).status).toBe(400);

    const ann = await signIn('Ann', 'ann-password');
    for (const [path, method] of [
      ['/api/npcs', 'GET'],
      ['/api/npcs/a', 'GET'],
      ['/api/npcs/a', 'PUT'],
      ['/api/npcs/a', 'PATCH'],
      ['/api/npcs/a', 'DELETE'],
      ['/api/npcs/b/restore', 'POST'],
      ['/api/npcs/a/tree', 'POST'],
      ['/api/npc-pdfs/a', 'PUT'],
      ['/api/npc-pdfs/a', 'DELETE'],
      ['/api/npc-tracker', 'GET'],
      ['/api/npc-tracker', 'PUT'],
    ]) {
      const body = /^P/.test(method) ? {} : undefined;
      expect((await call(path, ann, method, body)).status).toBe(404);
      expect((await call(path, '', method, body)).status).toBe(401);
    }
    expect((await call('/api/npcs/a', gm)).body).toEqual({ npc: { name: 'NPC a' } });
  });

  it('brings a deleted NPC back, and keeps the ratings beside the numbers', async () => {
    const npc = async () => (await call('/api/npcs/a', gm)).body.npc;
    await call('/api/npcs/a', gm, 'PUT', { name: 'NPC a', race: 'Orc' });
    await call('/api/npcs/a', gm, 'PATCH', { track: { rank: 'Leader', concept: 'x' }, done: 5 });
    await call('/api/npcs/a', gm, 'PATCH', { track: { concept: 'y' } });
    await call('/api/npcs/a', gm, 'PATCH', { build: { name: 'NPC a2', track: { rank: 'nobody' } } });
    const now = { name: 'NPC a2', track: { rank: 'Leader', concept: 'y' }, done: 5 };
    expect(await npc()).toEqual(now);
    // A page from before the tracker saves the numbers alone.
    await call('/api/npcs/a', gm, 'PUT', { name: 'NPC a2' });
    expect(await npc()).toEqual(now);
    expect((await call('/api/npcs/zz', gm, 'PATCH', { done: 1 })).status).toBe(404);
    await call('/api/npcs/a', gm, 'DELETE');
    expect((await call('/api/npcs/a/restore', gm, 'POST')).status).toBe(200);
    expect(await npc()).toEqual(now);
    expect((await call('/api/npcs', gm)).body.deleted).toEqual([]);
  });

  it('puts a finished NPC on the family tree, hidden from every player', async () => {
    await call('/api/world/world/nations', gm, 'POST', { nations: [{ name: 'N', houses: ['A'] }] });
    await call('/api/npcs/a', gm, 'PUT', { name: 'Newcomer', house: 'A', secret: 'NPC-SECRET' });
    const placed = (await call('/api/npcs/a/tree', gm, 'POST', {})).body;
    expect(placed).toMatchObject({ state: 'made', house: 'A', visibility: 'hidden' });
    const people = async (token: string) => (await call('/api/world/world', token)).body.people as { id: string; name: string }[];
    expect((await people(gm)).find(({ id }) => id === placed.id)).toMatchObject({
      name: 'Newcomer', nation: 'N', visibility: 'hidden', gmNotes: { secrets: 'NPC-SECRET' },
    });
    expect((await people(gm)).slice(0, 2)).toEqual([person, hidden]);
    const ann = await call('/api/world/world', await signIn('Ann', 'ann-password'));
    expect(ann.text).not.toMatch(/Newcomer|NPC-SECRET/);
    expect((await call('/api/npcs/a/tree', gm, 'POST', {})).body.state).toBe('same');
    expect(await people(gm)).toHaveLength(3);
  });

  it('keeps the NPCs’ PDF sheets for the GM alone', async () => {
    const put = (body: string) =>
      worker.fetch(new Request('https://site.test/api/npc-pdfs/a', { method: 'PUT', headers: { Authorization: `Bearer ${gm}` }, body }), site.env);
    expect((await put('hello')).status).toBe(400);
    expect((await put('%PDF-1.4 SHEET')).status).toBe(200);
    const open = async (token: string) => {
      const { status, headers } = await worker.fetch(new Request('https://site.test/npc-creator/pdfs/a/x.pdf', { headers: { Cookie: `gm-pages=${token}` } }), site.env);
      return [status, headers.get('Content-Type')];
    };
    expect(await open(gm)).toEqual([200, 'application/pdf']);
    expect((await open((await signIn('Ann', 'ann-password')) as string))[0]).toBe(404);
  });

  it('rates NPCs for the players until the GM names the characters', async () => {
    expect((await call('/api/npc-tracker', gm)).body.people.map(({ name }: { name: string }) => name)).toEqual(['Ann', 'Bob']);
    const people = [{ id: 'ann', name: 'Test hero' }];
    await call('/api/npc-tracker', gm, 'PUT', { people, words: { ally: 'Friend' } });
    expect((await call('/api/npc-tracker', gm)).body).toMatchObject({
      // Bob joined the players' list, so he is offered too.
      people: [...people, { id: 'bob', name: 'Bob' }],
      words: { ally: 'Friend' },
    });
  });

  it('announces a save without its content', () => {
    expect(site.announcements).toEqual(['{"kind":"people"}']);
  });

  it('keeps players out of everything that is the GM\'s', async () => {
    const ann = await signIn('Ann', 'ann-password');
    expect((await call('/api/world/world', ann, 'POST', { people: [] })).status).toBe(403);
    expect((await call('/api/players', ann)).status).toBe(403);
    expect((await call('/api/players', ann, 'POST', { id: 'bob', name: 'Bob', password: 'stolen-it' })).status).toBe(403);
    expect((await call('/api/players/bob', ann, 'DELETE')).status).toBe(403);
    expect((await call('/api/world/_private%2Fplayers', ann)).text).toBe('{"people":[]}');
  });

  it('never returns or stores a readable password', async () => {
    expect((await call('/api/players', gm)).text).not.toMatch(/hash|salt|password"|ann-password/);
    expect([...site.files.values()].join()).not.toContain('ann-password');
  });

  it('refuses a player without a password, a short password and a taken name', async () => {
    await call('/api/players', gm, 'POST', { id: null, name: 'Cat', password: '' });
    expect(await signIn('Cat', '')).toBeUndefined();
    expect((await setPassword('ann', 'Ann', 'short')).status).toBe(400);
    expect((await setPassword('ann', 'bob', '')).status).toBe(400);
    expect((await setPassword('ann', 'GM', '')).status).toBe(400);
  });

  it('ends a session when the password changes or the player is removed', async () => {
    const ann = await signIn('Ann', 'ann-password');
    const bob = await signIn('Bob', 'bob-password');
    await setPassword('ann', 'Renamed', '');
    expect((await call('/api/world/world', ann)).status).toBe(200);
    await setPassword('ann', 'Renamed', 'new-password');
    expect((await call('/api/world/world', ann)).status).toBe(401);
    expect(await signIn('renamed', 'new-password')).toBeDefined();
    await call('/api/players/bob', gm, 'DELETE');
    expect((await call('/api/world/world', bob)).status).toBe(401);
    expect(await signIn('Bob', 'bob-password')).toBeUndefined();
  });

  it('locks a name for a while after eight wrong passwords', async () => {
    for (let i = 0; i < 8; i += 1) expect(await signIn('Ann', 'wrong')).toBeUndefined();
    expect((await call('/api/auth', '', 'POST', { name: 'Ann', password: 'ann-password' })).status).toBe(429);
    expect(await signIn('Bob', 'bob-password')).toBeDefined();
  });

  it('refuses every sign-in until the secrets are set', async () => {
    site = fakeEnv({ GM_PASSWORD: '', SESSION_SECRET: '' });
    expect((await call('/api/auth', '', 'POST', { name: 'GM', password: '' })).status).toBe(500);
  });
});
