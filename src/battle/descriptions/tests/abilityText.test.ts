import { describe, expect, it } from 'vitest'
import { describeAbility } from '../abilityText'

describe('describeAbility', () => {
  it('says what the ability does, in a line for the Info tab', () => {
    expect(describeAbility({ kind: 'lifeDrain', range: 3, amount: 2 })).toBe(
      'Life drain: instead of attacking, takes 2 HP from every hero within 3 squares and heals itself by the total',
    )
  })
})
