import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { locationsFor, pickLocation } from '../pickLocation'
import { makeTestEvent, makeTestLocation } from './testStory'

const road = makeTestLocation({ id: 'road', tags: ['road', 'open'] })
const river = makeTestLocation({ id: 'river', tags: ['water', 'crossing'] })
const marsh = makeTestLocation({ id: 'marsh', tags: ['water', 'wild'] })

describe('locationsFor', () => {
  it('lists only the locations whose tags fit the event', () => {
    const event = makeTestEvent({ needs: ['water'], forbids: ['wild'] })
    expect(locationsFor(event, [road, river, marsh]).map((l) => l.id)).toEqual(['river'])
  })
})

describe('pickLocation', () => {
  it('only picks a location the event fits', () => {
    const event = makeTestEvent({ needs: ['water'] })
    for (let seed = 0; seed < 30; seed++) {
      expect(['river', 'marsh']).toContain(pickLocation(event, [road, river, marsh], null, new SeededDice(seed))?.id)
    }
  })

  it('picks the last stop\'s location less often', () => {
    const event = makeTestEvent()
    const dice = new SeededDice(9)
    let repeats = 0
    for (let i = 0; i < 1000; i++) {
      if (pickLocation(event, [road, river], 'road', dice)?.id === 'road') repeats++
    }
    // The repeat counts a quarter as much: about 200 in 1000 instead of 500.
    expect(repeats).toBeLessThan(300)
  })

  it('still uses the last location when it is the only one that fits', () => {
    const event = makeTestEvent({ needs: ['road'] })
    expect(pickLocation(event, [road, river], 'road', new SeededDice(1))?.id).toBe('road')
  })

  it('gives undefined when no location fits', () => {
    expect(pickLocation(makeTestEvent({ needs: ['sea'] }), [road], null, new SeededDice(1))).toBeUndefined()
  })
})
