/**
 * Upgrading a unique hero's gear with money (n): from level 1 up to the top level, each
 * level's price from the unique heroes config (src/config/uniqueHeroes.ts). What each level
 * gives is worked out in uniqueGear.ts.
 *
 * Like every rule, it takes the game state and gives back a new one, never changing the old one.
 */
import type { UpgradeUniqueGearAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { findAdventurer, saveAdventurer } from '../heroes/adventurers'
import { canAfford, pay } from '../economy/wallet'
import { nextUniqueGearUpgrade } from './uniqueGear'

/**
 * Pays for the next level of the adventurer's unique gear and raises it a level. Nothing
 * changes if they aren't on the roster, aren't a unique hero, are at the top level already,
 * or the player can't pay.
 */
export const upgradeUniqueGear = (state: GameState, action: UpgradeUniqueGearAction): GameState => {
  const adventurer = findAdventurer(state.adventurers, action.adventurer)
  const upgrade = adventurer ? nextUniqueGearUpgrade(adventurer) : null
  if (!adventurer || !upgrade || !canAfford(state, upgrade.price)) return state
  return saveAdventurer(pay(state, upgrade.price), { ...adventurer, uniqueGearLevel: upgrade.level })
}
