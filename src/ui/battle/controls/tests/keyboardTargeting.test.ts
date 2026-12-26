import { describe, expect, it } from 'vitest'
import { moveTargets } from '../../../../battle/battleState'
import {
  cycledTargetTile,
  groundCursorStep,
  hoverAfterDirection,
  lineAimTile,
  readyToMove,
  startTargeting,
  switchedUnit,
  targetOrder,
  walkCursorStep,
} from '../keyboardTargeting'
import { testBattle, testEnemy, testUnit } from '../../tests/fixtures'

const archer = testUnit({ tile: { x: 0, y: 0 }, attackRange: 5, minAttackRange: 1 })
const far = testEnemy({ id: 'far', tile: { x: 4, y: 0 } })
const near = testEnemy({ id: 'near', tile: { x: 1, y: 1 } })
const middle = testEnemy({ id: 'middle', tile: { x: 0, y: 3 } })
const battle = testBattle([archer, far, near, middle])

describe('targetOrder', () => {
  it('puts the nearest target first', () => {
    const order = targetOrder(battle, archer, new Set(['far', 'near', 'middle']))
    expect(order.map((unit) => unit.id)).toEqual(['near', 'middle', 'far'])
  })
})

describe('cycledTargetTile', () => {
  const order = targetOrder(battle, archer, new Set(['far', 'near', 'middle']))

  it('goes to the next target with right or down, and back with left or up, wrapping round', () => {
    expect(cycledTargetTile(order, near.tile, 'right')).toEqual(middle.tile)
    expect(cycledTargetTile(order, near.tile, 'down')).toEqual(middle.tile)
    expect(cycledTargetTile(order, near.tile, 'left')).toEqual(far.tile)
    expect(cycledTargetTile(order, far.tile, 'up')).toEqual(middle.tile)
    expect(cycledTargetTile(order, far.tile, 'right')).toEqual(near.tile)
  })

  it('starts on the nearest when no target is picked yet', () => {
    expect(cycledTargetTile(order, undefined, 'right')).toEqual(near.tile)
  })

  it('gives nothing when there are no targets', () => {
    expect(cycledTargetTile([], undefined, 'right')).toBeUndefined()
  })
})

describe('groundCursorStep', () => {
  const map = testBattle([]).map

  it('moves one tile', () => {
    expect(groundCursorStep({ x: 2, y: 2 }, 'right', { x: 2, y: 2 }, 3, map)).toEqual({ x: 3, y: 2 })
  })

  it("stops at the spell's range", () => {
    expect(groundCursorStep({ x: 5, y: 2 }, 'right', { x: 2, y: 2 }, 3, map)).toEqual({ x: 5, y: 2 })
    expect(groundCursorStep({ x: 4, y: 3 }, 'down', { x: 2, y: 2 }, 3, map)).toEqual({ x: 4, y: 3 })
  })

  it("stops at the map's edge", () => {
    expect(groundCursorStep({ x: 0, y: 0 }, 'up', { x: 0, y: 0 }, 3, map)).toEqual({ x: 0, y: 0 })
  })
})

describe('lineAimTile', () => {
  it('is the tile next to the caster that way (it says which way the bolt goes)', () => {
    expect(lineAimTile({ x: 3, y: 3 }, 'left')).toEqual({ x: 2, y: 3 })
    expect(lineAimTile({ x: 3, y: 3 }, 'up')).toEqual({ x: 3, y: 2 })
  })
})

describe('walkCursorStep', () => {
  it('moves the end of the arrow onto the next blue tile, hopping over an ally standing in the way', () => {
    const walker = testUnit({ tile: { x: 0, y: 0 }, moveRange: 3 })
    const ally = testUnit({ id: 'a2', tile: { x: 1, y: 0 } })
    const reachable = moveTargets(testBattle([walker, ally]), walker)
    expect(walkCursorStep({ x: 0, y: 0 }, 'down', reachable, 3)).toEqual({ x: 0, y: 1 })
    expect(walkCursorStep({ x: 0, y: 0 }, 'right', reachable, 3)).toEqual({ x: 2, y: 0 })
  })

  it('stays put when there is no blue tile that way', () => {
    const walker = testUnit({ tile: { x: 0, y: 0 }, moveRange: 3 })
    const reachable = moveTargets(testBattle([walker]), walker)
    expect(walkCursorStep({ x: 0, y: 0 }, 'left', reachable, 3)).toEqual({ x: 0, y: 0 })
  })
})

