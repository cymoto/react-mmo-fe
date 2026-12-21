/**
 * The inn: where you hire adventurers.
 *
 * The inn shows a short list of recruits, each with a name and random
 * starting stats. Every few minutes the list is replaced with new ones.
 * Better recruits (higher stats) cost more, and your best Charisma
 * takes a little off the price.
 */
import type { Adventurer } from './adventurers'
import { priceAfterCharisma } from './charisma'
import type { GameState } from './gameState'
import { RECRUIT_NAMES } from './names'
import { SeededDice } from './random'
import { STAT_NAMES, statTotal, type Stats } from './stats'

/** How many adventurers the roster holds. Inn upgrades may add more later. */
export const ROSTER_SLOTS = 6
/** How many recruits the inn offers at once. */
export const RECRUITS_PER_REFRESH = 3
/** How long until the inn rolls a new list: 10 minutes. */
export const INN_REFRESH_MS = 10 * 60 * 1000
/** Each starting stat is rolled from this lowest to this highest value. */
export const STARTING_STAT_MIN = 1
export const STARTING_STAT_MAX = 6
/** A recruit costs this much copper for each stat point they arrive with. */
export const COPPER_PER_STAT_POINT = 50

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
    gear: { weapon: null, armor: null },
    deity: null,
    blessingsBought: 0,
    spells: [],
  }
}

/** Rolls each of the seven stats on its own. */
function rollStartingStats(dice: SeededDice): Stats {
  const stats = {} as Stats
  for (const name of STAT_NAMES) {
    stats[name] = dice.rollBetween(STARTING_STAT_MIN, STARTING_STAT_MAX)
  }
  return stats
}

/** What hiring this recruit costs: 50 copper per stat point, minus the Charisma discount. */
export function recruitPrice(state: GameState, recruit: Adventurer): number {
  return priceAfterCharisma(state, statTotal(recruit.stats) * COPPER_PER_STAT_POINT)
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
