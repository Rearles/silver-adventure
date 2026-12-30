import { beforeEach, describe, expect, it, vi } from 'vitest';
import worker from './index';
import { fakeEnv } from './testing/fake-env';

/** Runs the real Worker against an in-memory store. */
describe('the players’ characters', () => {
  let site: ReturnType<typeof fakeEnv>;
  let gm: string;
  let ann: string;
  let bob: string;

  const request = (path: string, token = '', method = 'GET', body?: unknown, cookie = '') =>
    worker.fetch(
      new Request(`https://site.test${path}`, {
        method,
        headers: { ...(token === '' ? {} : { Authorization: `Bearer ${token}` }), ...(cookie === '' ? {} : { Cookie: cookie }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
      site.env,
    );
  const call = async (path: string, token = '', method = 'GET', body?: unknown) => {
    const response = await request(path, token, method, body);
    const text = await response.text();
    return { status: response.status, text, body: text.startsWith('{') ? JSON.parse(text) : null };
  };
  const signIn = async (name: string, password: string) =>
    (await call('/api/auth', '', 'POST', { name, password })).body?.token as string;
  const start = async (token: string, build: unknown = { name: 'Test character' }, more = {}) =>
    (await call('/api/characters', token, 'POST', { build, ...more })).body?.character;
  const act = (token: string, id: string, action: string, body: unknown = {}) =>
    call(`/api/characters/${id}/${action}`, token, 'POST', body);
  const show = (premise = 'PREMISE') => call('/api/story', gm, 'PUT', { premise, know: 'KNOW', then: 'show' });

  const open = (...players: string[]) =>
    call('/api/character-settings', gm, 'PUT', { players: Object.fromEntries(players.map((id) => [id, { open: true }])) });

  beforeEach(async () => {
    site = fakeEnv({ GM_PASSWORD: 'gm-password', SESSION_SECRET: 'key', PLAYERS: 'Ann, Bob' });
    gm = await signIn('GM', 'gm-password');
    await call('/api/players', gm, 'POST', { id: 'ann', name: 'Ann', password: 'ann-password' });
    await call('/api/players', gm, 'POST', { id: 'bob', name: 'Bob', password: 'bob-password' });
    ann = await signIn('Ann', 'ann-password');
    bob = await signIn('Bob', 'bob-password');
    await open('ann', 'bob');
    await show();
  });

  it('tells players nothing about it until the GM opens it for them', async () => {
    await open('bob');
    expect((await call('/api/waiting', ann)).body).toEqual({ open: false });
    for (const path of ['/api/story', '/api/characters', '/api/characters/x']) {
      expect(await call(path, ann)).toMatchObject({ status: 403, body: { closed: true } });
    }
    expect((await call('/api/waiting', bob)).body).toEqual({ open: true, characters: 0, premise: true });
  });

  it('waits with step 1 until the GM shows the premise', async () => {
    site.files.delete('_private/story');
    await call('/api/story', gm, 'PUT', { premise: 'DRAFT', know: '', then: '' });
    expect(await call('/api/story', ann)).toMatchObject({ body: { state: 'writing' } });
    expect((await call('/api/story', ann)).text).not.toContain('DRAFT');
    expect((await call('/api/characters', ann, 'POST', { build: {} })).status).toBe(409);
    expect((await call('/api/characters', gm, 'POST', { build: {}, owner: 'ann' })).status).toBe(200);

    await show();
    expect((await call('/api/story', ann)).body).toEqual({ state: 'shown', premise: 'PREMISE', know: 'KNOW', read: 'no' });
    await call('/api/story', ann, 'POST');
    expect((await call('/api/story', ann)).body.read).toBe('yes');
    expect((await call('/api/story', bob)).body.read).toBe('no');
    expect(Object.keys((await call('/api/story', gm)).body.readBy)).toEqual(['ann']);

    vi.useFakeTimers({ now: Date.now() + 1000 });
    await show('NEW');
    vi.useRealTimers();
    expect((await call('/api/story', ann)).body.read).toBe('changed');
    await call('/api/story', gm, 'PUT', { premise: 'NEXT', know: '', then: 'hide' });
    expect((await call('/api/story', ann)).body).toEqual({ state: 'changing' });
  });

  it('warns the GM when the premise names something hidden from a player', async () => {
    const person = { id: 'p1', name: 'Test Person', house: 'Alpha', nation: 'Beta', isAlive: true, parentIds: [], spouseIds: [], generation: 0, visibility: 'hidden', visibleTo: ['ann'], hideParentage: false };
    await call('/api/world/world', gm, 'POST', { people: [person] });
    await call('/api/world/world/nations', gm, 'POST', { nations: [{ name: 'Beta', houses: ['Alpha', 'Gamma'] }] });
    const { spoilers } = (await call('/api/story', gm, 'PUT', { premise: 'Test Person of House Alpha.', know: '', then: '' })).body;
    expect(spoilers).toEqual([
      { name: 'Test Person', players: ['Bob'] },
      { name: 'Alpha', players: ['Bob'] },
    ]);
  });

  it('gives each player only their own characters, whatever they ask for', async () => {
    const hers = await start(ann, { name: 'ANNS' });
    const his = await start(bob, { name: 'BOBS' });
    expect((await call('/api/characters', ann)).text).toContain('ANNS');
    expect((await call('/api/characters', ann)).text).not.toMatch(/BOBS|"owner"|settings/);
    for (const [path, method, body] of [
      [`/api/characters/${his.id}`, 'GET'],
      [`/api/characters/${his.id}`, 'PUT', { rev: 1, build: {} }],
      [`/api/characters/${his.id}`, 'DELETE'],
      [`/api/characters/${his.id}/send`, 'POST', {}],
      [`/api/characters/bob%2F${his.id}`, 'GET'],
      [`/api/characters/..%2Fbob%2F${his.id}`, 'GET'],
    ] as const) {
      expect((await call(path, ann, method, body)).status, path).toBe(404);
    }
    expect((await call(`/api/characters/${hers.id}`)).status).toBe(401);
    expect((await call('/api/characters', gm)).body.characters.map((each: any) => each.owner).sort()).toEqual(['ann', 'bob']);
  });

  it('lets a request decide neither the owner, the state nor the settings', async () => {
    await call('/api/character-settings', gm, 'PUT', { everyone: {}, players: { ann: { open: true }, bob: { open: true, choose: true, tenths: 7 } } });
    const made = (await call('/api/characters', ann, 'POST', { build: { a: 1 }, owner: 'bob', state: 'approved' })).body.character;
    expect(made.state).toBe('progress');
    await call(`/api/characters/${made.id}`, ann, 'PUT', { rev: 1, build: { a: 2 }, state: 'approved', owner: 'bob', allowed: ['x'] });
    expect((await call('/api/characters', gm)).body.characters).toMatchObject([{ owner: 'ann', state: 'progress', allowed: [] }]);

    for (const action of ['approve', 'changes', 'allow', 'open', 'answer', 'suggest', 'hold', 'notes', 'give']) {
      expect((await act(ann, made.id, action, { owner: 'bob', rule: 'x', yes: true, text: 'x' })).status, action).toBe(404);
    }
    for (const token of [ann, '']) {
      const change = await call('/api/character-settings', token, 'PUT', { players: { ann: { choose: true, tenths: 0 } } });
      expect(change.status).toBe(token === '' ? 401 : 404);
    }
    expect((await call('/api/story', ann, 'PUT', { premise: 'x', know: '', then: 'show' })).status).toBe(405);

    const rules = (await call('/api/characters', ann)).body.rules;
    expect(rules).toMatchObject({ tenths: 9, bp: 15, max: 5 });
    expect('choose' in rules).toBe(false);
    expect((await call('/api/characters', bob)).body.rules).toMatchObject({ tenths: 7, choose: true });
  });

  it('never overwrites a change it did not know about', async () => {
    const { id } = await start(ann, { name: 'one' });
    expect((await call(`/api/characters/${id}`, ann, 'PUT', { rev: 1, build: { name: 'two' } })).body.character.rev).toBe(2);
    const late = await call(`/api/characters/${id}`, ann, 'PUT', { rev: 1, build: { name: 'three' } });
    expect(late).toMatchObject({ status: 409, body: { character: { rev: 2, build: { name: 'two' } } } });

    // The one that isn't chosen can be brought back.
    await act(ann, id, 'copy', { build: { name: 'three' } });
    const [copy] = (await call('/api/characters', ann)).body.deleted;
    expect(copy.build).toEqual({ name: 'three' });
    await act(ann, copy.id, 'restore');
    expect((await call('/api/characters', ann)).body.characters).toHaveLength(2);
  });

  it('does not call an answer from the GM a conflict', async () => {
    const { id } = await start(ann);
    await act(ann, id, 'ask', { step: 'slots', text: 'QUESTION' });
    expect((await call('/api/waiting', gm)).body).toEqual({ open: true, characters: 1 });
    const [question] = (await call(`/api/characters/${id}`, gm)).body.character.questions;
    await act(gm, id, 'answer', { question: question.id, text: 'ANSWER' });
    expect((await call('/api/waiting', gm)).body).toEqual({ open: true, characters: 0 });
    expect((await call(`/api/characters/${id}`, ann, 'PUT', { rev: 1, build: { name: 'x' } })).status).toBe(200);
    const mine = (await call(`/api/characters/${id}`, ann)).body.character;
    expect(mine).toMatchObject({ news: true, questions: [{ text: 'QUESTION', answer: 'ANSWER' }] });
    expect((await call('/api/waiting', ann)).body.characters).toBe(1);
    await act(ann, id, 'seen');
    expect((await call('/api/waiting', ann)).body.characters).toBe(0);
  });

  it('goes from sending to approval as in the book, one state at a time', async () => {
    const { id } = await start(ann);
    const put = (token: string, rev: number) => call(`/api/characters/${id}`, token, 'PUT', { rev, build: { rev } });
    expect((await act(ann, id, 'send', { rev: 1, note: 'NOTE' })).body.character).toMatchObject({ state: 'waiting', note: 'NOTE' });
    expect((await put(ann, 1)).status).toBe(423);
    expect((await call(`/api/characters/${id}`, ann, 'DELETE')).status).toBe(423);
    await act(ann, id, 'back');
    expect((await put(ann, 1)).status).toBe(200);
    expect((await act(ann, id, 'send', { rev: 1 })).status).toBe(409);
    await act(ann, id, 'send', { rev: 2 });
    expect((await act(gm, id, 'changes', { comments: [] })).status).toBe(400);
    await act(gm, id, 'changes', { rev: 2, comments: [{ step: 'res', text: 'COMMENT' }] });
    expect((await call(`/api/characters/${id}`, ann)).body.character).toMatchObject({
      state: 'changes',
      news: true,
      comments: [{ step: 'res', text: 'COMMENT' }],
    });
    await act(ann, id, 'send', { rev: 2 });
    await act(gm, id, 'approve', { rev: 2 });
    expect((await put(ann, 2)).status).toBe(423);
    expect((await act(ann, id, 'send')).status).toBe(409);
    await act(gm, id, 'open');
    expect((await put(ann, 2)).status).toBe(200);
  });

  it('holds a character while the GM changes it, and shows suggestions without using them', async () => {
    const { id } = await start(ann, { name: 'mine' });
    await act(gm, id, 'hold');
    expect(await call(`/api/characters/${id}`, ann, 'PUT', { rev: 1, build: {} })).toMatchObject({ status: 423, body: { held: true } });
    expect((await call(`/api/characters/${id}`, gm, 'PUT', { rev: 1, build: { name: 'gms' } })).status).toBe(200);
    await act(gm, id, 'release');
    await act(gm, id, 'suggest', { build: { name: 'idea' }, text: 'WHY' });
    expect((await call(`/api/characters/${id}`, ann)).body.character).toMatchObject({ build: { name: 'gms' }, suggestion: { text: 'WHY' } });
    expect((await act(ann, id, 'suggestion', { use: true })).body.character).toMatchObject({ rev: 3, build: { name: 'idea' } });
  });

  it('keeps the GM’s own notes away from the player', async () => {
    const { id } = await start(ann);
    await act(gm, id, 'notes', { text: 'PRIVATE' });
    expect((await call(`/api/characters/${id}`, gm)).body.notes).toBe('PRIVATE');
    for (const path of ['/api/characters', `/api/characters/${id}`]) expect((await call(path, ann)).text).not.toContain('PRIVATE');
  });

  it('refuses a sixth character, and keeps a deleted one for 30 days', async () => {
    const made = [];
    for (let i = 0; i < 5; i += 1) made.push(await start(ann));
    expect(await call('/api/characters', ann, 'POST', { build: {} })).toMatchObject({ status: 409, body: { error: expect.stringContaining('5 characters') } });
    expect((await call('/api/characters', gm, 'POST', { build: {}, owner: 'ann' })).status).toBe(409);

    await call(`/api/characters/${made[0].id}`, ann, 'DELETE');
    await start(ann);
    expect((await act(ann, made[0].id, 'restore')).status).toBe(409);
    await call(`/api/characters/${made[1].id}`, ann, 'DELETE');
    expect((await act(gm, made[0].id, 'restore')).status).toBe(200);
    expect((await call('/api/characters', ann)).body.deleted).toHaveLength(1);
    vi.useFakeTimers({ now: Date.now() + 31 * 24 * 3600 * 1000 });
    gm = await signIn('GM', 'gm-password');
    expect((await call('/api/characters', gm)).body.deleted).toEqual([]);
    vi.useRealTimers();
    expect([...site.files.keys()].filter((key) => key.startsWith('_private/deleted'))).toEqual([]);
  });

  it('lets the GM make a character for nobody yet, and hand it over', async () => {
    const made = await start(gm, { name: 'spare' });
    expect(made.owner).toBeNull();
    expect((await call('/api/characters', ann)).body.characters).toEqual([]);
    expect((await act(gm, made.id, 'give', { owner: 'nobody' })).status).toBe(400);
    await act(gm, made.id, 'give', { owner: 'ann' });
    expect((await call('/api/characters', ann)).body.characters).toMatchObject([{ id: made.id, news: true }]);
    expect((await call('/api/characters', gm)).body.characters).toHaveLength(1);
  });

  it('answers everyone but the GM as if the GM’s pages did not exist', async () => {
    for (const path of ['/npc-creator/', '/npc-creator/rules.js', '/character-creator/gm/gm.js', '/character-creator/', '/%6Epc-creator/rules.js', '/npc-creator%2Frules.js']) {
      site.pages.set(path, 'PAGE');
    }
    const cookieOf = async (name: string, password: string) =>
      (await request('/api/auth', '', 'POST', { name, password })).headers.get('Set-Cookie') ?? '';
    const cookie = await cookieOf('GM', 'gm-password');
    expect(cookie).toMatch(/HttpOnly; Secure; SameSite=Strict/);
    const [pass] = cookie.split(';');
    const missing = await (await request('/no-such-page')).text();

    for (const path of ['/npc-creator/', '/npc-creator', '/NPC-Creator/', '/npc-creator/rules.js', '/%6Epc-creator/rules.js', '/%256Epc-creator/rules.js', '/npc-creator%2Frules.js', '//npc-creator/rules.js', '/character-creator/gm/gm.js']) {
      for (const [who, held] of [['nobody', ''], ['Ann', `gm-pages=${ann}`], ['a made-up cookie', 'gm-pages=x.y']]) {
        const answer = await request(path, '', 'GET', undefined, held);
        expect([answer.status, await answer.text()], `${path} for ${who}`).toEqual([404, missing]);
      }
    }
    expect(await (await request('/npc-creator/', '', 'GET', undefined, pass)).text()).toBe('PAGE');
    expect(await (await request('/character-creator/')).text()).toBe('PAGE');
    // The cookie opens pages only. It is no sign-in for the API.
    expect((await request('/api/npcs', '', 'GET', undefined, pass)).status).toBe(401);
    expect(await cookieOf('Ann', 'ann-password')).toContain('Max-Age=0');

    const unknown = await call('/api/no-such-thing', ann);
    expect(await call('/api/npcs', ann)).toEqual(unknown);
    expect(await call('/api/npcs/abc', ann)).toEqual(unknown);
    expect((await call('/api/gm-pages', ann, 'POST')).status).toBe(404);
    expect((await request('/api/gm-pages', gm, 'POST')).headers.get('Set-Cookie')).toContain(gm);
  });
});
