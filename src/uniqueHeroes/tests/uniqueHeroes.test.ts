import { describe, expect, it } from 'vitest'
import { createNewGame } from '../../core/gameState'
import { UNIQUE_HEROES } from '../../config/uniqueHeroes'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { isRecruited, isUniqueHero, newUniqueAdventurer, progressOf, withProgress } from '../uniqueHeroes'

describe('newUniqueAdventurer', () => {
  it('makes Noelani a level 1 adventurer from her config, marked as a unique hero', () => {
    const noelani = newUniqueAdventurer('noelani')
    expect(noelani.id).toBe('noelani')
    expect(noelani.name).toBe('Noelani')
    expect(noelani.level).toBe(1)
    expect(noelani.stats).toEqual(UNIQUE_HEROES.noelani.stats)
    expect(noelani.startingStats).toEqual(UNIQUE_HEROES.noelani.stats)
    expect(noelani.look).toEqual(UNIQUE_HEROES.noelani.look)
    expect(noelani.uniqueHeroId).toBe('noelani')
  })

  it('gives her Agility 6 and the rest 3 (n)', () => {
    expect(newUniqueAdventurer('noelani').stats).toEqual({ strength: 3, intelligence: 3, agility: 6, wisdom: 3, faith: 3, toughness: 3 })
  })
})

describe('isUniqueHero', () => {
  it('is true only for an adventurer marked with a unique hero id', () => {
    expect(isUniqueHero(newUniqueAdventurer('noelani'))).toBe(true)
    expect(isUniqueHero(makeTestAdventurer())).toBe(false)
  })
})

describe('progressOf and withProgress', () => {
  it('starts with no quests done, not recruited and no hero kept, in a new game (or an older save)', () => {
    expect(progressOf(createNewGame(0), 'noelani')).toEqual({ questsDone: 0, recruited: false, hero: null })
  })

  it('reads back what was saved', () => {
    const state = withProgress(createNewGame(0), 'noelani', { questsDone: 1, recruited: true, hero: null })
    expect(progressOf(state, 'noelani')).toEqual({ questsDone: 1, recruited: true, hero: null })
    expect(isRecruited(state, 'noelani')).toBe(true)
    expect(isRecruited(createNewGame(0), 'noelani')).toBe(false)
  })
})
