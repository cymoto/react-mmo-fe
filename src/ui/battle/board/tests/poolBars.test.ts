import { describe, expect, it } from 'vitest'
import { poolBars } from '../poolBars'
import { testUnit } from '../../tests/fixtures'
import type { BattleUnit } from '../../../../battle/units'

// Firebolt is a spell (paid with MP); Heal is a miracle (paid with Divinity).
// Each row: what the case is, the unit's spells and pools, and the bars it should show.
const CASES: [string, Partial<BattleUnit>, ReturnType<typeof poolBars>][] = [
  ['no bars for someone who knows no spells or miracles', { mp: 2, maxMp: 10, divinity: 1, maxDivinity: 10 }, []],
  ['a blue MP bar for a spell caster below full MP, as a share of the max', { spells: ['firebolt'], mp: 5, maxMp: 10 }, [{ pool: 'mp', percent: 50 }]],
  ['no MP bar while MP is full', { spells: ['firebolt'], mp: 10, maxMp: 10 }, []],
  ['no MP bar when the max is 0', { spells: ['firebolt'], mp: 0, maxMp: 0 }, []],
  ['a gold Divinity bar for a miracle worker below full Divinity', { spells: ['heal'], divinity: 3, maxDivinity: 12 }, [{ pool: 'divinity', percent: 25 }]],
  ['no Divinity bar while Divinity is full', { spells: ['heal'], divinity: 12, maxDivinity: 12 }, []],
  ['no MP bar for a miracle worker', { spells: ['heal'], mp: 1, maxMp: 10, divinity: 12, maxDivinity: 12 }, []],
  ['no Divinity bar for a spell caster', { spells: ['firebolt'], mp: 10, maxMp: 10, divinity: 1, maxDivinity: 10 }, []],
  [
    'both bars, MP first, for someone who knows both and is low on both',
    { spells: ['firebolt', 'heal'], mp: 0, maxMp: 10, divinity: 5, maxDivinity: 10 },
    [
      { pool: 'mp', percent: 0 },
      { pool: 'divinity', percent: 50 },
    ],
  ],
]

describe('poolBars', () => {
  it.each(CASES)('shows %s', (_case, unit, bars) => {
    expect(poolBars(testUnit(unit))).toEqual(bars)
  })
})
