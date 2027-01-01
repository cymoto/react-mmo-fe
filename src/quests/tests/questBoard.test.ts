import { describe, expect, it } from 'vitest'
import { createNewGame, type GameState } from '../../core/gameState'
import { withEveryTownOpen } from '../../map/tests/testMap'
import { lockedTownIds, PORT_TOWN_ID } from '../../map/townUnlocks'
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
  it('puts quests on an empty board until it holds 3 (with every town open, so no quest is needed to unlock one)', () => {
    const state = fillQuestBoard(withEveryTownOpen(createNewGame(0, 5)), library, kind)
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
    const allOpen = fillQuestBoard(withEveryTownOpen(createNewGame(0, 5)), library, kind)
    expect(fillQuestBoard(allOpen, library)).toBe(allOpen)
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

describe('quests that unlock a town (see map/townUnlocks.ts)', () => {
  /** The ids of the towns the board's quests unlock, in board order (none for a quest that unlocks nothing). */
  const unlocksOn = (state: GameState): (string | undefined)[] => state.questOffers.map((offer) => offer.unlocks)
  /** A new game with only these towns open. */
  const openOnly = (...openTowns: string[]): GameState => {
    const game = createNewGame(0, 5)
    return { ...game, map: { ...game.map, openTowns } }
  }

  it('gives a new game one quest for each locked town, growing the board past its usual size to fit them', () => {
    const state = fillQuestBoard(createNewGame(0, 5), library, kind)
    expect(lockedTownIds(state.map)).toHaveLength(5)
    expect(state.questOffers.map((offer) => offer.id)).toEqual(['q1', 'q2', 'q3', 'q4', 'q5'])
    expect(unlocksOn(state)).toEqual(lockedTownIds(state.map))
    expect(state.nextQuestNumber).toBe(6)
  })

  it('rolls the usual quests just as before: only which town they unlock is added', () => {
    const plain = fillQuestBoard(withEveryTownOpen(createNewGame(0, 5)), library, kind)
    const withTowns = fillQuestBoard(createNewGame(0, 5), library, kind)
    // "_town" is the unlocks field taken out, so the rest can be compared.
    const withoutTown = withTowns.questOffers.slice(0, QUEST_BOARD_SIZE).map(({ unlocks: _town, ...rest }) => rest)
    expect(withoutTown).toEqual(plain.questOffers)
  })

  it('keeps the usual board size when it can: with 2 towns locked, 2 of the 3 quests name one', () => {
    const state = fillQuestBoard(openOnly('v4', 'v1', 'v2', PORT_TOWN_ID), library, kind)
    expect(state.questOffers).toHaveLength(QUEST_BOARD_SIZE)
    expect(unlocksOn(state)).toEqual(['v3', 'v5', undefined])
  })

  it('gives a town left without a quest (its quest was lost) to a quest already on the board, before adding one', () => {
    const full = fillQuestBoard(withEveryTownOpen(createNewGame(0, 5)), library, kind)
    const lostOne = { ...full, map: { ...full.map, openTowns: ['v4', 'v1', 'v2', 'v3', 'v5'] } }
    const filled = fillQuestBoard(lostOne, library, kind)
    expect(filled.questOffers).toHaveLength(QUEST_BOARD_SIZE)
    expect(unlocksOn(filled)).toEqual([PORT_TOWN_ID, undefined, undefined])
    // Nothing was rolled, so the dice are where they were.
    expect(filled.seed).toBe(full.seed)
  })

  it('doesn’t offer a town twice while its quest is under way', () => {
    const state = fillQuestBoard(createNewGame(0, 5), library, kind)
    const started = { ...state, adventurers: [mira] }
    const going = startWith(started, ['a1'], library, state.questOffers[0].id)
    expect(going.activeQuest?.unlocks).toBe(state.questOffers[0].unlocks)
    expect(unlocksOn(fillQuestBoard(going, library, kind))).not.toContain(state.questOffers[0].unlocks)
  })

  it('never puts a town on a bandit camp quest', () => {
    const game = withEveryTownOpen({ ...createNewGame(0, 3), adventurers: [mira] })
    const [first, ...rest] = game.map.villages
    const withCamp = { ...game, map: { ...game.map, villages: [{ ...first, banditCamp: true }, ...rest], openTowns: ['v1', 'v4'] } }
    const filled = fillQuestBoard(withCamp, library, kind)
    expect(filled.questOffers.filter((offer) => offer.clearsCamp !== null).every((offer) => offer.unlocks === undefined)).toBe(true)
    expect(filled.questOffers.filter((offer) => offer.unlocks !== undefined)).toHaveLength(4)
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
