import { describe, expect, it } from 'vitest'
import type { AwayEarnings } from '../../core/gameState'
import { awayEventLines } from '../awayReport'

/** Nothing happened while away, unless a test says otherwise. */
function earnings(overrides: Partial<AwayEarnings> = {}): AwayEarnings {
  return {
    copper: 0,
    seconds: 60,
    supplies: { gunpowder: 0, arrows: 0, reverence: 0, crystals: 0 },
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
