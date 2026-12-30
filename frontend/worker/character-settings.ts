import type { Env } from './env';
import { readStored, writeStored } from './stored';

const KEY = '_private/character-settings';

/** What the GM allows one player. */
interface ForPlayer {
  /** Whether this player can use the Character Creator at all. Until the GM says so, they aren't told about it. */
  open: boolean;
  /** Whether the creator may suggest numbers to this player. */
  choose: boolean;
  /** How many tenths of the money must be spent. The book says nine (p. 27). */
  tenths: number;
}

/** What the GM allows everyone. The starting values are the book's. */
interface ForEveryone {
  bp: number;
  /** Two slots at 5, or two at 1 (p. 18). */
  twos: boolean;
  /** Schools at Master for a Conjurer (p. 24). 0 is no limit. */
  masters: number;
  /** Races, Assets, Flaws, spells and gear that aren't offered. */
  out: string[];
  /** How many characters each player can keep. */
  max: number;
}

export interface CharacterSettings {
  everyone: ForEveryone;
  players: Record<string, ForPlayer>;
}

const PLAYER: ForPlayer = { open: false, choose: false, tenths: 9 };
const EVERYONE: ForEveryone = { bp: 15, twos: false, masters: 3, out: [], max: 5 };

const whole = (value: unknown, low: number, high: number, or: number): number =>
  typeof value === 'number' && value >= low && value <= high ? Math.round(value) : or;

export async function readSettings(env: Env): Promise<CharacterSettings> {
  const stored = (await readStored<Partial<CharacterSettings>>(env, KEY))?.value;
  return { everyone: { ...EVERYONE, ...stored?.everyone }, players: stored?.players ?? {} };
}

const forPlayer = (settings: CharacterSettings, playerId: string | null): ForPlayer => ({
  ...PLAYER,
  ...(playerId === null ? {} : settings.players[playerId]),
});

export const isOpenTo = async (env: Env, playerId: string): Promise<boolean> =>
  forPlayer(await readSettings(env), playerId).open;

/** The rules one player's characters are made with. Nothing in it says that others may have different ones. */
export function rulesFor(settings: CharacterSettings, playerId: string | null) {
  const { choose, tenths } = forPlayer(settings, playerId);
  return { ...settings.everyone, tenths, ...(choose ? { choose: true } : {}) };
}

/** Keeps only what is a setting, at a value it can have. */
export async function saveSettings(env: Env, body: Record<string, unknown> | null): Promise<void> {
  const everyone = (body?.['everyone'] ?? {}) as Partial<Record<keyof ForEveryone, unknown>>;
  const players = (body?.['players'] ?? {}) as Record<string, Partial<Record<keyof ForPlayer, unknown>> | null>;
  const clean: CharacterSettings = {
    everyone: {
      bp: whole(everyone.bp, 5, 25, EVERYONE.bp),
      twos: everyone.twos === true,
      masters: whole(everyone.masters, 0, 5, EVERYONE.masters),
      out: Array.isArray(everyone.out) ? everyone.out.map(String).slice(0, 1000) : [],
      max: whole(everyone.max, 1, 20, EVERYONE.max),
    },
    players: Object.fromEntries(
      Object.entries(players).map(([id, one]) => [
        id,
        { open: one?.open === true, choose: one?.choose === true, tenths: whole(one?.tenths, 0, 9, PLAYER.tenths) },
      ]),
    ),
  };
  await writeStored(env, KEY, clean);
}
