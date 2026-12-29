/**
 * Who gets the see-through Barrier shield drawn over them (on the board and
 * in a fight card): anyone still standing whose Barrier miracle is up. It
 * stays on them until the Barrier wears off (see src/battle/barrier.ts).
 * The drawing itself is in BarrierShield.tsx.
 */
import { hasBarrier } from '../../../battle/statusEffects/barrier'
import type { BattleUnit } from '../../../battle/units'

/** True when the unit should show the Barrier shield: its Barrier is up and it's still standing. */
export const showsBarrierShield = (unit: BattleUnit): boolean => {
  return hasBarrier(unit) && unit.hp > 0
}
