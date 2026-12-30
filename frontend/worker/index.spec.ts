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
