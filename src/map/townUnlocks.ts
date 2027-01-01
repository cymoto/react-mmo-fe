/**
 * Unlocking towns (n: "a new game starts with only 1 village unlocked", and later
 * "make it so quest unlocks specific village").
 *
 * A new game has only the village nearest the castle open. Every other town (the other
 * villages and the port town) is locked until the player wins the boss quest that names
 * it. The quest board always has one such quest for each locked town (see
 * quests/questBoard.ts), and they can be won in any order: winning one opens exactly
 * the town it named.
 *
 * The map keeps the list of open towns itself (map.openTowns). A game saved before that
 * list existed works it out once from its boss wins, the old way (see oldSaveTowns.ts).
 * map.bossWins still counts every boss quest won.
 *
 * A locked town can't be built in, sends no convoys, isn't raided and no quest
 * starts there (see lockedTownRules.ts for the actions it refuses).
 */
import { KINGDOM_SPOT, VILLAGE_SPOTS, VILLAGE_UNLOCK_ORDER, VILLAGES_OPEN_AT_START } from '../config/map'
import type { GameState } from '../core/gameState'
import type { QuestOffer } from '../quests/questBoard'
import { openTownsFromBossWins } from './oldSaveTowns'
import { addMapLog, findVillage, type WorldMap } from './worldMap'

/** The id the port town goes by among the open towns, beside the villages' "v1" to "v5". */
export const PORT_TOWN_ID = 'port'
/** What the port is called in news and on the quest result, like "Word of your win reaches the port town". */
const PORT_TOWN_NAME = 'the port town'

/** How far a village's spot on the map is from the castle (straight-line, in map units). */
const distanceFromCastle = (index: number): number => {
  const spot = VILLAGE_SPOTS[index] ?? KINGDOM_SPOT
  return Math.hypot(spot.x - KINGDOM_SPOT.x, spot.y - KINGDOM_SPOT.y)
}

/**
 * The map's village ids, nearest the castle first. A village sits on the spot with its
 * place in the list (the first village on VILLAGE_SPOTS[0]), and two just as far stay in list order.
 * ("Pick" is TypeScript for "just these fields of the type", so a new map's villages alone will do.)
 */
export const villagesNearestCastleFirst = (map: Pick<WorldMap, 'villages'>): string[] => {
  const withIndex = map.villages.map((village, index) => ({ id: village.id, index }))
  // sort keeps equal items in their order, so a tie goes to the earlier spot.
  return withIndex.sort((a, b) => distanceFromCastle(a.index) - distanceFromCastle(b.index)).map((each) => each.id)
}

/** The village ids in the order the config picks (VILLAGE_UNLOCK_ORDER): the first ones are open at the start. */
const villageOrder = (map: Pick<WorldMap, 'villages'>): string[] => {
  return VILLAGE_UNLOCK_ORDER === 'nearestCastleFirst' ? villagesNearestCastleFirst(map) : map.villages.map((village) => village.id)
}

/** The towns open in a new game: the first VILLAGES_OPEN_AT_START villages, nearest the castle first. */
export const townsOpenAtStart = (map: Pick<WorldMap, 'villages'>): string[] => {
  return villageOrder(map).slice(0, VILLAGES_OPEN_AT_START)
}

/** The towns open now (village ids, and PORT_TOWN_ID once the port is open). An older save's map works them out from its boss wins. */
export const openTownIds = (map: WorldMap): string[] => {
  return map.openTowns ?? openTownsFromBossWins(map, villageOrder(map), PORT_TOWN_ID)
}

/** True when the village with this id is on the map and open. */
export const isVillageOpen = (map: WorldMap, villageId: string): boolean => {
  return villageId !== PORT_TOWN_ID && findVillage(map, villageId) !== undefined && openTownIds(map).includes(villageId)
}

/** True once the port town is open. */
export const isPortOpen = (map: WorldMap): boolean => {
  return openTownIds(map).includes(PORT_TOWN_ID)
}

/** The towns still locked: villages in the config's order (nearest the castle first), then the port. */
export const lockedTownIds = (map: WorldMap): string[] => {
  const open = openTownIds(map)
  return [...villageOrder(map), PORT_TOWN_ID].filter((id) => !open.includes(id))
}

/** True when this id is a town of this map (one of its villages, or the port) that is still locked. */
const isLockedTown = (map: WorldMap, townId: string): boolean => {
  return lockedTownIds(map).includes(townId)
}

/** The name of the town with this id: a village's own name, or "the port town". */
const townName = (map: WorldMap, townId: string): string => {
  return townId === PORT_TOWN_ID ? PORT_TOWN_NAME : (findVillage(map, townId)?.name ?? 'a village')
}

/** The line a boss quest's card shows, like "Win to unlock Ashford", or null when it names no town or its town is open already. */
export const unlockLineForBossQuest = (map: WorldMap, offer: Pick<QuestOffer, 'unlocks'>): string | null => {
  const town = offer.unlocks
  return town !== undefined && isLockedTown(map, town) ? `Win to unlock ${townName(map, town)}` : null
}

/** The quest on the board that opens this town, or null when none does. */
export const questThatUnlocks = (state: GameState, townId: string): QuestOffer | null => {
  return state.questOffers.find((offer) => offer.unlocks === townId) ?? null
}

/**
 * What a locked town tells the player when they point at it on the map, like
 * "Locked. Win the quest 'The stolen bell of Ashmoor' on the Quest board to unlock it",
 * or null for a town that is open.
 */
export const lockedTownTooltip = (state: GameState, townId: string): string | null => {
  if (!isLockedTown(state.map, townId)) return null
  const onTheBoard = questThatUnlocks(state, townId)
  if (onTheBoard) return `Locked. Win the quest '${capitalized(onTheBoard.name)}' on the Quest board to unlock it`
  const underWay = state.activeQuest
  if (underWay?.unlocks === townId) return `Locked. Win the quest '${capitalized(underWay.name)}' you're on to unlock it`
  // Only for a moment: the board gets a quest for it on the next tick (see quests/questBoard.ts).
  return 'Locked. A quest to unlock it will come up on the Quest board'
}

/** The same words for the locked town's panel (an empty line for an open town, which shows no such panel). */
export const lockedTownHint = (state: GameState, townId: string): string => {
  return lockedTownTooltip(state, townId) ?? ''
}

/** The map after a boss win, and the name of the town it opened (null when it opened none). */
export interface BossWin {
  map: WorldMap
  unlocked: string | null
}

/**
 * Counts one more boss win. If the quest named a town that is still locked, that town
 * opens, the map's news says so and its name comes back.
 */
export const withBossWin = (map: WorldMap, townId?: string): BossWin => {
  const counted = { ...map, bossWins: map.bossWins + 1 }
  if (townId === undefined || !isLockedTown(map, townId)) return { map: counted, unlocked: null }
  const opened = { ...counted, openTowns: [...openTownIds(map), townId] }
  const name = townName(opened, townId)
  return { map: addMapLog(opened, `Word of your victory spreads: ${capitalized(name)} opens its gates to you.`), unlocked: name }
}

/** The text with its first letter in capitals ("the port town" -> "The port town"). */
const capitalized = (text: string): string => {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
