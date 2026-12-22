import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { SeededDice } from '../../../core/random'
import { checkCondition, isKnownCondition, statChanceOf, statRollChanceOf } from '../conditions'
import { makeTestContext } from './testContext'

const stats = { strength: 1, intelligence: 1, agility: 1, wisdom: 1, faith: 1, toughness: 1 }
const mira = makeTestAdventurer({ id: 'a1', name: 'Mira', stats: { ...stats, faith: 6 } })
const bram = makeTestAdventurer({ id: 'a2', name: 'Bram', stats: { ...stats, agility: 10 } })

describe('stat conditions', () => {
  it('is true when someone in the party has the stat at least that high (Quest\'s FAI is Faith)', () => {
    const ctx = makeTestContext([mira, bram])
    expect(checkCondition({ stat: 'FAI', atLeast: 5 }, ctx)).toBe(true)
    expect(checkCondition({ stat: 'STR', atLeast: 5 }, ctx)).toBe(false)
  })

  it('can check a highest value with atMost', () => {
    expect(checkCondition({ stat: 'STR', atMost: 2 }, makeTestContext([mira]))).toBe(true)
  })

  it('counts quest bonuses', () => {
    const ctx = makeTestContext([mira])
    ctx.run.statBonus = { a1: { strength: 4 } }
    expect(checkCondition({ stat: 'STR', atLeast: 5 }, ctx)).toBe(true)
  })

  it('maps DEF to Toughness', () => {
    const tough = makeTestAdventurer({ stats: { ...stats, toughness: 7 } })
    expect(checkCondition({ stat: 'DEF', atLeast: 7 }, makeTestContext([tough]))).toBe(true)
  })
})

describe('stat rolls (a stat check inside an "if")', () => {
  it('rolls the dice, passing more often the higher the best stat is over the need', () => {
    const passes = (need: number) => {
      let count = 0
      for (let seed = 1; seed <= 400; seed++) {
        if (checkCondition({ stat: 'FAI', atLeast: need }, makeTestContext([mira], seed), 'rolled')) count++
      }
      return count / 400
    }
    // Mira has 6 Faith: 60% at a need of 6, 90% at a need of 3, 30% at a need of 9.
    expect(passes(6)).toBeGreaterThan(0.5)
    expect(passes(6)).toBeLessThan(0.7)
    expect(passes(3)).toBeGreaterThan(0.8)
    expect(passes(9)).toBeLessThan(0.4)
  })

  it('is still a sure check when it decides whether a choice shows', () => {
    const ctx = makeTestContext([mira])
    expect(checkCondition({ stat: 'FAI', atLeast: 7 }, ctx)).toBe(false)
    expect(checkCondition({ stat: 'FAI', atLeast: 6 }, ctx)).toBe(true)
  })

  it('rolls inside all / any / not too', () => {
    let passes = 0
    for (let seed = 1; seed <= 200; seed++) {
      if (checkCondition({ not: { stat: 'FAI', atLeast: 1 } }, makeTestContext([mira], seed), 'rolled')) passes++
    }
    // A 95% roll fails about 5% of the time, so "not" passes now and then, but not often.
    expect(passes).toBeGreaterThan(0)
    expect(passes).toBeLessThan(30)
  })
})

describe('statChance', () => {
  it('always passes when the chance works out to 1 or more', () => {
    // 0.2 + 0.08 x 10 Agility = 1.0
    const condition = { statChance: 'AGI', base: 0.2, perPoint: 0.08 }
    for (let seed = 0; seed < 20; seed++) {
      expect(checkCondition(condition, makeTestContext([bram], seed))).toBe(true)
    }
  })

  it('never passes when the chance is 0', () => {
    const condition = { statChance: 'AGI', base: 0, perPoint: 0 }
    for (let seed = 0; seed < 20; seed++) {
      expect(checkCondition(condition, makeTestContext([bram], seed))).toBe(false)
    }
  })
})

describe('chance', () => {
  it('gives the same answer for the same seed', () => {
    const roll = () => checkCondition({ chance: 0.5 }, makeTestContext([mira], 77))
    expect(roll()).toBe(roll())
  })
})

