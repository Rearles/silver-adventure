/** A player as the GM's screens see them. Never includes anything about the password itself. */
export interface PlayerInfo {
  id: string;
  name: string;
  hasPassword: boolean;
}
