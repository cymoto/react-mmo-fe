import { describe, expect, it } from 'vitest'
import { noTroops } from '../../../config/troops'
import { addTroops, hasAnyTroops, takeUpTo, totalTroops, troopsMinus } from '../troopCounts'

const some = { rifleman: 2, guard: 3, mortarman: 0, priest: 1, pirate: 0 }

describe('troop counts', () => {
  it('adds up every kind', () => {
    expect(totalTroops(some)).toBe(6)
    expect(totalTroops(noTroops())).toBe(0)
  })

  it('knows when there are any troops at all', () => {
    expect(hasAnyTroops(some)).toBe(true)
    expect(hasAnyTroops(noTroops())).toBe(false)
  })

  it('adds two counts kind by kind', () => {
    expect(addTroops(some, { rifleman: 1, guard: 0, mortarman: 2, priest: 0, pirate: 0 })).toEqual({ rifleman: 3, guard: 3, mortarman: 2, priest: 1, pirate: 0 })
  })

  it('takes away kind by kind, never below 0', () => {
    expect(troopsMinus(some, { rifleman: 5, guard: 1, mortarman: 0, priest: 0, pirate: 0 })).toEqual({ rifleman: 0, guard: 2, mortarman: 0, priest: 1, pirate: 0 })
  })

  it('takes as many of each kind as are there, up to what was asked for', () => {
    const { taken, left } = takeUpTo(some, { rifleman: 1, guard: 5, mortarman: 2, priest: 0, pirate: 0 })
    expect(taken).toEqual({ rifleman: 1, guard: 3, mortarman: 0, priest: 0, pirate: 0 })
    expect(left).toEqual({ rifleman: 1, guard: 0, mortarman: 0, priest: 1, pirate: 0 })
  })
})
