/**
 * The temple's rules: buying and spending attribute points, picking a deity, and respecs.
 *
 * - Attribute points raise a stat by 1. Adventurers earn them on every 4th level,
 *   and the temple sells more. Each one bought costs 50% more than the last.
 * - A deity can be picked once for free. Switching to another deity drops Faith to 0
 *   for good (a respec can't bring it back).
 * - A respec puts the stats back to how they were when the adventurer was hired,
 *   and gives back every point that had been added, to spend again.
 *
 * The prices here are first guesses, easy to change.
 */
import type {
  BuyAttributePointAction,
  ChooseDeityAction,
  RespecAction,
  SpendAttributePointAction,
} from './actions'
import { findAdventurer, replaceAdventurer, type Adventurer } from './adventurers'
import { takeOffUnusableGear } from './armory'
import { isDeityId } from './deities'
import type { GameState } from './gameState'
import { STAT_NAMES, statTotal, type StatName } from './stats'

/** The first attribute point an adventurer buys costs 20 bronze (2,000 copper). */
export const FIRST_ATTRIBUTE_POINT_PRICE = 2_000
/** Each one after that costs 1.5 times the last. */
export const ATTRIBUTE_POINT_PRICE_GROWTH = 1.5
/** A respec costs 10 bronze (1,000 copper) per level. */
export const RESPEC_PRICE_PER_LEVEL = 1_000

/** What this adventurer's next attribute point costs, in copper. */
export function attributePointPrice(adventurer: Adventurer): number {
  return Math.round(FIRST_ATTRIBUTE_POINT_PRICE * ATTRIBUTE_POINT_PRICE_GROWTH ** adventurer.blessingsBought)
}

/** What a respec costs for this adventurer, in copper. */
export function respecPrice(adventurer: Adventurer): number {
  return adventurer.level * RESPEC_PRICE_PER_LEVEL
}

/** How many points have been added on top of the starting stats (what a respec gives back). */
export function pointsAdded(adventurer: Adventurer): number {
  return Math.max(0, statTotal(adventurer.stats) - statTotal(adventurer.startingStats))
}

/** Pays for one more attribute point. Nothing changes if the player can't pay. */
export function buyAttributePoint(state: GameState, action: BuyAttributePointAction): GameState {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer) return state
  const price = attributePointPrice(adventurer)
  if (state.copper < price) return state
  const blessed = {
    ...adventurer,
    attributePoints: adventurer.attributePoints + 1,
    blessingsBought: adventurer.blessingsBought + 1,
  }
  return { ...state, copper: state.copper - price, adventurers: replaceAdventurer(state.adventurers, blessed) }
}

/** Spends one attribute point to raise a stat by 1. Nothing changes without a point to spend. */
export function spendAttributePoint(state: GameState, action: SpendAttributePointAction): GameState {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer || adventurer.attributePoints < 1 || !isStatName(action.stat)) return state
  const stat = action.stat
  const raised = {
    ...adventurer,
    attributePoints: adventurer.attributePoints - 1,
    stats: { ...adventurer.stats, [stat]: adventurer.stats[stat] + 1 },
  }
  return { ...state, adventurers: replaceAdventurer(state.adventurers, raised) }
}

/**
 * Picks a deity. The first pick keeps Faith. Switching from one deity to another
 * sets Faith to 0, in the starting stats too, so a respec can't undo it.
 */
export function chooseDeity(state: GameState, action: ChooseDeityAction): GameState {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer || !isDeityId(action.deity) || adventurer.deity === action.deity) return state
  const switching = adventurer.deity !== null
  const changed: Adventurer = switching
    ? {
        ...adventurer,
        deity: action.deity,
        stats: { ...adventurer.stats, faith: 0 },
        startingStats: { ...adventurer.startingStats, faith: 0 },
      }
    : { ...adventurer, deity: action.deity }
  return withChangedStats(state, changed)
}

/**
 * Puts stats back to the starting stats and returns the added points to spend again.
 * Nothing changes if no points were added or the player can't pay.
 */
export function respec(state: GameState, action: RespecAction): GameState {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer || pointsAdded(adventurer) === 0) return state
  const price = respecPrice(adventurer)
  if (state.copper < price) return state
  const reset = {
    ...adventurer,
    stats: { ...adventurer.startingStats },
    attributePoints: adventurer.attributePoints + pointsAdded(adventurer),
  }
  return withChangedStats({ ...state, copper: state.copper - price }, reset)
}

/** Saves the changed adventurer, then takes off any gear their new stats can't use. */
function withChangedStats(state: GameState, changed: Adventurer): GameState {
  const saved = { ...state, adventurers: replaceAdventurer(state.adventurers, changed) }
  return takeOffUnusableGear(saved, changed)
}

/** True if the text is one of the seven stats. Actions come in as plain data, so the rules check. */
function isStatName(name: string): name is StatName {
  return (STAT_NAMES as readonly string[]).includes(name)
}
