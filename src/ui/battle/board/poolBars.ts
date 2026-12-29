/**
 * The thin MP and Divinity bars under a caster on the battle board (drawn by
 * UnitBars.tsx), worked out as plain values: which bars show, and how full.
 */
import { SPELLS } from '../../../battle/magic/spells'
import type { BattleUnit } from '../../../battle/units'

/** The two pools a caster spends: MP for spells, Divinity for miracles. */
export type Pool = 'mp' | 'divinity'

/** One thin bar under a unit: which pool it shows (blue MP or gold Divinity) and how full it is, 0 to 100. */
export interface PoolBar {
  pool: Pool
  percent: number
}

/**
 * The MP and Divinity bars drawn under a unit, MP first. A unit only gets the MP bar if it knows
 * a spell, and the Divinity bar if it knows a miracle, and each bar shows only while that pool
 * is below its max (so a full caster's sprite isn't cluttered).
 */
export const poolBars = (unit: BattleUnit): PoolBar[] => {
  const bars: PoolBar[] = []
  if (knowsSchool(unit, 'spell') && isBelowMax(unit.mp, unit.maxMp)) bars.push({ pool: 'mp', percent: percentOf(unit.mp, unit.maxMp) })
  if (knowsSchool(unit, 'miracle') && isBelowMax(unit.divinity, unit.maxDivinity)) {
    bars.push({ pool: 'divinity', percent: percentOf(unit.divinity, unit.maxDivinity) })
  }
  return bars
}

/** True if the unit knows at least one spell ('spell') or one miracle ('miracle'). */
const knowsSchool = (unit: BattleUnit, school: 'spell' | 'miracle'): boolean => {
  return unit.spells.some((id) => SPELLS[id].school === school)
}

/** True when a pool has room to fill: it has a max at all, and isn't at it. */
const isBelowMax = (value: number, max: number): boolean => {
  return max > 0 && value < max
}

/** How full a pool is, as a percent (0 to 100). */
const percentOf = (value: number, max: number): number => {
  return (Math.max(0, value) * 100) / max
}
