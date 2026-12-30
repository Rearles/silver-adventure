import type { Person, Visibility } from './person';
import type { PlayerInfo } from './player';

/**
 * Which players may see something. `known` is everyone. `hidden` is nobody except the
 * players listed in `visibleTo`, so a player added later stays out until chosen.
 */
export interface Audience {
  visibility: Visibility;
  visibleTo?: string[];
}

/** What an audience can be set for. A person's parents have their own. */
export type SharedKind = 'person' | 'parents' | 'event' | 'lore';

export const EVERYONE: Audience = { visibility: 'known' };

export function isVisibleTo(item: Audience, playerId: string | null): boolean {
  if (item.visibility === 'known') return true;
  return playerId !== null && (item.visibleTo ?? []).includes(playerId);
}

/** Who may see a person's parents, given that they can see the person. */
export function parentageAudience(
  person: Pick<Person, 'hideParentage' | 'parentageVisibleTo'>,
): Audience {
  return person.hideParentage
    ? { visibility: 'hidden', visibleTo: person.parentageVisibleTo }
    : EVERYONE;
}

/** The stored fields for an audience. Explicit `undefined` clears an earlier choice. */
export function audienceFields(audience: Audience): { visibility: Visibility; visibleTo: string[] | undefined } {
  const chosen = audience.visibility === 'hidden' ? (audience.visibleTo ?? []) : [];
  return { visibility: audience.visibility, visibleTo: chosen.length > 0 ? [...chosen] : undefined };
}

export function parentageFields(audience: Audience): Pick<Person, 'hideParentage' | 'parentageVisibleTo'> {
  const { visibility, visibleTo } = audienceFields(audience);
  return { hideParentage: visibility === 'hidden', parentageVisibleTo: visibleTo };
}

export type AudienceMode = 'everyone' | 'nobody' | 'some';

/** Players who were removed since no longer count. Until the list has loaded, all ids do. */
export function audienceMode(audience: Audience, players: readonly PlayerInfo[]): AudienceMode {
  if (audience.visibility === 'known') return 'everyone';
  const chosen = audience.visibleTo ?? [];
  const counts = players.length === 0 ? chosen : chosen.filter((id) => players.some((p) => p.id === id));
  return counts.length > 0 ? 'some' : 'nobody';
}

/** "hidden from Seraf", "only Winnie", and so on, for the GM's screens. */
export function audienceLabel(audience: Audience, players: readonly PlayerInfo[]): string {
  const mode = audienceMode(audience, players);
  if (mode === 'everyone') return 'shown to everyone';
  if (mode === 'nobody') return 'hidden from everyone';
  if (players.length === 0) return 'hidden from some players';
  const seeing = players.filter((player) => isVisibleTo(audience, player.id));
  const missing = players.filter((player) => !isVisibleTo(audience, player.id));
  const names = (list: readonly PlayerInfo[]) => list.map((player) => player.name).join(', ');
  if (missing.length === 0) return `shown to ${names(seeing)}`;
  return seeing.length < missing.length ? `only ${names(seeing)}` : `hidden from ${names(missing)}`;
}
