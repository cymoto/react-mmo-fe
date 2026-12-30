/**
 * Keeping each hero's own bag (Adventurer.items) in step with their unit in a battle.
 *
 * A hero's battle unit starts with a copy of the items the hero carries (see
 * battle/party/adventurerUnit.ts). Whenever a battle command has run, every hero who
 * has a unit in it gets that unit's bag back. So a potion drunk in battle is gone from
 * the hero at once, and whatever they didn't use is still theirs when the fight is over.
 * (While they fight, the Barracks can't hand them anything; see inventory.ts.)
 *
 * The quest's battle (quests/battleStop.ts) and the fight on deck in a sea battle
 * (port/raids/navalFightBattles.ts) both call this. The playgrounds keep their battles on
 * the screen, so they never change anyone's bag.
 */
import type { BattleUnit } from '../battle/units'
import type { GameState } from '../core/gameState'
import { findAdventurer, saveAdventurer } from '../heroes/adventurers'
import { bagLines, type ItemBag } from './items'

/** The game with every hero's bag set to what their unit (on the party's side) has left. Units without a bag change nothing. */
export const withItemsFromUnits = (state: GameState, units: readonly BattleUnit[]): GameState => {
  return units.reduce((game, unit) => withHeroBag(game, unit), state)
}

/** One unit's bag given back to its hero, if it is a hero on the roster and the bag changed. */
const withHeroBag = (state: GameState, unit: BattleUnit): GameState => {
  const hero = findAdventurer(state.adventurers, unit.id)
  if (!hero || unit.side !== 'party' || !unit.items || sameBag(hero.items, unit.items)) return state
  return saveAdventurer(state, { ...hero, items: { ...unit.items } })
}

/** True when the two bags hold the same items. */
const sameBag = (a: ItemBag, b: ItemBag): boolean => {
  return JSON.stringify(bagLines(a)) === JSON.stringify(bagLines(b))
}
