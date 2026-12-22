import { describe, expect, it } from 'vitest'
import { createNewGame } from '../../core/gameState'
import { fillQuestBoard, QUEST_BOARD_SIZE, questReward, QUEST_STOPS_MAX, QUEST_STOPS_MIN } from '../questBoard'
import { makeTestLibrary } from '../story/tests/testStory'

const library = makeTestLibrary({
  villains: ['the Bone Abbot', 'Lady Marrow'],
  places: ['Ashmoor', 'Greywater'],
  questNames: ['the stolen bell of {place}'],
})

describe('fillQuestBoard', () => {
  it('puts quests on an empty board until it holds 3', () => {
    const state = fillQuestBoard(createNewGame(0, 5), library)
    expect(state.questOffers).toHaveLength(QUEST_BOARD_SIZE)
    expect(state.questOffers.map((offer) => offer.id)).toEqual(['q1', 'q2', 'q3'])
    expect(state.nextQuestNumber).toBe(4)
  })

  it('gives each quest a villain, a place in its name, 3 to 5 stops and its own seed', () => {
    const [offer] = fillQuestBoard(createNewGame(0, 5), library).questOffers
    expect(library.villains).toContain(offer.villain)
    expect(library.places).toContain(offer.place)
    expect(offer.name).toBe(`the stolen bell of ${offer.place}`)
    expect(offer.stops).toBeGreaterThanOrEqual(QUEST_STOPS_MIN)
    expect(offer.stops).toBeLessThanOrEqual(QUEST_STOPS_MAX)
    expect(Number.isInteger(offer.seed)).toBe(true)
  })

  it('pays more for a longer quest', () => {
    expect(questReward(5).copper).toBeGreaterThan(questReward(3).copper)
    expect(questReward(5).experience).toBeGreaterThan(questReward(3).experience)
  })

  it('moves the game seed on, so the next quests are different', () => {
    const before = createNewGame(0, 5)
    expect(fillQuestBoard(before, library).seed).not.toBe(before.seed)
  })

  it('gives back the very same state when the board is already full', () => {
    const full = fillQuestBoard(createNewGame(0, 5), library)
    expect(fillQuestBoard(full, library)).toBe(full)
  })

  it('makes the same board from the same seed', () => {
    expect(fillQuestBoard(createNewGame(0, 9), library)).toEqual(fillQuestBoard(createNewGame(0, 9), library))
  })
})
