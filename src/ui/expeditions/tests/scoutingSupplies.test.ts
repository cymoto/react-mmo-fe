/**
 * The scouting party picker's supply sliders and words (scoutingSupplies.ts): where each slider
 * starts, what goes with the party, and how the chance reads.
 */
import { describe, expect, it } from 'vitest'
import { chancePercent, suppliesToSend, supplySliderStart } from '../scoutingSupplies'

describe('a supply slider', () => {
  // it.each runs the same test once per row: [what it shows, "enough", what the kingdom holds, where it starts].
  it.each([
    ['starts at "enough" when the kingdom holds that much', 20, 100, 20],
    ['starts at all the kingdom holds when that is less than enough', 20, 7, 7],
    ['only counts whole amounts held', 20, 7.8, 7],
  ])('%s', (_what, enough, held, start) => {
    expect(supplySliderStart(enough, held)).toBe(start)
  })
})

describe('the supplies sent', () => {
  const enough = { arrows: 10, food: 4 }
  const held = { arrows: 50, food: 2 }

  // Rows: [what it shows, the kinds the party can use, the sliders the player moved, what goes].
  it.each([
    ['sends each usable kind at its slider start until the player moves it', ['arrows', 'food'], {}, { arrows: 10, food: 2 }],
    ['sends what the player set on a slider instead', ['arrows', 'food'], { arrows: 30 }, { arrows: 30, food: 2 }],
    ['never sends a kind nobody in the party can use, even one set on a slider before', ['food'], { arrows: 30 }, { food: 2 }],
    ['never sends more than the kingdom holds', ['food'], { food: 9 }, { food: 2 }],
  ] as const)('%s', (_what, usable, moved, sent) => {
    expect(suppliesToSend([...usable], enough, held, moved)).toEqual(sent)
  })
})

describe('words', () => {
  it('writes a chance as a whole percent', () => {
    expect(chancePercent(0.624)).toBe('62%')
    expect(chancePercent(0.95)).toBe('95%')
  })
})
