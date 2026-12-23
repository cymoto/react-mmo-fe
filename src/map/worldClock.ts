/**
 * The world clock: works out everything that happened on the map between
 * the last time it ran and now.
 *
 * It walks forward from one event to the next, in time order:
 * - Between events, every village makes what its buildings make.
 * - Every 30 minutes (CONVOY_EVERY_MS), each village with something stored may be raided (and
 *   may beat the raiders off), then sends a convoy with everything above its stockpile.
 * - When a convoy reaches the kingdom, it may have been robbed on the way;
 *   if not, its copper goes to the player and its supplies to the kingdom,
 *   and any troops riding with it go straight home to their village.
 * - A convoy with troops is checked for raiders halfway along its road
 *   instead. If they strike, it's frozen where it is, and a fight waits for
 *   the player in the Mail (see fights.ts).
 * - A raided village with troops at home may beat the raiders off; if they
 *   don't, a fight waits for the player too. Until it's fought, the village
 *   sends no convoys and isn't raided again (it still makes things).
 * - When a village's mood (a festival, a sickness, being grateful) runs out,
 *   it ends. And at convoy time, a village in no mood may get a festival or a
 *   sickness (see villageMoods.ts), and bandits may camp on its road (see banditCamps.ts).
 *
 * Walking event by event means running it once for 3 hours gives the same
 * result as running it every second for 3 hours. The rolls use the seeded dice.
 *
 * Careful when changing this file: the dice must be rolled in exactly the
 * same order every time (at each moment: escorted convoys' road checks,
 * then convoy robberies, then for each village in turn its mood, its bandit
 * camp and its raid). Rolling in another order would give a saved game a
 * different future than it had before. (Making a fight rolls no dice: its
 * seed is mixed from the dice's seed, see fightSeed in fights.ts.)
 */
import { CONVOY_EVERY_MS } from '../config/map'
import type { GameState } from '../core/gameState'
import { SeededDice } from '../core/random'
import { rollBanditCamp } from './banditCamps'
import { frozen, isFrozen, newConvoy, type Convoy } from './convoys'
import { ambushStrength, defenseStrength, fightSeed, isUnderAttack, type Fight } from './fights'
import { defenseChance, roadRaidChance, villageRaidChance } from './raids'
import { addTroops, hasAnyTroops, takeUpTo } from './troopCounts'
import { withFightLetter } from '../mail/fightLetters'
import { noTroops } from '../config/troops'
import type { Inbox } from '../mail/inbox'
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
  let world: World = { map: state.map, copper: state.copper, fights: state.fights, nextFightNumber: state.nextFightNumber }
  for (let next = nextEventTime(world.map); next <= now; next = nextEventTime(world.map)) {
    world = runEventsAt(passTime(world, next), next, dice)
  }
  world = passTime(world, now)
  const mail = withLettersForNewFights(state, world)
  return { ...state, map: world.map, copper: world.copper, fights: world.fights, nextFightNumber: world.nextFightNumber, mail, seed: dice.seed }
}

/** The things the clock changes: the map, the player's copper, and the fights waiting for the player. */
interface World {
  map: WorldMap
  copper: number
  fights: Fight[]
  nextFightNumber: number
}

/** The inbox with a letter for each fight that started while the clock ran (sent when it happened). */
function withLettersForNewFights(before: GameState, world: World): Inbox {
  const isNew = (fight: Fight) => !before.fights.some((old) => old.id === fight.id)
  return world.fights.filter(isNew).reduce(
    (inbox, fight) =>
      withFightLetter(inbox, { fight: fight.id, fightKind: fight.kind, villageName: findVillage(world.map, fight.village)?.name ?? 'a village', sentAt: fight.startedAt }),
    before.mail,
  )
}

// --- Finding the next event and passing time ---

