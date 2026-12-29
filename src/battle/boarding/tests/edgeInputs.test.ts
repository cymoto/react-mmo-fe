/**
 * Edge inputs for boarding battles: crew counts that make no sense (they come
 * from saved ships, so they can hold anything), and a deck for every ship kind.
 *
 * Why: `Array.from({ length: n })` throws for an endless n, and each person
 * takes the next tile of a list, so a deck side with no tiles must not break.
 */
import { describe, expect, it } from 'vitest'
import { DECK_SIZE } from '../../../config/boarding'
import type { ShipKind } from '../../../config/port'
import { createBoardingBattle } from '../boardingSetup'
import { deckMap, deckSideTiles } from '../deckMap'

const SHIP_KINDS = Object.keys(DECK_SIZE) as ShipKind[]

describe('createBoardingBattle with odd crew counts', () => {
  it('makes nobody for NaN, below 0, or endless counts, instead of breaking, and the Pirate Captain still comes', () => {
    for (const count of [Number.NaN, -2, Infinity]) {
      const battle = createBoardingBattle({ deck: SHIP_KINDS[0], playerBoards: true, player: { riflemen: count, crew: count, captain: null }, pirates: { riflemen: count, crew: count } })
      expect(battle.units.every((unit) => unit.tile !== undefined)).toBe(true)
      expect(battle.units.some((unit) => unit.id === 'pirate-captain')).toBe(true)
    }
  })

  it('leaves extra people off the deck when there are more than tiles, each one on its own tile', () => {
    const battle = createBoardingBattle({ deck: SHIP_KINDS[0], playerBoards: false, player: { riflemen: 200, crew: 0, captain: null }, pirates: { riflemen: 0, crew: 200 } })
    const keys = battle.units.map((unit) => `${unit.tile.x},${unit.tile.y}`)
    expect(new Set(keys).size).toBe(keys.length)
  })
})

describe('deckMap for every ship kind', () => {
  it('has open tiles on both sides of the masts', () => {
    for (const kind of SHIP_KINDS) {
      const map = deckMap(kind)
      expect(deckSideTiles(map, 'left').length).toBeGreaterThan(0)
      expect(deckSideTiles(map, 'right').length).toBeGreaterThan(0)
    }
  })
})
