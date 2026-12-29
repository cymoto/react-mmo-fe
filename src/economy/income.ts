/**
 * Income: the kingdom's own copper each second, and what its villages make.
 *
 * The kingdom earns its base income straight away. What villages make
 * reaches the kingdom only when their convoys arrive (see map/worldClock/worldClock.ts),
 * so it's shown separately.
 */
import { BASE_COPPER_PER_SECOND } from '../config/map'
import type { GameState } from '../core/gameState'
import { addResources, emptyResources, type Resources } from '../map/resources'
import { villageRates } from '../map/villages'

// This number lives in the config file src/config/map.ts, so it's easy to change.
export { BASE_COPPER_PER_SECOND }

/** Copper the kingdom earns each second on its own. */
export const copperPerSecond = (_state: GameState): number => {
  return BASE_COPPER_PER_SECOND
}

/** What all the villages together make each second (sent to the kingdom by convoy). */
export const villagesPerSecond = (state: GameState): Resources => {
  return state.map.villages.reduce((total, village) => addResources(total, villageRates(village)), emptyResources())
}
