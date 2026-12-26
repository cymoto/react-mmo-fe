import { describe, expect, it } from 'vitest'
import { SeededDice } from '../../../core/random'
import { findUnit } from '../../battleState'
import { aimTiles, areaTiles, canCastAt, castAt, hitTiles, lineTiles, victims } from '../aimedSpells'
import { structureUnit } from '../../board/structures'
import { tileKey } from '../../grid'
import { canCast } from '../spells'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const mage = makeTestUnit({
  id: 'a1',
  name: 'Mira',
  tile: { x: 1, y: 2 },
  mp: 20,
  maxMp: 20,
  spellPower: 4,
  spells: ['fireball', 'lightning-bolt'],
})
const friend = makeTestUnit({ id: 'a2', name: 'Bram', tile: { x: 5, y: 1 } })
const enemy = (id: string, x: number, y: number) =>
  makeTestUnit({ id, side: 'enemy', name: `Skeleton ${id}`, kind: 'skeleton', tile: { x, y }, hp: 12, maxHp: 12, resistance: 1 })
const keys = (tiles: { x: number; y: number }[]) => tiles.map(tileKey).sort()

describe('areaTiles', () => {
  it('is the 3 x 3 square around the centre', () => {
    const battle = makeTestBattle([])
    expect(areaTiles(battle.map, { x: 3, y: 3 })).toHaveLength(9)
  })

  it('stops at the edge of the map', () => {
    const battle = makeTestBattle([])
    expect(keys(areaTiles(battle.map, { x: 0, y: 0 }))).toEqual(['0,0', '0,1', '1,0', '1,1'])
  })
})

describe('lineTiles', () => {
  it('goes up to 8 squares straight out, stopping at the edge', () => {
    const battle = makeTestBattle([])
    expect(lineTiles(battle.map, { x: 1, y: 2 }, { x: 1, y: 0 }).map(tileKey)).toEqual(['2,2', '3,2', '4,2', '5,2', '6,2', '7,2'])
  })

  it('stops before a wall', () => {
    const battle = makeTestBattle([], { map: { cols: 8, rows: 6, walls: [{ x: 4, y: 2 }], lakes: [], forests: [] } })
    expect(lineTiles(battle.map, { x: 1, y: 2 }, { x: 1, y: 0 }).map(tileKey)).toEqual(['2,2', '3,2'])
  })
})

describe('Lightning Bolt and convoy carts', () => {
  it('flies over a cart and hits the first unit behind it', () => {
    const cart = structureUnit('cart', 'cart-1', { x: 3, y: 2 }, 1)
    const battle = makeTestBattle([mage, cart, enemy('e1', 5, 2)])
    expect(victims(battle, mage, 'lightning-bolt', { x: 5, y: 2 }).map((unit) => unit.id)).toEqual(['e1'])
    expect(hitTiles(battle, mage, 'lightning-bolt', { x: 5, y: 2 }).map(tileKey)).toEqual(['2,2', '3,2', '4,2', '5,2'])
  })
})

describe('aimTiles', () => {
  it('Fireball can be aimed at any tile within 3 steps of the caster', () => {
    const tiles = new Set(aimTiles(makeTestBattle([mage]), mage, 'fireball').map(tileKey))
    expect(tiles.has('4,2')).toBe(true)
    expect(tiles.has('5,2')).toBe(false)
  })

  it('Lightning Bolt can be aimed along the four straight lines from the caster', () => {
    const tiles = new Set(aimTiles(makeTestBattle([mage]), mage, 'lightning-bolt').map(tileKey))
    expect(tiles.has('7,2')).toBe(true)
    expect(tiles.has('1,0')).toBe(true)
    expect(tiles.has('2,3')).toBe(false)
  })
})

describe('hitTiles', () => {
  it('Lightning Bolt lights up the line as far as the first unit in it', () => {
    const battle = makeTestBattle([mage, enemy('e1', 4, 2), enemy('e2', 6, 2)])
    expect(hitTiles(battle, mage, 'lightning-bolt', { x: 7, y: 2 }).map(tileKey)).toEqual(['2,2', '3,2', '4,2'])
  })
})

