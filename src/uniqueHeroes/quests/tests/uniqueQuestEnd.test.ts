import { describe, expect, it } from 'vitest'
import { playBattle } from '../../../battle/tests/testBattlePlayer'
import { findAdventurer } from '../../../heroes/adventurers'
import { mira } from '../../../quests/tests/testQuest'
import type { GameState } from '../../../core/gameState'
import { newUniqueAdventurer, progressOf, withProgress } from '../../uniqueHeroes'
import { stepOnInChain } from '../uniqueQuestEnd'
import { advance, continueAfterBattle, readyGame, startTest, TEST_QUEST } from './testUniqueQuest'

/** The quest at its battle, with the battle ended as won or lost (and its lines, as the battle rules write them). */
const battleEnded = (result: 'won' | 'lost', fallen: string | null = null): GameState => {
  const atFight = advance(startTest(readyGame()), 0)
  const quest = atFight.activeQuest!
  const units = quest.battle!.units.map((unit) => (unit.id === fallen ? { ...unit, hp: 0 } : unit))
  const hp = fallen ? { ...quest.hp, [fallen]: 0 } : quest.hp
  return { ...atFight, activeQuest: { ...quest, hp, battle: { ...quest.battle!, units, result }, outcome: ['It ended.'] } }
}

describe('after a set battle', () => {
  it('goes on to the battle scene’s next scene once it’s won', () => {
    const quest = continueAfterBattle(battleEnded('won')).activeQuest!
    expect(quest.unique!.scene).toBe('bye')
    expect(quest.battle).toBeNull()
    expect(quest.outcome).toBeNull()
  })

  it('wins on the grid too (played by the test player), and the quest goes on', () => {
    const atFight = advance(startTest(readyGame()), 0)
    const played = playBattle(atFight)
    expect(played.activeQuest!.battle!.result).toBe('won')
    expect(continueAfterBattle(played).activeQuest!.unique!.scene).toBe('bye')
  })

  it('fails the quest once it’s lost: she leaves as she was, nothing is paid, and it can be tried again', () => {
    const before = readyGame()
    const after = continueAfterBattle(battleEnded('lost', 'noelani'))
    expect(after.activeQuest).toBeNull()
    expect(after.questResult).toMatchObject({ name: TEST_QUEST.name, cameHome: false, copper: 0, fallenHero: 'Noelani' })
    expect(findAdventurer(after.adventurers, 'noelani')).toBeUndefined()
    expect(after.copper).toBe(before.copper)
    expect(progressOf(after, 'noelani')).toEqual(progressOf(before, 'noelani'))
    expect(startTest(after).activeQuest!.unique!.scene).toBe('hello')
  })
})

describe('winning her quest', () => {
  it('pays the reward and makes her join for good after the last quest of her chain, with the experience she earned', () => {
    const won = advance(continueAfterBattle(battleEnded('won')))
    expect(won.activeQuest).toBeNull()
    expect(won.questResult).toMatchObject({ name: TEST_QUEST.name, cameHome: true, copper: TEST_QUEST.reward.copper, recruitedHero: 'Noelani' })
    const noelani = findAdventurer(won.adventurers, 'noelani')!
    expect(noelani.experience).toBe(TEST_QUEST.reward.experience)
    expect(findAdventurer(won.adventurers, mira.id)!.experience).toBe(TEST_QUEST.reward.experience)
    expect(progressOf(won, 'noelani')).toEqual({ questsDone: 1, recruited: true, hero: null })
  })
})

describe('stepOnInChain', () => {
  it('keeps her off the roster with what she earned until the next quest of a longer chain', () => {
    const noelani = { ...newUniqueAdventurer('noelani'), experience: 9 }
    const state = { ...readyGame(), adventurers: [...readyGame().adventurers, noelani] }
    const after = stepOnInChain(state, 'noelani', ['noelani-1', 'noelani-2'])
    expect(findAdventurer(after.adventurers, 'noelani')).toBeUndefined()
    expect(progressOf(after, 'noelani')).toEqual({ questsDone: 1, recruited: false, hero: noelani })
  })

  it('makes her join once the chain is done', () => {
    const noelani = newUniqueAdventurer('noelani')
    const state = withProgress({ ...readyGame(), adventurers: [noelani] }, 'noelani', { questsDone: 1, recruited: false, hero: null })
    const after = stepOnInChain(state, 'noelani', ['noelani-1', 'noelani-2'])
    expect(findAdventurer(after.adventurers, 'noelani')).toBeDefined()
    expect(progressOf(after, 'noelani')).toEqual({ questsDone: 2, recruited: true, hero: null })
  })
})
