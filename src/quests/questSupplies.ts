/**
 * Quest supplies: a quest sets off with all the kingdom's supplies
 * (gunpowder, arrows, reverence and magic crystals), and whatever the party
 * didn't use comes back to the kingdom when the quest ends, won or lost.
 */
import type { GameState } from '../core/gameState'
import { addSupplies, emptySupplies, type Supplies } from '../map/resources'

/** Empties the kingdom's supplies and hands them to the quest. */
export const takeSuppliesForQuest = (state: GameState): { state: GameState; supplies: Supplies } => {
  return { state: { ...state, map: { ...state.map, supplies: emptySupplies() } }, supplies: { ...state.map.supplies } }
}

/** Puts what's left of a quest's supplies back in the kingdom. */
export const returnSupplies = (state: GameState, supplies: Supplies): GameState => {
  return { ...state, map: { ...state.map, supplies: addSupplies(state.map.supplies, supplies) } }
}
