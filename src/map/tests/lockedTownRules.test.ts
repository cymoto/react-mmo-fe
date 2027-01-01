/**
 * What a locked town refuses: building, stockpiles, troops and escorts in a locked
 * village, every port action while the port is locked, convoys, raids and bandit
 * camps in a locked village, and a quest that starts at a locked village.
 */
import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER, type Action } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { createNewGame, type GameState } from '../../core/gameState'
import { advanceWorld } from '../worldClock/worldClock'
import { CONVOY_EVERY_MS } from '../../config/map'
import { emptyResources } from '../resources'
import { campQuest, fillQuestBoard, rollQuestOffer } from '../../quests/questBoard'
import { SeededDice } from '../../core/random'
import { makeTestLibrary } from '../../quests/story/tests/testStory'
import { mira, startWith } from '../../quests/tests/testQuest'
import { findVillage, replaceVillage } from '../worldMap'
import { isVillageOpen, openTownIds, PORT_TOWN_ID } from '../townUnlocks'
import { neverRaided, withBuildings } from './testMap'

const player = LOCAL_PLAYER
/** A new game with plenty of money: "v4" is the open village (nearest the castle), "v1" a locked one. */
const richGame = (): GameState => ({ ...createNewGame(0, 1), copper: 10n ** 30n })
const OPEN = 'v4'
const LOCKED = 'v1'

describe('a locked village', () => {
  it('is locked in a new game, next to the open one', () => {
    const map = richGame().map
    expect(isVillageOpen(map, OPEN)).toBe(true)
    expect(isVillageOpen(map, LOCKED)).toBe(false)
  })

  it.each<[string, (village: string) => Action]>([
    ['building', (village) => ({ type: 'buyBuilding', village, building: 'copperMine', player })],
    ['setting a stockpile', (village) => ({ type: 'setStockpile', village, resource: 'arrows', amount: 5, player })],
    ['hiring a troop', (village) => ({ type: 'buyTroop', village, troop: 'rifleman', player })],
    ['upgrading a garrison', (village) => ({ type: 'upgradeGarrison', village, player })],
    ['setting an escort', (village) => ({ type: 'setEscort', village, troop: 'rifleman', count: 0, player })],
  ])('refuses %s (giving back the very same state)', (_name, makeAction) => {
    const game = richGame()
    expect(applyAction(game, makeAction(LOCKED))).toBe(game)
  })

  it('still lets the open village build', () => {
    const built = applyAction(richGame(), { type: 'buyBuilding', village: OPEN, building: 'copperMine', player })
    expect(findVillage(built.map, OPEN)!.buildings.copperMine).toBe(1)
  })

  it('sends no convoy, is never raided and gets no bandit camp, while an open village sends its convoy', () => {
    const game = richGame()
    // Both villages have plenty stored; only the open one may send it.
    const full = { ...emptyResources(), arrows: 1000 }
    let map = game.map
    for (const id of [OPEN, LOCKED]) map = replaceVillage(map, { ...neverRaided(withBuildings(findVillage(map, id)!, {})), stored: full })
    const later = advanceWorld({ ...game, map }, CONVOY_EVERY_MS * 2)
    expect(later.map.convoys.every((convoy) => convoy.village === OPEN)).toBe(true)
    expect(later.map.convoys.length).toBeGreaterThan(0)
    const locked = findVillage(later.map, LOCKED)!
    expect(locked.stored.arrows).toBeGreaterThanOrEqual(1000)
    expect(locked.banditCamp).toBe(false)
    expect(locked.mood).toBeNull()
  })

  it('gets no quest on the board to clear a bandit camp, and such a quest will not start', () => {
    const library = makeTestLibrary()
    const game = { ...createNewGame(0, 3), adventurers: [mira] }
    const camped = { ...game, map: replaceVillage(game.map, { ...findVillage(game.map, LOCKED)!, banditCamp: true }) }
    expect(fillQuestBoard(camped, library).questOffers.some((offer) => offer.clearsCamp !== null)).toBe(false)
    const offer = campQuest(rollQuestOffer(new SeededDice(1), 'q99', library), findVillage(camped.map, LOCKED)!)
    const withOffer = { ...camped, questOffers: [offer] }
    expect(startWith(withOffer, ['a1'], library, 'q99')).toBe(withOffer)
    // The same quest for the open village starts.
    const openOffer = campQuest(rollQuestOffer(new SeededDice(1), 'q99', library), findVillage(camped.map, OPEN)!)
    expect(startWith({ ...camped, questOffers: [openOffer] }, ['a1'], library, 'q99').activeQuest).not.toBeNull()
  })
})

describe('a locked port', () => {
  it.each<[string, Action]>([
    ['building the Shipyard', { type: 'buildPortBuilding', building: 'shipyard', player }],
    ['building a wall cannon', { type: 'buildWallCannon', player }],
    ['hiring crew', { type: 'hirePortCrew', role: 'sailor', count: 1, player }],
  ])('refuses %s (giving back the very same state)', (_name, action) => {
    const game = richGame()
    expect(applyAction(game, action)).toBe(game)
  })

  it('builds once the port is open (its quest won)', () => {
    const game = richGame()
    const open = { ...game, map: { ...game.map, openTowns: [...openTownIds(game.map), PORT_TOWN_ID] } }
    expect(applyAction(open, { type: 'buildPortBuilding', building: 'shipyard', player }).port.buildings.shipyard).toBeTruthy()
  })
})
