/**
 * The inn: where you hire adventurers.
 *
 * The inn shows a short list of recruits, each with a name and random
 * starting stats. Every few minutes the list is replaced with new ones.
 * Better recruits (higher stats) cost more.
 *
 * Every rule here takes the game state and gives back a new one (it never
 * changes the old one). Random rolls use seeded dice (see core/random.ts),
 * so the same state always rolls the same recruits.
 */
import type { DismissAdventurerAction, HireRecruitAction } from '../core/actions'
import { returnAllGear } from '../gear/armory'
import { isOnQuest } from '../quests/questRun'
import { findAdventurer, newAdventurer, withoutAdventurer, type Adventurer } from './adventurers'
import type { GameState } from '../core/gameState'
import { RECRUIT_NAMES } from './names'
import { SeededDice } from '../core/random'
import { STAT_NAMES, statTotal, type Stats } from './stats'
import { ROSTER_SLOTS, RECRUITS_PER_REFRESH, INN_REFRESH_MS, STARTING_STAT_MIN, STARTING_STAT_MAX, COPPER_PER_STAT_POINT } from '../config/adventurers'

// These numbers live in the config files (src/config/), so they're easy to change.
export { ROSTER_SLOTS, RECRUITS_PER_REFRESH, INN_REFRESH_MS, STARTING_STAT_MIN, STARTING_STAT_MAX, COPPER_PER_STAT_POINT }

// ---------------------------------------------------------------------------
// Rolling recruits
// ---------------------------------------------------------------------------

/** Makes one new level 1 adventurer with a random name and random starting stats. */
export function rollRecruit(dice: SeededDice, id: string): Adventurer {
  // Roll the name first, then the stats. The order matters: seeded dice give the
  // same numbers in the same order, so swapping these would change every recruit.
  const name = dice.pickFrom(RECRUIT_NAMES)
  const stats = rollStartingStats(dice)
  return newAdventurer(id, name, stats)
}

/** Rolls each stat on its own, in STAT_NAMES order (strength first). */
function rollStartingStats(dice: SeededDice): Stats {
  const stats = {} as Stats
  for (const name of STAT_NAMES) {
    stats[name] = dice.rollBetween(STARTING_STAT_MIN, STARTING_STAT_MAX)
  }
  return stats
}

/** Rolls a full list of recruits, numbering their ids on from firstNumber ("a7", "a8", ...). */
function rollRecruitList(dice: SeededDice, firstNumber: number): Adventurer[] {
  const recruits: Adventurer[] = []
  for (let i = 0; i < RECRUITS_PER_REFRESH; i++) {
    recruits.push(rollRecruit(dice, adventurerId(firstNumber + i)))
  }
  return recruits
}

/** The id for the nth adventurer ever rolled, like "a7". */
function adventurerId(number: number): string {
  return `a${number}`
}

// ---------------------------------------------------------------------------
// Refreshing the list
// ---------------------------------------------------------------------------

/**
 * If the refresh time has come, replaces the recruit list with new ones
 * and sets the next refresh time. Otherwise gives back the same state.
 */
export function refreshInnIfDue(state: GameState, now: number): GameState {
  return isRefreshDue(state, now) ? withNewRecruits(state, now) : state
}

/** True once the time for the next refresh has come. */
function isRefreshDue(state: GameState, now: number): boolean {
  return now >= state.recruitsRefreshAt
}

/** The game with a freshly rolled recruit list, and the next refresh set INN_REFRESH_MS from now. */
function withNewRecruits(state: GameState, now: number): GameState {
  // The dice start from the saved seed, and the seed they end on is saved back,
  // so the next refresh carries on where this one stopped.
  const dice = new SeededDice(state.seed)
  const recruits = rollRecruitList(dice, state.nextAdventurerNumber)
  return {
    ...state,
    recruits,
    recruitsRefreshAt: now + INN_REFRESH_MS,
    nextAdventurerNumber: state.nextAdventurerNumber + RECRUITS_PER_REFRESH,
    seed: dice.seed,
  }
}

// ---------------------------------------------------------------------------
// Hiring and letting go
// ---------------------------------------------------------------------------

/** What hiring this recruit costs: a set price (COPPER_PER_STAT_POINT, 50 for now) per stat point. */
export function recruitPrice(recruit: Adventurer): number {
  return statTotal(recruit.stats) * COPPER_PER_STAT_POINT
}

/** True when the roster has no free slot. */
export function isRosterFull(state: GameState): boolean {
  return state.adventurers.length >= ROSTER_SLOTS
}

/**
 * Hires a recruit from the inn: they leave the inn's list and join the roster.
 * Nothing changes if they aren't on the list, the roster is full, or the player can't pay.
 */
export function hireRecruit(state: GameState, action: HireRecruitAction): GameState {
  const recruit = findAdventurer(state.recruits, action.recruit)
  if (!recruit || !canHire(state, recruit)) return state
  return {
    ...state,
    copper: state.copper - recruitPrice(recruit),
    adventurers: [...state.adventurers, recruit],
    recruits: withoutAdventurer(state.recruits, recruit.id),
  }
}

/** True if the roster has room for the recruit and the player has the copper to pay them. */
function canHire(state: GameState, recruit: Adventurer): boolean {
  return !isRosterFull(state) && state.copper >= recruitPrice(recruit)
}

/**
 * Lets an adventurer go: their gear goes back to the stash, then they leave the roster.
 * Nobody can be let go while they're away on a quest.
 */
export function dismissAdventurer(state: GameState, action: DismissAdventurerAction): GameState {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer || isOnQuest(state, adventurer.id)) return state
  const withGearBack = returnAllGear(state, adventurer)
  return { ...withGearBack, adventurers: withoutAdventurer(withGearBack.adventurers, adventurer.id) }
}
