/**
 * The world clock: works out everything that happened on the map between
 * the last time it ran and now.
 *
 * It walks forward from one event to the next, in time order:
 * - Between events, every village makes what its buildings make.
 * - Every 30 minutes (CONVOY_EVERY_MS), each village with something stored may be raided (and
 *   may beat the raiders off), then sends a convoy with everything above its stockpile.
 * - When a convoy reaches the kingdom, it may have been robbed on the way;
 *   if not, its copper goes to the player and its supplies to the kingdom.
 * - When a village's mood (a festival, a sickness, being grateful) runs out,
 *   it ends. And at convoy time, a village in no mood may get a festival or a
 *   sickness (see villageMoods.ts), and bandits may camp on its road (see banditCamps.ts).
 *
 * Walking event by event means running it once for 3 hours gives the same
 * result as running it every second for 3 hours. The rolls use the seeded dice.
 *
 * Careful when changing this file: the dice must be rolled in exactly the
 * same order every time (at each moment: convoy robberies first, then for
 * each village in turn its mood, its bandit camp and its raid). Rolling in
 * another order would give a saved game a different future than it had before.
 */
import { CONVOY_EVERY_MS } from '../config/map'
import type { GameState } from '../core/gameState'
import { SeededDice } from '../core/random'
import { rollBanditCamp } from './banditCamps'
import { newConvoy, type Convoy } from './convoys'
import { defenseChance, roadRaidChance, villageRaidChance } from './raids'
import { addSupplies, emptyResources, excessOver, isEmpty, takeSupplies } from './resources'
import { moodEndLine, moodIsOver, moodStartLine, rollVillageEvent, withMood } from './villageMoods'
import { produce, type Village } from './villages'
import { addMapLog, counted, findVillage, replaceVillage, type WorldMap } from './worldMap'

/** The game after the map has been worked out up to `now`. Nothing changes if `now` is before the map's clock. */
export function advanceWorld(state: GameState, now: number): GameState {
  if (now <= state.map.clock) return state
  // The dice start from the game's seed, and the seed they end on is saved,
  // so the next run carries on the same sequence of rolls.
  const dice = new SeededDice(state.seed)
  let world: World = { map: state.map, copper: state.copper }
  for (let next = nextEventTime(world.map); next <= now; next = nextEventTime(world.map)) {
    world = runEventsAt(passTime(world, next), next, dice)
  }
  world = passTime(world, now)
  return { ...state, map: world.map, copper: world.copper, seed: dice.seed }
}

/** The map plus the player's copper: the two things the clock changes. */
interface World {
  map: WorldMap
  copper: number
}

// --- Finding the next event and passing time ---

/** The next time convoys leave, or the next convoy arrival or end of a village mood if that's sooner. */
function nextEventTime(map: WorldMap): number {
  const convoyArrivals = map.convoys.map((convoy) => convoy.arrivesAt)
  return Math.min(nextDepartureAfter(map.clock), ...convoyArrivals, ...moodEndTimes(map))
}

/** The first convoy departure (a whole multiple of CONVOY_EVERY_MS) strictly after `time`. */
function nextDepartureAfter(time: number): number {
  return (Math.floor(time / CONVOY_EVERY_MS) + 1) * CONVOY_EVERY_MS
}

/** When each village's current mood ends (villages in no mood are left out). */
function moodEndTimes(map: WorldMap): number[] {
  return map.villages.flatMap((village) => (village.mood ? [village.mood.endsAt] : []))
}

/** True when `time` is one of the moments convoys leave (every 30 minutes). */
function isDepartureTime(time: number): boolean {
  return time % CONVOY_EVERY_MS === 0
}

/** Every village makes things from the map's clock up to `until`. */
function passTime(world: World, until: number): World {
  const seconds = (until - world.map.clock) / 1000
  const villages = world.map.villages.map((village) => produce(village, seconds))
  return { ...world, map: { ...world.map, villages, clock: until } }
}

// --- What happens at one moment ---

/** Moods running out, convoys arriving at this moment, then (if it's time for convoys to leave) festivals, raids and new convoys. */
function runEventsAt(world: World, time: number, dice: SeededDice): World {
  let result = { ...world, map: endMoods(world.map, time) }
  for (const convoy of convoysArrivedBy(world.map, time)) result = arrive(result, convoy, dice)
  if (isDepartureTime(time)) {
    for (const village of result.map.villages) result = convoyTime(result, village.id, time, dice)
  }
  return result
}

/** The convoys that have reached the kingdom by `time`, in the order they're on the map. */
function convoysArrivedBy(map: WorldMap, time: number): Convoy[] {
  return map.convoys.filter((convoy) => convoy.arrivesAt <= time)
}

