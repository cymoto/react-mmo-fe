/**
 * Income: how much copper the player earns each second.
 * It's the base income plus whatever every building earns.
 */
import { BUILDING_KINDS, buildingIncome } from './buildings'
import type { GameState } from './gameState'

/** Every player earns this much from the start, before any buildings. */
export const BASE_COPPER_PER_SECOND = 1

/** Copper earned each second for this game state. */
export function copperPerSecond(state: GameState): number {
  const fromBuildings = BUILDING_KINDS.reduce((total, kind) => total + buildingIncome(state, kind), 0)
  return BASE_COPPER_PER_SECOND + fromBuildings
}
