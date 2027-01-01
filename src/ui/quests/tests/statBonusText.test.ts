import { describe, expect, it } from 'vitest'
import { STAT_INFO } from '../../../heroes/stats'
import { statBonusText } from '../statBonusText'

const { strength, faith, wisdom, toughness } = STAT_INFO

describe('statBonusText', () => {
  // it.each runs the same test once per row: [what it shows, the changes, the words expected].
  it.each([
    ['is empty with no changes', {}, ''],
    ['shows rises with a plus and drops with a minus', { strength: 2, faith: -1 }, `+2 ${strength.short}, -1 ${faith.short}`],
    ['leaves out stats whose change is 0', { strength: 0, wisdom: 1 }, `+1 ${wisdom.short}`],
    ['lists stats in the usual stat order, whatever order they were given in', { toughness: 1, strength: 1 }, `+1 ${strength.short}, +1 ${toughness.short}`],
  ])('%s', (_what, changes, words) => {
    expect(statBonusText(changes)).toBe(words)
  })
})
