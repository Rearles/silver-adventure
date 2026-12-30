import { type CharacterSettings, readSettings, rulesFor } from './character-settings';
import type { Env } from './env';
import { keysUnder, readStored, type Stored, writeStored } from './stored';
import { readStory } from './story';

/**
 * One file per character, in a folder per player. A player's request can only ever build a key
 * inside that player's own folder, so there is no way to ask for somebody else's character.
 */
const FOLDER = '_private/characters/';
const DELETED = '_private/deleted-characters/';
/** The GM's own notes are kept apart, so that no mistake can send them with a character. */
const NOTES = '_private/character-notes/';
/** The folder of characters the GM made for nobody yet. No player id can be `-`. */
const NOBODY = '-';

const MAX_LENGTH = 200_000;
const MAX_TEXT = 4000;
const KEPT_FOR = 30 * 24 * 60 * 60 * 1000;
/** How long the GM's page can be silent before a character goes back to its player. */
const HOLD = 2 * 60 * 1000;

type State = 'progress' | 'waiting' | 'changes' | 'approved';
type Build = Record<string, unknown>;

interface Question {
  id: string;
  step: string;
  text: string;
  at: number;
  answer?: string;
}

interface Character {
  /** Goes up with every change to the build. A page that saves has to say which version it changed. */
  rev: number;
  state: State;
  saved: number;
  build: Build;
  /** From the player to the GM, when sending it. */
  note: string;
  /** What the GM wants changed, by step. */
  comments: { step: string; text: string }[];
  questions: Question[];
  /** Broken rules the GM has said yes to. */
  allowed: string[];
  /** Numbers the GM suggests. The player decides. */
  suggestion?: { build: Build; text: string };
  /** The GM did something the player hasn't seen yet. */
  news?: boolean;
  /** The GM is changing it, as of this moment. */
  held?: number;
  /** When it was put aside. Only on deleted ones. */
  gone?: number;
}

export type Asker = { role: 'gm' } | { role: 'player'; playerId: string };
/** What to answer: a status, and the body. */
export type Answer = [status: number, body: Record<string, unknown>];

const no = (status: number, error: string): Answer => [status, { error }];
const NOT_THERE = no(404, 'There is no such character.');
const isId = (id: string): boolean => /^[\w-]{1,64}$/.test(id);
const textOf = (value: unknown): string => (typeof value === 'string' ? value.trim().slice(0, MAX_TEXT) : '');
const isBuild = (value: unknown): value is Build =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && JSON.stringify(value).length <= MAX_LENGTH;
const isHeld = ({ held }: Character): boolean => held !== undefined && Date.now() - held < HOLD;

const fresh = (build: Build): Character => ({
  rev: 1,
  state: 'progress',
  saved: Date.now(),
  build,
  note: '',
  comments: [],
  questions: [],
  allowed: [],
});

interface Found extends Stored<Character> {
  key: string;
  id: string;
  owner: string;
}

const split = (key: string, folder: string): [owner: string, id: string] =>
  key.slice(folder.length).split('/') as [string, string];

/** Finds a character for whoever asks. For a player, only their own folder is looked in. */
async function find(env: Env, asker: Asker, id: string, folder = FOLDER): Promise<Found | null> {
  if (!isId(id)) return null;
  const key =
    asker.role === 'player'
      ? `${folder}${asker.playerId}/${id}`
      : (await keysUnder(env, folder)).find((each) => split(each, folder)[1] === id);
  const stored = key === undefined ? null : await readStored<Character>(env, key);
  return stored === null || key === undefined ? null : { ...stored, key, id, owner: split(key, folder)[0] };
}

/** What a player is sent about their own character. */
function toOwner(id: string, { held, news, ...character }: Character) {
  return {
    id,
    ...character,
    ...(news === true ? { news } : {}),
    ...(isHeld({ ...character, held }) ? { held: true } : {}),
  };
}

function toAsker(asker: Asker, id: string, owner: string, character: Character) {
  const shown = toOwner(id, character);
  return asker.role === 'gm' ? { ...shown, owner: owner === NOBODY ? null : owner } : shown;
}

