/**
 * The inn: where you hire adventurers.
 *
 * The inn shows a short list of recruits, each with a name and random
 * starting stats. Every few minutes the list is replaced with new ones.
 * Better recruits (higher stats) cost more.
 *
 * The recruits themselves are rolled in recruits.ts.
 *
 * Every rule here takes the game state and gives back a new one (it never
 * changes the old one). Random rolls use seeded dice (see core/random.ts),
 * so the same state always rolls the same recruits.
 */
import type { DismissAdventurerAction, HireRecruitAction } from '../core/actions'
import { returnAllGear } from '../gear/armory'
import { returnAllItems } from '../items/inventory'
import { isOnQuest } from '../quests/questRun'
import { isAwayScouting } from '../quests/expeditions/scouting/scoutingBusy'
import { isAtSea, withoutCaptain } from '../port/captains'
import { findAdventurer, withoutAdventurer, type Adventurer } from './adventurers'
import type { GameState } from '../core/gameState'
import { isPlayerHero } from './playerCharacter'
import { SeededDice } from '../core/random'
import { LOOK_SEED_MIX, rollRecruitList } from './recruits'
import { statTotal } from './stats'
import { ROSTER_SLOTS, RECRUITS_PER_REFRESH, INN_REFRESH_MS, STARTING_STAT_MIN, STARTING_STAT_MAX, COPPER_PER_STAT_POINT } from '../config/adventurers'
import { canAfford, pay } from '../economy/wallet'
import { isUniqueHero } from '../uniqueHeroes/uniqueHeroes'

// These numbers live in the config files (src/config/), so they're easy to change.
export { ROSTER_SLOTS, RECRUITS_PER_REFRESH, INN_REFRESH_MS, STARTING_STAT_MIN, STARTING_STAT_MAX, COPPER_PER_STAT_POINT }

// ---------------------------------------------------------------------------
// Refreshing the list
// ---------------------------------------------------------------------------

/**
 * If the refresh time has come, replaces the recruit list with new ones
 * and sets the next refresh time. Otherwise gives back the same state.
 */
export const refreshInnIfDue = (state: GameState, now: number): GameState => {
  return isRefreshDue(state, now) ? withNewRecruits(state, now) : state
}

/** True once the time for the next refresh has come. */
const isRefreshDue = (state: GameState, now: number): boolean => {
  return now >= state.recruitsRefreshAt
}

/** The game with a freshly rolled recruit list, and the next refresh set INN_REFRESH_MS from now. */
const withNewRecruits = (state: GameState, now: number): GameState => {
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
export const recruitPrice = (recruit: Adventurer): number => {
  return statTotal(recruit.stats) * COPPER_PER_STAT_POINT
}

/** True when the roster has no free slot. */
export const isRosterFull = (state: GameState): boolean => {
  return rosterSlotsUsed(state) >= ROSTER_SLOTS
}

/**
 * How many roster slots are taken: everyone you've hired. Your own character and unique heroes
 * (like Noelani, see src/uniqueHeroes/) come on top and take no slot.
 */
export const rosterSlotsUsed = (state: GameState): number => {
  return state.adventurers.filter((adventurer) => !isPlayerHero(state, adventurer.id) && !isUniqueHero(adventurer)).length
}

/**
 * Hires a recruit from the inn: they leave the inn's list and join the roster.
 * Nothing changes if they aren't on the list, the roster is full, or the player can't pay.
 */
export const hireRecruit = (state: GameState, action: HireRecruitAction): GameState => {
  const recruit = findAdventurer(state.recruits, action.recruit)
  if (!recruit || !canHire(state, recruit)) return state
  return {
    ...pay(state, recruitPrice(recruit)),
    adventurers: [...state.adventurers, recruit],
    recruits: withoutAdventurer(state.recruits, recruit.id),
  }
}

/** True if the roster has room for the recruit and the player has the copper to pay them. */
const canHire = (state: GameState, recruit: Adventurer): boolean => {
  return !isRosterFull(state) && canAfford(state, recruitPrice(recruit))
}

/**
 * Lets an adventurer go: their gear goes back to the stash (and their items to the item stash), then they leave the roster
 * (and if they captain a ship in port, it's left with no captain).
 * Nobody can be let go while they're away on a quest, out with a scouting party, or at sea captaining a ship on a
 * trade trip (or out fighting a pirate raid), and your own character and unique heroes (like Noelani) never can.
 */
export const dismissAdventurer = (state: GameState, action: DismissAdventurerAction): GameState => {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer || isOnQuest(state, adventurer.id) || isAwayScouting(state, adventurer.id) || isAtSea(state, adventurer.id) || isPlayerHero(state, adventurer.id) || isUniqueHero(adventurer)) return state
  const withGearBack = returnAllItems(returnAllGear(state, adventurer), adventurer.id)
  return { ...withGearBack, adventurers: withoutAdventurer(withGearBack.adventurers, adventurer.id), port: withoutCaptain(withGearBack.port, adventurer.id) }
}
