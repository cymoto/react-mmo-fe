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
 */
import { CONVOY_EVERY_MS } from '../config/map'
import type { GameState } from '../core/gameState'
import { SeededDice } from '../core/random'
import { tripSeconds, type Convoy } from './convoys'
import { defenseChance, roadRaidChance, villageRaidChance } from './raids'
import { addSupplies, emptyResources, excessOver, isEmpty, takeSupplies } from './resources'
import { addMapLog, counted, findVillage, replaceVillage, type WorldMap } from './worldMap'
import { produce } from './villages'
import { rollBanditCamp } from './banditCamps'
import { moodEndLine, moodIsOver, moodStartLine, rollVillageEvent, withMood } from './villageMoods'

/** The game after the map has been worked out up to `now`. Nothing changes if `now` is before the map's clock. */
export function advanceWorld(state: GameState, now: number): GameState {
  if (now <= state.map.clock) return state
  const dice = new SeededDice(state.seed)
  let world: World = { map: state.map, copper: state.copper }
  while (true) {
    const next = nextEventTime(world.map)
    if (next > now) break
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

/** The next time convoys leave, or the next convoy arrival or end of a village mood if that's sooner. */
function nextEventTime(map: WorldMap): number {
  const nextDeparture = (Math.floor(map.clock / CONVOY_EVERY_MS) + 1) * CONVOY_EVERY_MS
  const moodEnds = map.villages.flatMap((village) => (village.mood ? [village.mood.endsAt] : []))
  return Math.min(nextDeparture, ...map.convoys.map((convoy) => convoy.arrivesAt), ...moodEnds)
}

/** Every village makes things from the map's clock up to `until`. */
function passTime(world: World, until: number): World {
  const seconds = (until - world.map.clock) / 1000
  const villages = world.map.villages.map((village) => produce(village, seconds))
  return { ...world, map: { ...world.map, villages, clock: until } }
}

/** Moods running out, convoys arriving at this moment, then (if it's time for convoys to leave) festivals, raids and new convoys. */
function runEventsAt(world: World, time: number, dice: SeededDice): World {
  let result = { ...world, map: endMoods(world.map, time) }
  for (const convoy of world.map.convoys.filter((c) => c.arrivesAt <= time)) result = arrive(result, convoy, dice)
  if (time % CONVOY_EVERY_MS === 0) {
    for (const village of result.map.villages) result = convoyTime(result, village.id, time, dice)
  }
  return result
}

/** A convoy reaches the kingdom, unless raiders robbed it on the road. */
function arrive(world: World, convoy: Convoy, dice: SeededDice): World {
  const village = findVillage(world.map, convoy.village)
  const map = { ...world.map, convoys: world.map.convoys.filter((other) => other.id !== convoy.id) }
  const name = village?.name ?? 'a village'
  if (village && dice.next() < roadRaidChance(village)) {
    return { ...world, map: counted(addMapLog(map, `Raiders robbed the convoy from ${name} on the road.`), 'convoysRobbed') }
  }
  const { taken, left } = takeSupplies(convoy.load)
  const delivered = { ...map, supplies: addSupplies(map.supplies, taken) }
  return { copper: world.copper + left.copper, map: counted(addMapLog(delivered, `A convoy from ${name} arrived.`), 'convoysArrived') }
}

/** Every village mood whose time is up ends, with a line of news. */
function endMoods(map: WorldMap, time: number): WorldMap {
  let result = map
  for (const village of map.villages.filter((v) => moodIsOver(v, time))) {
    result = addMapLog(replaceVillage(result, { ...village, mood: null }), moodEndLine(village, village.mood!.kind))
  }
  return result
}

/** Bandits may set up camp on the village's road. */
function maybeBanditsCamp(map: WorldMap, villageId: string, dice: SeededDice): WorldMap {
  const village = findVillage(map, villageId)!
  if (!rollBanditCamp(village, dice)) return map
  return addMapLog(replaceVillage(map, { ...village, banditCamp: true }), `Bandits set up camp on the road to ${village.name}.`)
}

/** A village in no mood may get a festival or a sickness. */
function maybeStartMood(map: WorldMap, villageId: string, time: number, dice: SeededDice): WorldMap {
  const village = findVillage(map, villageId)!
  const kind = rollVillageEvent(village, dice)
  return kind ? addMapLog(replaceVillage(map, withMood(village, kind, time)), moodStartLine(village, kind)) : map
}

/** When convoys are due to leave: maybe a festival or sickness starts, maybe bandits camp on the road, raiders may hit the village, then it sends what's above its stockpile. */
function convoyTime(world: World, villageId: string, time: number, dice: SeededDice): World {
  let map = maybeBanditsCamp(maybeStartMood(world.map, villageId, time, dice), villageId, dice)
  let village = findVillage(map, villageId)!
  // Raiders only bother with a village that has something to take.
  if (!isEmpty(village.stored) && dice.next() < villageRaidChance(village)) {
    if (dice.next() < defenseChance(village)) {
      map = counted(addMapLog(map, `${village.name} beat off a raid.`), 'raidsBeaten')
    } else {
      village = { ...village, stored: emptyResources() }
      map = counted(addMapLog(replaceVillage(map, village), `Raiders took everything ${village.name} had stored.`), 'raidsLost')
    }
  }
  return { ...world, map: sendConvoy(map, villageId, time) }
}

/** Sends everything above the village's stockpile toward the kingdom, if there's anything to send. */
function sendConvoy(map: WorldMap, villageId: string, time: number): WorldMap {
  const village = findVillage(map, villageId)!
  const { load, left } = excessOver(village.stored, village.stockpile)
  if (isEmpty(load)) return map
  const convoy: Convoy = { id: `c${map.nextConvoyNumber}`, village: villageId, load, leftAt: time, arrivesAt: time + tripSeconds(village) * 1000 }
  return { ...replaceVillage(map, { ...village, stored: left }), convoys: [...map.convoys, convoy], nextConvoyNumber: map.nextConvoyNumber + 1 }
}
