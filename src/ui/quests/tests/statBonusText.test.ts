import { describe, expect, it } from 'vitest'
import { STAT_INFO } from '../../../heroes/stats'
import { statBonusText } from '../statBonusText'

describe('statBonusText', () => {
  it('is empty with no changes', () => {
    expect(statBonusText({})).toBe('')
  })

  it('shows rises with a plus and drops with a minus', () => {
    expect(statBonusText({ strength: 2, faith: -1 })).toBe(`+2 ${STAT_INFO.strength.short}, -1 ${STAT_INFO.faith.short}`)
  })

  it('leaves out stats whose change is 0', () => {
    expect(statBonusText({ strength: 0, wisdom: 1 })).toBe(`+1 ${STAT_INFO.wisdom.short}`)
  })

  it('lists stats in the usual stat order, whatever order they were given in', () => {
    expect(statBonusText({ toughness: 1, strength: 1 })).toBe(`+1 ${STAT_INFO.strength.short}, +1 ${STAT_INFO.toughness.short}`)
  })
})
