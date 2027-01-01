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
 *   the player in the Mail (see map/raids/fights.ts).
 * - A raided village with troops at home may beat the raiders off; if they
 *   don't, a fight waits for the player too. Until it's fought, the village
 *   sends no convoys and isn't raided again (it still makes things).
 * - A locked village (see map/townUnlocks.ts) has none of this at convoy time: no
 *   mood, no bandit camp, no raid and no convoy.
 * - When a village's mood (a festival, a sickness, being grateful) runs out,
 *   it ends. And at convoy time, a village in no mood may get a festival or a
 *   sickness (see map/villageMoods.ts), and bandits may camp on its road (see map/raids/banditCamps.ts).
 *
 * Walking event by event means running it once for 3 hours gives the same
 * result as running it every second for 3 hours. The rolls use the seeded dice.
 *
 * This file walks the clock; what happens at each event lives next door:
 * - map/convoys/convoysOnTheRoad.ts: a convoy's halfway check and its arrival.
 * - convoyTime.ts: what happens in a village when convoys are due to leave.
 * - clockWorld.ts: the small "world" (map, copper, fights) passed along.
 * - port/portClock.ts: the port town's own clock (ships built, trade trips, pirate raids),
 *   run right after the map's, up to the same moment.
 *
 * Careful when changing this file: the dice must be rolled in exactly the
 * same order every time (at each moment: escorted convoys' road checks,
 * then convoy robberies, then for each village in turn its mood, its bandit
 * camp and its raid). Rolling in another order would give a saved game a
 * different future than it had before. (Making a fight rolls no dice: its
 * seed is mixed from the dice's seed, see fightSeed in map/raids/fights.ts.)
 */
import { CONVOY_EVERY_MS } from '../../config/map'
import type { GameState } from '../../core/gameState'
import { SeededDice } from '../../core/random'
import { secondsBetween } from '../../economy/seconds'
import { withFightLetter } from '../../mail/fightLetters'
import type { Inbox } from '../../mail/inbox'
import { worldOf, type World } from './clockWorld'
import { isFrozen } from '../convoys/convoys'
import { convoyTimeIn } from './convoyTime'
import { checkHalfway, convoyArrives, convoysArrivedBy, roadChecksDueBy } from '../convoys/convoysOnTheRoad'
import type { Fight } from '../raids/fights'
import { moodEndLine, moodIsOver } from '../villageMoods'
import { produce } from '../villages'
import { addMapLog, replaceVillage, villageNameOf, type WorldMap } from '../worldMap'
import { advancePortInGame } from '../../port/portClock'
import { isVillageOpen } from '../townUnlocks'

/**
 * The game after the map, and then the port town (see port/portClock.ts), have been
 * worked out up to `now`. The port keeps its own clock and dice, so it never changes the map's rolls.
 */
export const advanceWorld = (state: GameState, now: number): GameState => {
  return advancePortInGame(advanceMap(state, now), now)
}

/** The game after the map has been worked out up to `now`. Nothing changes if `now` is before the map's clock. */
const advanceMap = (state: GameState, now: number): GameState => {
  if (now <= state.map.clock) return state
  // The dice start from the game's seed, and the seed they end on is saved,
  // so the next run carries on the same sequence of rolls.
  const dice = new SeededDice(state.seed)
  const world = passTime(runEventsUpTo(worldOf(state), now, dice), now)
  const mail = withLettersForNewFights(state, world)
  return { ...state, map: world.map, copper: world.copper, fights: world.fights, nextFightNumber: world.nextFightNumber, mail, seed: dice.seed }
}

/** Walks from event to event, up to and including `now`: time passes up to each event, then the event happens. */
const runEventsUpTo = (start: World, now: number, dice: SeededDice): World => {
  let world = start
  for (let next = nextEventTime(world.map); next <= now; next = nextEventTime(world.map)) {
    world = runEventsAt(passTime(world, next), next, dice)
  }
  return world
}

/** The inbox with a letter for each fight that started while the clock ran (sent when it happened). */
const withLettersForNewFights = (before: GameState, world: World): Inbox => {
  const isNew = (fight: Fight) => !before.fights.some((old) => old.id === fight.id)
  return world.fights.filter(isNew).reduce(
    (inbox, fight) =>
      withFightLetter(inbox, { fight: fight.id, fightKind: fight.kind, villageName: villageNameOf(world.map, fight.village), sentAt: fight.startedAt }),
    before.mail,
  )
}

// --- Finding the next event and passing time ---

/** The next time convoys leave, or the next convoy arrival, road check or end of a village mood if that's sooner. Frozen convoys wait. */
const nextEventTime = (map: WorldMap): number => {
  return Math.min(nextDepartureAfter(map.clock), ...convoyEventTimes(map), ...moodEndTimes(map))
}

/** When each moving convoy arrives, and when each one still to be checked reaches its halfway point. Frozen convoys are left out. */
const convoyEventTimes = (map: WorldMap): number[] => {
  const moving = map.convoys.filter((convoy) => !isFrozen(convoy))
  const arrivals = moving.map((convoy) => convoy.arrivesAt)
  const roadChecks = moving.flatMap((convoy) => (convoy.roadCheckAt !== null ? [convoy.roadCheckAt] : []))
  return [...arrivals, ...roadChecks]
}

/** The first convoy departure (a whole multiple of CONVOY_EVERY_MS) strictly after `time`. */
const nextDepartureAfter = (time: number): number => {
  return (Math.floor(time / CONVOY_EVERY_MS) + 1) * CONVOY_EVERY_MS
}

/** When each village's current mood ends (villages in no mood are left out). */
const moodEndTimes = (map: WorldMap): number[] => {
  return map.villages.flatMap((village) => (village.mood ? [village.mood.endsAt] : []))
}

/** True when `time` is one of the moments convoys leave (every 30 minutes). */
const isDepartureTime = (time: number): boolean => {
  return time % CONVOY_EVERY_MS === 0
}

/** Every village makes things from the map's clock up to `until`, and the clock moves to `until`. */
const passTime = (world: World, until: number): World => {
  const seconds = secondsBetween(world.map.clock, until)
  const villages = world.map.villages.map((village) => produce(village, seconds))
  return { ...world, map: { ...world.map, villages, clock: until } }
}

// --- What happens at one moment ---

/**
 * Everything due at this moment, in this order (the order the dice are rolled in):
 * moods running out, escorted convoys' halfway checks, convoys arriving, then
 * (if it's time for convoys to leave) each village's convoy time.
 */
const runEventsAt = (world: World, time: number, dice: SeededDice): World => {
  let result: World = { ...world, map: endMoods(world.map, time) }
  for (const convoy of roadChecksDueBy(result.map, time)) result = checkHalfway(result, convoy, time, dice)
  for (const convoy of convoysArrivedBy(result.map, time)) result = convoyArrives(result, convoy, dice)
  if (isDepartureTime(time)) {
    // A locked village (see townUnlocks.ts) has no convoy time: no mood, bandit camp, raid or convoy.
    for (const village of result.map.villages.filter((each) => isVillageOpen(result.map, each.id))) result = convoyTimeIn(result, village.id, time, dice)
  }
  return result
}

/** Every village mood whose time is up ends, with a line of news. */
const endMoods = (map: WorldMap, time: number): WorldMap => {
  let result = map
  for (const village of map.villages.filter((v) => moodIsOver(v, time))) {
    result = addMapLog(replaceVillage(result, { ...village, mood: null }), moodEndLine(village, village.mood!.kind))
  }
  return result
}
