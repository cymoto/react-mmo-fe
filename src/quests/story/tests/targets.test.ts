import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { findTargets, isKnownTarget, membersNamed } from '../targets'
import { makeTestContext } from './testContext'

const stats = { strength: 1, intelligence: 1, agility: 1, wisdom: 1, faith: 1, toughness: 1 }
const mira = makeTestAdventurer({ id: 'a1', name: 'Mira', stats: { ...stats, faith: 6 } })
const bram = makeTestAdventurer({ id: 'a2', name: 'Bram', stats: { ...stats, strength: 5 } })

describe('findTargets', () => {
  it('gives the whole party for party, voters and you, and nobody for nonvoters', () => {
    const ctx = makeTestContext([mira, bram])
    expect(findTargets('party', ctx)).toEqual(['a1', 'a2'])
    expect(findTargets('voters', ctx)).toEqual(['a1', 'a2'])
    expect(findTargets('you', ctx)).toEqual(['a1', 'a2'])
    expect(findTargets('nonvoters', ctx)).toEqual([])
  })

  it('has no party leader: host is not a target', () => {
    expect(findTargets('host', makeTestContext([bram, mira]))).toEqual([])
  })

  it('gives one member for random and random_voter', () => {
    const ctx = makeTestContext([mira, bram])
    expect(findTargets('random', ctx)).toHaveLength(1)
    expect(findTargets('random_voter', ctx)).toHaveLength(1)
  })

  it('gives the highest Strength for strongest and the lowest HP share for weakest', () => {
    const ctx = makeTestContext([mira, bram])
    ctx.run.hp.a1 = 1
    expect(findTargets('strongest', ctx)).toEqual(['a2'])
    expect(findTargets('weakest', ctx)).toEqual(['a1'])
  })

  it('gives the member best at a stat for best_FAI and friends (these replaced Quest\'s classes)', () => {
    const ctx = makeTestContext([mira, bram])
    expect(findTargets('best_FAI', ctx)).toEqual(['a1'])
    expect(findTargets('best_STR', ctx)).toEqual(['a2'])
  })

  it('defaults to the party when no target is given', () => {
    expect(findTargets(undefined, makeTestContext([mira, bram]))).toEqual(['a1', 'a2'])
  })
})

describe('isKnownTarget', () => {
  it('knows the targets in the table and best_ with a stat code', () => {
    expect(isKnownTarget('weakest')).toBe(true)
    expect(isKnownTarget('best_WIS')).toBe(true)
    expect(isKnownTarget('best_LUCK')).toBe(false)
    expect(isKnownTarget('pirate')).toBe(false)
  })
})

describe('membersNamed', () => {
  it('gives the party members a target names, as members with their names and stats', () => {
    const ctx = makeTestContext([mira, bram])
    expect(membersNamed('best_FAI', ctx).map((member) => member.name)).toEqual(['Mira'])
    expect(membersNamed('strongest', ctx)[0].stats.strength).toBe(5)
  })

  it('gives the whole party, in pick order, when no target is given', () => {
    expect(membersNamed(undefined, makeTestContext([bram, mira])).map((member) => member.id)).toEqual(['a2', 'a1'])
  })

  it('gives nobody for an unknown target', () => {
    expect(membersNamed('pirate', makeTestContext([mira, bram]))).toEqual([])
  })
})
