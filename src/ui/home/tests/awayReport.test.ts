import { describe, expect, it } from 'vitest'
import type { AwayEarnings } from '../../../core/gameState'
import { awayEventLines, hasAwayNews } from '../awayReport'

/** Nothing happened while away, unless a test says otherwise. */
const earnings = (overrides: Partial<AwayEarnings> = {}): AwayEarnings => {
  return {
    copper: 0n,
    seconds: 60,
    supplies: { gunpowder: 0, arrows: 0, reverence: 0, crystals: 0, food: 0, medicine: 0 },
    convoys: 0,
    robbed: 0,
    raidsBeaten: 0,
    raidsLost: 0,
    ...overrides,
  }
}

describe('awayEventLines', () => {
  it('has no lines when nothing happened', () => {
    expect(awayEventLines(earnings())).toEqual([])
  })

  it('gives one line per kind of thing that happened, in a fixed order', () => {
    expect(awayEventLines(earnings({ convoys: 3, robbed: 1, raidsBeaten: 2, raidsLost: 1 }))).toEqual([
      '3 convoys arrived.',
      '1 convoy was robbed on the road.',
      'Your villages beat off 2 raids.',
      "Raiders emptied a village's store 1 time.",
    ])
  })

  it('uses the plural forms for more than one', () => {
    expect(awayEventLines(earnings({ robbed: 2, raidsLost: 3 }))).toEqual([
      '2 convoys were robbed on the road.',
      "Raiders emptied a village's store 3 times.",
    ])
  })
})

describe('hasAwayNews', () => {
  it('has nothing to show when only copper came in (the copper itself is never reported)', () => {
    expect(hasAwayNews(earnings({ copper: 90n, seconds: 90 }))).toBe(false)
  })

  it('has news when convoys brought supplies', () => {
    expect(hasAwayNews(earnings({ supplies: { ...earnings().supplies, arrows: 3 } }))).toBe(true)
  })

  it('has news when something happened on the map', () => {
    expect(hasAwayNews(earnings({ convoys: 1 }))).toBe(true)
    expect(hasAwayNews(earnings({ raidsLost: 1 }))).toBe(true)
  })
})
