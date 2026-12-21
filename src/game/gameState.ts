/**
 * The game state: everything the game needs to remember, as plain data.
 *
 * It is plain JSON on purpose. That makes it easy to save, and later a
 * server can hold the same object when multiplayer is added.
 */
import { noBuildings, type OwnedBuildings } from './buildings'

/**
 * Bump this when the shape of GameState changes, so old saves can be upgraded
 * (see saveFormat.ts). Version 2 added buildings and away earnings.
 */
export const SAVE_VERSION = 2

/** What the player earned while the game was closed, shown once on Home. */
export interface AwayEarnings {
  /** Copper earned while away. */
  copper: number
  /** How many seconds of being away were paid for (at most 8 hours). */
  seconds: number
}

export interface GameState {
  /** Which save format this state uses. */
  version: number
  /** All the player's money, counted in copper (see coins.ts). */
  copper: number
  /** The moment (in milliseconds since 1970) that income was last paid up to. */
  lastTickAt: number
  /** How many of each building the player owns. */
  buildings: OwnedBuildings
  /** What was earned during the last time away, or null when there's nothing to show. */
  awayEarnings: AwayEarnings | null
}

/** A brand-new game that starts at the given moment. */
export function createNewGame(now: number): GameState {
  return {
    version: SAVE_VERSION,
    copper: 0,
    lastTickAt: now,
    buildings: noBuildings(),
    awayEarnings: null,
  }
}
