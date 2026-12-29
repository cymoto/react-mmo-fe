/**
 * A temporary button for testing: gives the kingdom plenty of everything at once,
 * so you can try buildings, gear and quests without waiting. Remove it (and its
 * button on Home) before the game is done.
 */
import type { GameState } from './gameState'
import { moneyOf } from '../economy/money'
import { earn } from '../economy/wallet'
import { addSupplies, SUPPLY_KINDS, type Supplies } from '../map/resources'

/** How much the button adds of each thing. */
export const TEST_AMOUNT = 100

/** The game with 100 gold and 100 of every supply (gunpowder, arrows, reverence, crystals) added. */
export const addTestResources = (state: GameState): GameState => {
  return {
    ...earn(state, moneyOf(TEST_AMOUNT, 'gold')),
    map: { ...state.map, supplies: addSupplies(state.map.supplies, testSupplies()) },
  }
}

/** TEST_AMOUNT of every kind of supply, like { gunpowder: 100, arrows: 100, ... }. */
const testSupplies = (): Supplies => {
  return Object.fromEntries(SUPPLY_KINDS.map((kind) => [kind, TEST_AMOUNT])) as Supplies
}
