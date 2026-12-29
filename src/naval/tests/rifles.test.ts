import { describe, expect, it } from 'vitest'
import { RIFLE_KILL_CHANCE, RIFLE_RANGE } from '../../config/naval'
import { findShip } from '../navalBattle'
import { rifleTargets, fireRifles, rollVolley } from '../rifles'
import { diceRolling, fixedDice, makeTestBattle, makeTestShip } from './testNaval'

const shooter = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, riflemen: 4, crew: 8 })
const target = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 5 + RIFLE_RANGE, y: 5 }, riflemen: 3, crew: 8 })

describe('a rifle volley', () => {
  it(`kills one man per rifleman whose roll is under ${RIFLE_KILL_CHANCE}`, () => {
    const hits = rollVolley(4, { riflemen: 9, crew: 9 }, diceRolling([0, RIFLE_KILL_CHANCE - 0.01, RIFLE_KILL_CHANCE, 0.99]))
    expect(hits).toEqual({ shots: 4, hits: 2, riflemenKilled: 2, crewKilled: 0 })
  })

  it('kills riflemen first, then crew', () => {
    expect(rollVolley(3, { riflemen: 2, crew: 5 }, fixedDice(0))).toEqual({ shots: 3, hits: 3, riflemenKilled: 2, crewKilled: 1 })
    expect(rollVolley(9, { riflemen: 1, crew: 2 }, fixedDice(0))).toMatchObject({ riflemenKilled: 1, crewKilled: 2 })
  })
})

describe('firing rifles', () => {
  it('lets the survivors shoot back once', () => {
    // 4 shots: one kill. Then the 2 survivors shoot back: both kill.
    const battle = fireRifles(makeTestBattle([shooter, target]), 'p1', 'e1', diceRolling([0, 0.9, 0.9, 0.9, 0, 0]))
    expect(findShip(battle, 'e1')).toMatchObject({ riflemen: 2, riflesFired: true })
    expect(findShip(battle, 'p1')).toMatchObject({ riflemen: 2, riflesFired: true })
    expect(battle.events[0]).toMatchObject({
      kind: 'rifles',
      shipId: 'p1',
      targetId: 'e1',
      shooterRiflemen: 4,
      targetRiflemen: 3,
      volley: { riflemenKilled: 1 },
      reply: { shots: 2, riflemenKilled: 2 },
    })
  })

  it('gets no reply when every rifleman over there is down', () => {
    const battle = fireRifles(makeTestBattle([shooter, target]), 'p1', 'e1', fixedDice(0))
    expect(findShip(battle, 'e1')).toMatchObject({ riflemen: 0, crew: 7 })
    expect(findShip(battle, 'p1')?.riflemen).toBe(4)
    expect(battle.events[0]).toMatchObject({ reply: null })
  })

  it('gets no reply from a ship that already fired its rifles this turn', () => {
    const battle = fireRifles(makeTestBattle([shooter, { ...target, riflesFired: true }]), 'p1', 'e1', fixedDice(0.99))
    expect(findShip(battle, 'p1')?.riflemen).toBe(4)
    expect(battle.events[0]).toMatchObject({ reply: null })
  })

  it(`only reaches ${RIFLE_RANGE} tiles, and fires once a turn`, () => {
    const far = makeTestBattle([shooter, { ...target, tile: { x: 6 + RIFLE_RANGE, y: 5 } }])
    expect(fireRifles(far, 'p1', 'e1', fixedDice(0))).toBe(far)
    const fired = makeTestBattle([{ ...shooter, riflesFired: true }, target])
    expect(fireRifles(fired, 'p1', 'e1', fixedDice(0))).toBe(fired)
    const noRiflemen = makeTestBattle([{ ...shooter, riflemen: 0 }, target])
    expect(fireRifles(noRiflemen, 'p1', 'e1', fixedDice(0))).toBe(noRiflemen)
  })
})

describe('how close the riflemen must be', () => {
  it('fire only at a ship right next to them, sharing a side: up, down, left or right', () => {
    for (const tile of [{ x: 6, y: 5 }, { x: 4, y: 5 }, { x: 5, y: 4 }, { x: 5, y: 6 }]) {
      const beside = { ...target, tile }
      expect(rifleTargets(makeTestBattle([shooter, beside]), shooter)).toEqual([beside])
    }
  })

  it('never fire diagonally, or at a ship two tiles away', () => {
    for (const tile of [{ x: 6, y: 6 }, { x: 4, y: 4 }, { x: 6, y: 4 }, { x: 4, y: 6 }, { x: 7, y: 5 }, { x: 5, y: 3 }]) {
      expect(rifleTargets(makeTestBattle([shooter, { ...target, tile }]), shooter)).toEqual([])
    }
  })
})

describe('rifles and the wall', () => {
  it('never aim at a wall cannon: there is nobody aboard to shoot', () => {
    const pirate = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 1, y: 4 }, riflemen: 4 })
    const wall = makeTestShip({ id: 'w1', kind: 'wall-cannon', tile: { x: 0, y: 4 }, facing: 'up', riflemen: 0, crew: 0 })
    expect(rifleTargets(makeTestBattle([pirate, wall]), pirate)).toEqual([])
  })
})