/** Every village mood whose time is up ends, with a line of news. */
function endMoods(map: WorldMap, time: number): WorldMap {
  let result = map
  for (const village of map.villages.filter((v) => moodIsOver(v, time))) {
    result = addMapLog(replaceVillage(result, { ...village, mood: null }), moodEndLine(village, village.mood!.kind))
  }
  return result
}

// --- A convoy arriving ---

/** A convoy reaches the kingdom, unless raiders robbed it on the road. Rolls the dice once, if its village still exists. */
function arrive(world: World, convoy: Convoy, dice: SeededDice): World {
  const village = findVillage(world.map, convoy.village)
  const map = withoutConvoy(world.map, convoy)
  const villageName = village?.name ?? 'a village'
  if (village && dice.next() < roadRaidChance(village)) return { ...world, map: convoyRobbed(map, villageName) }
  return deliverLoad({ ...world, map }, convoy, villageName)
}

/** The map with this convoy taken off the road. */
function withoutConvoy(map: WorldMap, convoy: Convoy): WorldMap {
  return { ...map, convoys: map.convoys.filter((other) => other.id !== convoy.id) }
}

/** The map after raiders robbed the convoy from this village: the load is lost, with a line of news. */
function convoyRobbed(map: WorldMap, villageName: string): WorldMap {
  return counted(addMapLog(map, `Raiders robbed the convoy from ${villageName} on the road.`), 'convoysRobbed')
}

/** The convoy's copper goes to the player and its supplies to the kingdom, with a line of news. */
function deliverLoad(world: World, convoy: Convoy, villageName: string): World {
  const { taken, left } = takeSupplies(convoy.load)
  const delivered = { ...world.map, supplies: addSupplies(world.map.supplies, taken) }
  const map = counted(addMapLog(delivered, `A convoy from ${villageName} arrived.`), 'convoysArrived')
  return { copper: world.copper + left.copper, map }
}

// --- Convoy time in one village ---

/** When convoys are due to leave: maybe a festival or sickness starts, maybe bandits camp on the road, raiders may hit the village, then it sends what's above its stockpile. */
function convoyTime(world: World, villageId: string, time: number, dice: SeededDice): World {
  // The order here is the order the dice are rolled in, so it must not change.
  const afterMood = maybeStartMood(world.map, villageId, time, dice)
  const afterCamp = maybeBanditsCamp(afterMood, villageId, dice)
  const afterRaid = maybeRaidVillage(afterCamp, villageId, dice)
  return { ...world, map: sendConvoy(afterRaid, villageId, time) }
}

/** The village with this id. Only called with ids taken from the map itself, so it's always there. */
function villageOn(map: WorldMap, villageId: string): Village {
  return findVillage(map, villageId)!
}

/** A village in no mood may get a festival or a sickness. */
function maybeStartMood(map: WorldMap, villageId: string, time: number, dice: SeededDice): WorldMap {
  const village = villageOn(map, villageId)
  const kind = rollVillageEvent(village, dice)
  if (!kind) return map
  return addMapLog(replaceVillage(map, withMood(village, kind, time)), moodStartLine(village, kind))
}

/** Bandits may set up camp on the village's road. */
function maybeBanditsCamp(map: WorldMap, villageId: string, dice: SeededDice): WorldMap {
  const village = villageOn(map, villageId)
  if (!rollBanditCamp(village, dice)) return map
  return addMapLog(replaceVillage(map, { ...village, banditCamp: true }), `Bandits set up camp on the road to ${village.name}.`)
}

/**
 * Raiders may hit the village, and then it may beat them off.
 * Raiders only bother with a village that has something to take, so an
 * empty village rolls no dice here at all.
 */
function maybeRaidVillage(map: WorldMap, villageId: string, dice: SeededDice): WorldMap {
  const village = villageOn(map, villageId)
  const raided = !isEmpty(village.stored) && dice.next() < villageRaidChance(village)
  if (!raided) return map
  if (dice.next() < defenseChance(village)) return counted(addMapLog(map, `${village.name} beat off a raid.`), 'raidsBeaten')
  const emptied = replaceVillage(map, { ...village, stored: emptyResources() })
  return counted(addMapLog(emptied, `Raiders took everything ${village.name} had stored.`), 'raidsLost')
}

/** Sends everything above the village's stockpile toward the kingdom, if there's anything to send. */
function sendConvoy(map: WorldMap, villageId: string, time: number): WorldMap {
  const village = villageOn(map, villageId)
  const { load, left } = excessOver(village.stored, village.stockpile)
  if (isEmpty(load)) return map
  const convoy = newConvoy(`c${map.nextConvoyNumber}`, village, load, time)
  return {
    ...replaceVillage(map, { ...village, stored: left }),
    convoys: [...map.convoys, convoy],
    nextConvoyNumber: map.nextConvoyNumber + 1,
  }
}
