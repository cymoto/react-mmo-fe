import { describe, expect, it } from 'vitest'
import { HELPED_TRAVELLERS_TAG } from '../../config/quests'
import { createNewGame } from '../../core/gameState'
import { SeededDice } from '../../core/random'
import { GEAR_IDS } from '../../gear/gear'
import { emptySupplies } from '../../map/resources'
import { clearCampOnRoad, comeHome, giveExperience, rollLoot, thankedVillage } from '../comingHome'
import { LOOT_CHANCE } from '../questRun'
import { makeTestEvent, makeTestLibrary } from '../story/tests/testStory'
import { bram, campGame, continueOn, gameWith, mira, pickAt, playToTheEnd, startWith, youWith } from './testQuest'
import { addMoney } from '../../economy/money'
import { isPortOpen, isVillageOpen, PORT_TOWN_ID } from '../../map/townUnlocks'

const library = makeTestLibrary()
const started = (party = ['a1', 'a2']) => startWith(gameWith([mira, bram], library), party, library)

describe('coming home after the last stop', () => {
  it('pays the reward and gives every party member the experience', () => {
    const state = gameWith([mira, bram], library)
    const offer = state.questOffers[0]
    const ended = playToTheEnd(startWith(state, ['a1'], library), library)
    expect(ended.copper).toBe(addMoney(state.copper, offer.reward.copper))
    expect(ended.questResult).toMatchObject({ cameHome: true, copper: offer.reward.copper, experience: offer.reward.experience })
    const went = ended.adventurers.find((a) => a.id === 'a1')!
    const stayed = ended.adventurers.find((a) => a.id === 'a2')!
    // 40 experience per stop: a 3-stop quest (120) takes a level 1 adventurer to level 2 with 20 left.
    expect(went.level * 100 + went.experience).toBeGreaterThan(100)
    expect(stayed).toEqual(bram)
  })

  it('puts any loot in the stash', () => {
    const ended = playToTheEnd(started(), library)
    const loot = ended.questResult!.loot
    expect(ended.stash).toEqual(loot ? [loot] : [])
  })

  it('pays nothing when everyone has fallen', () => {
    const state = started()
    const quest = state.activeQuest!
    const fallen = { ...state, activeQuest: { ...quest, hp: { a1: 0, a2: 0 }, stopsDone: quest.stops - 1 } }
    const ended = continueOn(pickAt(fallen, 0), library)
    expect(ended.copper).toBe(state.copper)
    expect(ended.questResult).toMatchObject({ cameHome: false, copper: 0, experience: 0, loot: null, helpedVillage: null, clearedCamp: null })
    expect(ended.adventurers).toEqual(state.adventurers)
  })

  it('pays nothing when your own character has fallen, even with others still standing, and says who fell', () => {
    const state = startWith(youWith([mira], library), ['a1'], library)
    const quest = state.activeQuest!
    const ended = comeHome(state, { ...quest, hp: { ...quest.hp, a3: 0 } })
    expect(ended.copper).toBe(state.copper)
    expect(ended.questResult).toMatchObject({ cameHome: false, copper: 0, experience: 0, fallenHero: 'Rook' })
    expect(ended.adventurers).toEqual(state.adventurers)
  })

  it('names nobody when the whole party fell, and nobody when the quest went well', () => {
    const state = started()
    const fallen = comeHome(state, { ...state.activeQuest!, hp: { a1: 0, a2: 0 } })
    expect(fallen.questResult?.fallenHero).toBeNull()
    expect(playToTheEnd(started(), library).questResult?.fallenHero).toBeNull()
  })

  it('gives the unused supplies back to the kingdom, won or lost', () => {
    const state = started()
    const carrying = { ...state.activeQuest!, supplies: { ...emptySupplies(), arrows: 7 } }
    expect(comeHome(state, carrying).map.supplies.arrows).toBe(state.map.supplies.arrows + 7)
    const fallen = { ...carrying, hp: { a1: 0, a2: 0 } }
    expect(comeHome(state, fallen).map.supplies.arrows).toBe(state.map.supplies.arrows + 7)
  })
})

describe('winning a boss quest opens the town it named (see map/townUnlocks.ts)', () => {
  it('counts the boss win and names the town it opened on the result', () => {
    const state = started()
    expect(state.activeQuest?.unlocks).toBe('v1')
    const ended = playToTheEnd(state, library)
    expect(ended.questResult?.cameHome).toBe(true)
    expect(ended.map.bossWins).toBe(1)
    expect(ended.questResult?.unlockedTown).toBe(ended.map.villages[0].name)
    expect(isVillageOpen(ended.map, 'v1')).toBe(true)
    expect(isVillageOpen(ended.map, 'v2')).toBe(false)
  })

  it('opens the port town when that is the town its quest named, in any order', () => {
    const state = gameWith([mira, bram], library)
    const portQuest = state.questOffers.find((offer) => offer.unlocks === PORT_TOWN_ID)!
    const ended = playToTheEnd(startWith(state, ['a1', 'a2'], library, portQuest.id), library)
    expect(ended.questResult?.unlockedTown).toBe('the port town')
    expect(isPortOpen(ended.map)).toBe(true)
    expect(isVillageOpen(ended.map, 'v1')).toBe(false)
  })

  it('counts the win but opens nothing for a boss quest that named no town', () => {
    const state = started()
    const ended = playToTheEnd({ ...state, activeQuest: { ...state.activeQuest!, unlocks: undefined } }, library)
    expect(ended.map.bossWins).toBe(1)
    expect(ended.questResult?.unlockedTown).toBeNull()
    expect(ended.map.openTowns).toEqual(state.map.openTowns)
  })

  it('opens nothing when the quest failed', () => {
    const state = started()
    const fallen = comeHome(state, { ...state.activeQuest!, hp: { a1: 0, a2: 0 } })
    expect(fallen.map.bossWins).toBe(0)
    expect(fallen.questResult?.unlockedTown).toBeNull()
  })

  it('opens nothing when the last battle had no boss', () => {
    const won = playToTheEnd(started(), library)
    const state = started()
    // The same quest, but its battle had no boss in it.
    const battle = { ...state.activeQuest!, battle: null }
    const home = comeHome(state, battle)
    expect(home.questResult?.cameHome).toBe(true)
    expect(home.map.bossWins).toBe(0)
    expect(home.questResult?.unlockedTown).toBeNull()
    expect(won.map.bossWins).toBe(1)
  })
})

