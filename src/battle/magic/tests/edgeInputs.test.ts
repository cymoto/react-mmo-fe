/**
 * Edge inputs for aimed spells: aiming at your own tile, a line of length 0,
 * and areas at the map's corner.
 *
 * Why: these turn a picked tile into a direction (Math.sign of a difference)
 * and step along it. Aimed at yourself the direction would be 0,0 and the bolt
 * would "fly" on the spot, so they must come back empty instead.
 */
import { describe, expect, it } from 'vitest'
import { areaTiles, canCastAt, hitTiles, lineTiles } from '../aimedSpells'
import { iceTilesFor } from '../iceWall'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const mage = makeTestUnit({ id: 'a1', tile: { x: 0, y: 0 }, mp: 20, maxMp: 20, spellPower: 4, spells: ['fireball', 'lightning-bolt', 'ice-wall'] })
const battle = makeTestBattle([mage])

describe('aimed spells at the edges', () => {
  it('a bolt aimed at your own tile hits nothing', () => {
    expect(hitTiles(battle, mage, 'lightning-bolt', mage.tile)).toEqual([])
    expect(canCastAt(battle, mage, 'lightning-bolt', mage.tile)).toBe(false)
  })

  it('a line of length 0 or less covers no tiles, and a line off the map stops at the edge', () => {
    expect(lineTiles(battle.map, { x: 0, y: 0 }, { x: 1, y: 0 }, 0)).toEqual([])
    expect(lineTiles(battle.map, { x: 0, y: 0 }, { x: 1, y: 0 }, -3)).toEqual([])
    expect(lineTiles(battle.map, { x: 0, y: 0 }, { x: -1, y: 0 }, 8)).toEqual([])
  })

  it('an area in the corner keeps only the tiles on the map', () => {
    expect(areaTiles(battle.map, { x: 0, y: 0 })).toHaveLength(4)
  })

  it('ice aimed at the caster’s own tile raises nothing', () => {
    expect(iceTilesFor(battle, mage, mage.tile)).toEqual([])
  })
})
