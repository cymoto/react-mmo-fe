import { describe, expect, it } from 'vitest'
import { createNewGame } from '../../../core/gameState'
import { withProgress } from '../../uniqueHeroes'
import { nextQuestFor, questChainIds, questChainOf, UNIQUE_QUESTS, uniqueQuestsOnOffer } from '../questBook'
import { TEST_QUEST } from './testUniqueQuest'

describe('the quest files', () => {
  it('are all in the book by themselves, Noelani’s first one among them', () => {
    expect(UNIQUE_QUESTS['noelani-1']?.heroId).toBe('noelani')
    expect(UNIQUE_QUESTS['noelani-1']?.step).toBe(1)
  })

  it('has Vairess’s first one too (n: one quest, 400 copper and 60 experience)', () => {
    expect(UNIQUE_QUESTS['vairess-1']?.heroId).toBe('vairess')
    expect(UNIQUE_QUESTS['vairess-1']?.step).toBe(1)
    expect(UNIQUE_QUESTS['vairess-1']?.reward).toEqual({ copper: 400, experience: 60 })
  })
})

describe('questChainOf', () => {
  it('is the hero’s quests in step order, however the book lists them', () => {
    const book = { c: { ...TEST_QUEST, id: 'c', step: 3 }, a: { ...TEST_QUEST, id: 'a', step: 1 }, b: { ...TEST_QUEST, id: 'b', step: 2 } }
    expect(questChainOf('noelani', book).map((quest) => quest.id)).toEqual(['a', 'b', 'c'])
    expect(questChainIds('noelani', book)).toEqual(['a', 'b', 'c'])
  })

  it('starts with noelani-1 in the real book', () => {
    expect(questChainIds('noelani')[0]).toBe('noelani-1')
  })
})

describe('nextQuestFor', () => {
  it('is the first quest of the chain in a new game (it’s on the board from the start, n)', () => {
    expect(nextQuestFor(createNewGame(0), 'noelani')?.id).toBe('noelani-1')
  })

  it('is the next one once some are done, and none once the chain is done or she has joined', () => {
    const chain = questChainIds('noelani')
    expect(nextQuestFor(withProgress(createNewGame(0), 'noelani', { questsDone: chain.length, recruited: false, hero: null }), 'noelani')).toBeNull()
    expect(nextQuestFor(withProgress(createNewGame(0), 'noelani', { questsDone: 0, recruited: true, hero: null }), 'noelani')).toBeNull()
  })
})

describe('uniqueQuestsOnOffer', () => {
  it('lists each unique hero’s next quest, and drops it once they’ve joined', () => {
    expect(uniqueQuestsOnOffer(createNewGame(0)).map((quest) => quest.id)).toEqual(['noelani-1', 'vairess-1', 'penelope-1'])
    const noelaniJoined = withProgress(createNewGame(0), 'noelani', { questsDone: 1, recruited: true, hero: null })
    expect(uniqueQuestsOnOffer(noelaniJoined).map((quest) => quest.id)).toEqual(['vairess-1', 'penelope-1'])
  })
})
