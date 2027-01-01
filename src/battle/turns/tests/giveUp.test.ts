import { describe, expect, it } from 'vitest'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'
import type { PendingParry } from '../../attacks/parry'
import { canGiveUp, giveUpBattle, wasGivenUp } from '../giveUp'

const hero = makeTestUnit({ id: 'a1', side: 'party' })
const bandit = makeTestUnit({ id: 'e1', side: 'enemy', tile: { x: 5, y: 0 } })
/** The arrow game waiting for an answer: the enemy turn is paused halfway. */
const parry: PendingParry = { attackerId: 'e1', targetId: 'a1', arrows: ['up'], enemiesLeft: [], slow: false, shielded: false }

describe('giving up a battle', () => {
  it('on your own turn, the battle is lost and nothing else changes', () => {
    const battle = makeTestBattle([hero, bandit])
    expect(canGiveUp(battle)).toBe(true)
    expect(giveUpBattle(battle)).toEqual({ ...battle, result: 'lost' })
  })

  it('is refused while the enemy turn waits on the parry game, or once the battle is over', () => {
    const waiting = makeTestBattle([hero, bandit], { parry })
    const won = makeTestBattle([hero, bandit], { result: 'won' })
    const lost = makeTestBattle([hero, bandit], { result: 'lost' })
    for (const battle of [waiting, won, lost]) {
      expect(canGiveUp(battle)).toBe(false)
      // The very same battle back means "nothing happened".
      expect(giveUpBattle(battle)).toBe(battle)
    }
  })
})

describe('wasGivenUp', () => {
  it('is true for a battle lost while nothing that loses a battle has happened (the party still stands)', () => {
    const battle = makeTestBattle([hero, bandit])
    expect(wasGivenUp(giveUpBattle(battle))).toBe(true)
  })

  it('is false for a battle still on, won, or lost because the party fell', () => {
    const fallen = makeTestBattle([{ ...hero, hp: 0 }, bandit], { result: 'lost' })
    expect(wasGivenUp(fallen)).toBe(false)
    expect(wasGivenUp(makeTestBattle([hero, bandit]))).toBe(false)
    expect(wasGivenUp(makeTestBattle([hero, { ...bandit, hp: 0 }], { result: 'won' }))).toBe(false)
  })
})
