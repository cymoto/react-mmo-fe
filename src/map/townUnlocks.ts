/**
 * Unlocking towns (n: "a new game starts with only 1 village unlocked").
 *
 * A new game has only the village nearest the castle open. Each boss quest the
 * player wins (a quest whose last battle has a boss) opens the next town, one by
 * one: the villages nearest the castle first, and the port town on the second win
 * (the numbers and the order rule are in src/config/map.ts).
 *
 * The map only counts the boss wins (map.bossWins). Which towns are open is worked
 * out from that count every time, so there's one number to save and nothing to
 * get out of step.
 *
 * A locked town can't be built in, sends no convoys, isn't raided and no quest
 * starts there (see lockedTownRules.ts for the actions it refuses).
 */
import { KINGDOM_SPOT, PORT_OPENS_ON_BOSS_WIN, VILLAGE_SPOTS, VILLAGE_UNLOCK_ORDER, VILLAGES_OPEN_AT_START } from '../config/map'
import { addMapLog, findVillage, type WorldMap } from './worldMap'

/** The id the port town goes by in the unlock order, beside the villages' "v1" to "v5". */
export const PORT_TOWN_ID = 'port'
/** What the port is called in news and on the quest result, like "Word of your win reaches the port town". */
export const PORT_TOWN_NAME = 'the port town'

/** How far a village's spot on the map is from the castle (straight-line, in map units). */
const distanceFromCastle = (index: number): number => {
  const spot = VILLAGE_SPOTS[index] ?? KINGDOM_SPOT
  return Math.hypot(spot.x - KINGDOM_SPOT.x, spot.y - KINGDOM_SPOT.y)
}

/**
 * The map's village ids, nearest the castle first. A village sits on the spot with its
 * place in the list (the first village on VILLAGE_SPOTS[0]), and two just as far stay in list order.
 */
export const villagesNearestCastleFirst = (map: WorldMap): string[] => {
  const withIndex = map.villages.map((village, index) => ({ id: village.id, index }))
  // sort keeps equal items in their order, so a tie goes to the earlier spot.
  return withIndex.sort((a, b) => distanceFromCastle(a.index) - distanceFromCastle(b.index)).map((each) => each.id)
}

/** The village ids in the order they open, by the rule in the config (VILLAGE_UNLOCK_ORDER). */
const villageOrder = (map: WorldMap): string[] => {
  return VILLAGE_UNLOCK_ORDER === 'nearestCastleFirst' ? villagesNearestCastleFirst(map) : map.villages.map((village) => village.id)
}

/**
 * Every town in the order it opens: the villages open at the start, then one town per
 * boss win, with the port slotted in on its win (PORT_OPENS_ON_BOSS_WIN), like
 * ["v4", "v1", "port", "v2", "v3", "v5"].
 */
export const townUnlockOrder = (map: WorldMap): string[] => {
  const order = villageOrder(map)
  // splice puts the port in at that place (or at the end, if the list is shorter).
  order.splice(VILLAGES_OPEN_AT_START + PORT_OPENS_ON_BOSS_WIN - 1, 0, PORT_TOWN_ID)
  return order
}

/** The towns open now (village ids, and PORT_TOWN_ID once the port is open), in the order they opened. */
export const openTownIds = (map: WorldMap): string[] => {
  return townUnlockOrder(map).slice(0, VILLAGES_OPEN_AT_START + map.bossWins)
}

/** True when the village with this id is on the map and open. */
export const isVillageOpen = (map: WorldMap, villageId: string): boolean => {
  return villageId !== PORT_TOWN_ID && openTownIds(map).includes(villageId)
}

/** True once the port town is open. */
export const isPortOpen = (map: WorldMap): boolean => {
  return openTownIds(map).includes(PORT_TOWN_ID)
}

/** How many more boss quests must be won before this town (a village id or PORT_TOWN_ID) opens: 0 when it's open. */
export const bossWinsNeededFor = (map: WorldMap, townId: string): number => {
  const place = townUnlockOrder(map).indexOf(townId)
  return Math.max(0, place - VILLAGES_OPEN_AT_START + 1 - map.bossWins)
}

/** What a locked town tells the player, like "Locked. Win 2 more boss quests to unlock it." */
export const lockedTownHint = (map: WorldMap, townId: string): string => {
  const needed = bossWinsNeededFor(map, townId)
  return needed <= 1 ? 'Locked. Win a boss quest to unlock it.' : `Locked. Win ${needed} more boss quests to unlock it.`
}

/** The name of the town with this id: a village's own name, or "the port town". */
const townName = (map: WorldMap, townId: string): string => {
  return townId === PORT_TOWN_ID ? PORT_TOWN_NAME : (findVillage(map, townId)?.name ?? 'a village')
}

/**
 * The name of the town the next boss win would open, like "Ashford" or "the port town",
 * or null once every town is open. It's the same for every boss quest on the board,
 * because towns open in one fixed order (townUnlockOrder) whichever quest is won.
 */
export const townUnlockedByNextWin = (map: WorldMap): string | null => {
  const nextTownId = townUnlockOrder(map)[VILLAGES_OPEN_AT_START + map.bossWins]
  return nextTownId === undefined ? null : townName(map, nextTownId)
}

/** The line a boss quest's card shows, like "Win to unlock Ashford", or null once every town is open. */
export const unlockLineForBossQuest = (map: WorldMap): string | null => {
  const town = townUnlockedByNextWin(map)
  return town === null ? null : `Win to unlock ${town}`
}

/** The map after a boss win, and the name of the town it opened (null once every town is open). */
export interface BossWin {
  map: WorldMap
  unlocked: string | null
}

/** Counts one more boss win. If that opens a town, the map's news says so and its name comes back. */
export const withBossWin = (map: WorldMap): BossWin => {
  const before = openTownIds(map)
  const counted = { ...map, bossWins: map.bossWins + 1 }
  const opened = openTownIds(counted).find((id) => !before.includes(id))
  if (!opened) return { map: counted, unlocked: null }
  const name = townName(counted, opened)
  return { map: addMapLog(counted, `Word of your victory spreads: ${capitalized(name)} opens its gates to you.`), unlocked: name }
}

/** The text with its first letter in capitals ("the port town" -> "The port town"). */
const capitalized = (text: string): string => {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
