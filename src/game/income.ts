/**
 * Income: how much copper the player earns each second.
 * Phase 1 has only the base income. Buildings like the Mine add to it in phase 2.
 */
import type { GameState } from './gameState'

/** Every player earns this much from the start, before any buildings. */
export const BASE_COPPER_PER_SECOND = 1

/** Copper earned each second for this game state. */
export function copperPerSecond(_state: GameState): number {
  return BASE_COPPER_PER_SECOND
}
