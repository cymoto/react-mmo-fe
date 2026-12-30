/**
 * Unlocking towns: a new game has one village open, and each boss quest won opens
 * the next town (villages nearest the castle first, the port on the second win).
 */
import { describe, expect, it } from 'vitest'
import { KINGDOM_SPOT, PORT_OPENS_ON_BOSS_WIN, VILLAGE_SPOTS, VILLAGES_OPEN_AT_START } from '../../config/map'
import { SeededDice } from '../../core/random'
import { newWorldMap, type WorldMap } from '../worldMap'
import {
  PORT_TOWN_ID,
  bossWinsNeededFor,
  isPortOpen,
  isVillageOpen,
  lockedTownHint,
  openTownIds,
  townUnlockOrder,
  townUnlockedByNextWin,
  unlockLineForBossQuest,
  villagesNearestCastleFirst,
  withBossWin,
} from '../townUnlocks'

const newMap = (): WorldMap => newWorldMap(new SeededDice(1), 0)
/** The map after this many boss wins. */
const afterWins = (wins: number): WorldMap => ({ ...newMap(), bossWins: wins })

/** How far a spot is from the castle. */
const distanceFromCastle = (spot: { x: number; y: number }) => Math.hypot(spot.x - KINGDOM_SPOT.x, spot.y - KINGDOM_SPOT.y)

describe('the order towns unlock in', () => {
  it('puts the villages nearest the castle first (ties in spot order)', () => {
    const order = villagesNearestCastleFirst(newMap())
    const distances = order.map((id) => distanceFromCastle(VILLAGE_SPOTS[Number(id.slice(1)) - 1]))
    expect([...distances].sort((a, b) => a - b)).toEqual(distances)
    expect(order).toHaveLength(VILLAGE_SPOTS.length)
    // With today's spots: the village below the castle is nearest, then the two at the top (left first).
    expect(order).toEqual(['v4', 'v1', 'v2', 'v3', 'v5'])
  })

  it('opens the port on the second boss win: village 1, village 2, the port, then villages 3, 4, 5', () => {
    expect(PORT_OPENS_ON_BOSS_WIN).toBe(2)
    expect(VILLAGES_OPEN_AT_START).toBe(1)
    expect(townUnlockOrder(newMap())).toEqual(['v4', 'v1', PORT_TOWN_ID, 'v2', 'v3', 'v5'])
  })
})

describe('which towns are open', () => {
  it('opens only the village nearest the castle in a new game, and not the port', () => {
    const map = newMap()
    expect(map.bossWins).toBe(0)
    expect(openTownIds(map)).toEqual(['v4'])
    expect(isVillageOpen(map, 'v4')).toBe(true)
    expect(isVillageOpen(map, 'v1')).toBe(false)
    expect(isPortOpen(map)).toBe(false)
  })

  it('opens one more town for each boss win, the port after the second', () => {
    expect(openTownIds(afterWins(1))).toEqual(['v4', 'v1'])
    expect(isPortOpen(afterWins(1))).toBe(false)
    expect(isPortOpen(afterWins(2))).toBe(true)
    expect(openTownIds(afterWins(3))).toEqual(['v4', 'v1', PORT_TOWN_ID, 'v2'])
  })

  it('has every town open once there have been enough wins, and more wins change nothing', () => {
    expect(openTownIds(afterWins(5))).toHaveLength(VILLAGE_SPOTS.length + 1)
    expect(openTownIds(afterWins(99))).toEqual(openTownIds(afterWins(5)))
  })

  it('says a village that is not on the map is not open', () => {
    expect(isVillageOpen(afterWins(99), 'v9')).toBe(false)
  })
})

describe('winning a boss quest', () => {
  it('counts the win and names the town it opened', () => {
    const first = withBossWin(newMap())
    expect(first.map.bossWins).toBe(1)
    expect(first.unlocked).toBe(first.map.villages[0].name)
    const second = withBossWin(first.map)
    expect(second.unlocked).toBe('the port town')
    expect(isPortOpen(second.map)).toBe(true)
  })

  it('writes a line of news about the town it opened', () => {
    const { map, unlocked } = withBossWin(newMap())
    expect(map.log.at(-1)).toContain(unlocked!)
  })

  it('opens nothing more once every town is open (and adds no news)', () => {
    const all = afterWins(5)
    const after = withBossWin(all)
    expect(after.unlocked).toBeNull()
    expect(after.map.log).toEqual(all.log)
  })
})

describe('telling the player how to open a locked town', () => {
  it('counts the boss wins still needed', () => {
    expect(bossWinsNeededFor(newMap(), 'v4')).toBe(0)
    expect(bossWinsNeededFor(newMap(), 'v1')).toBe(1)
    expect(bossWinsNeededFor(newMap(), PORT_TOWN_ID)).toBe(2)
    expect(bossWinsNeededFor(afterWins(1), PORT_TOWN_ID)).toBe(1)
  })

  it('says how many boss quests to win', () => {
    expect(lockedTownHint(newMap(), 'v1')).toBe('Locked. Win a boss quest to unlock it.')
    expect(lockedTownHint(newMap(), PORT_TOWN_ID)).toBe('Locked. Win 2 more boss quests to unlock it.')
  })
})

describe('telling the quest board which town the next boss win opens', () => {
  it('names the second village in a new game, then the port, then the next village', () => {
    const map = newMap()
    const secondVillage = map.villages.find((village) => village.id === 'v1')!.name
    expect(townUnlockedByNextWin(map)).toBe(secondVillage)
    expect(townUnlockedByNextWin(afterWins(1))).toBe('the port town')
    expect(townUnlockedByNextWin(afterWins(2))).toBe(map.villages.find((village) => village.id === 'v2')!.name)
  })

  it('names the same town the win then opens', () => {
    expect(townUnlockedByNextWin(newMap())).toBe(withBossWin(newMap()).unlocked)
    expect(townUnlockedByNextWin(afterWins(1))).toBe(withBossWin(afterWins(1)).unlocked)
  })

  it('names nothing once every town is open', () => {
    expect(townUnlockedByNextWin(afterWins(5))).toBeNull()
    expect(townUnlockedByNextWin(afterWins(99))).toBeNull()
  })

  it('writes the line for a boss quest card, or nothing once every town is open', () => {
    const map = newMap()
    expect(unlockLineForBossQuest(map)).toBe(`Win to unlock ${townUnlockedByNextWin(map)}`)
    expect(unlockLineForBossQuest(afterWins(1))).toBe('Win to unlock the port town')
    expect(unlockLineForBossQuest(afterWins(5))).toBeNull()
  })
})
