import { describe, expect, it } from 'vitest'
import { canAttack, hasWalked, inReach } from '../reach'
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
