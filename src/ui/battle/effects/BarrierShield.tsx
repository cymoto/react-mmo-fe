/**
 * The Barrier shield: the Barrier miracle's own shimmering bubble (the same
 * sprite sheet its cast effect plays in a fight card), drawn see-through
 * over a unit for as long as its Barrier is up. barrierShield.ts decides who
 * gets it; the look (see-through, the gentle pulse, flipping through the
 * frames) is the "Barrier shield" block in battle/board/board.css.
 *
 * It's only a picture: it ignores the mouse (pointer-events: none), so
 * clicks still reach the tile under it.
 */
import type { CSSProperties } from 'react'
import type { BattleUnit } from '../../../battle/units'
import { effectSheetUrl } from '../../art/sprites'
import { showsBarrierShield } from './barrierShield'
import './barrierShield.css'

/** The shield over a unit, or nothing when its Barrier isn't up. */
export const BarrierShield = ({ unit }: { unit: BattleUnit }) => {
  if (!showsBarrierShield(unit)) return null
  // The sheet's address comes from code (a hand-drawn sheet wins over the made one), so it's set here, not in the CSS.
  const style: CSSProperties = { backgroundImage: `url('${effectSheetUrl('barrier')}')` }
  return <div className="barrier-shield" style={style} aria-hidden="true" />
}
