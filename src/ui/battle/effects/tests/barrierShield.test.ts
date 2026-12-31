import { describe, expect, it } from 'vitest'
import { showsBarrierShield } from '../barrierShield'
import { testUnit } from '../../tests/fixtures'

describe('showsBarrierShield', () => {
  // Each row: the case, the Barrier turns left, the unit's HP, and whether the shield shows.
  it.each([
    ['while the Barrier is up', 3, 10, true],
    ['on its last turn too', 1, 10, true],
    ['not once it has worn off', 0, 10, false],
    ['not on a fallen ally, even if turns were left', 2, 0, false],
  ])('shows %s', (_case, barrierTurns, hp, shown) => {
    expect(showsBarrierShield(testUnit({ barrierTurns, hp }))).toBe(shown)
  })
})
