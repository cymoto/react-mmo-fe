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
} from '../core/actions'
import { findAdventurer, saveAdventurer, type Adventurer } from './adventurers'
import { takeOffUnusableGear } from '../gear/armory'
import { isDeityId } from './deities'
import type { GameState } from '../core/gameState'
import { isStatName, statTotal, type StatName } from './stats'
import { FIRST_ATTRIBUTE_POINT_PRICE, ATTRIBUTE_POINT_PRICE_GROWTH, RESPEC_PRICE_PER_LEVEL } from '../config/adventurers'
import { canAfford, pay } from '../economy/wallet'

// These numbers live in the config files (src/config/), so they're easy to change.
export { FIRST_ATTRIBUTE_POINT_PRICE, ATTRIBUTE_POINT_PRICE_GROWTH, RESPEC_PRICE_PER_LEVEL }

// ---------------------------------------------------------------------------
// Prices
// ---------------------------------------------------------------------------

/** What this adventurer's next attribute point costs, in copper. */
export const attributePointPrice = (adventurer: Adventurer): number => {
  return Math.round(FIRST_ATTRIBUTE_POINT_PRICE * ATTRIBUTE_POINT_PRICE_GROWTH ** adventurer.blessingsBought)
}

/** What a respec costs for this adventurer, in copper. */
export const respecPrice = (adventurer: Adventurer): number => {
  return adventurer.level * RESPEC_PRICE_PER_LEVEL
}

/** How many points have been added on top of the starting stats (what a respec gives back). */
export const pointsAdded = (adventurer: Adventurer): number => {
  return Math.max(0, statTotal(adventurer.stats) - statTotal(adventurer.startingStats))
}

// ---------------------------------------------------------------------------
// Attribute points
// ---------------------------------------------------------------------------

/** Pays for one more attribute point. Nothing changes if the player can't pay. */
export const buyAttributePoint = (state: GameState, action: BuyAttributePointAction): GameState => {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer) return state
  const price = attributePointPrice(adventurer)
  if (!canAfford(state, price)) return state
  return saveAdventurer(pay(state, price), withBoughtAttributePoint(adventurer))
}

/** One more point to spend, and one more counted as bought (so the next one costs more). */
const withBoughtAttributePoint = (adventurer: Adventurer): Adventurer => {
  return {
    ...adventurer,
    attributePoints: adventurer.attributePoints + 1,
    blessingsBought: adventurer.blessingsBought + 1,
  }
}

/** Spends one attribute point to raise a stat by 1. Nothing changes without a point to spend. */
export const spendAttributePoint = (state: GameState, action: SpendAttributePointAction): GameState => {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer || adventurer.attributePoints < 1 || !isStatName(action.stat)) return state
  return saveAdventurer(state, withStatRaised(adventurer, action.stat))
}

/** One stat up by 1, paid for with one attribute point. */
const withStatRaised = (adventurer: Adventurer, stat: StatName): Adventurer => {
  return {
    ...adventurer,
    attributePoints: adventurer.attributePoints - 1,
    stats: { ...adventurer.stats, [stat]: adventurer.stats[stat] + 1 },
  }
}

// ---------------------------------------------------------------------------
// Deities
// ---------------------------------------------------------------------------

/**
 * Picks a deity. The first pick keeps Faith. Switching from one deity to another
 * sets Faith to 0, in the starting stats too, so a respec can't undo it.
 */
export const chooseDeity = (state: GameState, action: ChooseDeityAction): GameState => {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer || !isDeityId(action.deity) || adventurer.deity === action.deity) return state
  const withDeity = { ...adventurer, deity: action.deity }
  const changed = alreadyFollowsADeity(adventurer) ? withFaithLostForGood(withDeity) : withDeity
  return withChangedStats(state, changed)
}

/** True if the adventurer already follows a deity, so picking another one is a switch, not a first pick. */
const alreadyFollowsADeity = (adventurer: Adventurer): boolean => {
  return adventurer.deity !== null
}

/** Faith set to 0 now and in the starting stats, so a respec can't bring it back. */
const withFaithLostForGood = (adventurer: Adventurer): Adventurer => {
  return {
    ...adventurer,
    stats: { ...adventurer.stats, faith: 0 },
    startingStats: { ...adventurer.startingStats, faith: 0 },
  }
}

// ---------------------------------------------------------------------------
// Respec
// ---------------------------------------------------------------------------

/**
 * Puts stats back to the starting stats and returns the added points to spend again.
 * Nothing changes if no points were added or the player can't pay.
 */
export const respec = (state: GameState, action: RespecAction): GameState => {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  if (!adventurer || pointsAdded(adventurer) === 0) return state
  const price = respecPrice(adventurer)
  if (!canAfford(state, price)) return state
  return withChangedStats(pay(state, price), withStatsReset(adventurer))
}

/** Stats back to how they were at hiring, with every added point handed back to spend again. */
const withStatsReset = (adventurer: Adventurer): Adventurer => {
  return {
    ...adventurer,
    stats: { ...adventurer.startingStats },
    attributePoints: adventurer.attributePoints + pointsAdded(adventurer),
  }
}

/**
 * Saves the changed adventurer, then takes off any gear their new stats can't use.
 * (Lower stats can mean a sword they could hold before is now too heavy.)
 */
const withChangedStats = (state: GameState, changed: Adventurer): GameState => {
  return takeOffUnusableGear(saveAdventurer(state, changed), changed)
}