describe('helping travellers', () => {
  const traveller = makeTestEvent({
    id: 'traveller',
    choices: [{ label: 'Help', tags: ['kind'], chosen: ['You help.', { addTag: HELPED_TRAVELLERS_TAG }] }],
  })
  const kindLibrary = makeTestLibrary({ events: [traveller] })

  it('makes a village grateful when the party comes home', () => {
    const game = playToTheEnd(startWith(gameWith([mira], kindLibrary), ['a1'], kindLibrary), kindLibrary)
    const grateful = game.map.villages.filter((village) => village.mood?.kind === 'grateful')
    expect(grateful).toHaveLength(1)
    expect(game.questResult?.helpedVillage).toBe(grateful[0].name)
  })

  it('does nothing for a party that never helped anyone', () => {
    const ended = playToTheEnd(started(), library)
    expect(ended.map.villages.some((village) => village.mood?.kind === 'grateful')).toBe(false)
    expect(ended.questResult?.helpedVillage).toBeNull()
  })
})

describe('bandit camp quests', () => {
  it('coming home from one clears the camp', () => {
    const state = campGame([mira, bram], library)
    const offer = state.questOffers.find((o) => o.clearsCamp === 'v1')!
    const ended = playToTheEnd(startWith(state, ['a1', 'a2'], library, offer.id), library)
    expect(ended.questResult?.cameHome).toBe(true)
    expect(ended.map.villages[0].banditCamp).toBe(false)
    expect(ended.questResult?.clearedCamp).toBe(state.map.villages[0].name)
  })
})

describe('rollLoot', () => {
  it('gives an armory item when the roll is under LOOT_CHANCE, and nothing otherwise', () => {
    let items = 0
    for (let seed = 0; seed < 200; seed++) {
      const loot = rollLoot(new SeededDice(seed))
      const firstRoll = new SeededDice(seed).next()
      expect(loot === null).toBe(firstRoll >= LOOT_CHANCE)
      if (loot) {
        expect(GEAR_IDS).toContain(loot)
        items++
      }
    }
    expect(items).toBeGreaterThan(60)
    expect(items).toBeLessThan(140)
  })
})

describe('giveExperience', () => {
  it('gives the experience to party members only, skipping an id that isn’t on the roster', () => {
    const roster = giveExperience([mira, bram], ['a2'], 30)
    expect(roster[0]).toEqual(mira)
    expect(roster[1].experience).toBe(30)
    expect(giveExperience([mira], ['a9'], 30)).toEqual([mira])
  })
})

describe('thankedVillage', () => {
  it('makes one village grateful and writes it in the map log', () => {
    const map = createNewGame(0, 3).map
    const news = thankedVillage(map, new SeededDice(5))
    const grateful = news.map.villages.filter((village) => village.mood?.kind === 'grateful')
    expect(grateful.map((village) => village.name)).toEqual([news.villageName])
    expect(news.map.log.length).toBe(map.log.length + 1)
  })

  // Picking from an empty list gives undefined, and making undefined grateful used to throw.
  it('leaves a map with no villages alone, and names no village', () => {
    const empty = { ...createNewGame(0, 3).map, villages: [] }
    const news = thankedVillage(empty, new SeededDice(5))
    expect(news).toEqual({ map: empty, villageName: null })
  })
})

describe('clearCampOnRoad', () => {
  const map = createNewGame(0, 3).map
  const withCamp = { ...map, villages: map.villages.map((village, i) => (i === 0 ? { ...village, banditCamp: true } : village)) }

  it('clears the camp on that village’s road and says so in the map log', () => {
    const news = clearCampOnRoad(withCamp, 'v1')
    expect(news.map.villages[0].banditCamp).toBe(false)
    expect(news.villageName).toBe(map.villages[0].name)
    expect(news.map.log.at(-1)).toBe(`Your party cleared the bandit camp on the road to ${map.villages[0].name}.`)
  })

  it('changes nothing for a quest that clears no camp, or a village that isn’t there', () => {
    expect(clearCampOnRoad(withCamp, null)).toEqual({ map: withCamp, villageName: null })
    expect(clearCampOnRoad(withCamp, 'v99')).toEqual({ map: withCamp, villageName: null })
  })
})
