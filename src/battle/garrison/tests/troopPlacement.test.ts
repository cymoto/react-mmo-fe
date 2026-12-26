import { describe, expect, it } from 'vitest'
import { noTroops, type TroopCounts, type TroopKind } from '../../../config/troops'
import type { Tile } from '../../grid'
import { inListOrder, placeTroops, wholeCount } from '../troopPlacement'

const troops = (counts: Partial<TroopCounts>): TroopCounts => ({ ...noTroops(), ...counts })
/** A row of tiles along the top: (0,0), (1,0), (2,0)... */
const row = (length: number): Tile[] => Array.from({ length }, (_, x) => ({ x, y: 0 }))
/** Every tile is as good as any other, so the first free one in the list wins. */
const noPreference = inListOrder

describe('placeTroops', () => {
  it('places the front line first: guards, then riflemen, priests and mortarmen', () => {
    const placed = placeTroops(troops({ mortarman: 1, priest: 1, rifleman: 1, guard: 1 }), 1, row(4), noPreference)
    expect(placed.units.map((unit) => [unit.id, unit.tile.x])).toEqual([
      ['troop-guard-1', 0],
      ['troop-rifleman-1', 1],
      ['troop-priest-1', 2],
      ['troop-mortarman-1', 3],
    ])
  })

  it('puts pirates in the front line with the guards, after them and before the riflemen', () => {
    const placed = placeTroops(troops({ rifleman: 1, pirate: 1, guard: 1 }), 1, row(3), noPreference)
    expect(placed.units.map((unit) => unit.id)).toEqual(['troop-guard-1', 'troop-pirate-1', 'troop-rifleman-1'])
  })

  it('numbers each kind from 1', () => {
    const placed = placeTroops(troops({ guard: 2, rifleman: 2 }), 1, row(4), noPreference)
    expect(placed.units.map((unit) => unit.id)).toEqual(['troop-guard-1', 'troop-guard-2', 'troop-rifleman-1', 'troop-rifleman-2'])
  })

  it('gives each troop the free tile its kind scores lowest', () => {
    // Mortarmen like the far end of the row, everyone else the near end.
    const score = (kind: TroopKind, tile: Tile) => (kind === 'mortarman' ? -tile.x : tile.x)
    const placed = placeTroops(troops({ guard: 1, mortarman: 1 }), 1, row(5), score)
    expect(placed.units.map((unit) => [unit.id, unit.tile.x])).toEqual([
      ['troop-guard-1', 0],
      ['troop-mortarman-1', 4],
    ])
  })

  it('counts the troops that find no free tile as reserves, and places nobody twice on a tile', () => {
    const placed = placeTroops(troops({ guard: 2, priest: 2 }), 1, row(3), noPreference)
    expect(placed.units).toHaveLength(3)
    expect(new Set(placed.units.map((unit) => unit.tile.x)).size).toBe(3)
    expect(placed.reserves).toEqual(troops({ priest: 1 }))
  })

  it('builds the troops at the garrison level', () => {
    const level1 = placeTroops(troops({ guard: 1 }), 1, row(1), noPreference).units[0]
    const level3 = placeTroops(troops({ guard: 1 }), 3, row(1), noPreference).units[0]
    expect(level3.maxHp).toBeGreaterThan(level1.maxHp)
  })

  it('leaves the tile list it was given as it was', () => {
    const tiles = row(3)
    placeTroops(troops({ guard: 2 }), 1, tiles, noPreference)
    expect(tiles).toEqual(row(3))
  })
})

describe('wholeCount', () => {
  it('rounds a count down and never goes below 0; anything that isn’t a number counts as 0', () => {
    expect(wholeCount(3)).toBe(3)
    expect(wholeCount(2.7)).toBe(2)
    expect(wholeCount(-1)).toBe(0)
    expect(wholeCount(NaN)).toBe(0)
    expect(wholeCount(Infinity)).toBe(0)
  })
})

describe('inListOrder', () => {
  it('scores every tile the same, so troops fill the list from the front', () => {
    expect(inListOrder()).toBe(0)
    const placed = placeTroops(troops({ guard: 2 }), 1, [{ x: 5, y: 5 }, { x: 0, y: 0 }], inListOrder)
    expect(placed.units.map((unit) => unit.tile)).toEqual([{ x: 5, y: 5 }, { x: 0, y: 0 }])
  })
})