async function readAll(env: Env, prefix: string, folder: string): Promise<Found[]> {
  const found = await Promise.all(
    (await keysUnder(env, prefix)).map(async (key) => {
      const stored = await readStored<Character>(env, key);
      const [owner, id] = split(key, folder);
      return stored === null ? null : { ...stored, key, id, owner };
    }),
  );
  return found.filter((each) => each !== null);
}

const prefixFor = (asker: Asker, folder: string): string =>
  asker.role === 'gm' ? folder : `${folder}${asker.playerId}/`;

/** GET /api/characters. The GM gets everyone's, and a player gets their own. */
export async function listCharacters(env: Env, asker: Asker): Promise<Answer> {
  const [characters, deleted, settings] = await Promise.all([
    readAll(env, prefixFor(asker, FOLDER), FOLDER),
    readAll(env, prefixFor(asker, DELETED), DELETED),
    readSettings(env),
  ]);
  const old = deleted.filter(({ value }) => Date.now() - (value.gone ?? 0) > KEPT_FOR);
  await Promise.all(old.map(({ key }) => env.WORLD_BUCKET.delete(key)));
  const show = ({ id, owner, value }: Found) => toAsker(asker, id, owner, value);
  return [
    200,
    {
      characters: characters.map(show),
      deleted: deleted.filter((each) => !old.includes(each)).map(show),
      ...(asker.role === 'gm' ? { settings } : { rules: rulesFor(settings, asker.playerId) }),
    },
  ];
}

async function hasRoom(env: Env, owner: string, settings: CharacterSettings): Promise<boolean> {
  return owner === NOBODY || (await keysUnder(env, `${FOLDER}${owner}/`)).length < settings.everyone.max;
}

const full = (asker: Asker, max: number): Answer =>
  no(
    409,
    asker.role === 'gm'
      ? `This player has ${max} characters, which is the most they can keep.`
      : `You have ${max} characters, which is the most you can keep. Delete one to start another.`,
  );

/** POST /api/characters: starts a character. The site picks its id and decides whose it is. */
export async function createCharacter(
  env: Env,
  asker: Asker,
  body: Record<string, unknown> | null,
  isPlayer: (id: string) => Promise<boolean>,
): Promise<Answer> {
  const build = body?.['build'];
  if (!isBuild(build)) return no(400, 'That is not a character.');
  let owner = NOBODY;
  if (asker.role === 'player') {
    owner = asker.playerId;
    if (!(await readStory(env)).visible) return no(409, 'Your GM is still writing the premise.');
  } else if (typeof body?.['owner'] === 'string') {
    owner = body['owner'];
    if (!(await isPlayer(owner))) return no(400, 'That player no longer exists.');
  }
  const settings = await readSettings(env);
  if (!(await hasRoom(env, owner, settings))) return full(asker, settings.everyone.max);
  const id = crypto.randomUUID();
  const character = fresh(build);
  await writeStored(env, `${FOLDER}${owner}/${id}`, character);
  return [200, { character: toAsker(asker, id, owner, character) }];
}

/** GET /api/characters/:id */
export async function readCharacter(env: Env, asker: Asker, id: string): Promise<Answer> {
  const found = await find(env, asker, id);
  if (found === null) return NOT_THERE;
  const character = toAsker(asker, id, found.owner, found.value);
  if (asker.role === 'player') return [200, { character }];
  const notes = (await readStored<{ text: string }>(env, NOTES + id))?.value.text ?? '';
  return [200, { character, notes }];
}

/**
 * Finds a character, decides what changes, and saves it. If anything else was saved in between,
 * such as an answer from the GM while the player was choosing, it starts again from there.
 */
async function change(
  env: Env,
  asker: Asker,
  id: string,
  decide: (found: Found) => Partial<Character> | Answer,
): Promise<Answer> {
  for (let tries = 0; tries < 5; tries += 1) {
    const found = await find(env, asker, id);
    if (found === null) return NOT_THERE;
    const step = decide(found);
    if (Array.isArray(step)) return step;
    const next: Character = { ...found.value, ...step };
    if (step.build !== undefined) Object.assign(next, { rev: found.value.rev + 1, saved: Date.now() });
    if (await writeStored(env, found.key, next, found.etag)) {
      return [200, { character: toAsker(asker, id, found.owner, next) }];
    }
  }
  return no(503, 'That could not be saved just now. Try again.');
}

