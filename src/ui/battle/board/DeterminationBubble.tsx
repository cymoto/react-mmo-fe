/**
 * The little white speech bubble with "..." over a unit on the battle grid
 * while it has the Determination miracle (see battle/determination.ts): the
 * hero is gathering themselves. It stays up until the miracle wears off.
 * Its look is the "Determination bubble" block in board.css.
 */
import { hasDetermination } from '../../../battle/statusEffects/determination'
import type { BattleUnit } from '../../../battle/units'
import './determinationBubble.css'

export const DeterminationBubble = ({ unit }: { unit: BattleUnit }) => {
  if (!hasDetermination(unit)) return null
  // aria-hidden: the unit's info popup already says it has Determination, with the turns left.
  return (
    <span className="determination-bubble" aria-hidden="true">
      ...
    </span>
  )
}