/** The next time convoys leave, or the next convoy arrival, road check or end of a village mood if that's sooner. Frozen convoys wait. */
function nextEventTime(map: WorldMap): number {
  const moving = map.convoys.filter((convoy) => !isFrozen(convoy))
  const convoyArrivals = moving.map((convoy) => convoy.arrivesAt)
  const roadChecks = moving.flatMap((convoy) => (convoy.roadCheckAt !== null ? [convoy.roadCheckAt] : []))
  return Math.min(nextDepartureAfter(map.clock), ...convoyArrivals, ...roadChecks, ...moodEndTimes(map))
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

/** Moods running out, escorted convoys' road checks and convoys arriving at this moment, then (if it's time for convoys to leave) festivals, raids and new convoys. */
function runEventsAt(world: World, time: number, dice: SeededDice): World {
  let result = { ...world, map: endMoods(world.map, time) }
  for (const convoy of roadChecksDueBy(result.map, time)) result = roadCheck(result, convoy, time, dice)
  for (const convoy of convoysArrivedBy(result.map, time)) result = arrive(result, convoy, dice)
  if (isDepartureTime(time)) {
    for (const village of result.map.villages) result = convoyTime(result, village.id, time, dice)
  }
  return result
}

/** The moving convoys that have reached the kingdom by `time`, in the order they're on the map. */
function convoysArrivedBy(map: WorldMap, time: number): Convoy[] {
  return map.convoys.filter((convoy) => !isFrozen(convoy) && convoy.arrivesAt <= time)
}

/** The moving convoys with troops that are halfway along their road by `time`, in the order they're on the map. */
function roadChecksDueBy(map: WorldMap, time: number): Convoy[] {
  return map.convoys.filter((convoy) => !isFrozen(convoy) && convoy.roadCheckAt !== null && convoy.roadCheckAt <= time)
}

/** Every village mood whose time is up ends, with a line of news. */
function endMoods(map: WorldMap, time: number): WorldMap {
  let result = map
  for (const village of map.villages.filter((v) => moodIsOver(v, time))) {
    result = addMapLog(replaceVillage(result, { ...village, mood: null }), moodEndLine(village, village.mood!.kind))
  }
  return result
}

// --- A convoy with troops, halfway along its road ---

/**
 * Raiders may go for a convoy with troops halfway along its road (rolls the
 * dice once, if its village still exists). Instead of robbing it, they hold
 * it up: it's frozen where it is and a fight waits for the player.
 * Otherwise it's safe for the rest of the trip.
 */
function roadCheck(world: World, convoy: Convoy, time: number, dice: SeededDice): World {
  const village = findVillage(world.map, convoy.village)
  if (village && dice.next() < roadRaidChance(village)) return ambushed(world, convoy, village, time, dice)
  return { ...world, map: replaceConvoy(world.map, { ...convoy, roadCheckAt: null }) }
}

/** The convoy is frozen on the road, and a fight for it waits for the player, with a line of news. */
function ambushed(world: World, convoy: Convoy, village: Village, time: number, dice: SeededDice): World {
  const map = addMapLog(replaceConvoy(world.map, frozen(convoy, time)), `Raiders ambushed the convoy from ${village.name}. Its troops wait for your orders.`)
  return withNewFight({ ...world, map }, { kind: 'ambush', village: village.id, convoy: convoy.id, strength: ambushStrength(convoy.load), troops: convoy.troops }, time, dice)
}

/** The map with this convoy swapped for a changed copy (matched by id). */
function replaceConvoy(map: WorldMap, changed: Convoy): WorldMap {
  return { ...map, convoys: map.convoys.map((convoy) => (convoy.id === changed.id ? changed : convoy)) }
}

/** What a new fight is about; the clock fills in its id, seed and time. */
type FightStart = Pick<Fight, 'kind' | 'village' | 'convoy' | 'strength' | 'troops'>

/** The world with a new fight waiting for the player. Its seed is mixed from the dice's seed, so no dice are rolled. */
function withNewFight(world: World, start: FightStart, time: number, dice: SeededDice): World {
  const number = world.nextFightNumber
  const fight: Fight = { ...start, id: `f${number}`, seed: fightSeed(dice.seed, number), startedAt: time, battle: null }
  return { ...world, fights: [...world.fights, fight], nextFightNumber: number + 1 }
}

// --- A convoy arriving ---

/**
 * A convoy reaches the kingdom, unless raiders robbed it on the road.
 * A convoy with no troops rolls the dice once for that (if its village still
 * exists). A convoy with troops was checked halfway (see roadCheck), so it
 * rolls nothing here, and its troops go home.
 */
function arrive(world: World, convoy: Convoy, dice: SeededDice): World {
  const village = findVillage(world.map, convoy.village)
  const map = withoutConvoy(world.map, convoy)
  const villageName = village?.name ?? 'a village'
  if (hasAnyTroops(convoy.troops)) return deliverLoad({ ...world, map: troopsBackHome(map, convoy) }, convoy, villageName)
  if (village && dice.next() < roadRaidChance(village)) return { ...world, map: convoyRobbed(map, villageName) }
  return deliverLoad({ ...world, map }, convoy, villageName)
}

/** The convoy's troops are back home in its village the moment it arrives. */
function troopsBackHome(map: WorldMap, convoy: Convoy): WorldMap {
  const village = findVillage(map, convoy.village)
  if (!village) return map
  return replaceVillage(map, { ...village, troops: addTroops(village.troops, convoy.troops) })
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
  return { ...world, copper: world.copper + left.copper, map }
}

// --- Convoy time in one village ---

/** When convoys are due to leave: maybe a festival or sickness starts, maybe bandits camp on the road, raiders may hit the village, then it sends what's above its stockpile. */
function convoyTime(world: World, villageId: string, time: number, dice: SeededDice): World {
  // The order here is the order the dice are rolled in, so it must not change.
  const afterMood = maybeStartMood(world.map, villageId, time, dice)
  const afterCamp = maybeBanditsCamp(afterMood, villageId, dice)
  const afterRaid = maybeRaidVillage({ ...world, map: afterCamp }, villageId, time, dice)
  return { ...afterRaid, map: sendConvoy(afterRaid, villageId, time) }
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
 * Raiders may hit the village, and then its troops at home may beat them off.
 * Raiders only bother with a village that has something to take, and leave a
 * village alone while it's already under attack, so those roll no dice here.
 * Otherwise the dice are rolled once for the raid and, if it comes, once for
 * the defense (a village with no troops always loses that roll).
 * - Beaten off: nothing is lost.
 * - Not beaten off, with troops at home: a defense fight waits for the player.
 * - Not beaten off, with no troops: the raiders take everything it had stored.
 */
function maybeRaidVillage(world: World, villageId: string, time: number, dice: SeededDice): World {
  const village = villageOn(world.map, villageId)
  if (isUnderAttack(world.fights, villageId)) return world
  const raided = !isEmpty(village.stored) && dice.next() < villageRaidChance(village)
  if (!raided) return world
  if (dice.next() < defenseChance(village)) return { ...world, map: raidBeaten(world.map, village) }
  if (hasAnyTroops(village.troops)) return underAttack(world, village, time, dice)
  return { ...world, map: storesTaken(world.map, village) }
}

/** The village beat off a raid, with a line of news (troops at home did it, if there were any). */
function raidBeaten(map: WorldMap, village: Village): WorldMap {
  const who = hasAnyTroops(village.troops) ? `${village.name}'s troops` : village.name
  return counted(addMapLog(map, `${who} beat off a raid.`), 'raidsBeaten')
}

/** Raiders took everything the village had stored, with a line of news. */
function storesTaken(map: WorldMap, village: Village): WorldMap {
  const emptied = replaceVillage(map, { ...village, stored: emptyResources() })
  return counted(addMapLog(emptied, `Raiders took everything ${village.name} had stored.`), 'raidsLost')
}

/** Raiders attack the village: its troops at home go to the walls, and a defense fight waits for the player. */
function underAttack(world: World, village: Village, time: number, dice: SeededDice): World {
  const manned = replaceVillage(world.map, { ...village, troops: noTroops() })
  const map = addMapLog(manned, `Raiders attack ${village.name}! Its troops hold the walls and wait for your orders.`)
  const start: FightStart = { kind: 'defense', village: village.id, convoy: null, strength: defenseStrength(village), troops: village.troops }
  return withNewFight({ ...world, map }, start, time, dice)
}

/**
 * Sends everything above the village's stockpile toward the kingdom, if
 * there's anything to send and the village isn't under attack. The escort
 * rides with it: as many of each troop as the escort asks for, or as many
 * as are at home if that's fewer.
 */
function sendConvoy(world: World, villageId: string, time: number): WorldMap {
  const map = world.map
  const village = villageOn(map, villageId)
  if (isUnderAttack(world.fights, villageId)) return map
  const { load, left } = excessOver(village.stored, village.stockpile)
  if (isEmpty(load)) return map
  const escort = takeUpTo(village.troops, village.escort)
  const convoy = newConvoy(`c${map.nextConvoyNumber}`, village, load, time, escort.taken)
  return {
    ...replaceVillage(map, { ...village, stored: left, troops: escort.left }),
    convoys: [...map.convoys, convoy],
    nextConvoyNumber: map.nextConvoyNumber + 1,
  }
}
