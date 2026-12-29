/**
 * The mark on a slowed unit on the grid (see src/battle/slow.ts): a faint
 * icy-blue tint over it and a little snowflake that glints by its head, so
 * you can see at a glance who an ice drake has bitten. Draws nothing for
 * everyone else.
 *
 * Like PoisonMark, it's a plain overlay: it sits on top of the unit's picture
 * ("position: absolute" inside the unit's box) and lets clicks through.
 */
import { isSlowed } from '../../../battle/statusEffects/slow'
import { SLOW_MOVE_CUT } from '../../../config/combat'
import type { BattleUnit } from '../../../battle/units'
import './slowMark.css'

export const SlowMark = ({ unit }: { unit: BattleUnit }) => {
  if (!isSlowed(unit) || unit.hp <= 0) return null
  return (
    <span className="slow-mark" aria-label={`Slowed: walks ${SLOW_MOVE_CUT} fewer tiles`}>
      <span className="slow-flake">✱</span>
    </span>
  )
}
