/**
 * Words and requests that belong to the GM. This file is loaded only after the GM signs in, so
 * that nothing in it reaches a player's browser.
 */
export const GM_WORDS = {
  link: { href: 'npc-creator/', text: 'NPC Creator and Tracker' },
  importTitle: 'Load an NPC creator PDF as a new person, or a file made with Export',
  emptyWorld: 'It can be filled in from an NPC Creator PDF.',
  fillIn: 'Fill in from an NPC creator PDF',
  source: 'the NPC Creator',
  nobody: 'the NPC',
  notOne: 'That PDF holds no NPC. Use one saved by your NPC creator.',
  notLoaded: 'That NPC could not be loaded. Go back to the NPC Creator and try again.',
};

/** What the form for a new person is filled in from. */
export interface MadeCharacter {
  home?: string;
  build: unknown;
  source: string;
}

/** A player character that the GM has approved. */
export interface ApprovedCharacter {
  id: string;
  name: string;
  owner: string;
}

interface StoredCharacter {
  id: string;
  owner: string | null;
  state: string;
  build: { name?: string; family?: string };
}

async function get<T>(path: string, token: string | null): Promise<T> {
  const response = await fetch(path, { cache: 'no-store', headers: { Authorization: `Bearer ${token}` } });
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()) as T;
}

/** The id behind "Add to a family tree", when the page was opened with one. */
export function addressed(hash: string): { id: string; read: typeof readNpc; notLoaded: string } | null {
  const [, kind, id] = /^#(npc|character)=([\w-]+)$/.exec(hash) ?? [];
  if (id === undefined) return null;
  return kind === 'npc'
    ? { id, read: readNpc, notLoaded: GM_WORDS.notLoaded }
    : { id, read: readCharacter, notLoaded: 'That character could not be loaded. Is it approved?' };
}

export async function readNpc(id: string, token: string | null): Promise<MadeCharacter> {
  const { npc } = await get<{ npc: { house?: string; nation?: string } }>(`/api/npcs/${id}`, token);
  return { home: npc.house || npc.nation, build: npc, source: GM_WORDS.source };
}

/** The player's own notes to the GM and their backstory stay with the character. */
export async function readCharacter(id: string, token: string | null): Promise<MadeCharacter> {
  const { character } = await get<{ character: StoredCharacter }>(`/api/characters/${id}`, token);
  if (character.state !== 'approved') throw new Error('not approved');
  return { home: character.build.family, build: character.build, source: 'the Character Creator' };
}

export async function approvedCharacters(token: string | null): Promise<ApprovedCharacter[]> {
  const { characters } = await get<{ characters: StoredCharacter[] }>('/api/characters', token);
  return characters
    .filter(({ state }) => state === 'approved')
    .map(({ id, owner, build }) => ({ id, name: build.name?.trim() || 'No name yet', owner: owner ?? '' }));
}
