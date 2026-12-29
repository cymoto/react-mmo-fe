/**
 * Flying: the drakes fly. A flyer flies straight over mountains and lakes,
 * and can land on them too (a drake perched on a peak or hovering over the
 * water). A village's wall (rampart) still stops it, like everyone else.
 * The other side's units still block its way, as they do for walkers.
 *
 * The walking rules that use this are in paths.ts (findReachable,
 * terrainBlocker) and ai/senses/pathfinding.ts. Battles saved before flying don't
 * have the `flies` field, which counts as "doesn't fly".
 */
import type { BattleUnit } from '../units'

/** True for a unit that flies over mountains and lakes. */
export const canFly = (unit: BattleUnit): boolean => {
  return unit.flies ?? false
}
