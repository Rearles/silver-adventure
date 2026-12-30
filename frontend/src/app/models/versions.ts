/** One text per player, by player id. A blank or missing one means they read the common text. */
export type Versions = Record<string, string | undefined>;

/** The text this player reads. */
export function versionFor<T extends string | undefined>(
  common: T,
  versions: Versions | undefined,
  playerId: string | null,
): T | string {
  const own = playerId !== null && versions !== undefined && Object.hasOwn(versions, playerId) ? versions[playerId] : '';
  return (own ?? '').trim() === '' ? common : (own as string);
}

/** Trims every version and drops the blank ones. `undefined` when none are left. */
export function tidyVersions(versions: Versions): Record<string, string> | undefined {
  const kept = Object.entries(versions)
    .map(([playerId, text]) => [playerId, (text ?? '').trim()] as const)
    .filter(([, text]) => text !== '');
  return kept.length > 0 ? Object.fromEntries(kept) : undefined;
}
