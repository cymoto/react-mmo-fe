/**
 * The little white speech bubble with "..." over a unit on the battle grid
 * while it has the Determination miracle (see battle/determination.ts): the
 * hero is gathering themselves. It stays up until the miracle wears off.
 * Its look is the "Determination bubble" block in src/index.css.
 */
import { hasDetermination } from '../../../battle/statusEffects/determination'
import type { BattleUnit } from '../../../battle/units'

export function DeterminationBubble({ unit }: { unit: BattleUnit }) {
  if (!hasDetermination(unit)) return null
  // aria-hidden: the unit's info popup already says it has Determination, with the turns left.
  return (
    <span className="determination-bubble" aria-hidden="true">
      ...
    </span>
  )
}
