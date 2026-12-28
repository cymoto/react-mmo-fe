import { describe, expect, it } from 'vitest'
import { keyPushMultiplier } from '../keyPushMultiplier'
import { testUnit } from '../../../tests/fixtures'

describe('keyPushMultiplier: how hard the keys push for this fighter', () => {
  it('is 1 for everyone for now (the Wisdom and Agility numbers are 0)', () => {
    expect(keyPushMultiplier(testUnit())).toBe(1)
    expect(keyPushMultiplier(testUnit({ resistance: 9, agility: 9 }))).toBe(1)
  })
})
