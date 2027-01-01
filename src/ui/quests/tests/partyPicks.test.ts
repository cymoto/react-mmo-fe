import { describe, expect, it } from 'vitest'
import type { Adventurer } from '../../../heroes/adventurers'
import { MAX_PARTY } from '../../../config/quests'
import { partyToSend, startingPicks, stillHired, togglePick } from '../partyPicks'

describe('togglePick', () => {
  it('adds someone not picked at the end', () => {
    expect(togglePick(['a1'], 'a2')).toEqual(['a1', 'a2'])
  })

  it('takes out someone already picked', () => {
    expect(togglePick(['a1', 'a2'], 'a1')).toEqual(['a2'])
  })
})

describe('stillHired', () => {
  it('drops picks who have since been dismissed, keeping the order', () => {
    const roster = [{ id: 'a3' }, { id: 'a1' }] as Adventurer[]
    expect(stillHired(['a1', 'a2', 'a3'], roster)).toEqual(['a1', 'a3'])
  })
})

describe('startingPicks', () => {
  const roster = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `a${i + 1}` }) as Adventurer)

  it('picks everyone when they all fit in one party (4 or fewer)', () => {
    expect(startingPicks(roster(3), 4)).toEqual(['a1', 'a2', 'a3'])
    expect(startingPicks(roster(4), 4)).toEqual(['a1', 'a2', 'a3', 'a4'])
  })

  it('picks a whole roster of 8 for a quest party, since 8 fit', () => {
    expect(startingPicks(roster(8), MAX_PARTY)).toHaveLength(8)
    expect(startingPicks(roster(9), MAX_PARTY)).toEqual([])
  })

  it('picks nobody when there are more than fit, so you choose', () => {
    expect(startingPicks(roster(5), 4)).toEqual([])
  })
})

describe('partyToSend', () => {
  it('puts your own character first when they are going', () => {
    expect(partyToSend(['a1', 'a2'], 'you', true)).toEqual(['you', 'a1', 'a2'])
  })

  it('leaves your own character home when they are not going', () => {
    expect(partyToSend(['a1'], 'you', false)).toEqual(['a1'])
  })

  it('is just the picks in a game with no character of your own yet', () => {
    expect(partyToSend(['a1'], undefined, true)).toEqual(['a1'])
  })
})
