/**
 * The small chain mark on Penelope and on the ally she guards (see uniqueHeroes/combat/guardLinks.ts):
 * a teal chain sign in the unit's top right corner, so you can tell who's linked even when the chain
 * between them is hard to see. Draws nothing for everyone else.
 *
 * Like SlowMark, it's a plain overlay inside the unit's box that lets clicks through.
 */
import type { BattleUnit } from '../../../battle/units'
import { CHAIN_MARK } from '../../../uniqueHeroes/combat/guardText'
import './chainMark.css'

export const ChainMark = ({ unit }: { unit: BattleUnit }) => {
  const linked = unit.guarding !== undefined || unit.guardedBy !== undefined
  if (!linked || unit.hp <= 0) return null
  return (
    <span className="chain-mark" aria-label={unit.guarding !== undefined ? 'Guarding an ally' : 'Guarded by Bodyguard'}>
      {CHAIN_MARK}
    </span>
  )
}
