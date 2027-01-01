/**
 * Which towns were open in a game saved before the open towns were stored on the map.
 *
 * Back then the map only counted boss wins (map.bossWins), and each win opened the next
 * town in one fixed order: the villages nearest the castle first, with the port town
 * on the second win. Now each boss quest names the town it opens and the map keeps the
 * list itself (map.openTowns, see townUnlocks.ts). So for an older save this works the
 * list out the old way, once, and the towns that player had open stay open.
 *
 * Nothing new uses this order: it's only here so older saves read the same.
 */
import { VILLAGES_OPEN_AT_START } from '../config/map'
import type { WorldMap } from './worldMap'

/** The boss win that opened the port town in the old order (2 = the second win). It's history, not a number to tune. */
const OLD_PORT_WIN = 2

/**
 * The towns open in an older save: the villages open at the start, then one more per boss
 * win in the old order (this village order, with the port slotted in on the second win).
 * `villagesInOrder` is the map's villages nearest the castle first, and `portId` the port's id.
 */
export const openTownsFromBossWins = (map: WorldMap, villagesInOrder: readonly string[], portId: string): string[] => {
  const order = [...villagesInOrder]
  // splice puts the port in at that place (or at the end, if the list is shorter).
  order.splice(VILLAGES_OPEN_AT_START + OLD_PORT_WIN - 1, 0, portId)
  return order.slice(0, VILLAGES_OPEN_AT_START + map.bossWins)
}