/**
 * PUT /api/characters/:id with { rev, build }. When the page changed an older version than the one
 * stored, nothing is saved, and the stored one is sent back so that the player can choose.
 */
export async function saveCharacter(
  env: Env,
  asker: Asker,
  id: string,
  body: Record<string, unknown> | null,
): Promise<Answer> {
  const build = body?.['build'];
  if (!isBuild(build)) return no(400, 'This is longer than a character can be.');
  return change(env, asker, id, (found) => {
    const { state, rev } = found.value;
    if (asker.role === 'player') {
      if (state === 'waiting') return no(423, 'Take it back first, then change it.');
      if (state === 'approved') return no(423, 'Your GM has approved this character. Ask them to open it again.');
      if (isHeld(found.value)) return [423, { held: true, error: 'Your GM is changing something here.' }];
    }
    if (body?.['rev'] !== rev) return [409, { character: toAsker(asker, id, found.owner, found.value) }];
    return { build, ...(asker.role === 'gm' ? { held: Date.now(), news: true } : {}) };
  });
}

/** DELETE /api/characters/:id puts it aside for 30 days. */
export async function removeCharacter(env: Env, asker: Asker, id: string): Promise<Answer> {
  const found = await find(env, asker, id);
  if (found === null) return NOT_THERE;
  if (asker.role === 'player' && (found.value.state === 'approved' || found.value.state === 'waiting')) {
    return no(423, 'Only a character that you are still making can be deleted. Ask your GM.');
  }
  await writeStored(env, `${DELETED}${found.owner}/${id}`, { ...found.value, gone: Date.now() });
  await env.WORLD_BUCKET.delete(found.key);
  return [200, { ok: true }];
}

async function restore(env: Env, asker: Asker, id: string): Promise<Answer> {
  const found = await find(env, asker, id, DELETED);
  if (found === null) return NOT_THERE;
  const settings = await readSettings(env);
  if (!(await hasRoom(env, found.owner, settings))) return full(asker, settings.everyone.max);
  const { gone: _gone, ...character } = found.value;
  await writeStored(env, `${FOLDER}${found.owner}/${id}`, character);
  await env.WORLD_BUCKET.delete(found.key);
  return [200, { character: toAsker(asker, id, found.owner, character) }];
}

/** The version that wasn't chosen, kept among the deleted ones for 30 days. */
async function keepCopy(env: Env, found: Found, build: unknown): Promise<Answer> {
  if (!isBuild(build)) return no(400, 'That is not a character.');
  const copy = { ...fresh(build), gone: Date.now() };
  await writeStored(env, `${DELETED}${found.owner}/${crypto.randomUUID()}`, copy);
  return [200, { ok: true }];
}

const mine = (state: State): boolean => state === 'progress' || state === 'changes';

/** What a player can do to their own character. The new state is always decided here. */
function playerStep(found: Found, action: string, body: Record<string, unknown> | null): Partial<Character> | Answer {
  const { state, questions, suggestion } = found.value;
  switch (action) {
    case 'send':
      if (!mine(state)) return no(409, 'It has already been sent.');
      return { state: 'waiting', note: textOf(body?.['note']), comments: [] };
    case 'back':
      return state === 'waiting' ? { state: 'progress' } : no(409, 'It isn’t waiting any more.');
    case 'ask': {
      const text = textOf(body?.['text']);
      if (text === '') return no(400, 'Write your question first.');
      const question = { id: crypto.randomUUID(), step: String(body?.['step'] ?? '').slice(0, 20), text, at: Date.now() };
      return { questions: [...questions, question].slice(-50) };
    }
    case 'seen':
      return { news: false };
    case 'suggestion':
      if (suggestion === undefined || !mine(state)) return no(409, 'That suggestion is gone.');
      return { suggestion: undefined, ...(body?.['use'] === true ? { build: suggestion.build } : {}) };
    default:
      return no(404, 'There is nothing at this address.');
  }
}

