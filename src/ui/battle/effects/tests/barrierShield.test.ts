import { describe, expect, it } from 'vitest'
import { showsBarrierShield } from '../barrierShield'
import { testUnit } from '../../tests/fixtures'

describe('showsBarrierShield', () => {
  it('shows on a unit whose Barrier is up', () => {
    expect(showsBarrierShield(testUnit({ barrierTurns: 3 }))).toBe(true)
  })

  it('still shows on the last turn, until it wears off', () => {
    expect(showsBarrierShield(testUnit({ barrierTurns: 1 }))).toBe(true)
  })

  it("doesn't show once it has worn off", () => {
    expect(showsBarrierShield(testUnit({ barrierTurns: 0 }))).toBe(false)
  })

  it("doesn't show on a fallen ally, even if turns were left", () => {
    expect(showsBarrierShield(testUnit({ barrierTurns: 2, hp: 0 }))).toBe(false)
  })
})
