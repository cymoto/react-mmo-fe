/**
 * A temporary button for testing: gives the kingdom plenty of everything at once,
 * so you can try buildings, gear and quests without waiting. Remove it (and its
 * button on Home) before the game is done.
 */
import type { GameState } from './gameState'
import { COINS_PER_NEXT_COIN } from '../economy/coins'
import { addSupplies, SUPPLY_KINDS, type Supplies } from '../map/resources'

/** How much the button adds of each thing. */
export const TEST_AMOUNT = 100
/** 100 copper is 1 bronze, 100 bronze is 1 silver, 100 silver is 1 gold: 1,000,000 copper in all. */
export const COPPER_PER_GOLD = COINS_PER_NEXT_COIN ** 3

/** The game with 100 gold and 100 of every supply (gunpowder, arrows, reverence, crystals) added. */
export function addTestResources(state: GameState): GameState {
  return {
    ...state,
    copper: state.copper + TEST_AMOUNT * COPPER_PER_GOLD,
    map: { ...state.map, supplies: addSupplies(state.map.supplies, testSupplies()) },
  }
}

/** TEST_AMOUNT of every kind of supply, like { gunpowder: 100, arrows: 100, ... }. */
function testSupplies(): Supplies {
  return Object.fromEntries(SUPPLY_KINDS.map((kind) => [kind, TEST_AMOUNT])) as Supplies
}
