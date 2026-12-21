/**
 * The game state: everything the game needs to remember, as plain data.
 *
 * It is plain JSON on purpose. That makes it easy to save, and later a
 * server can hold the same object when multiplayer is added.
 */

/** Bump this when the shape of GameState changes, so old saves can be upgraded. */
export const SAVE_VERSION = 1

export interface GameState {
  /** Which save format this state uses. */
  version: number
  /** All the player's money, counted in copper (see coins.ts). */
  copper: number
  /** The moment (in milliseconds since 1970) that income was last paid up to. */
  lastTickAt: number
}

/** A brand-new game that starts at the given moment. */
export function createNewGame(now: number): GameState {
  return { version: SAVE_VERSION, copper: 0, lastTickAt: now }
}
