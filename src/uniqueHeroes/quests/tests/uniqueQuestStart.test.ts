import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../../core/actions'
import { heroMaxHp } from '../../../gear/gear'
import { findAdventurer } from '../../../heroes/adventurers'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { mira, rook } from '../../../quests/tests/testQuest'
import { newUniqueAdventurer, withProgress } from '../../uniqueHeroes'
import { startUniqueQuest } from '../uniqueQuestStart'
import { readyGame, startTest, TEST_BOOK, TEST_QUEST } from './testUniqueQuest'

describe('startUniqueQuest', () => {
  it('starts her quest at its first scene, with nothing to read yet', () => {
    const quest = startTest(readyGame()).activeQuest!
    expect(quest.id).toBe(TEST_QUEST.id)
    expect(quest.name).toBe(TEST_QUEST.name)
    expect(quest.unique).toEqual({ heroId: 'noelani', questId: TEST_QUEST.id, scene: 'hello', notes: [] })
    expect(quest.battle).toBeNull()
    expect(quest.outcome).toBeNull()
    expect(quest.reward).toEqual(TEST_QUEST.reward)
  })

  it('takes her along as a guest on the roster, second after your own character, so you control her', () => {
    const state = startTest(readyGame())
    expect(state.activeQuest!.party).toEqual([rook.id, 'noelani', mira.id])
    const noelani = findAdventurer(state.adventurers, 'noelani')!
    expect(noelani.uniqueHeroId).toBe('noelani')
    expect(state.activeQuest!.hp.noelani).toBe(heroMaxHp(noelani))
  })

  it('takes the kingdom’s supplies, like any quest, and hides the last quest’s result', () => {
    const before = { ...readyGame(), questResult: { name: 'old', cameHome: true, copper: 1, experience: 1, loot: null, helpedVillage: null, clearedCamp: null, fallenHero: null } }
    const state = startTest({ ...before, map: { ...before.map, supplies: { ...before.map.supplies, arrows: 5 } } })
    expect(state.activeQuest!.supplies.arrows).toBe(5)
    expect(state.map.supplies.arrows).toBe(0)
    expect(state.questResult).toBeNull()
  })

  it('brings her back as she was after her last quest of the chain, if there was one', () => {
    const kept = { ...newUniqueAdventurer('noelani'), level: 3 }
    const state = startTest(withProgress(readyGame(), 'noelani', { questsDone: 0, recruited: false, hero: kept }))
    expect(findAdventurer(state.adventurers, 'noelani')!.level).toBe(3)
  })

  it('lets her go alone with nobody picked, even with no character of your own yet', () => {
    const state = startTest({ ...readyGame(), adventurers: [], playerHeroId: null }, [])
    expect(state.activeQuest!.party).toEqual(['noelani'])
  })

  it('does nothing while a quest is under way, or for a quest that isn’t her next one', () => {
    const onQuest = startTest(readyGame())
    expect(startTest(onQuest)).toBe(onQuest)
    const state = readyGame()
    expect(startUniqueQuest(state, { type: 'startUniqueQuest', quest: 'nope', party: [], player: LOCAL_PLAYER }, TEST_BOOK)).toBe(state)
    const joined = withProgress(state, 'noelani', { questsDone: 1, recruited: true, hero: null })
    expect(startTest(joined)).toBe(joined)
  })

  it('does nothing with a party that isn’t valid, like someone not hired', () => {
    const state = readyGame()
    expect(startTest(state, ['a99'])).toBe(state)
    expect(startTest(state, [makeTestAdventurer({ id: 'a7' }).id])).toBe(state)
  })
})
