import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { checkCondition, isKnownCondition } from '../conditions'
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
