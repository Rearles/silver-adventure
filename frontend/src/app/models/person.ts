/**
 * Whether an entity exists at all in the player-facing view.
 * `hidden` entities are absent from the player projection entirely.
 */
export type Visibility = 'known' | 'hidden';

/**
 * GM-only character prep.
 *
 * Never included in any player-facing projection under any circumstances.
 * This is independent of `visibility` / `hideParentage`: even a fully `known`
 * person's `gmNotes` stay GM-only.
 */
export interface GmNotes {
  personalityTraits?: string[];
  physicalDescription?: string;
  /** Free text or other person ids. */
  allies?: string[];
  /** Free text or other person ids. */
  enemies?: string[];
  motivations?: string;
  goals?: string;
  ambitions?: string;
  /** The GM's own prep notes on plot secrets, distinct from `visibility`. */
  secrets?: string;
  /** Game numbers, from an NPC creator PDF or typed by the GM. */
  stats?: string;
  /** Anything else the GM wants to keep. */
  notes?: string;
}

export interface Person {
  id: string;
  name: string;
  house: string;
  nation: string;
  title?: string;
  /** Day-of-month and month are optional precision on top of `birthYear`. */
  birthDay?: number;
  birthMonth?: number;
  birthYear?: number;
  /** Day-of-month and month are optional precision on top of `deathYear`. */
  deathDay?: number;
  deathMonth?: number;
  deathYear?: number;
  isAlive: boolean;
  /** 0–2 entries. */
  parentIds: string[];
  /** Supports multiple marriages. */
  spouseIds: string[];
  successionOrder?: number;
  /** Id of the cut-paper portrait the GM chose, from `silhouettes.ts`. */
  silhouette?: string;
  /** Mirrors the portrait, so a couple can face each other. */
  silhouetteFlipped?: boolean;
  /** What everyone knows. A player without a version of their own sees this. */
  notes?: string;
  /**
   * Each player's own version of the biography, by player id. It replaces `notes`
   * for that player. Players must never receive this field: it shows whose versions
   * differ, and how.
   */
  bios?: Record<string, string>;
  /** GM-only labels. */
  tags?: string[];
  generation: number;
  visibility: Visibility;
  /**
   * If true, this person is visible to players but their `parentIds` are not
   * (secret/rumoured parentage plots).
   */
  hideParentage: boolean;
  /** When `visibility` is `hidden`, the players who see this person anyway. */
  visibleTo?: string[];
  /** When `hideParentage` is set, the players who see the parents anyway. */
  parentageVisibleTo?: string[];
  gmNotes?: GmNotes;
}

/**
 * A person as seen by players.
 *
 * `gmNotes` is structurally absent rather than merely blanked, so handing a
 * `PlayerPerson` to a player-facing surface cannot leak GM prep even by
 * accident — the property does not exist on the type.
 */
export type PlayerPerson = Omit<
  Person,
  'gmNotes' | 'bios' | 'tags' | 'visibleTo' | 'parentageVisibleTo'
>;

/**
 * The minimum shape the tree layout, overlap filter, and person card need.
 *
 * Both `Person` and `PlayerPerson` satisfy this, so every rendering path can be
 * generic over it and stays correct in either view mode.
 */
export interface PersonLike {
  id: string;
  name: string;
  house: string;
  nation: string;
  title?: string;
  birthYear?: number;
  deathYear?: number;
  isAlive: boolean;
  parentIds: string[];
  spouseIds: string[];
  successionOrder?: number;
  silhouette?: string;
  silhouetteFlipped?: boolean;
  generation: number;
  visibility: Visibility;
  visibleTo?: string[];
  hideParentage: boolean;
  parentageVisibleTo?: string[];
}
