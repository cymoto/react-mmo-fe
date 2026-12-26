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
import { isAtSea, withoutCaptain } from '../port/captains'
import { findAdventurer, newAdventurer, withoutAdventurer, type Adventurer } from './adventurers'
import type { GameState } from '../core/gameState'
import { RECRUIT_NAMES } from './names'
import { rollHeroLook } from './heroLook'
import { isPlayerHero } from './playerCharacter'
import { SeededDice } from '../core/random'
import { STAT_NAMES, statTotal, type Stats } from './stats'
import { ROSTER_SLOTS, RECRUITS_PER_REFRESH, INN_REFRESH_MS, STARTING_STAT_MIN, STARTING_STAT_MAX, COPPER_PER_STAT_POINT } from '../config/adventurers'
import { canAfford, pay } from '../economy/wallet'

// These numbers live in the config files (src/config/), so they're easy to change.
export { ROSTER_SLOTS, RECRUITS_PER_REFRESH, INN_REFRESH_MS, STARTING_STAT_MIN, STARTING_STAT_MAX, COPPER_PER_STAT_POINT }

// ---------------------------------------------------------------------------
// Rolling recruits
// ---------------------------------------------------------------------------

/**
 * Mixed into the game's seed to give heroes' looks their own dice. Looks came after names
 * and stats, so they roll on separate dice: that way every seed still gives the same names
 * and stats as before, and the game's seed moves on exactly as it used to. Any fixed number
 * works, but it must never change, or the inn would roll different looks from the same save.
 * ("^" is XOR: it flips some bits of the seed, giving a different but still fixed seed.)
 */
export const LOOK_SEED_MIX = 0x10c5

/**
 * Makes one new level 1 adventurer with a random name and random starting stats from `dice`,
 * then a random look from `lookDice` (see heroLook.ts).
 */
export function rollRecruit(dice: SeededDice, id: string, lookDice: SeededDice): Adventurer {
  // Roll the name first, then the stats. The order matters: seeded dice give the
  // same numbers in the same order, so swapping these would change every recruit.
  const name = dice.pickFrom(RECRUIT_NAMES)
  const stats = rollStartingStats(dice)
  const look = rollHeroLook(lookDice)
  return newAdventurer(id, name, stats, look)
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
function rollRecruitList(dice: SeededDice, lookDice: SeededDice, firstNumber: number): Adventurer[] {
  const recruits: Adventurer[] = []
  for (let i = 0; i < RECRUITS_PER_REFRESH; i++) {
    recruits.push(rollRecruit(dice, adventurerId(firstNumber + i), lookDice))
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
  // Looks roll on their own dice, made from the same saved seed (so the same save still rolls
  // the same looks). Their seed isn't saved back: the next refresh starts from a new saved seed anyway.
  const lookDice = new SeededDice(state.seed ^ LOOK_SEED_MIX)
  const recruits = rollRecruitList(dice, lookDice, state.nextAdventurerNumber)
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

/** What hiring this recruit costs: a set price (COPPER_PER_STAT_POINT, 250 for now) per stat point. */
export function recruitPrice(recruit: Adventurer): number {
  return statTotal(recruit.stats) * COPPER_PER_STAT_POINT
}

/** True when the roster has no free slot. */
export function isRosterFull(state: GameState): boolean {
  return rosterSlotsUsed(state) >= ROSTER_SLOTS
}

/** How many roster slots are taken: everyone you've hired. Your own character comes on top and takes no slot. */
export function rosterSlotsUsed(state: GameState): number {
  return state.adventurers.filter((adventurer) => !isPlayerHero(state, adventurer.id)).length
}

/**
 * Hires a recruit from the inn: they leave the inn's list and join the roster.
 * Nothing changes if they aren't on the list, the roster is full, or the player can't pay.
 */
export function hireRecruit(state: GameState, action: HireRecruitAction): GameState {
  const recruit = findAdventurer(state.recruits, action.recruit)
  if (!recruit || !canHire(state, recruit)) return state
  return {
    ...pay(state, recruitPrice(recruit)),
    adventurers: [...state.adventurers, recruit],
    recruits: withoutAdventurer(state.recruits, recruit.id),
  }
}

/** True if the roster has room for the recruit and the player has the copper to pay them. */
function canHire(state: GameState, recruit: Adventurer): boolean {
  return !isRosterFull(state) && canAfford(state, recruitPrice(recruit))
}

/**
 * Lets an adventurer go: their gear goes back to the stash, then they leave the roster
 * (and if they captain a ship in port, it's left with no captain).
 * Nobody can be let go while they're away on a quest or at sea captaining a ship on a
 * trade trip, and your own character never can.
 */
export function dismissAdventurer(state: GameState, action: DismissAdventurerAction): GameState {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer || isOnQuest(state, adventurer.id) || isAtSea(state, adventurer.id) || isPlayerHero(state, adventurer.id)) return state
  const withGearBack = returnAllGear(state, adventurer)
  return { ...withGearBack, adventurers: withoutAdventurer(withGearBack.adventurers, adventurer.id), port: withoutCaptain(withGearBack.port, adventurer.id) }
}
