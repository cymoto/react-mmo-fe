/**
 * The mark on a poisoned unit on the grid (see src/battle/poison.ts): a faint
 * green tint over it and a little green drop that drips by its head, so you
 * can see at a glance who a giant spider has bitten. Draws nothing for
 * everyone else.
 *
 * It's a plain overlay: it sits on top of the unit's picture ("position:
 * absolute" inside the unit's box) and lets clicks through.
 */
import { isPoisoned, poisonTurnsLeft } from '../../../battle/statusEffects/poison'
import type { BattleUnit } from '../../../battle/units'
import './poisonMark.css'

export const PoisonMark = ({ unit }: { unit: BattleUnit }) => {
  if (!isPoisoned(unit) || unit.hp <= 0) return null
  return (
    <span className="poison-mark" aria-label={`Poisoned, ${poisonTurnsLeft(unit)} turns left`}>
      <span className="poison-drop" />
    </span>
  )
}
