/**
 * The world map: the kingdom in the middle, its five villages, the convoys
 * on the roads, and the supplies the kingdom has collected.
 *
 * It's plain data inside the game state, so it saves with the game.
 */
import { MAP_LOG_LINES, VILLAGE_SPOTS } from '../config/map'
import type { SeededDice } from '../core/random'
import type { TroopCounts } from '../config/troops'
import type { Convoy } from './convoys/convoys'
import { emptySupplies, type Supplies } from './resources'
import { addTroops } from './garrison/troopCounts'
import { rollVillageNames } from './villageNames'
import { newVillage, type Village } from './villages'
import { townsOpenAtStart } from './townUnlocks'

export interface WorldMap {
  /** The name the player gave the kingdom, or null until they've named it. */
  kingdomName: string | null
  villages: Village[]
  /** Convoys on the roads right now. */
  convoys: Convoy[]
  /** The kingdom's supplies (its copper is the player's copper). A quest takes them all. */
  supplies: Supplies
  /** The moment (milliseconds since 1970) the map has been worked out up to. */
  clock: number
  /** The number for the next convoy's id. */
  nextConvoyNumber: number
  /** What happened lately, newest last, like "A convoy from Ashford arrived." */
  log: string[]
  /** Running counts of what happened on the map, so the away report can say what happened while away. */
  tally: MapTally
  /** How many boss quests the player has won (a win opens the town its quest named, see townUnlocks.ts). */
  bossWins: number
  /**
   * The towns open now: village ids, and "port" once the port town is open (see townUnlocks.ts).
   * Optional because a game saved before it has none: the save reader fills it in from the
   * boss wins (see core/saving/missingOpenTowns.ts), and townUnlocks.ts does the same if it's missing.
   */
  openTowns?: string[]
}

/** How many convoys arrived or were robbed, and how many village raids were beaten off or lost, since the map began. */
export interface MapTally {
  convoysArrived: number
  convoysRobbed: number
  raidsBeaten: number
  raidsLost: number
}

/** A tally with nothing counted yet. */
export const emptyTally = (): MapTally => {
  return { convoysArrived: 0, convoysRobbed: 0, raidsBeaten: 0, raidsLost: 0 }
}

/** The map with one more of something counted, like counted(map, 'convoysArrived'). */
export const counted = (map: WorldMap, what: keyof MapTally): WorldMap => {
  return { ...map, tally: { ...map.tally, [what]: map.tally[what] + 1 } }
}

/**
 * A new map with five freshly named villages (ids "v1" to "v5") and nothing built yet, and no
 * boss wins, so only the village nearest the castle is open (openTowns, see townUnlocks.ts). Rolls the dice for the names.
 */
export const newWorldMap = (dice: SeededDice, now: number): WorldMap => {
  const names = rollVillageNames(dice, VILLAGE_SPOTS.length)
  const villages = names.map((name, index) => newVillage(`v${index + 1}`, name))
  return {
    kingdomName: null,
    villages,
    convoys: [],
    supplies: emptySupplies(),
    clock: now,
    nextConvoyNumber: 1,
    log: [],
    tally: emptyTally(),
    bossWins: 0,
    openTowns: townsOpenAtStart({ villages }),
  }
}

/** The map with one more line of news at the end, keeping only the newest MAP_LOG_LINES lines. */
export const addMapLog = (map: WorldMap, line: string): WorldMap => {
  return { ...map, log: [...map.log, line].slice(-MAP_LOG_LINES) }
}

/** The map with one village swapped for a changed copy. */
export const replaceVillage = (map: WorldMap, village: Village): WorldMap => {
  return { ...map, villages: map.villages.map((other) => (other.id === village.id ? village : other)) }
}

/** The village with this id ("v1" to "v5"), or undefined if there isn't one (an action could name any id). */
export const findVillage = (map: WorldMap, id: string): Village | undefined => {
  return map.villages.find((village) => village.id === id)
}

/** The name of the village with this id, or "a village" if it isn't on the map (so news and letters always read well). */
export const villageNameOf = (map: WorldMap, id: string): string => {
  return findVillage(map, id)?.name ?? 'a village'
}

/** The map with these troops added to the ones at home in this village (the same map if there's no such village). */
export const withTroopsHome = (map: WorldMap, villageId: string, troops: TroopCounts): WorldMap => {
  const village = findVillage(map, villageId)
  if (!village) return map
  return replaceVillage(map, { ...village, troops: addTroops(village.troops, troops) })
}

// --- Convoys on the map ---

/** The convoy with this id, or undefined if it isn't on the road (any more). */
export const findConvoy = (map: WorldMap, id: string): Convoy | undefined => {
  return map.convoys.find((convoy) => convoy.id === id)
}

/** The map with one convoy swapped for a changed copy (matched by id). */
export const replaceConvoy = (map: WorldMap, changed: Convoy): WorldMap => {
  return { ...map, convoys: map.convoys.map((convoy) => (convoy.id === changed.id ? changed : convoy)) }
}

/** The map with the convoy with this id taken off the road. */
export const withoutConvoy = (map: WorldMap, convoyId: string): WorldMap => {
  return { ...map, convoys: map.convoys.filter((convoy) => convoy.id !== convoyId) }
}
