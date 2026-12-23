import { describe, expect, it } from 'vitest'
import { continueQuest, isOnQuest, LOOT_CHANCE, MAX_PARTY, pickChoice, startQuest } from '../questRun'
import { makeTestEvent, makeTestLibrary } from '../story/tests/testStory'
import { bram, gameWith, mira, playToTheEnd, startWith } from './testQuest'

// questRun.ts only gathers the quest stages from their own files, and each
// stage has its own tests beside it. These tests play whole quests through it.

const fork = makeTestEvent({
  id: 'fork',
  choices: [
    { label: 'Rest', tags: ['cautious'], chosen: ['{voters} rest.', { stat: 'STR', add: 1 }] },
    { label: 'Gamble', tags: ['risky'], chosen: [{ if: { chance: 0.5 }, then: [{ copper: 100 }], else: [{ hurt: 2 }] }] },
  ],
})
const wolves = makeTestEvent({ id: 'wolves', choices: [{ label: 'Fight', tags: ['brave'], chosen: ['Grr.', { spawn: 'bone_hound' }] }] })
const library = makeTestLibrary({ events: [fork, wolves] })

describe('questRun', () => {
  it('passes on every stage and number the rest of the game uses', () => {
    for (const rule of [startQuest, pickChoice, continueQuest, isOnQuest]) expect(typeof rule).toBe('function')
    expect(MAX_PARTY).toBeGreaterThan(0)
    expect(LOOT_CHANCE).toBeGreaterThan(0)
  })

  it('lets up to 8 adventurers go on one quest', () => {
    expect(MAX_PARTY).toBe(8)
    expect(LOOT_CHANCE).toBeGreaterThan(0)
  })

  it('plays a whole quest, from the board to coming home', () => {
    const state = gameWith([mira, bram], library)
    const ended = playToTheEnd(startWith(state, ['a1', 'a2'], library), library)
    expect(ended.activeQuest).toBeNull()
    expect(ended.questResult?.name).toBe(state.questOffers[0].name)
    expect(ended.questOffers).toHaveLength(state.questOffers.length - 1)
  })

  it('plays out the same way twice from the same game', () => {
    const play = () => playToTheEnd(startWith(gameWith([mira, bram], library), ['a1', 'a2'], library), library)
    expect(play()).toEqual(play())
  })
})
