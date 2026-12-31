import {
  actOnCharacter,
  type Answer,
  countWaiting,
  createCharacter,
  listCharacters,
  readCharacter,
  removeCharacter,
  saveCharacter,
} from './characters';
import { isOpenTo, saveSettings } from './character-settings';
import { STARTING_NATIONS } from './starting-nations';
import { type Audience, type SharedKind, audienceFields, parentageFields } from '../src/app/models/audience';
import type { DynastyEvent } from '../src/app/models/dynasty-event';
import type { LoreDoc } from '../src/app/models/lore-doc';
import { findMentions } from '../src/app/models/mentions';
import { fingerprints } from '../src/app/models/news';
import type { Nation } from '../src/app/models/nations';
import type { Person } from '../src/app/models/person';
import { toPlayerEvents, toPlayerLore, toPlayerPeople } from '../src/app/models/projection';
import type { Env } from './env';
import {
  GM_SUBJECT,
  checkGmPassword,
  checkPlayerPassword,
  GM_SESSION_SECONDS,
  gmVersion,
  issueSessionToken,
  readSessionToken,
} from './auth';
import { markSeen, readNews } from './news';
import { place } from './npc-tree';
import {
  changeNpc,
  isNpcId,
  listDeletedNpcs,
  listNpcs,
  openPdf,
  patchNpc,
  readNpc,
  readTracker,
  removeNpc,
  removePdf,
  restoreNpc,
  saveNpc,
  savePdf,
  saveTracker,
} from './npcs';
import { findByName, readPlayers, removePlayer, savePlayer, toPlayerInfo } from './players';
import { markStoryRead, readStory, saveStory, toPlayerStory } from './story';
import { readStored, writeStored } from './stored';
import { WorldRoom } from './world-room';

// wrangler looks for the Durable Object class among this module's exports.
export { WorldRoom };

/** Who is asking. Every answer about the world depends on this. */
type Viewer = { role: 'gm' } | { role: 'player'; playerId: string };

type WorldKind = 'people' | 'events' | 'lore' | 'nations';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function jsonError(status: number, error: string): Response {
  return json({ error }, status);
}

/** The signed-in GM or player behind a request, or null. */
async function identify(request: Request, env: Env): Promise<Viewer | null> {
  const header = request.headers.get('Authorization') ?? '';
  return header.startsWith('Bearer ') ? viewerOf(header.slice('Bearer '.length), env) : null;
}

async function viewerOf(token: string, env: Env): Promise<Viewer | null> {
  const session = await readSessionToken(token, env);
  if (session === null) return null;

  if (session.sub === GM_SUBJECT) {
    return session.version === (await gmVersion(env)) ? { role: 'gm' } : null;
  }
  // Looked up each time, so removing a player or changing a password works at once.
  const player = (await readPlayers(env)).find(({ id }) => id === session.sub);
  return player?.login !== undefined && player.login.version === session.version
    ? { role: 'player', playerId: player.id }
    : null;
}

/**
 * Pages that only the GM may open. A page can't be asked for with the Authorization header, so
 * the GM's session is also kept in a cookie that scripts can't read. It is used for nothing else.
 */
const GM_PAGES = ['npc-creator', 'character-creator/gm'];
const GM_COOKIE = 'gm-pages';

const gmCookie = (token: string, seconds: number): string =>
  `${GM_COOKIE}=${token}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict`;

function withCookie(response: Response, cookie: string): Response {
  response.headers.append('Set-Cookie', cookie);
  return response;
}

