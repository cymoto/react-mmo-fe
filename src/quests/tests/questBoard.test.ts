import { describe, expect, it } from 'vitest'
import { createNewGame } from '../../core/gameState'
import { withEveryTownOpen } from '../../map/tests/testMap'
import { SeededDice } from '../../core/random'
import { campQuestName } from '../../map/raids/banditCamps'
import { campQuest, fillQuestBoard, QUEST_BOARD_SIZE, questReward, QUEST_STOPS_MAX, QUEST_STOPS_MIN, rollQuestOffer } from '../questBoard'
import { makeTestLibrary } from '../story/tests/testStory'
import { BOSS_QUEST_KIND } from '../kinds/questKinds'
import type { BossQuestKind, BossQuestTemplate } from '../kinds/bossQuestKind'
import { bram, campGame, mira, startWith } from './testQuest'

const library = makeTestLibrary({
  villains: ['the Bone Abbot', 'Lady Marrow'],
  places: ['Ashmoor', 'Greywater'],
})

/** The real boss quest settings with only these quests on the list. */
const withQuests = (...quests: BossQuestTemplate[]): BossQuestKind => {
  return { ...BOSS_QUEST_KIND, quests }
}

/** One plain quest, so every name is "the stolen bell of" a town. */
const kind = withQuests({ name: 'the stolen bell of {place}', weight: 1 })

