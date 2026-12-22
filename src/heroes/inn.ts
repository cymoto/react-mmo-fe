/**
 * The inn: where you hire adventurers.
 *
 * The inn shows a short list of recruits, each with a name and random
 * starting stats. Every few minutes the list is replaced with new ones.
 * Better recruits (higher stats) cost more.
 */
import type { Adventurer } from './adventurers'
import type { GameState } from '../core/gameState'
import { RECRUIT_NAMES } from './names'
import { SeededDice } from '../core/random'
import { STAT_NAMES, statTotal, type Stats } from './stats'
import { ROSTER_SLOTS, RECRUITS_PER_REFRESH, INN_REFRESH_MS, STARTING_STAT_MIN, STARTING_STAT_MAX, COPPER_PER_STAT_POINT } from '../config/adventurers'

// These numbers live in the config files (src/config/), so they're easy to change.
export { ROSTER_SLOTS, RECRUITS_PER_REFRESH, INN_REFRESH_MS, STARTING_STAT_MIN, STARTING_STAT_MAX, COPPER_PER_STAT_POINT }

/** Makes one new level 1 adventurer with a random name and random starting stats. */
export function rollRecruit(dice: SeededDice, id: string): Adventurer {
  // Roll the name first, then the stats, so the dice give the same recruits as before.
  const name = dice.pickFrom(RECRUIT_NAMES)
  const stats = rollStartingStats(dice)
  return {
    id,
    name,
    level: 1,
    experience: 0,
    skillPoints: 0,
    attributePoints: 0,
    stats,
    startingStats: stats,
    gear: { weapon: null, armor: null, secondary: null },
    deity: null,
    blessingsBought: 0,
    spells: [],
  }
}

/** Rolls each stat on its own. */
function rollStartingStats(dice: SeededDice): Stats {
  const stats = {} as Stats
  for (const name of STAT_NAMES) {
    stats[name] = dice.rollBetween(STARTING_STAT_MIN, STARTING_STAT_MAX)
  }
  return stats
}

/** What hiring this recruit costs: 50 copper per stat point. */
export function recruitPrice(recruit: Adventurer): number {
  return statTotal(recruit.stats) * COPPER_PER_STAT_POINT
}

/** True when the roster has no free slot. */
export function isRosterFull(state: GameState): boolean {
  return state.adventurers.length >= ROSTER_SLOTS
}

/**
 * If the refresh time has come, replaces the recruit list with new ones
 * and sets the next refresh time. Otherwise gives back the same state.
 */
export function refreshInnIfDue(state: GameState, now: number): GameState {
  if (now < state.recruitsRefreshAt) {
    return state
  }
  const dice = new SeededDice(state.seed)
  const recruits = []
  for (let i = 0; i < RECRUITS_PER_REFRESH; i++) {
    recruits.push(rollRecruit(dice, `a${state.nextAdventurerNumber + i}`))
  }
  return {
    ...state,
    recruits,
    recruitsRefreshAt: now + INN_REFRESH_MS,
    nextAdventurerNumber: state.nextAdventurerNumber + RECRUITS_PER_REFRESH,
    seed: dice.seed,
  }
}