/** The same answer for a page that is closed and for one that never existed. */
const nothingHere = (): Response =>
  new Response(
    '<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nothing here</title><body style="margin:0;padding:48px 24px;background:#e2d0a5;color:#1d1915;font:20px/1.5 Georgia,serif"><h1 style="font-weight:400">There is nothing at this address.</h1><p><a href="/" style="color:inherit">Go to the first page</a></p></body></html>',
    { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  );

/** However the address is spelled: %6Epc-creator and NPC-Creator are the same page. */
function plainPath(path: string): string {
  let plain = path;
  try {
    for (let next = decodeURIComponent(plain); next !== plain; next = decodeURIComponent(plain)) plain = next;
  } catch {
    // Not a valid spelling, so nothing is kept under it.
  }
  return plain.toLowerCase().replace(/[\\/]+/g, '/').replace(/^\//, '');
}

/** Pages, pictures and scripts: everything that isn't the API. */
async function servePage(request: Request, env: Env): Promise<Response> {
  const path = plainPath(new URL(request.url).pathname);
  const closed = GM_PAGES.some((page) => path === page || path.startsWith(`${page}/`)) || path.includes('..');
  if (closed) {
    const cookies = (request.headers.get('Cookie') ?? '').split(/;\s*/);
    const token = cookies.find((each) => each.startsWith(`${GM_COOKIE}=`))?.slice(GM_COOKIE.length + 1);
    const viewer = token === undefined ? null : await viewerOf(token, env);
    if (viewer?.role !== 'gm') return nothingHere();
  }
  // An NPC's own PDF sheet. Its name comes last in the address, so that a saved copy gets it.
  const pdf = /^npc-creator\/pdfs\/([\w-]+)\//.exec(path);
  if (pdf !== null) return (await openPdf(env, pdf[1])) ?? nothingHere();
  const page = await env.ASSETS.fetch(request);
  if (page.status === 404) return nothingHere();
  if (!closed) return page;
  // So that nobody who uses the same computer later finds it in the browser's memory.
  const mine = new Response(page.body, page);
  mine.headers.set('Cache-Control', 'private, no-cache');
  return mine;
}

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** POST /api/auth: a name and password in, a session out. */
async function handleSignIn(request: Request, env: Env): Promise<Response> {
  if (!env.SESSION_SECRET || !env.GM_PASSWORD) return jsonError(500, 'The site has not been set up yet.');

  const body = await readBody(request);
  if (typeof body?.['name'] !== 'string' || typeof body['password'] !== 'string') {
    return jsonError(400, 'Enter a name and password.');
  }
  const name = body['name'].trim().toLowerCase().slice(0, 60);
  const password = body['password'].slice(0, 200);

  // Per connection and name: players at one table share a connection.
  const who = `${request.headers.get('CF-Connecting-IP') ?? 'local'}|${name}`;
  const guard = env.WORLD_ROOM.get(env.WORLD_ROOM.idFromName('sign-in'));
  if (await guard.isLockedOut(who)) {
    return jsonError(429, 'Too many wrong passwords. Wait ten minutes and try again.');
  }

  let session: { sub: string; version: string; name: string } | null = null;
  if (name === GM_SUBJECT) {
    if (await checkGmPassword(password, env)) {
      session = { sub: GM_SUBJECT, version: await gmVersion(env), name: 'GM' };
    }
  } else {
    const player = findByName(await readPlayers(env), name);
    if (player?.login !== undefined && (await checkPlayerPassword(password, player.login, env))) {
      session = { sub: player.id, version: player.login.version, name: player.name };
    }
  }

  if (session === null) {
    await guard.recordFailure(who);
    return jsonError(401, 'That name and password do not match.');
  }
  await guard.clearFailures(who);
  const token = await issueSessionToken(session.sub, session.version, env);
  const isGm = session.sub === GM_SUBJECT;
  // Signing in as a player closes the GM's pages again, on a computer that several people use.
  return withCookie(
    json({ token, role: isGm ? 'gm' : 'player', name: session.name }),
    isGm ? gmCookie(token, GM_SESSION_SECONDS) : gmCookie('', 0),
  );
}

/** /api/players: the GM's list of logins. */
async function handlePlayers(request: Request, env: Env, id: string | undefined): Promise<Response> {
  if (request.method === 'POST' && id === undefined) {
    const body = await readBody(request);
    if (typeof body?.['name'] !== 'string') return jsonError(400, 'Enter a name.');
    const error = await savePlayer(
      {
        id: typeof body['id'] === 'string' ? body['id'] : null,
        name: body['name'],
        password: typeof body['password'] === 'string' ? body['password'] : '',
      },
      env,
    );
    if (error !== null) return jsonError(400, error);
  } else if (request.method === 'DELETE' && id !== undefined) {
    await removePlayer(id, env);
  } else if (request.method !== 'GET' || id !== undefined) {
    return jsonError(405, 'not allowed');
  }
  return json({ players: (await readPlayers(env)).map(toPlayerInfo) });
}

/** /api/npcs: what the GM has made in the NPC Creator, with what the tracker knows about each. */
async function handleNpcs(
  request: Request,
  env: Env,
  id: string | undefined,
  action: string | undefined,
): Promise<Response> {
  if (id === undefined) {
    if (request.method !== 'GET') return jsonError(405, 'not allowed');
    const [npcs, deleted] = await Promise.all([listNpcs(env), listDeletedNpcs(env)]);
    return json({ npcs, deleted });
  }
  if (!isNpcId(id)) return jsonError(400, 'not an id');
  if (action !== undefined) {
    if (request.method !== 'POST') return jsonError(405, 'not allowed');
    if (action === 'tree') return placeNpc(env, id, (await readBody(request))?.['again'] === true);
    if (action !== 'restore') return new Response('Not found', { status: 404 });
    return (await restoreNpc(env, id)) ? json({ ok: true }) : jsonError(404, 'There is no such NPC.');
  }
  if (request.method === 'GET') {
    const npc = await readNpc(env, id);
    return npc === null ? jsonError(404, 'There is no such NPC.') : json({ npc: npc.value });
  }
  if (request.method === 'PUT') {
    const error = await saveNpc(env, id, await request.text());
    return error === null ? json({ ok: true }) : jsonError(400, error);
  }
  if (request.method === 'PATCH') {
    const saved = await patchNpc(env, id, await request.text());
    return Array.isArray(saved) ? jsonError(...saved) : json({ npc: saved });
  }
  if (request.method === 'DELETE') {
    await removeNpc(env, id);
    return json({ ok: true });
  }
  return jsonError(405, 'not allowed');
}

/** POST /api/npcs/:id/tree: puts the NPC on their house's family tree, or brings them up to date there. */
async function placeNpc(env: Env, id: string, again: boolean): Promise<Response> {
  const [nations, npcs] = await Promise.all([readList<Nation>(env, 'world', 'nations'), listNpcs(env)]);
  const npc = Object.hasOwn(npcs, id) ? npcs[id] : undefined;
  if (npc === undefined) return jsonError(404, 'There is no such NPC.');
  const taken = new Set(Object.entries(npcs).flatMap(([other, { tree }]) => (other === id || !tree ? [] : [tree.id])));

  for (let tries = 0; tries < 5; tries++) {
    const stored = await readStored<{ people?: Person[] }>(env, fileKey('world', 'people'));
    const placing = place(npc, stored?.value.people ?? [], nations, taken, crypto.randomUUID(), again);
    if (!('person' in placing)) return json({ state: placing.state });

    const { state, people, person, wrote } = placing;
    if (person !== stored?.value.people?.find((each) => each.id === person.id)) {
      if (!(await writeStored(env, fileKey('world', 'people'), { people }, stored?.etag))) continue;
      await env.WORLD_ROOM.get(env.WORLD_ROOM.idFromName('world')).announce('people');
    }
    await changeNpc(env, id, (now) => ({ ...now, tree: { id: person.id, wrote } }));
    return json({ state, id: person.id, house: person.house, visibility: person.visibility });
  }
  return jsonError(409, 'The family trees are being saved somewhere else. Try again.');
}

/** /api/npc-pdfs/:id: the PDF sheets that the GM attaches to NPCs. */
async function handleNpcPdf(request: Request, env: Env, id: string): Promise<Response> {
  if (!isNpcId(id) || id !== id.toLowerCase()) return jsonError(400, 'not an id');
  if (request.method === 'PUT') {
    const error = await savePdf(env, id, await request.arrayBuffer());
    return error === null ? json({ ok: true }) : jsonError(400, error);
  }
  if (request.method !== 'DELETE') return jsonError(405, 'not allowed');
  await removePdf(env, id);
  return json({ ok: true });
}

/** /api/npc-tracker: the player characters that NPCs are rated for, and the GM's own wording. */
async function handleTracker(request: Request, env: Env): Promise<Response> {
  if (request.method === 'PUT') {
    const error = await saveTracker(env, await readBody(request));
    if (error !== null) return jsonError(400, error);
  } else if (request.method !== 'GET') {
    return jsonError(405, 'not allowed');
  }
  return json(await readTracker(env, await readPlayers(env)));
}

const answer = ([status, body]: Answer): Response => json(body, status);

/** /api/characters: the characters that players make. Whose they are comes from the sign-in only. */
async function handleCharacters(
  request: Request,
  env: Env,
  viewer: Viewer,
  id: string | undefined,
  action: string | undefined,
): Promise<Response> {
  const isPlayer = async (wanted: string) => (await readPlayers(env)).some((player) => player.id === wanted);
  const { method } = request;
  if (id === undefined) {
    if (method === 'GET') return answer(await listCharacters(env, viewer));
    if (method === 'POST') return answer(await createCharacter(env, viewer, await readBody(request), isPlayer));
  } else if (action !== undefined) {
    if (method === 'POST') return answer(await actOnCharacter(env, viewer, id, action, await readBody(request), isPlayer));
  } else if (method === 'GET') {
    return answer(await readCharacter(env, viewer, id));
  } else if (method === 'PUT') {
    return answer(await saveCharacter(env, viewer, id, await readBody(request)));
  } else if (method === 'DELETE') {
    return answer(await removeCharacter(env, viewer, id));
  }
  return jsonError(405, 'not allowed');
}

/** What the GM's texts name that one of the players isn't supposed to know. */
async function storySpoilers(env: Env, text: string): Promise<{ name: string; players: string[] }[]> {
  const [people, events, lore, nations, accounts] = await Promise.all([
    readList<Person>(env, 'world', 'people'),
    readList<DynastyEvent>(env, 'world', 'events'),
    readList<LoreDoc>(env, 'world', 'lore'),
    readList<Nation>(env, 'world', 'nations'),
    readPlayers(env),
  ]);
  const players = accounts.map(toPlayerInfo);
  const page = { id: '', title: '', subjectName: '', body: text, visibility: 'known' } as unknown as LoreDoc;
  const named = findMentions(people, events, [...lore, page], players).filter(({ where }) => where === 'the lore page “”');

  // A player who knows nobody from a house isn't told that the house exists.
  const words = ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  const known = players.map(({ id, name }) => ({ name, people: toPlayerPeople(people, id) }));
  const homes = nations
    .flatMap(({ name, houses }) => [
      { name, key: 'nation' as const },
      ...houses.map((house) => ({ name: house, key: 'house' as const })),
    ])
    .filter(({ name }) => name.trim() !== '' && words.includes(` ${name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `))
    .map(({ name, key }) => ({
      name,
      players: known.filter((one) => !one.people.some((person) => person[key] === name)).map((one) => one.name),
    }))
    .filter(({ players: strangers }) => strangers.length > 0);
  return [...named.map(({ name, players: strangers }) => ({ name, players: strangers })), ...homes];
}

/** /api/story: what the players read before they make a character. */
async function handleStory(request: Request, env: Env, viewer: Viewer): Promise<Response> {
  if (viewer.role === 'player') {
    if (request.method === 'POST') {
      await markStoryRead(env, viewer.playerId);
      return json({ ok: true });
    }
    return request.method === 'GET'
      ? json(toPlayerStory(await readStory(env), viewer.playerId))
      : jsonError(405, 'not allowed');
  }
  if (request.method === 'PUT') {
    const error = await saveStory(env, await readBody(request));
    if (error !== null) return jsonError(400, error);
  } else if (request.method !== 'GET') {
    return jsonError(405, 'not allowed');
  }
  const story = await readStory(env);
  const text = `${story.draft.premise}\n${story.draft.know}`;
  return json({ ...story, spoilers: await storySpoilers(env, text), players: (await readPlayers(env)).map(toPlayerInfo) });
}

/** GET /api/waiting: the numbers beside the buttons on the first page. */
async function handleWaiting(env: Env, viewer: Viewer): Promise<Response> {
  const characters = await countWaiting(env, viewer);
  if (viewer.role === 'gm') return json({ open: true, characters });
  const story = toPlayerStory(await readStory(env), viewer.playerId);
  return json({ open: true, characters, premise: story.state === 'shown' && story.read !== 'yes' });
}

const FILE_SUFFIX: Readonly<Record<WorldKind, string>> = {
  people: '.json',
  events: '-events.json',
  lore: '-lore.json',
  nations: '-nations.json',
};

/**
 * The bucket also holds the world of the site this one replaced, under other names. The
 * folder keeps the two apart, so none of the old content can be read here.
 */
const fileKey = (world: string, kind: WorldKind): string => `player-site/${world}${FILE_SUFFIX[kind]}`;

async function readList<T>(env: Env, world: string, kind: WorldKind): Promise<T[]> {
  const stored = await env.WORLD_BUCKET.get(fileKey(world, kind));
  if (stored === null) return (kind === 'nations' ? STARTING_NATIONS : []) as T[];
  return ((JSON.parse(await stored.text()) as Record<string, T[] | undefined>)[kind] ?? []) as T[];
}

/**
 * GET /api/world/:world[/events|/lore|/nations]. The GM gets everything. A player gets only
 * what is theirs: anything hidden from them, and every other player's biographies, are
 * removed here, before sending.
 */
async function readWorld(env: Env, world: string, kind: WorldKind, viewer: Viewer): Promise<Response> {
  if (viewer.role === 'gm') return json({ [kind]: await readList(env, world, kind) });

  // A house without anyone the player knows is the GM's business.
  if (kind === 'nations') return json({ nations: [] });

  const people = await readList<Person>(env, world, 'people');
  if (kind === 'people') return json({ people: toPlayerPeople(people, viewer.playerId) });

  const events = await readList<DynastyEvent>(env, world, 'events');
  if (kind === 'events') return json({ events: toPlayerEvents(events, people, viewer.playerId) });

  const lore = await readList<LoreDoc>(env, world, 'lore');
  return json({ lore: toPlayerLore(lore, people, events, viewer.playerId) });
}

async function saveList(env: Env, world: string, kind: WorldKind, text: string): Promise<void> {
  await env.WORLD_BUCKET.put(fileKey(world, kind), text, {
    httpMetadata: { contentType: 'application/json' },
  });
  await env.WORLD_ROOM.get(env.WORLD_ROOM.idFromName(world)).announce(kind);
}

async function writeWorld(request: Request, env: Env, world: string, kind: WorldKind): Promise<Response> {
  const text = await request.text();
  let list: unknown;
  try {
    list = (JSON.parse(text) as Record<string, unknown> | null)?.[kind];
  } catch {
    return jsonError(400, 'invalid JSON body');
  }
  if (!Array.isArray(list)) return jsonError(400, `expected { ${kind}: [...] }`);

  await saveList(env, world, kind, text);
  return json({ ok: true });
}

const LIST_OF: Readonly<Record<SharedKind, WorldKind>> = {
  person: 'people',
  parents: 'people',
  event: 'events',
  lore: 'lore',
};

/**
 * POST /api/world/:world/audience: sets who sees one thing, and nothing else, so the GM can
 * reveal something mid-game without saving edits that aren't finished.
 */
async function setAudience(request: Request, env: Env, world: string): Promise<Response> {
  const body = await readBody(request);
  const kind = body?.['kind'] as SharedKind;
  const audience = body?.['audience'] as Partial<Audience> | null | undefined;
  const players = audience?.visibleTo ?? [];
  if (
    !Object.hasOwn(LIST_OF, String(kind)) ||
    (audience?.visibility !== 'known' && audience?.visibility !== 'hidden') ||
    !Array.isArray(players) ||
    !players.every((id) => typeof id === 'string')
  ) {
    return jsonError(400, 'That did not work. Try again.');
  }

  const chosen: Audience = { visibility: audience.visibility, visibleTo: players };
  const list = await readList<{ id: string }>(env, world, LIST_OF[kind]);
  const at = list.findIndex(({ id }) => id === body?.['id']);
  if (at === -1) return jsonError(404, 'Save your changes first, then reveal it.');
  list[at] = { ...list[at], ...(kind === 'parents' ? parentageFields(chosen) : audienceFields(chosen)) };
  await saveList(env, world, LIST_OF[kind], JSON.stringify({ [LIST_OF[kind]]: list }));
  return json({ ok: true });
}

/** GET /api/world/:world/news: what is new to this player. POST: what they have now seen. */
async function handleNews(request: Request, env: Env, world: string, playerId: string): Promise<Response> {
  const [people, events, lore] = await Promise.all([
    readList<Person>(env, world, 'people'),
    readList<DynastyEvent>(env, world, 'events'),
    readList<LoreDoc>(env, world, 'lore'),
  ]);
  const now = fingerprints(
    toPlayerPeople(people, playerId),
    toPlayerEvents(events, people, playerId),
    toPlayerLore(lore, people, events, playerId),
  );
  if (request.method === 'GET') return json({ news: await readNews(env, world, playerId, now) });

  const seen = (await readBody(request))?.['seen'];
  if (seen !== null && !Array.isArray(seen)) return jsonError(400, 'expected { seen: [...] }');
  await markSeen(env, world, playerId, now, seen === null ? null : seen.map(String));
  return json({ ok: true });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const [api, area, rawName, part, extra] = new URL(request.url).pathname.split('/').slice(1);
    if (api !== 'api') return servePage(request, env);
    if (extra !== undefined) return new Response('Not found', { status: 404 });

    if (area === 'auth' && rawName === undefined && request.method === 'POST') {
      return handleSignIn(request, env);
    }

    if (area === 'sign-out' && rawName === undefined && request.method === 'POST') {
      return withCookie(json({ ok: true }), gmCookie('', 0));
    }

    // Says only that something was saved, so it needs no sign-in.
    if (area === 'world' && rawName && part === 'live' && request.method === 'GET') {
      return env.WORLD_ROOM.get(env.WORLD_ROOM.idFromName(decodeURIComponent(rawName))).fetch(request);
    }

    const viewer = await identify(request, env);
    if (viewer === null) return jsonError(401, 'Sign in first.');

    // For a GM who was already signed in before the cookie existed, or whose cookie is gone.
    if (area === 'gm-pages' && rawName === undefined && request.method === 'POST') {
      if (viewer.role !== 'gm') return new Response('Not found', { status: 404 });
      const token = (request.headers.get('Authorization') ?? '').slice('Bearer '.length);
      return withCookie(json({ ok: true }), gmCookie(token, GM_SESSION_SECONDS));
    }

    if (viewer.role === 'player' && ['story', 'waiting', 'characters'].includes(area ?? '') && !(await isOpenTo(env, viewer.playerId))) {
      return area === 'waiting' ? json({ open: false }) : json({ closed: true, error: 'Your GM hasn’t opened this yet.' }, 403);
    }

    if (area === 'story' && rawName === undefined) return handleStory(request, env, viewer);

    if (area === 'waiting' && rawName === undefined && request.method === 'GET') return handleWaiting(env, viewer);

    if (area === 'characters') return handleCharacters(request, env, viewer, rawName, part);

    if (area === 'character-settings' && rawName === undefined && viewer.role === 'gm' && request.method === 'PUT') {
      await saveSettings(env, await readBody(request));
      return json({ ok: true });
    }

    if (area === 'players' && part === undefined) {
      if (viewer.role !== 'gm') return jsonError(403, 'Only the GM can do that.');
      return handlePlayers(request, env, rawName === undefined ? undefined : decodeURIComponent(rawName));
    }

    // To a player, this address answers like one that doesn't exist.
    if (viewer.role === 'gm') {
      if (area === 'npcs') return handleNpcs(request, env, rawName, part);
      if (area === 'npc-pdfs' && rawName && part === undefined) return handleNpcPdf(request, env, rawName);
      if (area === 'npc-tracker' && rawName === undefined) return handleTracker(request, env);
    }

    if (area === 'world' && rawName && part === 'audience' && request.method === 'POST') {
      if (viewer.role !== 'gm') return jsonError(403, 'Only the GM can do that.');
      return setAudience(request, env, decodeURIComponent(rawName));
    }

    if (area === 'world' && rawName && part === 'news' && (request.method === 'GET' || request.method === 'POST')) {
      if (viewer.role === 'gm') return json({ news: [] });
      return handleNews(request, env, decodeURIComponent(rawName), viewer.playerId);
    }

    if (area === 'world' && rawName && (part === undefined || part === 'events' || part === 'lore' || part === 'nations')) {
      const world = decodeURIComponent(rawName);
      const kind: WorldKind = part ?? 'people';
      if (request.method === 'GET') return readWorld(env, world, kind, viewer);
      if (request.method === 'POST') {
        if (viewer.role !== 'gm') return jsonError(403, 'Only the GM can do that.');
        return writeWorld(request, env, world, kind);
      }
    }
    return new Response('Not found', { status: 404 });
  },
} satisfies ExportedHandler<Env>;
