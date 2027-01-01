/**
 * Unlocking towns: a new game has one village open, and every other town (the other
 * villages and the port) opens when the player wins the boss quest that names it.
 */
import { describe, expect, it } from 'vitest'
import { KINGDOM_SPOT, VILLAGE_SPOTS, VILLAGES_OPEN_AT_START } from '../../config/map'
import { createNewGame, type GameState } from '../../core/gameState'
import { SeededDice } from '../../core/random'
import type { ActiveQuest } from '../../quests/activeQuest'
import type { QuestOffer } from '../../quests/questBoard'
import { newWorldMap, type WorldMap } from '../worldMap'
import {
  PORT_TOWN_ID,
  isPortOpen,
  isVillageOpen,
  lockedTownHint,
  lockedTownIds,
  lockedTownTooltip,
  openTownIds,
  questThatUnlocks,
  unlockLineForBossQuest,
  villagesNearestCastleFirst,
  withBossWin,
} from '../townUnlocks'

const newMap = (): WorldMap => newWorldMap(new SeededDice(1), 0)
/** A new map with these towns open. */
const withOpen = (...openTowns: string[]): WorldMap => ({ ...newMap(), openTowns })
/** Every town: the five villages and the port. */
const everyTown = ['v1', 'v2', 'v3', 'v4', 'v5', PORT_TOWN_ID]

/** How far a spot is from the castle. */
const distanceFromCastle = (spot: { x: number; y: number }) => Math.hypot(spot.x - KINGDOM_SPOT.x, spot.y - KINGDOM_SPOT.y)

/** A plain quest offer on the board, unlocking this town (or nothing). */
const offer = (id: string, name: string, unlocks?: string): QuestOffer => {
  const plain: QuestOffer = { id, name, villain: 'the Bone Abbot', place: 'Ashmoor', stops: 3, seed: 1, reward: { copper: 1, experience: 1 }, clearsCamp: null, challengeRating: 1 }
  return unlocks === undefined ? plain : { ...plain, unlocks }
}

/** A new game (towns as they start) with just these offers on the board. */
const gameWithOffers = (...offers: QuestOffer[]): GameState => ({ ...createNewGame(0, 1), questOffers: offers })

describe('the villages nearest the castle', () => {
  it('come first (ties in spot order)', () => {
    const order = villagesNearestCastleFirst(newMap())
    const distances = order.map((id) => distanceFromCastle(VILLAGE_SPOTS[Number(id.slice(1)) - 1]))
    expect([...distances].sort((a, b) => a - b)).toEqual(distances)
    expect(order).toHaveLength(VILLAGE_SPOTS.length)
    // With today's spots: the village below the castle is nearest, then the two at the top (left first).
    expect(order).toEqual(['v4', 'v1', 'v2', 'v3', 'v5'])
  })
})

describe('which towns are open', () => {
  it('opens only the village nearest the castle in a new game, and not the port', () => {
    const map = newMap()
    expect(VILLAGES_OPEN_AT_START).toBe(1)
    expect(map.openTowns).toEqual(['v4'])
    expect(openTownIds(map)).toEqual(['v4'])
    expect(isVillageOpen(map, 'v4')).toBe(true)
    expect(isVillageOpen(map, 'v1')).toBe(false)
    expect(isPortOpen(map)).toBe(false)
  })

  it('reads the open towns from the map, in any order', () => {
    const map = withOpen('v4', PORT_TOWN_ID, 'v5')
    expect(isPortOpen(map)).toBe(true)
    expect(isVillageOpen(map, 'v5')).toBe(true)
    expect(isVillageOpen(map, 'v1')).toBe(false)
    // The port's id is never a village's.
    expect(isVillageOpen(map, PORT_TOWN_ID)).toBe(false)
    expect(isVillageOpen(withOpen(...everyTown, 'v9'), 'v9')).toBe(false)
  })

  it('lists the locked towns: villages nearest the castle first, then the port', () => {
    expect(lockedTownIds(newMap())).toEqual(['v1', 'v2', 'v3', 'v5', PORT_TOWN_ID])
    expect(lockedTownIds(withOpen('v4', 'v2', PORT_TOWN_ID))).toEqual(['v1', 'v3', 'v5'])
    expect(lockedTownIds(withOpen(...everyTown))).toEqual([])
  })

  it('works a map saved before the open towns were stored out from its boss wins (the port on the second)', () => {
    // "_left" is the field taken out; the rest is a map from an older save.
    const { openTowns: _left, ...oldMap } = newMap()
    expect(openTownIds({ ...oldMap, bossWins: 0 })).toEqual(['v4'])
    expect(openTownIds({ ...oldMap, bossWins: 1 })).toEqual(['v4', 'v1'])
    expect(openTownIds({ ...oldMap, bossWins: 3 })).toEqual(['v4', 'v1', PORT_TOWN_ID, 'v2'])
    expect(openTownIds({ ...oldMap, bossWins: 99 })).toHaveLength(everyTown.length)
  })
})

