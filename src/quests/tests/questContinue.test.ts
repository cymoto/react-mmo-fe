import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../core/actions'
import { isBattleStop } from '../battleStop'
import { continueQuest } from '../questContinue'
import { makeTestEvent, makeTestLibrary } from '../story/tests/testStory'
import { bram, continueOn, gameWith, mira, pickAt, playToTheEnd, startWith, youWith } from './testQuest'

const fork = makeTestEvent({ id: 'fork', choices: [{ label: 'Rest', tags: ['cautious'], chosen: ['You rest.'] }] })
const wolves = makeTestEvent({ id: 'wolves', choices: [{ label: 'Fight', tags: ['brave'], chosen: ['Grr.'] }] })
const library = makeTestLibrary({ events: [fork, wolves] })

const started = () => startWith(gameWith([mira, bram], library), ['a1', 'a2'], library)

describe('continueQuest', () => {
  it('waits until a choice has been made', () => {
    const state = started()
    expect(continueOn(state, library)).toBe(state)
  })

  it('moves to the next stop, never the same scene twice while there are fresh ones', () => {
    const quest = continueOn(pickAt(started(), 0), library).activeQuest!
    expect(quest.stopsDone).toBe(1)
    expect(quest.outcome).toBeNull()
    expect(quest.usedGroups).toHaveLength(2)
    expect(new Set(quest.usedGroups).size).toBe(2)
  })

  it('starts the battle at the last stop', () => {
    let state = started()
    while (!isBattleStop(state.activeQuest!.stopsDone + 1, state.activeQuest!.stops)) state = continueOn(pickAt(state, 0), library)
    const atBattle = continueOn(pickAt(state, 0), library).activeQuest!
    expect(atBattle.battle?.result).toBe('fighting')
    expect(atBattle.stopsDone).toBe(atBattle.stops - 1)
  })

  it('reuses scenes once every event was met, so a short library still finishes', () => {
    const offer = gameWith([mira, bram], library).questOffers[0]
    const ended = playToTheEnd(started(), library)
    expect(ended.activeQuest).toBeNull()
    expect(ended.questResult?.name).toBe(offer.name)
  })

  it('comes home at once when everyone has fallen, even before the last stop', () => {
    const state = started()
    const fallen = { ...state, activeQuest: { ...state.activeQuest!, hp: { a1: 0, a2: 0 } } }
    const ended = continueOn(pickAt(fallen, 0), library)
    expect(ended.activeQuest).toBeNull()
    expect(ended.questResult?.cameHome).toBe(false)
  })

  it('comes home at once, failed, when your own character has fallen, even with others standing', () => {
    const state = startWith(youWith([mira], library), ['a1'], library)
    const quest = state.activeQuest!
    const fallen = { ...state, activeQuest: { ...quest, hp: { ...quest.hp, a3: 0 } } }
    const ended = continueOn(pickAt(fallen, 0), library)
    expect(ended.activeQuest).toBeNull()
    expect(ended.questResult).toMatchObject({ cameHome: false, fallenHero: 'Rook' })
  })

  it('does nothing for another quest’s id', () => {
    const picked = pickAt(started(), 0)
    expect(continueQuest(picked, { type: 'continueQuest', quest: 'q99', player: LOCAL_PLAYER }, library)).toBe(picked)
  })
})
