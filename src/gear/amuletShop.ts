/**
 * The amulet rules: buying one, putting it on a hero with the stat points spread how
 * the player likes, spreading the points again later, and taking it off.
 *
 * Bought amulets go into the amulet stash (state.amuletStash), a bag of spare amulets
 * listed by tier, like the armory's stash for weapons and armor. Putting one on takes
 * one of that tier out of the bag, and the amulet the hero wore before goes back in
 * (its spread of points is forgotten; the next hero to wear it picks their own).
 *
 * Taking points away (taking the amulet off, or moving its points) can leave a hero
 * too weak for their weapon or armor, since amulet points count toward what gear
 * needs. That gear goes back to the armory's stash, just like after a respec.
 *
 * Every rule takes the game state and gives back a new one, never changing the old one.
 */
import type { BuyAmuletAction, EquipAmuletAction, SetAmuletPointsAction, UnequipAmuletAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { canAfford, pay } from '../economy/wallet'
import { findAdventurer, saveAdventurer, type Adventurer } from '../heroes/adventurers'
import { amuletPrice, isAmuletTier, isValidSpread, withoutEmptyStats, wornAmulet, type AmuletTier, type WornAmulet } from './amulets'
import { returnAmulet, takeOffUnusableGear } from './armory'

/** Buys one amulet into the amulet stash, paying in its own tier. Nothing changes for a made-up tier or when the player can't pay. */
export function buyAmulet(state: GameState, action: BuyAmuletAction): GameState {
  if (!isAmuletTier(action.tier)) return state
  const price = amuletPrice(action.tier)
  if (!canAfford(state, price)) return state
  return { ...pay(state, price), amuletStash: [...state.amuletStash, action.tier] }
}

/**
 * Puts an amulet from the stash on a hero, with its points spread as the action says.
 * Nothing changes if the hero isn't on the roster, no amulet of that tier is spare,
 * or the points don't add up to exactly the tier's points.
 */
export function equipAmulet(state: GameState, action: EquipAmuletAction): GameState {
  const hero = findAdventurer(state.adventurers, action.adventurer)
  const tier = action.tier
  if (!hero || !isAmuletTier(tier) || !state.amuletStash.includes(tier)) return state
  if (!isValidSpread(tier, action.points)) return state
  const amulet: WornAmulet = { tier, points: withoutEmptyStats(action.points) }
  const swapped = withAmuletOn(state, hero, amulet)
  return afterLosingPoints(swapped, hero.id)
}

/** The hero wearing `amulet` (taken out of the stash); the amulet they wore before goes back in. */
function withAmuletOn(state: GameState, hero: Adventurer, amulet: WornAmulet): GameState {
  const old = wornAmulet(hero)
  const stash = removeOne(state.amuletStash, amulet.tier)
  const dressed = { ...hero, gear: { ...hero.gear, amulet } }
  return { ...saveAdventurer(state, dressed), amuletStash: old ? [...stash, old.tier] : stash }
}

/** Spreads the worn amulet's points again, for free. Nothing changes with no amulet on, or points that don't add up. */
export function setAmuletPoints(state: GameState, action: SetAmuletPointsAction): GameState {
  const hero = findAdventurer(state.adventurers, action.adventurer)
  const amulet = hero ? wornAmulet(hero) : null
  if (!hero || !amulet || !isValidSpread(amulet.tier, action.points)) return state
  const respread = { ...hero, gear: { ...hero.gear, amulet: { ...amulet, points: withoutEmptyStats(action.points) } } }
  return afterLosingPoints(saveAdventurer(state, respread), hero.id)
}

/** Takes the hero's amulet off and puts it back in the stash. Nothing changes with no amulet on. */
export function unequipAmulet(state: GameState, action: UnequipAmuletAction): GameState {
  const hero = findAdventurer(state.adventurers, action.adventurer)
  if (!hero || !wornAmulet(hero)) return state
  return afterLosingPoints(returnAmulet(state, hero), hero.id)
}

/** How many amulets of one tier you own in all (spare and worn), and how many of those are worn (the Armory shows this). */
export function amuletCounts(state: GameState, tier: AmuletTier): { owned: number; equipped: number } {
  const spare = state.amuletStash.filter((each) => each === tier).length
  const equipped = state.adventurers.filter((hero) => wornAmulet(hero)?.tier === tier).length
  return { owned: spare + equipped, equipped }
}

/** After a hero's amulet points changed: any weapon or armor they no longer meet the needs of goes back to the stash. */
function afterLosingPoints(state: GameState, heroId: string): GameState {
  const hero = findAdventurer(state.adventurers, heroId)
  return hero ? takeOffUnusableGear(state, hero) : state
}

/** The list with the first amulet of this tier taken out (there can be more than one). */
function removeOne(stash: readonly AmuletTier[], tier: AmuletTier): AmuletTier[] {
  const index = stash.indexOf(tier)
  return [...stash.slice(0, index), ...stash.slice(index + 1)]
}