/** What the GM can do to any character. */
function gmStep(found: Found, action: string, body: Record<string, unknown> | null): Partial<Character> | Answer {
  const { state, questions, allowed } = found.value;
  switch (action) {
    case 'approve':
      return { state: 'approved', comments: [], suggestion: undefined, held: undefined, news: true };
    case 'changes': {
      const list = Array.isArray(body?.['comments']) ? (body['comments'] as Record<string, unknown>[]) : [];
      const comments = list
        .map((each) => ({ step: String(each?.['step'] ?? '').slice(0, 20), text: textOf(each?.['text']) }))
        .filter(({ text }) => text !== '')
        .slice(0, 30);
      if (comments.length === 0) return no(400, 'Write what should change first.');
      return { state: 'changes', comments, held: undefined, news: true };
    }
    case 'open':
      return state === 'approved' || state === 'waiting' ? { state: 'progress', news: true } : no(409, 'It is already open.');
    case 'answer': {
      const answer = textOf(body?.['text']);
      if (answer === '') return no(400, 'Write your answer first.');
      if (!questions.some(({ id }) => id === body?.['question'])) return no(404, 'That question is gone.');
      return { questions: questions.map((q) => (q.id === body?.['question'] ? { ...q, answer } : q)), news: true };
    }
    case 'allow': {
      const rule = textOf(body?.['rule']);
      if (rule === '') return no(400, 'That did not work. Try again.');
      const others = allowed.filter((each) => each !== rule);
      return { allowed: body?.['yes'] === true ? [...others, rule] : others, news: true };
    }
    case 'suggest':
      if (!isBuild(body?.['build'])) return no(400, 'That is not a character.');
      return { suggestion: { build: body['build'], text: textOf(body['text']) }, held: undefined, news: true };
    case 'hold':
      return { held: Date.now() };
    case 'release':
      return { held: undefined };
    default:
      return no(404, 'There is nothing at this address.');
  }
}

/** POST /api/characters/:id/:action */
export async function actOnCharacter(
  env: Env,
  asker: Asker,
  id: string,
  action: string,
  body: Record<string, unknown> | null,
  isPlayer: (id: string) => Promise<boolean>,
): Promise<Answer> {
  if (action === 'restore') return restore(env, asker, id);
  const found = await find(env, asker, id);
  if (found === null) return NOT_THERE;
  if (action === 'copy') return keepCopy(env, found, body?.['build']);

  if (asker.role === 'gm' && action === 'notes') {
    await writeStored(env, NOTES + id, { text: String(body?.['text'] ?? '').slice(0, MAX_LENGTH) });
    return [200, { ok: true }];
  }
  if (asker.role === 'gm' && action === 'give') {
    const owner = String(body?.['owner'] ?? '');
    if (!(await isPlayer(owner))) return no(400, 'That player no longer exists.');
    const settings = await readSettings(env);
    if (!(await hasRoom(env, owner, settings))) return full(asker, settings.everyone.max);
    const given = { ...found.value, news: true, held: undefined };
    await writeStored(env, `${FOLDER}${owner}/${id}`, given);
    await env.WORLD_BUCKET.delete(found.key);
    return [200, { character: toAsker(asker, id, owner, given) }];
  }

  return change(env, asker, id, (now) => {
    // Sending, approving and so on judge the version on the page, so that one must be the stored one.
    if (typeof body?.['rev'] === 'number' && body['rev'] !== now.value.rev) {
      return [409, { character: toAsker(asker, id, now.owner, now.value) }];
    }
    return asker.role === 'gm' ? gmStep(now, action, body) : playerStep(now, action, body);
  });
}

/** How many characters wait for the asker. For the GM those sent and those with a question. */
export async function countWaiting(env: Env, asker: Asker): Promise<number> {
  const all = await readAll(env, prefixFor(asker, FOLDER), FOLDER);
  return all.filter(({ value }) =>
    asker.role === 'gm'
      ? value.state === 'waiting' || value.questions.some(({ answer }) => answer === undefined)
      : value.news === true,
  ).length;
}