describe('winning a boss quest', () => {
  it('counts the win, opens the town the quest named, names it and writes a line of news about it', () => {
    const map = newMap()
    const won = withBossWin(map, 'v3')
    expect(won.map.bossWins).toBe(1)
    expect(isVillageOpen(won.map, 'v3')).toBe(true)
    expect(isVillageOpen(won.map, 'v1')).toBe(false)
    expect(won.unlocked).toBe(map.villages[2].name)
    expect(won.map.log.at(-1)).toContain(won.unlocked!)
  })

  it('opens the port when the quest named it', () => {
    const won = withBossWin(newMap(), PORT_TOWN_ID)
    expect(won.unlocked).toBe('the port town')
    expect(isPortOpen(won.map)).toBe(true)
  })

  it('opens nothing (and adds no news) for a quest that named no town, or a town already open', () => {
    const map = newMap()
    for (const town of [undefined, 'v4', 'v9']) {
      const won = withBossWin(map, town)
      expect(won.unlocked).toBeNull()
      expect(won.map.openTowns).toEqual(['v4'])
      expect(won.map.log).toEqual(map.log)
      expect(won.map.bossWins).toBe(1)
    }
  })
})

describe('the line on a boss quest card', () => {
  it('names the town the quest opens', () => {
    const map = newMap()
    expect(unlockLineForBossQuest(map, { unlocks: 'v1' })).toBe(`Win to unlock ${map.villages[0].name}`)
    expect(unlockLineForBossQuest(map, { unlocks: PORT_TOWN_ID })).toBe('Win to unlock the port town')
  })

  it('is left off when the quest names no town, or its town is already open', () => {
    expect(unlockLineForBossQuest(newMap(), {})).toBeNull()
    expect(unlockLineForBossQuest(newMap(), { unlocks: 'v4' })).toBeNull()
  })
})

describe('finding the quest that opens a town', () => {
  it('is the offer on the board that names it', () => {
    const state = gameWithOffers(offer('q1', 'the stolen bell of Ashmoor', 'v1'), offer('q2', 'the last lantern of Greywater', PORT_TOWN_ID))
    expect(questThatUnlocks(state, PORT_TOWN_ID)?.id).toBe('q2')
    expect(questThatUnlocks(state, 'v1')?.id).toBe('q1')
    expect(questThatUnlocks(state, 'v2')).toBeNull()
  })
})

describe('the tooltip on a locked town', () => {
  it('names the quest on the board that opens it', () => {
    const state = gameWithOffers(offer('q1', 'the stolen bell of Ashmoor', 'v1'))
    expect(lockedTownTooltip(state, 'v1')).toBe("Locked. Win the quest 'The stolen bell of Ashmoor' on the Quest board to unlock it")
  })

  it('names the quest under way, when that is the one that opens it', () => {
    // Only the name and the town matter here, so the rest of the quest is left out ("as" tells TypeScript to trust it).
    const underWay = { name: 'the buried crown of Greywater', unlocks: PORT_TOWN_ID } as ActiveQuest
    const state = { ...gameWithOffers(), activeQuest: underWay }
    expect(lockedTownTooltip(state, PORT_TOWN_ID)).toBe("Locked. Win the quest 'The buried crown of Greywater' you're on to unlock it")
  })

  it('says a quest is coming when none names it yet, and is null for an open town', () => {
    const state = gameWithOffers()
    expect(lockedTownTooltip(state, 'v2')).toBe('Locked. A quest to unlock it will come up on the Quest board')
    expect(lockedTownTooltip(state, 'v4')).toBeNull()
  })

  it('is what the locked town panel says too', () => {
    const state = gameWithOffers(offer('q1', 'the stolen bell of Ashmoor', 'v1'))
    expect(lockedTownHint(state, 'v1')).toBe(lockedTownTooltip(state, 'v1'))
    expect(lockedTownHint(state, 'v4')).toBe('')
  })
})
