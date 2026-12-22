import { describe, expect, it } from 'vitest'
import { everyoneFell, isOnQuest, storyRunOf } from '../activeQuest'
import { makeTestLibrary } from '../story/tests/testStory'
import { makeTestContext } from '../story/tests/testContext'
import { bram, gameWith, mira, startWith } from './testQuest'

const library = makeTestLibrary()

describe('isOnQuest', () => {
  it('is true for party members while the quest is under way', () => {
    const state = startWith(gameWith([mira, bram], library), ['a1'], library)
    expect(isOnQuest(state, 'a1')).toBe(true)
    expect(isOnQuest(state, 'a2')).toBe(false)
  })

  it('is false for everyone when no quest is under way', () => {
    expect(isOnQuest(gameWith([mira], library), 'a1')).toBe(false)
  })
})

describe('everyoneFell', () => {
  it('is true only when every party member is at 0 HP', () => {
    const run = makeTestContext([mira, bram]).run
    expect(everyoneFell(run)).toBe(false)
    expect(everyoneFell({ ...run, hp: { a1: 0, a2: 5 } })).toBe(false)
    expect(everyoneFell({ ...run, hp: { a1: 0, a2: 0 } })).toBe(true)
  })

  it('counts a party member with no HP written down as fallen', () => {
    expect(everyoneFell({ ...makeTestContext([mira]).run, hp: {} })).toBe(true)
  })
})

describe('storyRunOf', () => {
  it('keeps just the parts of a quest that story effects change', () => {
    const quest = startWith(gameWith([mira], library), ['a1'], library).activeQuest!
    expect(Object.keys(storyRunOf(quest)).sort()).toEqual(['hp', 'nextFight', 'party', 'reward', 'statBonus', 'supplies', 'tags'])
    expect(storyRunOf(quest).hp).toBe(quest.hp)
  })
})