describe('fillQuestBoard', () => {
  it('puts quests on an empty board until it holds 3', () => {
    const state = fillQuestBoard(createNewGame(0, 5), library, kind)
    expect(state.questOffers).toHaveLength(QUEST_BOARD_SIZE)
    expect(state.questOffers.map((offer) => offer.id)).toEqual(['q1', 'q2', 'q3'])
    expect(state.nextQuestNumber).toBe(4)
  })

  it('gives each quest a villain, a place in its name, 3 to 5 stops and its own seed', () => {
    const [offer] = fillQuestBoard(createNewGame(0, 5), library, kind).questOffers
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

  it('gives back the very same state when the board is already full, and makes the same board from the same seed', () => {
    const full = fillQuestBoard(createNewGame(0, 5), library, kind)
    expect(fillQuestBoard(full, library)).toBe(full)
    expect(fillQuestBoard(createNewGame(0, 9), library)).toEqual(fillQuestBoard(createNewGame(0, 9), library))
  })
})

describe('rollQuestOffer', () => {
  it('rolls the same quest from the same dice', () => {
    expect(rollQuestOffer(new SeededDice(7), 'q1', library)).toEqual(rollQuestOffer(new SeededDice(7), 'q1', library))
  })

  it('pays by the number of stops, and clears no camp', () => {
    const offer = rollQuestOffer(new SeededDice(7), 'q1', library)
    expect(offer.id).toBe('q1')
    expect(offer.reward).toEqual(questReward(offer.stops))
    expect(offer.clearsCamp).toBeNull()
  })

  it('makes every quest challenge rating 1 for now', () => {
    for (let seed = 0; seed < 10; seed++) expect(rollQuestOffer(new SeededDice(seed), 'q1', library).challengeRating).toBe(1)
  })

  it('gives each quest a seed of its own: a whole number that fits in 32 bits', () => {
    for (let seed = 0; seed < 20; seed++) {
      const offer = rollQuestOffer(new SeededDice(seed), 'q1', library)
      expect(Number.isInteger(offer.seed)).toBe(true)
      expect(offer.seed).toBeGreaterThanOrEqual(0)
      expect(offer.seed).toBeLessThan(4_294_967_296)
    }
  })
})

describe('a quest in bossQuests.json that pins things down', () => {
  const pinned: BossQuestTemplate = { name: 'the drowned crown of {place}', weight: 1, villain: 'Naeruhn', place: 'Saltmere', stops: 7, reward: { copper: 9000 }, challengeRating: 3 }

  it('uses its villain, town, stops, reward and challenge rating, working out what it leaves out', () => {
    const offer = rollQuestOffer(new SeededDice(7), 'q1', library, withQuests(pinned))
    expect(offer).toMatchObject({ name: 'the drowned crown of Saltmere', villain: 'Naeruhn', place: 'Saltmere', stops: 7, challengeRating: 3 })
    expect(offer.reward).toEqual({ copper: 9000, experience: questReward(7).experience })
  })

  it('rolls the dice just as a plain quest does, so the quest’s own seed and the next rolls stay the same', () => {
    const plainDice = new SeededDice(7)
    const pinnedDice = new SeededDice(7)
    const plain = rollQuestOffer(plainDice, 'q1', library, kind)
    expect(rollQuestOffer(pinnedDice, 'q1', library, withQuests(pinned)).seed).toBe(plain.seed)
    expect(pinnedDice.seed).toBe(plainDice.seed)
  })

  it('picks by weight, and never picks a quest with weight 0', () => {
    const offWeight = withQuests({ name: 'never', weight: 0 }, { name: 'always', weight: 1 })
    for (let seed = 0; seed < 20; seed++) expect(rollQuestOffer(new SeededDice(seed), 'q1', library, offWeight).name).toBe('always')
  })

  it('picks the same quest a plain list would when every weight is 1 (so old games roll the same quests)', () => {
    const four = withQuests(...['a', 'b', 'c', 'd'].map((name) => ({ name, weight: 1 })))
    for (let seed = 0; seed < 50; seed++) {
      const dice = new SeededDice(seed)
      dice.next()
      dice.next()
      const expected = dice.pickFrom(['a', 'b', 'c', 'd'])
      expect(rollQuestOffer(new SeededDice(seed), 'q1', library, four).name).toBe(expected)
    }
  })
})

describe('bandit camp quests on the board', () => {
  it('the board offers a quest to clear each camp, on top of its usual quests, with a bigger reward', () => {
    const state = campGame([mira, bram], library)
    const campQuests = state.questOffers.filter((offer) => offer.clearsCamp === 'v1')
    expect(campQuests).toHaveLength(1)
    expect(campQuests[0].name).toContain(state.map.villages[0].name)
    expect(state.questOffers.filter((offer) => offer.clearsCamp === null)).toHaveLength(QUEST_BOARD_SIZE)
    expect(campQuests[0].reward.copper).toBeGreaterThan(questReward(campQuests[0].stops).copper)
  })

  it('a full board still gets a quest for a new camp', () => {
    const full = fillQuestBoard(withEveryTownOpen({ ...createNewGame(0, 3), adventurers: [mira] }), library)
    const [first, ...rest] = full.map.villages
    const withCamp = { ...full, map: { ...full.map, villages: [{ ...first, banditCamp: true }, ...rest] } }
    const filled = fillQuestBoard(withCamp, library)
    expect(filled.questOffers).toHaveLength(QUEST_BOARD_SIZE + 1)
    expect(filled.questOffers.at(-1)!.clearsCamp).toBe('v1')
  })

  it('doesn’t offer the camp twice while its quest is under way', () => {
    const state = campGame([mira], library)
    const offer = state.questOffers.find((o) => o.clearsCamp === 'v1')!
    const started = startWith(state, ['a1'], library, offer.id)
    expect(fillQuestBoard(started, library).questOffers.some((o) => o.clearsCamp === 'v1')).toBe(false)
  })

  it('no camp, no camp quest', () => {
    expect(fillQuestBoard({ ...createNewGame(0, 3), adventurers: [mira] }, library).questOffers.every((offer) => offer.clearsCamp === null)).toBe(true)
  })
})

describe('campQuest', () => {
  it('renames the quest after the village, pays 1.5 times as much (rounded) and marks the camp it clears', () => {
    const village = createNewGame(0, 3).map.villages[0]
    const offer = { ...rollQuestOffer(new SeededDice(1), 'q1', library), reward: { copper: 1001, experience: 41 } }
    const camp = campQuest(offer, village)
    expect(camp.name).toBe(campQuestName(village))
    expect(camp.reward).toEqual({ copper: 1502, experience: 62 })
    expect(camp.clearsCamp).toBe(village.id)
    expect({ ...camp, name: offer.name, reward: offer.reward, clearsCamp: null }).toEqual(offer)
  })
})
