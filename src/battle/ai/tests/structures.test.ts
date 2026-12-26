import { describe, expect, it } from 'vitest'
import type { BattleMap } from '../../grid'
import { structureUnit } from '../../board/structures'
import { makeTestBattle } from '../../tests/testBattle'
import { livingPlayers } from '../senses/battleView'
import { decideTurn } from '../decideTurn'
import { hasPathToHit } from '../senses/pathfinding'
import { chooseTarget } from '../choices/targeting'
import { makeEnemy, makePlayer, testMap } from './testAi'

describe('the convoy cart (an ambush)', () => {
  const cart = structureUnit('cart', 'cart', { x: 4, y: 2 })

  it("isn't one of the players' units: the AI's list of adventurers leaves it out", () => {
    const troop = makePlayer('t', 0, 0)
    expect(livingPlayers(makeTestBattle([troop, cart])).map((unit) => unit.id)).toEqual(['t'])
  })

  it('enemies go for the cart, even with a troop nearer', () => {
    const troop = makePlayer('t', 6, 0)
    const bandit = makeEnemy('e1', 7, 0, ['brute'])
    expect(chooseTarget(makeTestBattle([troop, cart, bandit]), bandit)?.id).toBe('cart')
  })

  it('an assassin goes for the cart too, not the weakest troop', () => {
    const weak = makePlayer('t', 6, 0, { hp: 1 })
    const hound = makeEnemy('e1', 7, 0, ['assassin'])
    expect(chooseTarget(makeTestBattle([weak, cart, hound]), hound)?.id).toBe('cart')
  })

  it('walks up to the cart and hits it', () => {
    const troop = makePlayer('t', 0, 5)
    const bandit = makeEnemy('e1', 7, 2, ['brute'])
    const plan = decideTurn(makeTestBattle([troop, cart, bandit]), 'e1')
    expect(plan.moveTo).toEqual({ x: 5, y: 2 })
    expect(plan.targetId).toBe('cart')
  })

  it('a shooter that has the cart in range shoots it', () => {
    const troop = makePlayer('t', 0, 5)
    const archer = makeEnemy('e1', 7, 2, ['skirmisher'], { attackRange: 3 })
    const plan = decideTurn(makeTestBattle([troop, cart, archer]), 'e1')
    expect(plan.targetId).toBe('cart')
  })

  it('a rifleman that can shoot the cart from where it stands stays put and shoots', () => {
    const troop = makePlayer('t', 0, 5)
    const rifleman = makeEnemy('e1', 7, 2, ['skirmisher'], { attackRange: 4, cantMoveAndShoot: true })
    const plan = decideTurn(makeTestBattle([troop, cart, rifleman]), 'e1')
    expect(plan).toMatchObject({ moveTo: { x: 7, y: 2 }, targetId: 'cart' })
  })

  it('when troops ring the cart, the enemy hits a troop on its way instead', () => {
    // The cart in the top-left corner, with troops on both open sides of it.
    const corner = structureUnit('cart', 'cart', { x: 0, y: 0 })
    const right = makePlayer('t1', 1, 0, { hp: 9 })
    const below = makePlayer('t2', 0, 1, { hp: 20 })
    const bandit = makeEnemy('e1', 3, 0, ['brute'])
    const plan = decideTurn(makeTestBattle([corner, right, below, bandit]), 'e1')
    expect(plan.targetId).toBe('t1')
  })
})

describe('the gate doors (a village defense)', () => {
  // A wall down column 3, with the gate (two doors) on rows 2 and 3.
  const map: BattleMap = { ...testMap(), ramparts: [0, 1, 4, 5].map((y) => ({ x: 3, y })) }
  const doors = [structureUnit('door', 'door-1', { x: 3, y: 2 }, 1), structureUnit('door', 'door-2', { x: 3, y: 3 }, 2)]
  const inside = makePlayer('t', 0, 0)

  it("no enemy can walk through the doors to the troops inside", () => {
    const bandit = makeEnemy('e1', 7, 2, ['brute'])
    expect(hasPathToHit(makeTestBattle([inside, ...doors, bandit], { map }), bandit, inside)).toBe(false)
  })

  it('an enemy that can reach no troop goes for a door, walks up to it and hits it', () => {
    const bandit = makeEnemy('e1', 5, 2, ['brute'])
    const battle = makeTestBattle([inside, ...doors, bandit], { map })
    expect(chooseTarget(battle, bandit)?.id).toBe('door-1')
    expect(decideTurn(battle, 'e1')).toMatchObject({ moveTo: { x: 4, y: 2 }, targetId: 'door-1' })
  })

  it('once a door is down, it goes for the troops, not the other door', () => {
    const broken = [{ ...doors[0], hp: 0 }, doors[1]]
    const bandit = makeEnemy('e1', 5, 2, ['brute'])
    expect(chooseTarget(makeTestBattle([inside, ...broken, bandit], { map }), bandit)?.id).toBe('t')
  })

  it('a shooter shoots the troops over the wall instead of the doors', () => {
    const archer = makeEnemy('e1', 6, 0, ['skirmisher'], { attackRange: 3 })
    const nearWall = makePlayer('t', 2, 0)
    const battle = makeTestBattle([nearWall, ...doors, archer], { map })
    expect(chooseTarget(battle, archer)?.id).toBe('t')
    expect(decideTurn(battle, 'e1').targetId).toBe('t')
  })
})
