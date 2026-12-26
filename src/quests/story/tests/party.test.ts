import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { bestAt, partyMembers, partyWords } from '../party'
import { makeTestContext } from './testContext'

const stats = { strength: 1, intelligence: 1, agility: 1, wisdom: 1, faith: 1, toughness: 1 }
const mira = makeTestAdventurer({ id: 'a1', name: 'Mira', stats: { ...stats, faith: 6 } })
const bram = makeTestAdventurer({ id: 'a2', name: 'Bram', stats: { ...stats, strength: 5 } })
const tess = makeTestAdventurer({ id: 'a3', name: 'Tess', stats: { ...stats, agility: 4 } })

describe('partyMembers', () => {
  it('adds the quest bonuses to each member\'s stats', () => {
    const ctx = makeTestContext([mira, bram])
    ctx.run.statBonus = { a2: { strength: 3 } }
    const [first, second] = partyMembers(ctx)
    expect(first.stats.strength).toBe(1)
    expect(second.stats.strength).toBe(8)
  })

  it('counts the points of the amulet a member wears, in their stats and their most HP', () => {
    const withAmulet = { ...bram, gear: { weapon: null, armor: null, amulet: { tier: 'silver' as const, points: { toughness: 3 } } } }
    const [member] = partyMembers(makeTestContext([withAmulet]))
    expect(member.stats.toughness).toBe(4)
    expect(member.maxHp).toBeGreaterThan(partyMembers(makeTestContext([bram]))[0].maxHp)
  })

  it('never lets a stat drop below 0', () => {
    const ctx = makeTestContext([mira])
    ctx.run.statBonus = { a1: { faith: -20 } }
    expect(partyMembers(ctx)[0].stats.faith).toBe(0)
  })
})

describe('bestAt', () => {
  it('is the member with the highest of that stat', () => {
    expect(bestAt(partyMembers(makeTestContext([mira, bram, tess])), 'strength')?.name).toBe('Bram')
  })
})

describe('partyWords', () => {
  it('names the whole party for {voters}, one member picked at random for {voter}, and the best at each stat', () => {
    const words = partyWords(makeTestContext([mira, bram, tess]))
    expect(words.voters).toBe('Mira, Bram and Tess')
    expect(['Mira', 'Bram', 'Tess']).toContain(words.voter)
    expect(words.best_FAI).toBe('Mira')
    expect(words.best_STR).toBe('Bram')
    expect(words.best_AGI).toBe('Tess')
  })

  it('the order the party was picked in makes no difference to who {voter} can be', () => {
    const seen = new Set<string>()
    for (let seed = 1; seed <= 20; seed++) seen.add(partyWords(makeTestContext([mira, bram, tess], seed)).voter)
    expect(seen.size).toBeGreaterThan(1)
  })

  it('reads "Mira and Bram" for two', () => {
    expect(partyWords(makeTestContext([mira, bram])).voters).toBe('Mira and Bram')
  })
})
