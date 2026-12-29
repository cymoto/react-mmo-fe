import { describe, expect, it } from 'vitest'
import { CART_HP, DOOR_HP } from '../../../config/fights'
import { SeededDice } from '../../../core/random'
import { afterHurt, moveTargets, withResult } from '../../battleState'
import { tileKey } from '../../grid'
import { startPlayerTurn } from '../../turns/newTurn'
import { castSpell, moveUnit, waitUnit } from '../../turns/playerTurn'
import { canAttack } from '../../attacks/reach'
import { canCast } from '../../magic/spells'
import { blocksWalkingFor, isStructure, structureUnit } from '../structures'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

const dice = () => new SeededDice(1)

describe('structureUnit', () => {
  it('a door has 10 HP, is on the party side, never acts and never dodges', () => {
    const door = structureUnit('door', 'door-1', { x: 3, y: 2 })
    expect(door).toMatchObject({ id: 'door-1', side: 'party', kind: 'door', structure: 'door', hp: DOOR_HP, maxHp: DOOR_HP, acted: true, moved: true, noDodge: true, moveRange: 0, ai: null })
    expect(DOOR_HP).toBe(10)
    expect(isStructure(door)).toBe(true)
  })

  it('the cart is a structure too, and people are not', () => {
    expect(structureUnit('cart', 'cart', { x: 4, y: 2 })).toMatchObject({ structure: 'cart', hp: CART_HP })
    expect(isStructure(makeTestUnit())).toBe(false)
  })
})

describe('walking past structures', () => {
  const door = structureUnit('door', 'door-1', { x: 1, y: 0 })

  it('blocks walking for both sides', () => {
    const troop = makeTestUnit({ id: 't', side: 'party' })
    const enemy = makeTestUnit({ id: 'e', side: 'enemy' })
    expect(blocksWalkingFor(door, troop)).toBe(true)
    expect(blocksWalkingFor(door, enemy)).toBe(true)
    // An ally that isn't a structure can still be walked past.
    expect(blocksWalkingFor(makeTestUnit({ id: 'x' }), troop)).toBe(false)
  })

  it("a troop can't walk through its own door", () => {
    // A 3 x 1 corridor: troop at 0, door at 1, open ground at 2.
    const troop = makeTestUnit({ id: 't', tile: { x: 0, y: 0 } })
    const battle = makeTestBattle([troop, door], { map: { cols: 3, rows: 1, walls: [], lakes: [], forests: [] } })
    expect([...moveTargets(battle, troop).keys()]).toEqual([tileKey({ x: 0, y: 0 })])
  })

  it('a broken door (0 HP) is open ground', () => {
    const troop = makeTestUnit({ id: 't', tile: { x: 0, y: 0 } })
    const battle = makeTestBattle([troop, { ...door, hp: 0 }], { map: { cols: 3, rows: 1, walls: [], lakes: [], forests: [] } })
    expect(moveTargets(battle, troop).has(tileKey({ x: 2, y: 0 }))).toBe(true)
  })
})

describe('winning and losing with structures', () => {
  const troop = makeTestUnit({ id: 'troop-guard-1' })
  const enemy = makeTestUnit({ id: 'e1', side: 'enemy' })
  const cart = structureUnit('cart', 'cart', { x: 4, y: 2 })
  const second = structureUnit('cart', 'cart-2', { x: 5, y: 2 }, 2)
  const door = structureUnit('door', 'door-1', { x: 3, y: 2 }, 1)
  const down = <T extends { hp: number }>(unit: T): T => ({ ...unit, hp: 0 })

  // Each row: who is in the battle (fallen or broken units have 0 HP) and how it stands.
  it.each([
    { name: 'lost when every troop has fallen, even with a door still standing (doors don’t fight)', units: [down(troop), door, enemy], result: 'lost' },
    { name: 'lost when the only cart is destroyed, even with troops standing', units: [troop, down(cart), enemy], result: 'lost' },
    { name: 'lost when every cart is destroyed', units: [troop, down(cart), down(second), enemy], result: 'lost' },
    { name: 'fighting while at least one cart is still in one piece', units: [troop, down(cart), second, enemy], result: 'fighting' },
    { name: 'still lost when every troop has fallen, carts or no carts', units: [down(troop), cart, enemy], result: 'lost' },
    { name: 'fighting when a door is broken (that loses nothing)', units: [troop, down(door), enemy], result: 'fighting' },
    { name: 'won when every enemy is gone', units: [troop, cart, down(enemy)], result: 'won' },
  ])('is $name', ({ units, result }) => {
    expect(withResult(makeTestBattle(units)).result).toBe(result)
  })

  it('says a door is broken down, not that it falls', () => {
    const broken = down(door)
    expect(afterHurt(makeTestBattle([troop, broken, enemy]), broken).log).toEqual(['Gate door 1 is broken down.'])
  })
})

describe('shots and spells pass over carts', () => {
  // A row: archer at 0, cart at 2, enemy at 4.
  const archer = makeTestUnit({ id: 't', tile: { x: 0, y: 0 }, attackRange: 4 })
  const cart = structureUnit('cart', 'cart-1', { x: 2, y: 0 }, 1)
  const enemy = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 4, y: 0 } })

  it('an arrow flies over a cart to the enemy behind it', () => {
    const battle = makeTestBattle([archer, cart, enemy])
    expect(canAttack(archer, enemy, battle.map)).toBe(true)
  })

  it('but nobody can walk through one', () => {
    const battle = makeTestBattle([archer, cart, enemy], { map: { cols: 5, rows: 1, walls: [], lakes: [], forests: [] } })
    expect(moveTargets(battle, archer, 4).has(tileKey({ x: 3, y: 0 }))).toBe(false)
  })
})

describe('structures on your turn', () => {
  const troop = makeTestUnit({ id: 'troop-priest-1', tile: { x: 0, y: 0 }, divinity: 10, maxDivinity: 10, miraclePower: 3, spells: ['heal'] })
  const door = structureUnit('door', 'door-1', { x: 1, y: 0 })
  const enemy = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 7, y: 5 } })

  it('stay done at the start of every turn, so they never hold up the turn', () => {
    const next = startPlayerTurn(makeTestBattle([troop, door, enemy]))
    expect(next.units.find((unit) => unit.id === 'door-1')!.acted).toBe(true)
    expect(next.units.find((unit) => unit.id === troop.id)!.acted).toBe(false)
  })

  it("can't be moved or told to wait", () => {
    const battle = makeTestBattle([troop, { ...door, acted: false, moved: false }, enemy])
    expect(moveUnit(battle, 'door-1', { x: 2, y: 0 })).toBe(battle)
    expect(waitUnit(battle, 'door-1', dice())).toBe(battle)
  })

  it('the turn ends once every troop has acted (structures count as done)', () => {
    const after = waitUnit(makeTestBattle([troop, door, enemy]), troop.id, dice())
    expect(after.turn).toBe(2)
  })

  it("can't be hit by your attacks or healed by your miracles", () => {
    const hurtDoor = { ...door, hp: 4 }
    expect(canAttack(troop, hurtDoor, makeTestBattle([]).map)).toBe(false)
    expect(canCast(troop, 'heal', hurtDoor, makeTestBattle([]).map)).toBe(false)
    const battle = makeTestBattle([troop, hurtDoor, enemy])
    expect(castSpell(battle, troop.id, 'heal', 'door-1', dice())).toBe(battle)
  })

  it('an enemy can hit one', () => {
    expect(canAttack({ ...enemy, tile: { x: 2, y: 0 } }, door, makeTestBattle([]).map)).toBe(true)
  })
})
