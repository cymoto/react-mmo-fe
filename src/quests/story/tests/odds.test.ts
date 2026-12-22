import { describe, expect, it } from 'vitest'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { choiceOdds, describeOdds } from '../odds'
import type { StoryChoice } from '../types'
import { makeTestContext } from './testContext'

const stats = { strength: 1, intelligence: 1, agility: 1, wisdom: 1, faith: 1, toughness: 1 }
const bill = makeTestAdventurer({ id: 'a1', name: 'Bill', stats: { ...stats, strength: 5 } })
const tess = makeTestAdventurer({ id: 'a2', name: 'Tess', stats: { ...stats, strength: 2 } })

/** A choice whose result hangs on this check. */
const choiceIf = (check: Record<string, unknown>): StoryChoice => ({ label: 'Try', tags: [], chosen: [{ if: check, then: ['Yes.'], else: ['No.'] }] })

describe('choiceOdds', () => {
  it('a stat roll names who rolls it (the best at that stat), their stat, and the chance', () => {
    const odds = choiceOdds(choiceIf({ statChance: 'STR', base: 0, perPoint: 0.1 }), makeTestContext([tess, bill]))
    expect(odds).toEqual({ chance: 0.5, who: 'Bill', stat: 'STR', value: 5 })
    expect(describeOdds(odds!)).toBe('Bill, 5 STR, 50% success chance')
  })

  it('a stat check is a roll: 60% at the needed stat, 10% more or less for each point over or under', () => {
    const ctx = makeTestContext([tess, bill])
    expect(choiceOdds(choiceIf({ stat: 'STR', atLeast: 5 }), ctx)).toEqual({ chance: 0.6, who: 'Bill', stat: 'STR', value: 5 })
    expect(choiceOdds(choiceIf({ stat: 'STR', atLeast: 7 }), ctx)!.chance).toBeCloseTo(0.4)
    expect(choiceOdds(choiceIf({ stat: 'STR', atLeast: 3 }), ctx)!.chance).toBeCloseTo(0.8)
  })

  it('a stat roll never goes below 5% or above 95%', () => {
    const ctx = makeTestContext([bill])
    expect(choiceOdds(choiceIf({ stat: 'STR', atLeast: 20 }), ctx)).toMatchObject({ chance: 0.05 })
    expect(choiceOdds(choiceIf({ stat: 'STR', atLeast: 1 }), ctx)).toMatchObject({ chance: 0.95 })
  })

  it('an "at most" stat check stays sure or hopeless', () => {
    const ctx = makeTestContext([bill])
    expect(choiceOdds(choiceIf({ stat: 'STR', atMost: 5 }), ctx)).toMatchObject({ chance: 1 })
    expect(choiceOdds(choiceIf({ stat: 'STR', atMost: 4 }), ctx)).toMatchObject({ chance: 0 })
  })

  it('a plain coin flip has a chance but nobody to name', () => {
    const odds = choiceOdds(choiceIf({ chance: 0.25 }), makeTestContext([bill]))
    expect(odds).toEqual({ chance: 0.25 })
    expect(describeOdds(odds!)).toBe('25% success chance')
  })

  it('both checks must pass for "all"', () => {
    const odds = choiceOdds(choiceIf({ all: [{ chance: 0.5 }, { stat: 'STR', atLeast: 5 }] }), makeTestContext([bill]))
    expect(odds).toMatchObject({ chance: 0.3, who: 'Bill' })
  })

  it('shows nothing for a choice that always goes the same way', () => {
    expect(choiceOdds({ label: 'Rest', tags: [], chosen: ['You rest.'] }, makeTestContext([bill]))).toBeNull()
    // In single player the whole party always agrees, so a vote check is no gamble.
    expect(choiceOdds(choiceIf({ unanimous: true }), makeTestContext([bill]))).toBeNull()
  })

  it('names who an effect picks for its stat, even with no roll', () => {
    const choice: StoryChoice = { label: 'Send your strongest', tags: [], chosen: [{ hurt: 3, to: 'best_STR' }] }
    const odds = choiceOdds(choice, makeTestContext([tess, bill]))
    expect(odds).toEqual({ chance: 1, who: 'Bill', stat: 'STR', value: 5, noCheck: true })
    expect(describeOdds(odds!)).toBe('Bill, 5 STR')
  })
})

describe('choiceOdds for a "best_" target with no check', () => {
  it('names nobody for a stat code the game doesn’t know', () => {
    const choice: StoryChoice = { label: 'Go', tags: [], chosen: [{ hurt: 1, to: 'best_ZZZ' }] }
    expect(choiceOdds(choice, makeTestContext([bill, tess]))).toBeNull()
  })

  it('names the best at the stat, with no percent', () => {
    const choice: StoryChoice = { label: 'Go', tags: [], chosen: ['Off they go.', { hurt: 1, to: 'best_STR' }] }
    const odds = choiceOdds(choice, makeTestContext([tess, bill]))!
    expect(odds).toEqual({ chance: 1, who: 'Bill', stat: 'STR', value: 5, noCheck: true })
    expect(describeOdds(odds)).toBe('Bill, 5 STR')
  })
})
