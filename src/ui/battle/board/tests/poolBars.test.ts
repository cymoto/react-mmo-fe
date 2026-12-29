import { describe, expect, it } from 'vitest'
import { poolBars } from '../poolBars'
import { testUnit } from '../../tests/fixtures'

describe('poolBars', () => {
  // Firebolt is a spell (paid with MP); Heal is a miracle (paid with Divinity).
  it('shows no bars for someone who knows no spells or miracles', () => {
    expect(poolBars(testUnit({ mp: 2, maxMp: 10, divinity: 1, maxDivinity: 10 }))).toEqual([])
  })

  it('shows a blue MP bar for a spell caster below full MP, as a share of the max', () => {
    expect(poolBars(testUnit({ spells: ['firebolt'], mp: 5, maxMp: 10 }))).toEqual([{ pool: 'mp', percent: 50 }])
  })

  it('hides the MP bar while MP is full, or when the max is 0', () => {
    expect(poolBars(testUnit({ spells: ['firebolt'], mp: 10, maxMp: 10 }))).toEqual([])
    expect(poolBars(testUnit({ spells: ['firebolt'], mp: 0, maxMp: 0 }))).toEqual([])
  })

  it('shows a gold Divinity bar for a miracle worker below full Divinity', () => {
    expect(poolBars(testUnit({ spells: ['heal'], divinity: 3, maxDivinity: 12 }))).toEqual([{ pool: 'divinity', percent: 25 }])
  })

  it('hides the Divinity bar while Divinity is full', () => {
    expect(poolBars(testUnit({ spells: ['heal'], divinity: 12, maxDivinity: 12 }))).toEqual([])
  })

  it('does not show an MP bar for a miracle worker, or a Divinity bar for a spell caster', () => {
    expect(poolBars(testUnit({ spells: ['heal'], mp: 1, maxMp: 10, divinity: 12, maxDivinity: 12 }))).toEqual([])
    expect(poolBars(testUnit({ spells: ['firebolt'], mp: 10, maxMp: 10, divinity: 1, maxDivinity: 10 }))).toEqual([])
  })

  it('stacks both bars, MP first, for someone who knows both and is low on both', () => {
    const unit = testUnit({ spells: ['firebolt', 'heal'], mp: 0, maxMp: 10, divinity: 5, maxDivinity: 10 })
    expect(poolBars(unit)).toEqual([
      { pool: 'mp', percent: 0 },
      { pool: 'divinity', percent: 50 },
    ])
  })
})
