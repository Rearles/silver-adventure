import type { PlayerInfo } from '../src/app/models/player';
import { hashPassword } from './auth';
import type { Env } from './env';

/** One player's login. The password itself is never stored. */
export interface PlayerAccount {
  id: string;
  name: string;
  /** Absent until the GM sets a password; the player can't sign in before that. */
  login?: { salt: string; hash: string; version: string };
}

/** World files all end in `.json`, so no world name can reach this key. */
const PLAYERS_KEY = '_private/players';

export const MIN_PASSWORD_LENGTH = 8;

/** Until the GM changes anything, the players are the names in the PLAYERS setting. */
export async function readPlayers(env: Env): Promise<PlayerAccount[]> {
  const stored = await env.WORLD_BUCKET.get(PLAYERS_KEY);
  if (stored !== null) return JSON.parse(await stored.text()) as PlayerAccount[];
  return (env.PLAYERS ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '')
    .map((name) => ({ id: name.toLowerCase(), name }));
}

async function writePlayers(players: PlayerAccount[], env: Env): Promise<void> {
  await env.WORLD_BUCKET.put(PLAYERS_KEY, JSON.stringify(players));
}

export function toPlayerInfo({ id, name, login }: PlayerAccount): PlayerInfo {
  return { id, name, hasPassword: login !== undefined };
}

export function findByName(players: PlayerAccount[], name: string): PlayerAccount | undefined {
  const wanted = name.trim().toLowerCase();
  return players.find((player) => player.name.toLowerCase() === wanted);
}

/** Adds a player (`id` null) or changes one. Returns an error message, or null when saved. */
export async function savePlayer(
  change: { id: string | null; name: string; password: string },
  env: Env,
): Promise<string | null> {
  const players = await readPlayers(env);
  const name = change.name.trim();

  if (name === '' || name.length > 60) return 'Enter a name of up to 60 letters.';
  const sameName = findByName(players, name);
  if (name.toLowerCase() === 'gm' || (sameName !== undefined && sameName.id !== change.id)) {
    return 'That name is already taken.';
  }
  if (change.password !== '' && change.password.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters for the password.`;
  }

  let player = players.find((existing) => existing.id === change.id);
  if (player === undefined) {
    if (change.id !== null) return 'That player no longer exists.';
    player = { id: `p-${crypto.randomUUID()}`, name };
    players.push(player);
  }
  player.name = name;
  if (change.password !== '') {
    const salt = crypto.randomUUID();
    player.login = {
      salt,
      hash: await hashPassword(change.password, salt, env),
      version: crypto.randomUUID(),
    };
  }
  await writePlayers(players, env);
  return null;
}

export async function removePlayer(id: string, env: Env): Promise<void> {
  await writePlayers((await readPlayers(env)).filter((player) => player.id !== id), env);
}