describe('vote conditions in single player', () => {
  // You make every choice for the whole party, so the whole party counts as voting for it.
  it('treats the choice as unanimous with every party member voting', () => {
    const ctx = makeTestContext([mira, bram])
    expect(checkCondition({ unanimous: true }, ctx)).toBe(true)
    expect(checkCondition({ share: 0.75 }, ctx)).toBe(true)
    expect(checkCondition({ votes: 2 }, ctx)).toBe(true)
    expect(checkCondition({ votes: 3 }, ctx)).toBe(false)
  })
})

describe('party size, run tags and combining', () => {
  it('checks the party size', () => {
    expect(checkCondition({ party: 2 }, makeTestContext([mira, bram]))).toBe(true)
    expect(checkCondition({ party: 3 }, makeTestContext([mira, bram]))).toBe(false)
  })

  it('checks tags the quest picked up earlier', () => {
    const ctx = makeTestContext([mira])
    expect(checkCondition({ hasTag: 'wolf_friends' }, ctx)).toBe(false)
    ctx.run.tags = ['wolf_friends']
    expect(checkCondition({ hasTag: 'wolf_friends' }, ctx)).toBe(true)
  })

  it('combines with all, any and not', () => {
    const ctx = makeTestContext([mira])
    const yes = { party: 1 }
    const no = { party: 4 }
    expect(checkCondition({ all: [yes, no] }, ctx)).toBe(false)
    expect(checkCondition({ any: [yes, no] }, ctx)).toBe(true)
    expect(checkCondition({ not: no }, ctx)).toBe(true)
  })
})

describe('isKnownCondition', () => {
  it('knows the conditions in the table, and nothing else', () => {
    expect(isKnownCondition({ statChance: 'AGI' })).toBe(true)
    expect(isKnownCondition({ moonPhase: 'full' })).toBe(false)
    // Quest's class names ("cleric") were turned into stat checks when the events were copied.
    expect(isKnownCondition('cleric')).toBe(false)
  })
})

describe('the order of the dice rolls', () => {
  // Saved quests depend on the dice rolling in the same order every time.
  const strong = makeTestAdventurer({ id: 'a1', name: 'Mira', stats: { ...stats, strength: 9 } })
  const weak = makeTestAdventurer({ id: 'a2', name: 'Bram', stats: { ...stats, strength: 1 } })

  it('rolls a stat roll first, and picks a "random" who after', () => {
    for (let seed = 1; seed < 40; seed++) {
      const ctx = makeTestContext([strong, weak], seed)
      const dice = new SeededDice(seed)
      const roll = dice.next()
      const best = dice.pickFrom([strong, weak]).stats.strength
      const expected = roll < Math.min(0.95, Math.max(0.05, 0.6 + 0.1 * (best - 5)))
      expect(checkCondition({ stat: 'STR', atLeast: 5, who: 'random' }, ctx, 'rolled')).toBe(expected)
      expect(ctx.dice.seed).toBe(dice.seed)
    }
  })

  it('rolls once for a coin flip, and not at all for a sure stat check', () => {
    const ctx = makeTestContext([strong], 4)
    const start = ctx.dice.seed
    checkCondition({ stat: 'STR', atLeast: 5 }, ctx)
    expect(ctx.dice.seed).toBe(start)
    checkCondition({ chance: 0.5 }, ctx)
    expect(ctx.dice.seed).toBe(seedAfterRolls(4, 1))
  })

  /** The seed dice started from `seed` have after this many rolls. */
  function seedAfterRolls(seed: number, rolls: number): number {
    const dice = new SeededDice(seed)
    for (let i = 0; i < rolls; i++) dice.next()
    return dice.seed
  }
})

describe('statChanceOf and statRollChanceOf', () => {
  it('work out 0 from an unknown stat code', () => {
    const ctx = makeTestContext([mira])
    expect(statChanceOf({ statChance: 'ZZZ', base: 0, perPoint: 0.1 }, ctx)).toBe(0)
    expect(statRollChanceOf({ stat: 'ZZZ', atLeast: 0 }, ctx)).toBe(0.6)
  })

  it('keep a statChance between 0 and 1', () => {
    const ctx = makeTestContext([mira])
    expect(statChanceOf({ statChance: 'FAI', base: 0.5, perPoint: 0.5 }, ctx)).toBe(1)
    expect(statChanceOf({ statChance: 'FAI', base: -5, perPoint: 0 }, ctx)).toBe(0)
    expect(statChanceOf({ statChance: 'FAI', base: 0, perPoint: 0.1 }, ctx)).toBeCloseTo(0.6)
  })
})
