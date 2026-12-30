import { describe, expect, it } from 'vitest'
import { heroMaxHp } from '../../../gear/gear'
import { findAdventurer } from '../../../heroes/adventurers'
import { mira, rook } from '../../../quests/tests/testQuest'
import { LOCAL_PLAYER } from '../../../core/actions'
import { advanceUniqueQuest, nextScenesOf } from '../questScenes'
import { advance, readyGame, startTest, TEST_BOOK, TEST_QUEST } from './testUniqueQuest'

describe('nextScenesOf', () => {
  it('lists where each choice goes, or the one next scene (null: the end)', () => {
    expect(nextScenesOf(TEST_QUEST.scenes.hello)).toEqual(['fight', 'climb', null])
    expect(nextScenesOf(TEST_QUEST.scenes.climb)).toEqual(['fight'])
    expect(nextScenesOf(TEST_QUEST.scenes.fight)).toEqual(['bye'])
    expect(nextScenesOf(TEST_QUEST.scenes.bye)).toEqual([null])
  })
})

describe('advanceUniqueQuest', () => {
  it('goes where the picked choice leads', () => {
    expect(advance(startTest(readyGame()), 1).activeQuest!.unique!.scene).toBe('climb')
  })

  it('goes on to the next scene from a scene with no choices', () => {
    const atClimb = advance(startTest(readyGame()), 1)
    expect(advance(atClimb).activeQuest!.unique!.scene).toBe('fight')
  })

  it('does nothing without a choice (or with a choice it doesn’t have) at a scene with choices', () => {
    const state = startTest(readyGame())
    expect(advance(state)).toBe(state)
    expect(advance(state, 7)).toBe(state)
  })

  it('runs a choice’s HP change on everyone standing, never below 1, and says so at the next scene', () => {
    const state = startTest(readyGame())
    const hurt = { ...state, activeQuest: { ...state.activeQuest!, hp: { ...state.activeQuest!.hp, [mira.id]: 2 } } }
    const quest = advance(hurt, 1).activeQuest!
    expect(quest.hp[mira.id]).toBe(1)
    expect(quest.hp[rook.id]).toBe(heroMaxHp(rook) - 3)
    expect(quest.unique!.notes).toEqual(['Ouch.', 'Everyone loses 3 HP.'])
  })

  it('clears the notes at the scene after', () => {
    const atClimb = advance(startTest(readyGame()), 1)
    expect(advance(atClimb).activeQuest!.unique!.notes).toEqual([])
  })

  it('wins the quest when a choice leads nowhere, with the reward it changed', () => {
    const before = startTest(readyGame())
    const after = advance(before, 2)
    expect(after.activeQuest).toBeNull()
    expect(after.questResult!.cameHome).toBe(true)
    expect(after.questResult!.copper).toBe(TEST_QUEST.reward.copper + 50)
    expect(after.copper - before.copper).toBe(BigInt(TEST_QUEST.reward.copper + 50))
  })

  it('sets up a set battle on reaching a battle scene, and refuses to go on while it’s on', () => {
    const atFight = advance(startTest(readyGame()), 0)
    const quest = atFight.activeQuest!
    expect(quest.unique!.scene).toBe('fight')
    expect(quest.battle).not.toBeNull()
    expect(quest.villain).toBe('Bob’s gang')
    expect(advance(atFight)).toBe(atFight)
  })

  it('does nothing for another quest’s id', () => {
    const state = advance(startTest(readyGame()), 1)
    expect(advanceUniqueQuest(state, { type: 'advanceUniqueQuest', quest: 'q9', player: LOCAL_PLAYER }, TEST_BOOK)).toBe(state)
  })

  it('keeps her on the roster while the quest goes on', () => {
    const atClimb = advance(startTest(readyGame()), 1)
    expect(findAdventurer(atClimb.adventurers, 'noelani')).toBeDefined()
  })
})