describe('canCastAt', () => {
  it('needs the spell learned, enough MP, an aim tile in reach, and something to hit', () => {
    const battle = makeTestBattle([mage, enemy('e1', 4, 2)])
    expect(canCastAt(battle, mage, 'fireball', { x: 3, y: 2 })).toBe(true)
    expect(canCastAt(battle, mage, 'fireball', { x: 1, y: 5 })).toBe(false)
    expect(canCastAt(battle, mage, 'fireball', { x: 6, y: 2 })).toBe(false)
    expect(canCastAt(battle, { ...mage, mp: 1 }, 'fireball', { x: 3, y: 2 })).toBe(false)
    expect(canCastAt(battle, { ...mage, spells: [] }, 'fireball', { x: 3, y: 2 })).toBe(false)
    expect(canCastAt(battle, mage, 'firebolt', { x: 3, y: 2 })).toBe(false)
  })

  it('aimed spells are never cast on one unit the normal way', () => {
    expect(canCast(mage, 'fireball', enemy('e1', 2, 2), makeTestBattle([]).map)).toBe(false)
    expect(canCast(mage, 'lightning-bolt', enemy('e1', 2, 2), makeTestBattle([]).map)).toBe(false)
  })
})

describe('castAt', () => {
  it('Fireball hurts every enemy in the 3 x 3 square, but not allies or anyone outside it, and pays once', () => {
    const battle = makeTestBattle([mage, { ...friend, tile: { x: 4, y: 3 } }, enemy('e1', 3, 2), enemy('e2', 4, 1), enemy('e3', 6, 2)])
    const after = castAt(battle, 'a1', 'fireball', { x: 3, y: 2 }, new SeededDice(1))
    expect(findUnit(after, 'e1')!.hp).toBeLessThan(12)
    expect(findUnit(after, 'e2')!.hp).toBeLessThan(12)
    expect(findUnit(after, 'e3')!.hp).toBe(12)
    expect(findUnit(after, 'a2')!.hp).toBe(friend.hp)
    expect(findUnit(after, 'a1')!.mp).toBe(20 - 6)
    expect(after.log.at(-1)).toContain('Fireball')
  })

  it('Lightning Bolt hits only the first unit in the line, whoever it is', () => {
    const battle = makeTestBattle([mage, { ...friend, tile: { x: 3, y: 2 } }, enemy('e1', 5, 2)])
    const after = castAt(battle, 'a1', 'lightning-bolt', { x: 7, y: 2 }, new SeededDice(1))
    expect(findUnit(after, 'a2')!.hp).toBeLessThan(friend.hp)
    expect(findUnit(after, 'e1')!.hp).toBe(12)
  })

  it('wins the battle when the last enemy falls', () => {
    const weak = { ...enemy('e1', 2, 2), hp: 1 }
    const after = castAt(makeTestBattle([mage, weak]), 'a1', 'lightning-bolt', { x: 2, y: 2 }, new SeededDice(1))
    expect(after.result).toBe('won')
  })
})

describe('castAt without a staff', () => {
  it('a Fireball keeps only the unfocused share of its damage (see castingFocus.ts)', () => {
    // 10 Wisdom: no damage roll, so the numbers are exact. Full: 3 + 4 - 1 = 6; a quarter of 6 rounds to 2.
    const steady = { ...mage, resistance: 10 }
    const full = castAt(makeTestBattle([steady, enemy('e1', 3, 2)]), 'a1', 'fireball', { x: 3, y: 2 }, new SeededDice(1))
    expect(findUnit(full, 'e1')!.hp).toBe(12 - 6)
    const weak = castAt(makeTestBattle([{ ...steady, weakSchools: ['spell' as const] }, enemy('e1', 3, 2)]), 'a1', 'fireball', { x: 3, y: 2 }, new SeededDice(1))
    expect(findUnit(weak, 'e1')!.hp).toBe(12 - 2)
  })
})
