import { describe, expect, it } from 'vitest'
import { BOARDING_MAX_CHANCE, BOARDING_MIN_CHANCE, DEFAULT_SHIP_KIND } from '../../config/naval'
import { boardingTargets, boardingChance, boardShip } from '../boarding'
import { findShip } from '../navalBattle'
import { fixedDice, makeTestBattle, makeTestShip } from './testNaval'

const boarder = makeTestShip({ id: 'p1', tile: { x: 5, y: 5 }, riflemen: 6, crew: 8 })
const prize = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 6, y: 5 }, riflemen: 4, crew: 5, hull: 12 })
const backup = makeTestShip({ id: 'e2', side: 'enemy', tile: { x: 12, y: 1 } })

describe('boarding chance', () => {
  it('is 50% with equal riflemen, 10% more for each extra rifleman, kept between the limits', () => {
    expect(boardingChance(4, 4)).toBeCloseTo(0.5)
    expect(boardingChance(6, 4)).toBeCloseTo(0.7)
    expect(boardingChance(2, 4)).toBeCloseTo(0.3)
    expect(boardingChance(30, 0)).toBe(BOARDING_MAX_CHANCE)
    expect(boardingChance(0, 30)).toBe(BOARDING_MIN_CHANCE)
  })
})

describe('boarding', () => {
  it('takes the ship over when it works: it changes sides with 1 rifleman, at most 2 crew and half its hull (n)', () => {
    const battle = boardShip(makeTestBattle([boarder, prize, backup]), 'p1', 'e1', fixedDice(0))
    expect(findShip(battle, 'e1')).toMatchObject({ side: 'player', hull: 6, crew: 2, riflemen: 1, done: true })
    expect(findShip(battle, 'p1')).toMatchObject({ riflemen: 5, done: true })
    expect(battle.events[0]).toMatchObject({ kind: 'boarding', success: true })
  })

  it('costs the boarders half their riflemen when it fails', () => {
    const battle = boardShip(makeTestBattle([boarder, prize, backup]), 'p1', 'e1', fixedDice(0.99))
    expect(findShip(battle, 'e1')).toMatchObject({ side: 'enemy', riflemen: 4 })
    expect(findShip(battle, 'p1')).toMatchObject({ riflemen: 3, done: true })
  })

  it('wins the battle when it takes the last enemy ship', () => {
    const battle = boardShip(makeTestBattle([boarder, prize]), 'p1', 'e1', fixedDice(0))
    expect(battle.result).toBe('won')
  })

  it('needs the ships side by side, a rifleman, and the rifles not fired yet', () => {
    const apart = makeTestBattle([boarder, { ...prize, tile: { x: 7, y: 5 } }])
    expect(boardShip(apart, 'p1', 'e1', fixedDice(0))).toBe(apart)
    const nobody = makeTestBattle([{ ...boarder, riflemen: 0 }, prize])
    expect(boardShip(nobody, 'p1', 'e1', fixedDice(0))).toBe(nobody)
    const fired = makeTestBattle([{ ...boarder, riflesFired: true }, prize])
    expect(boardShip(fired, 'p1', 'e1', fixedDice(0))).toBe(fired)
  })
})

describe('boarding edge cases', () => {
  it('a captured ship never keeps more crew or riflemen than it had before (n: "if there were that many before")', () => {
    const thin = { ...prize, crew: 1, riflemen: 0 }
    const battle = boardShip(makeTestBattle([boarder, thin, backup]), 'p1', 'e1', fixedDice(0))
    expect(findShip(battle, 'e1')).toMatchObject({ side: 'player', crew: 1, riflemen: 0 })
    expect(findShip(battle, 'p1')!.riflemen).toBe(6)
  })

  it('a lone boarder who wins goes aboard the prize as its one rifleman', () => {
    const lone = { ...boarder, riflemen: 1 }
    const battle = boardShip(makeTestBattle([lone, prize, backup]), 'p1', 'e1', fixedDice(0))
    expect(findShip(battle, 'e1')).toMatchObject({ side: 'player', riflemen: 1 })
    expect(findShip(battle, 'p1')!.riflemen).toBe(0)
  })

  it('a captured ship keeps half its hull, rounded up, and never sinks from being taken', () => {
    const odd = boardShip(makeTestBattle([boarder, { ...prize, hull: 7 }, backup]), 'p1', 'e1', fixedDice(0))
    expect(findShip(odd, 'e1')!.hull).toBe(4)
    const wreck = boardShip(makeTestBattle([boarder, { ...prize, hull: 1 }, backup]), 'p1', 'e1', fixedDice(0))
    expect(findShip(wreck, 'e1')!.hull).toBe(1)
  })

  it('a failed boarding loses half the boarders, rounded up', () => {
    const three = { ...boarder, riflemen: 3 }
    const battle = boardShip(makeTestBattle([three, prize, backup]), 'p1', 'e1', fixedDice(0.99))
    expect(findShip(battle, 'p1')!.riflemen).toBe(1)
  })

  it("can't board a ship on its own side, or once the battle is over", () => {
    const friend = { ...prize, side: 'player' as const }
    const own = makeTestBattle([boarder, friend, backup])
    expect(boardShip(own, 'p1', 'e1', fixedDice(0))).toBe(own)
    const over = { ...makeTestBattle([boarder, prize]), result: 'won' as const }
    expect(boardShip(over, 'p1', 'e1', fixedDice(0))).toBe(over)
  })

  it('a ship taken by boarding has no moves or shots left this turn', () => {
    const battle = boardShip(makeTestBattle([boarder, prize, backup]), 'p1', 'e1', fixedDice(0))
    expect(findShip(battle, 'e1')).toMatchObject({ done: true })
  })

  it('ends the boarding ship’s turn, win or lose, even with moves left', () => {
    for (const roll of [0, 0.99]) {
      const battle = boardShip(makeTestBattle([boarder, prize, backup]), 'p1', 'e1', fixedDice(roll))
      expect(findShip(battle, 'p1')).toMatchObject({ done: true })
    }
  })
})

describe('boarding the wall', () => {
  it('can’t board a wall cannon: it is on the beach, not a ship', () => {
    const pirate = makeTestShip({ id: 'e1', side: 'enemy', tile: { x: 1, y: 4 }, riflemen: 9 })
    const wall = makeTestShip({ id: 'w1', kind: 'wall-cannon', tile: { x: 0, y: 4 }, facing: 'up', riflemen: 0, crew: 0 })
    expect(boardingTargets(makeTestBattle([pirate, wall]), pirate)).toEqual([])
  })
})

describe('a taken ship’s kind', () => {
  it('stays the kind it was, even when it was saved without one', () => {
    const oldPrize = { ...prize, kind: undefined }
    const battle = boardShip(makeTestBattle([boarder, oldPrize, backup]), 'p1', 'e1', fixedDice(0))
    expect(findShip(battle, 'e1')).toMatchObject({ side: 'player', kind: DEFAULT_SHIP_KIND.enemy })
  })
})
