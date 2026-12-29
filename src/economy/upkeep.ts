/**
 * Troop upkeep: every garrison troop costs a little copper a day to keep
 * (TROOP_UPKEEP_PER_DAY, in src/config/garrison.ts), at home, out with a
 * convoy, or holding a village's walls.
 *
 * It's charged smoothly as time passes, but only in whole copper: the part
 * of a copper owed so far is kept in state.upkeepOwed and paid once it adds
 * up to a whole one (like income keeps the leftover part of a second).
 *
 * Copper never goes below 0. Upkeep that can't be paid is simply let go;
 * nothing else happens for now (troops don't leave).
 */
import { SECONDS_PER_DAY, TROOP_UPKEEP_PER_DAY } from '../config/garrison'
import type { GameState } from '../core/gameState'
import { allTroops } from '../map/garrison/garrison'
import { advanceWorld } from '../map/worldClock/worldClock'
import { secondsBetween } from './seconds'
import { subtractMoney } from './money'

/** What all the kingdom's troops cost a day, in copper. Screens can show it next to the income. */
export const upkeepPerDay = (state: GameState): number => {
  return allTroops(state) * TROOP_UPKEEP_PER_DAY
}

/** The game after `seconds` of upkeep: whole copper paid, the part of a copper still owed kept for next time. */
export const payUpkeep = (state: GameState, seconds: number): GameState => {
  const perDay = upkeepPerDay(state)
  if (perDay === 0 || seconds <= 0) return state
  // What these seconds cost, added to the part of a copper already owed.
  const owed = state.upkeepOwed + (perDay * seconds) / SECONDS_PER_DAY
  const wholeCopper = Math.floor(owed)
  // Copper stays at 0 or more: what the player can't pay is let go.
  const left = subtractMoney(state.copper, wholeCopper)
  return { ...state, copper: left > 0n ? left : 0n, upkeepOwed: owed - wholeCopper }
}

/**
 * Moves the world map on to `now` (see map/worldClock/worldClock.ts), then charges the
 * troops' upkeep for the time the map moved on. Time that doesn't count on
 * the map (more than 8 hours away) costs no upkeep either.
 */
export const advanceWorldPayingUpkeep = (state: GameState, now: number): GameState => {
  const moved = advanceWorld(state, now)
  return payUpkeep(moved, secondsBetween(state.map.clock, moved.map.clock))
}
