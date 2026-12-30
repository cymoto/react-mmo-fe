import { describe, expect, it } from 'vitest'
import { createNewGame } from '../../../core/gameState'
import { UNIQUE_HEROES, UNIQUE_HERO_IDS } from '../../../config/uniqueHeroes'
import { withProgress } from '../../uniqueHeroes'
import { nextQuestFor, UNIQUE_QUESTS, uniqueQuestsOnOffer } from '../questBook'

describe('the quest book', () => {
  it('has every quest each unique hero’s chain lists, each one theirs', () => {
    for (const heroId of UNIQUE_HERO_IDS) {
      for (const questId of UNIQUE_HEROES[heroId].questChain) {
        expect(UNIQUE_QUESTS[questId]?.heroId).toBe(heroId)
        expect(UNIQUE_QUESTS[questId]?.id).toBe(questId)
      }
    }
  })
})

describe('nextQuestFor', () => {
  it('is the first quest of the chain in a new game (it’s on the board from the start, n)', () => {
    expect(nextQuestFor(createNewGame(0), 'noelani')?.id).toBe('noelani-1')
  })

  it('is the next one once some are done, and none once the chain is done or she has joined', () => {
    const chain = UNIQUE_HEROES.noelani.questChain
    expect(nextQuestFor(withProgress(createNewGame(0), 'noelani', { questsDone: chain.length, recruited: false, hero: null }), 'noelani')).toBeNull()
    expect(nextQuestFor(withProgress(createNewGame(0), 'noelani', { questsDone: 0, recruited: true, hero: null }), 'noelani')).toBeNull()
  })
})

describe('uniqueQuestsOnOffer', () => {
  it('lists each unique hero’s next quest, and drops it once they’ve joined', () => {
    expect(uniqueQuestsOnOffer(createNewGame(0)).map((quest) => quest.id)).toEqual(['noelani-1'])
    expect(uniqueQuestsOnOffer(withProgress(createNewGame(0), 'noelani', { questsDone: 1, recruited: true, hero: null }))).toEqual([])
  })
})
