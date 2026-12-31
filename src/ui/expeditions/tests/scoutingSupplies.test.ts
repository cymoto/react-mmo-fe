/**
 * The scouting party picker's supply sliders and words (scoutingSupplies.ts): where each slider
 * starts, what goes with the party, and how the chance and a hero's busy mark read.
 */
import { describe, expect, it } from 'vitest'
import { chancePercent, scoutingMarkWords, suppliesToSend, supplySliderStart } from '../scoutingSupplies'

describe('a supply slider', () => {
  it('starts at "enough" when the kingdom holds that much', () => {
    expect(supplySliderStart(20, 100)).toBe(20)
  })

  it('starts at all the kingdom holds when that is less than enough', () => {
    expect(supplySliderStart(20, 7)).toBe(7)
  })

  it('only counts whole amounts held', () => {
    expect(supplySliderStart(20, 7.8)).toBe(7)
  })
})

describe('the supplies sent', () => {
  const enough = { arrows: 10, food: 4 }
  const held = { arrows: 50, food: 2 }

  it('sends each usable kind at its slider start until the player moves it', () => {
    expect(suppliesToSend(['arrows', 'food'], enough, held, {})).toEqual({ arrows: 10, food: 2 })
  })

  it('sends what the player set on a slider instead', () => {
    expect(suppliesToSend(['arrows', 'food'], enough, held, { arrows: 30 })).toEqual({ arrows: 30, food: 2 })
  })

  it('never sends a kind nobody in the party can use, even one set on a slider before', () => {
    expect(suppliesToSend(['food'], enough, held, { arrows: 30 })).toEqual({ food: 2 })
  })

  it('never sends more than the kingdom holds', () => {
    expect(suppliesToSend(['food'], enough, held, { food: 9 })).toEqual({ food: 2 })
  })
})

describe('words', () => {
  it('writes a chance as a whole percent', () => {
    expect(chancePercent(0.624)).toBe('62%')
    expect(chancePercent(0.95)).toBe('95%')
  })

  it('names why a hero is busy: away scouting, worn out after a failed party, or nothing', () => {
    expect(scoutingMarkWords({ away: true, busy: true })).toBe('Scouting')
    expect(scoutingMarkWords({ away: false, busy: true })).toBe('Worn out')
    expect(scoutingMarkWords({ away: false, busy: false })).toBeNull()
  })
})
