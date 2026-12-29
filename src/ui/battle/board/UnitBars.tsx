/** The little bars over the bottom of each unit on the board (see BattleBoard.tsx): HP, and MP / Divinity while not full. */
import type { BattleUnit } from '../../../battle/units'
import { poolBars } from './poolBars'

/**
 * The HP bar and any MP / Divinity bars, stacked in one little box. The CSS (.unit-bars in
 * board.css) pins that box over the bottom of the sprite with `position: absolute`, which takes
 * it out of the normal layout: the sprite no longer has to share the tile's height with it.
 */
export const UnitBars = ({ unit }: { unit: BattleUnit }) => {
  return (
    <div className="unit-bars">
      <HpBar unit={unit} />
      <PoolBars unit={unit} />
    </div>
  )
}

/** The small HP bar: its width is the share of HP left. */
const HpBar = ({ unit }: { unit: BattleUnit }) => {
  return (
    <div className="unit-hp">
      <div style={{ width: `${(unit.hp * 100) / unit.maxHp}%` }} />
    </div>
  )
}

/**
 * The MP (blue) and Divinity (gold) bars, stacked under the HP bar. boardLook.ts decides which show:
 * only for pools the unit uses (it knows a spell / a miracle), and only while not full.
 * React draws one bar per item in the list; `key` lets React tell the bars apart between redraws.
 */
const PoolBars = ({ unit }: { unit: BattleUnit }) => {
  return (
    <>
      {poolBars(unit).map((bar) => (
        <div key={bar.pool} className={`unit-pool unit-pool-${bar.pool}`}>
          <div style={{ width: `${bar.percent}%` }} />
        </div>
      ))}
    </>
  )
}
