/**
 * What happens to a convoy on the road, for the world clock (see map/worldClock/worldClock.ts):
 *
 * - Halfway along, a convoy with troops is checked for raiders. If they
 *   strike, the convoy is frozen where it is and a fight waits for the
 *   player in the Mail (see map/raids/fights.ts). Otherwise it's safe for the rest of the trip.
 * - When a convoy reaches the kingdom, a convoy with no troops may turn out
 *   to have been robbed on the way. If not, its copper goes to the player and
 *   its supplies to the kingdom. Any troops riding with it go straight home.
 *
 * Each roll of the seeded dice is pointed out, because the clock must roll
 * them in exactly the same order every time.
 */
import type { SeededDice } from '../../core/random'
import { withMap, withNewFight, type FightStart, type World } from '../worldClock/clockWorld'
import { frozen, isFrozen, passedRoadCheck, type Convoy } from './convoys'
import { ambushStrength } from '../raids/fights'
import { roadRaidChance } from '../raids/raids'
import { addSupplies, takeSupplies } from '../resources'
import { hasAnyTroops } from '../garrison/troopCounts'
import type { Village } from '../villages'
import { addMapLog, counted, findVillage, replaceConvoy, villageNameOf, withTroopsHome, withoutConvoy, type WorldMap } from '../worldMap'
import { addMoney } from '../../economy/money'

// --- Which convoys have something happen at a moment ---

/** The moving convoys with troops that are halfway along their road by `time`, in the order they're on the map. */
export const roadChecksDueBy = (map: WorldMap, time: number): Convoy[] => {
  return map.convoys.filter((convoy) => !isFrozen(convoy) && convoy.roadCheckAt !== null && convoy.roadCheckAt <= time)
}

/** The moving convoys that have reached the kingdom by `time`, in the order they're on the map. */
export const convoysArrivedBy = (map: WorldMap, time: number): Convoy[] => {
  return map.convoys.filter((convoy) => !isFrozen(convoy) && convoy.arrivesAt <= time)
}

// --- A convoy with troops, halfway along its road ---

/**
 * Raiders may go for a convoy with troops halfway along its road (rolls the
 * dice once, if its village still exists). Instead of robbing it, they hold
 * it up: it's frozen where it is and a fight waits for the player.
 * Otherwise it's safe for the rest of the trip.
 */
export const checkHalfway = (world: World, convoy: Convoy, time: number, dice: SeededDice): World => {
  const village = findVillage(world.map, convoy.village)
  if (village && dice.next() < roadRaidChance(village)) return ambushed(world, convoy, village, time, dice)
  return withMap(world, replaceConvoy(world.map, passedRoadCheck(convoy)))
}

/** The convoy is frozen on the road, and a fight for it waits for the player, with a line of news. */
const ambushed = (world: World, convoy: Convoy, village: Village, time: number, dice: SeededDice): World => {
  const stopped = replaceConvoy(world.map, frozen(convoy, time))
  const map = addMapLog(stopped, `Raiders ambushed the convoy from ${village.name}. Its troops wait for your orders.`)
  const start: FightStart = { kind: 'ambush', village: village.id, convoy: convoy.id, strength: ambushStrength(convoy.load), troops: convoy.troops }
  return withNewFight(withMap(world, map), start, time, dice)
}

// --- A convoy arriving ---

/**
 * A convoy reaches the kingdom, unless raiders robbed it on the road.
 * A convoy with troops was checked halfway (see checkHalfway), so it rolls
 * nothing here: its load is delivered and its troops go home.
 * A convoy with no troops rolls the dice once to see if it was robbed (if its village still exists).
 */
export const convoyArrives = (world: World, convoy: Convoy, dice: SeededDice): World => {
  const offTheRoad = withMap(world, withoutConvoy(world.map, convoy.id))
  if (hasAnyTroops(convoy.troops)) {
    const escortHome = withMap(offTheRoad, withTroopsHome(offTheRoad.map, convoy.village, convoy.troops))
    return deliverLoad(escortHome, convoy)
  }
  if (wasRobbed(world.map, convoy, dice)) return withMap(offTheRoad, convoyRobbed(offTheRoad.map, convoy))
  return deliverLoad(offTheRoad, convoy)
}

/** Rolls the dice once to see if raiders robbed this convoy (no roll, and not robbed, if its village is gone). */
const wasRobbed = (map: WorldMap, convoy: Convoy, dice: SeededDice): boolean => {
  const village = findVillage(map, convoy.village)
  return village !== undefined && dice.next() < roadRaidChance(village)
}

/** The map after raiders robbed the convoy: its load is lost, with a line of news. */
const convoyRobbed = (map: WorldMap, convoy: Convoy): WorldMap => {
  const news = addMapLog(map, `Raiders robbed the convoy from ${villageNameOf(map, convoy.village)} on the road.`)
  return counted(news, 'convoysRobbed')
}

/** The convoy's copper goes to the player and its supplies to the kingdom, with a line of news. */
const deliverLoad = (world: World, convoy: Convoy): World => {
  const { taken: supplies, left: copperOnly } = takeSupplies(convoy.load)
  const stocked = { ...world.map, supplies: addSupplies(world.map.supplies, supplies) }
  const map = counted(addMapLog(stocked, `A convoy from ${villageNameOf(world.map, convoy.village)} arrived.`), 'convoysArrived')
  return { ...world, copper: addMoney(world.copper, copperOnly.copper), map }
}
