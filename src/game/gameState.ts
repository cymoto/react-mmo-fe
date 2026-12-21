/**
 * The game state: everything the game needs to remember, as plain data.
 *
 * It is plain JSON on purpose. That makes it easy to save, and later a
 * server can hold the same object when multiplayer is added.
 */
import type { Adventurer } from './adventurers'
import { noBuildings, type OwnedBuildings } from './buildings'
import type { GearId } from './gear'

/**
 * Bump this when the shape of GameState changes, so old saves can be upgraded
 * (see saveFormat.ts). Version 2 added buildings and away earnings.
 * Version 3 added the seed, the roster and the inn's recruits.
 * Version 4 added the stash, and gear, deities and starting stats on adventurers.
 */
export const SAVE_VERSION = 4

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
  /** The seeded dice's current seed. Every random roll uses it and moves it on (see random.ts). */
  seed: number
  /** The number used for the next adventurer id ("a1", "a2"...), so every id is different. */
  nextAdventurerNumber: number
  /** The adventurers you've hired (the roster). */
  adventurers: Adventurer[]
  /** The adventurers the inn is offering right now. */
  recruits: Adventurer[]
  /** When the inn rolls a new list of recruits (milliseconds since 1970). */
  recruitsRefreshAt: number
  /** Items bought at the armory that nobody is wearing right now (item ids; the same id can be in it twice). */
  stash: GearId[]
}

/**
 * A brand-new game that starts at the given moment.
 * The seed decides every random roll. It defaults to the start time,
 * so each new game gets its own recruits.
 */
export function createNewGame(now: number, seed: number = now): GameState {
  return {
    version: SAVE_VERSION,
    copper: 0,
    lastTickAt: now,
    buildings: noBuildings(),
    awayEarnings: null,
    seed: seed >>> 0,
    nextAdventurerNumber: 1,
    adventurers: [],
    // The inn is due right away, so the first tick rolls the first recruits.
    recruits: [],
    recruitsRefreshAt: now,
    stash: [],
  }
}