describe('startTargeting', () => {
  it('starts an attack on the nearest target, so its forecast shows', () => {
    expect(startTargeting(battle, archer, 'attack')).toEqual({ kind: 'targeting', unit: 'a1', move: 'attack', hover: near.tile })
  })

  it("starts Fireball's ground cursor on the caster", () => {
    const mage = testUnit({ tile: { x: 2, y: 2 }, spells: ['fireball'], mp: 20, maxMp: 20 })
    expect(startTargeting(testBattle([mage]), mage, 'fireball')).toMatchObject({ hover: { x: 2, y: 2 } })
  })

  it('starts Lightning Bolt with no way picked yet', () => {
    const mage = testUnit({ spells: ['lightning-bolt'], mp: 20, maxMp: 20 })
    expect(startTargeting(testBattle([mage]), mage, 'lightning-bolt').hover).toBeUndefined()
  })
})

describe('hoverAfterDirection', () => {
  it('cycles targets while picking who to attack', () => {
    const mode = startTargeting(battle, archer, 'attack')
    expect(hoverAfterDirection(battle, mode, archer, new Map(), 'right')).toEqual(middle.tile)
  })

  it("moves Fireball's cursor, and points Lightning Bolt", () => {
    const mage = testUnit({ tile: { x: 2, y: 2 }, spells: ['fireball', 'lightning-bolt'], mp: 20, maxMp: 20 })
    const magic = testBattle([mage])
    expect(hoverAfterDirection(magic, startTargeting(magic, mage, 'fireball'), mage, new Map(), 'up')).toEqual({ x: 2, y: 1 })
    expect(hoverAfterDirection(magic, startTargeting(magic, mage, 'lightning-bolt'), mage, new Map(), 'right')).toEqual({ x: 3, y: 2 })
  })

  it('moves the end of the arrow while picking where to walk', () => {
    const walker = testUnit({ tile: { x: 0, y: 0 } })
    const walkBattle = testBattle([walker])
    const mode = { kind: 'moving' as const, unit: 'a1', path: [{ x: 0, y: 0 }] }
    expect(hoverAfterDirection(walkBattle, mode, walker, moveTargets(walkBattle, walker), 'right')).toEqual({ x: 1, y: 0 })
  })

  it('does nothing with nobody picked', () => {
    expect(hoverAfterDirection(battle, { kind: 'idle' }, undefined, new Map(), 'right')).toBeNull()
  })
})

describe('Tab: switching to the next adventurer who can still move', () => {
  const first = testUnit({ id: 'a1' })
  const done = testUnit({ id: 'a2', acted: true })
  const fallen = testUnit({ id: 'a3', hp: 0 })
  const third = testUnit({ id: 'a4' })
  const tabBattle = testBattle([first, done, fallen, testEnemy(), third])

  it('lists the standing adventurers who have not moved or acted, in order', () => {
    expect(readyToMove(tabBattle).map((unit) => unit.id)).toEqual(['a1', 'a4'])
  })

  it('goes to the next one, wrapping round, and Shift+Tab to the one before', () => {
    expect(switchedUnit(tabBattle, 'a1', 1)?.id).toBe('a4')
    expect(switchedUnit(tabBattle, 'a4', 1)?.id).toBe('a1')
    expect(switchedUnit(tabBattle, 'a1', -1)?.id).toBe('a4')
  })

  it('starts with the first one when nobody is picked', () => {
    expect(switchedUnit(tabBattle, null, 1)?.id).toBe('a1')
    expect(switchedUnit(tabBattle, null, -1)?.id).toBe('a4')
  })

  it('gives nothing when everyone is done', () => {
    expect(switchedUnit(testBattle([done]), null, 1)).toBeUndefined()
  })
})
