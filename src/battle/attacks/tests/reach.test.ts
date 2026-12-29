import { describe, expect, it } from 'vitest'
import { canAttack, hasWalked, inReach, shotTilesFrom } from '../reach'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const map = makeTestBattle([]).map
const enemyAt = (x: number, y: number) => makeTestUnit({ id: 'e1', side: 'enemy', tile: { x, y } })

describe('inReach', () => {
  it('counts steps between the closest and furthest reach, both included', () => {
    const mortar = makeTestUnit({ minAttackRange: 5, attackRange: 10 })
    expect(inReach(mortar, { x: 0, y: 0 }, { x: 4, y: 0 })).toBe(false)
    expect(inReach(mortar, { x: 0, y: 0 }, { x: 5, y: 0 })).toBe(true)
    expect(inReach(mortar, { x: 0, y: 0 }, { x: 5, y: 5 })).toBe(true)
    expect(inReach(mortar, { x: 0, y: 0 }, { x: 6, y: 5 })).toBe(false)
  })
})

describe('the default captain’s normal attack (his sword)', () => {
  it('reaches only next to him: his pistol is its own action, Shoot (see boarding/captainTurn.ts)', () => {
    const officer = makeTestUnit({ attackRange: 1, ability: { kind: 'pistolAndSword', pistolRange: 2, pistolAttack: 5 } })
    expect(inReach(officer, { x: 0, y: 0 }, { x: 1, y: 0 })).toBe(true)
    expect(inReach(officer, { x: 0, y: 0 }, { x: 2, y: 0 })).toBe(false)
  })

  it('can’t be used again once he has swung his sword this turn', () => {
    const officer = makeTestUnit({ tile: { x: 0, y: 0 }, splitTurn: { shot: false, slashed: true, stepsUsed: 0 } })
    expect(canAttack(officer, enemyAt(1, 0), map)).toBe(false)
  })
})

describe('hasWalked', () => {
  it('is true only once the unit has stepped off its starting tile', () => {
    expect(hasWalked(makeTestUnit({ movedFrom: null }))).toBe(false)
    expect(hasWalked(makeTestUnit({ tile: { x: 1, y: 0 }, movedFrom: { x: 1, y: 0 } }))).toBe(false)
    expect(hasWalked(makeTestUnit({ tile: { x: 1, y: 0 }, movedFrom: { x: 0, y: 0 } }))).toBe(true)
  })
})

describe('canAttack', () => {
  const hero = makeTestUnit({ tile: { x: 0, y: 0 } })

  it('hits a standing enemy in reach, never an ally or a fallen enemy', () => {
    expect(canAttack(hero, enemyAt(1, 0), map)).toBe(true)
    expect(canAttack(hero, { ...enemyAt(1, 0), side: 'party' }, map)).toBe(false)
    expect(canAttack(hero, { ...enemyAt(1, 0), hp: 0 }, map)).toBe(false)
    expect(canAttack(hero, enemyAt(2, 0), map)).toBe(false)
  })

  it('lets a musket shoot only on a turn its holder hasn’t walked', () => {
    const musketeer = makeTestUnit({ tile: { x: 1, y: 0 }, attackRange: 4, cantMoveAndShoot: true })
    expect(canAttack(musketeer, enemyAt(4, 0), map)).toBe(true)
    expect(canAttack({ ...musketeer, movedFrom: { x: 0, y: 0 } }, enemyAt(4, 0), map)).toBe(false)
  })

  it('needs a clear line past mountains, unless the shot arcs', () => {
    const withMountain = { ...map, walls: [{ x: 1, y: 0 }] }
    const archer = makeTestUnit({ tile: { x: 0, y: 0 }, attackRange: 2 })
    expect(canAttack(archer, enemyAt(2, 0), withMountain)).toBe(false)
    expect(canAttack({ ...archer, arcs: true }, enemyAt(2, 0), withMountain)).toBe(true)
  })
})

describe('shotTilesFrom', () => {
  const keys = (tiles: { x: number; y: number }[]) => tiles.map((tile) => `${tile.x},${tile.y}`).sort()

  it('lists every tile the unit could shoot from another tile, closest to furthest reach', () => {
    const archer = makeTestUnit({ tile: { x: 0, y: 0 }, minAttackRange: 1, attackRange: 1 })
    // Standing on 3,3 (not where the archer is now), it reaches the four tiles next to it.
    expect(keys(shotTilesFrom(map, archer, { x: 3, y: 3 }))).toEqual(['2,3', '3,2', '3,4', '4,3'])
  })

  it('leaves out tiles nearer than the closest reach (a mortar)', () => {
    const mortar = makeTestUnit({ minAttackRange: 2, attackRange: 2, arcs: true })
    const tiles = keys(shotTilesFrom(map, mortar, { x: 3, y: 3 }))
    expect(tiles).toContain('5,3')
    expect(tiles).toContain('4,4')
    expect(tiles).not.toContain('4,3')
    expect(tiles).not.toContain('3,3')
  })

  it('stops at mountains but flies over lakes, and a mortar arcs over mountains', () => {
    const terrain = { ...map, walls: [{ x: 4, y: 3 }], lakes: [{ x: 3, y: 4 }] }
    const archer = makeTestUnit({ attackRange: 2 })
    const tiles = keys(shotTilesFrom(terrain, archer, { x: 3, y: 3 }))
    expect(tiles).not.toContain('5,3')
    expect(tiles).not.toContain('4,3')
    expect(tiles).toContain('3,5')
    expect(keys(shotTilesFrom(terrain, { ...archer, arcs: true }, { x: 3, y: 3 }))).toContain('5,3')
  })
})
