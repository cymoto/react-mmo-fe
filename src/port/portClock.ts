/**
 * Time passing at the port: works out everything that happened between the
 * port's clock and now, walking from one event to the next in time order
 * (like the world map's clock, map/worldClock/worldClock.ts, which calls this).
 *
 * At each moment, in this order (the order the port's dice are rolled in, so it must not change):
 * 1. Ships the Shipyard finished join the ships in port.
 * 2. Each trade trip still sailing (oldest first) either gets home or meets pirates:
 *    - getting home: its cargo comes back TRADE_RETURN_SHARE times over into the
 *      port's stockpile, and its ships come back to port with their crew.
 *    - pirates: a challenge rating of 0 means none come. Otherwise a pirate fleet is
 *      rolled; a trip stronger than them beats them off by itself (no losses), and
 *      a weaker one is frozen at sea while a sea fight waits in the Mail.
 * 3. A pirate raid, if one is due (see raids/portRaids.ts). Pirates only bother with a port
 *    that has something in its stockpile, and none come while a raid waits. Every ship in
 *    port defends (one with no hero has the default captain, see captains.ts). A port with no
 *    ships and no wall cannons loses its stockpile at once; a strong one beats them off by itself;
 *    otherwise a port raid waits in the Mail.
 *
 * The port has its own dice (port.seed), so its rolls never change the map's.
 * Running it once for a day gives the same result as running it every second.
 */
import type { GameState } from '../core/gameState'
import { SeededDice } from '../core/random'
import { withNavalFightLetter } from '../mail/navalFightLetters'
import type { Inbox } from '../mail/inbox'
import { fightSeed } from '../map/raids/fights'
import { addResources, emptyResources, isEmpty } from '../map/resources'
import { settlesItself } from '../naval/fleets/fleetStrength'
import { pirateFleetFor } from '../naval/fleets/pirateFleets'
import { challengeRating, returnedCargo } from './cargo'
import type { NavalFight, NavalFightStart } from './raids/navalFights'
import { raidWaiting } from './raids/navalFights'
import { newPortShip, shipNames, withPortLog, type Port } from './port'
import { defenseSettlesItself, hasDefense, nextRaidTimeAfter, raidChallengeRating } from './raids/portRaids'
import { frozenTrip, isSailing, nextTripEventAt, replaceTrip, withNextFightLater, withoutTrip, type TradeTrip } from './tradeTrips'

/** The game with the port worked out up to `now`, and a letter in the Mail for each naval fight that started. */
export const advancePortInGame = (state: GameState, now: number): GameState => {
  const port = advancePort(state.port, now)
  if (port === state.port) return state
  return { ...state, port, mail: withLettersForNewFights(state.mail, state.port, port) }
}

/** The port worked out up to `now`. Nothing changes if `now` isn't after the port's clock. */
export const advancePort = (port: Port, now: number): Port => {
  if (now <= port.clock) return port
  // The dice start from the port's seed, and the seed they end on is saved, so the next run carries on the same rolls.
  const dice = new SeededDice(port.seed)
  let result = port
  for (let time = nextPortEventAt(result); time <= now; time = nextPortEventAt(result)) {
    result = runPortEventsAt({ ...result, clock: time }, time, dice)
  }
  return { ...result, clock: now, seed: dice.seed }
}

/** The inbox with a letter for each naval fight in `after` that wasn't in `before` (sent when it happened). */
const withLettersForNewFights = (inbox: Inbox, before: Port, after: Port): Inbox => {
  const isNew = (fight: NavalFight) => !before.fights.some((old) => old.id === fight.id)
  return after.fights.filter(isNew).reduce((letters, fight) => withNavalFightLetter(letters, { fight: fight.id, fightKind: fight.kind, sentAt: fight.startedAt }), inbox)
}

// --- Finding the next event ---

/** The soonest of: the next raid, a ship being finished, and each sailing trip's next event. Frozen trips wait. */
const nextPortEventAt = (port: Port): number => {
  const builds = port.shipOrders.map((order) => order.doneAt)
  const trips = port.trips.filter(isSailing).map(nextTripEventAt)
  return Math.min(port.nextRaidAt, ...builds, ...trips)
}

/** Everything due at this moment, in the order at the top of this file. */
const runPortEventsAt = (port: Port, time: number, dice: SeededDice): Port => {
  let result = finishShipsDueBy(port, time)
  for (const trip of result.trips.filter((trip) => isSailing(trip) && nextTripEventAt(trip) <= time)) {
    result = tripEventAt(result, trip, time, dice)
  }
  return result.nextRaidAt <= time ? raidAt(result, time, dice) : result
}

// --- 1. The Shipyard ---

/** Every ship due by `time` leaves the Shipyard and joins the ships in port, with nobody aboard yet. */
const finishShipsDueBy = (port: Port, time: number): Port => {
  let result = port
  for (const order of port.shipOrders.filter((order) => order.doneAt <= time)) {
    const ship = newPortShip(order.kind, result.nextShipNumber)
    result = withPortLog({ ...result, ships: [...result.ships, ship], nextShipNumber: result.nextShipNumber + 1 }, `The Shipyard finished ${ship.name}.`)
  }
  return { ...result, shipOrders: result.shipOrders.filter((order) => order.doneAt > time) }
}

// --- 2. Trade trips ---

/** A sailing trip gets home if it's time, otherwise pirates may come at it. */
const tripEventAt = (port: Port, trip: TradeTrip, time: number, dice: SeededDice): Port => {
  return trip.arrivesAt <= time ? tripGetsHome(port, trip) : piratesAtSea(port, trip, time, dice)
}

/** The trip is home: its cargo comes back more than it was into the stockpile, and its ships are back in port. */
const tripGetsHome = (port: Port, trip: TradeTrip): Port => {
  const back = returnedCargo(trip.cargo)
  const home = { ...port, trips: withoutTrip(port.trips, trip.id), ships: [...port.ships, ...trip.ships], stockpile: addResources(port.stockpile, back) }
  return withPortLog(home, `A trade trip came home (${shipNames(trip.ships)}) with its cargo grown.`)
}

/**
 * Pirates may come at the trip (see the top of this file). Rolls the dice for
 * the pirate fleet only when the cargo is worth pirating.
 */
const piratesAtSea = (port: Port, trip: TradeTrip, time: number, dice: SeededDice): Port => {
  const later = withNextFightLater(trip)
  const rating = challengeRating(trip.cargo)
  if (rating === 0) return withTrip(port, later)
  const pirates = pirateFleetFor(rating, dice)
  if (pirates.length === 0) return withTrip(port, later)
  if (settlesItself(trip.ships, pirates)) return withPortLog(withTrip(port, later), `A trade trip beat off ${pirates.length} pirate ${pirates.length === 1 ? 'ship' : 'ships'} at sea.`)
  const stopped = withPortLog(withTrip(port, frozenTrip(later, time)), 'Pirates stopped a trade trip at sea! It waits for your orders.')
  return withNewNavalFight(stopped, { kind: 'seaFight', trip: trip.id, pirates }, time, dice)
}

/** The port with this trip swapped for its changed copy. */
const withTrip = (port: Port, trip: TradeTrip): Port => {
  return { ...port, trips: replaceTrip(port.trips, trip) }
}

// --- 3. Raids on the port ---

/**
 * A raid is due: the next one is rolled first, then (see the top of this file)
 * nothing happens, the stockpile is taken, the raid is beaten off, or a port raid waits.
 */
const raidAt = (port: Port, time: number, dice: SeededDice): Port => {
  const scheduled = { ...port, nextRaidAt: nextRaidTimeAfter(time, dice) }
  if (raidWaiting(port.fights) || isEmpty(port.stockpile)) return scheduled
  // Every ship in port defends it (a ship with no hero has the default captain, see captains.ts).
  const defenders = port.ships
  if (!hasDefense(defenders, port.wallCannons)) return withPortLog({ ...scheduled, stockpile: emptyResources() }, 'Pirates raided the port and took its whole stockpile.')
  const pirates = pirateFleetFor(raidChallengeRating(port.stockpile), dice)
  if (defenseSettlesItself(defenders, port.wallCannons, pirates)) return withPortLog(scheduled, 'The port beat off a pirate raid.')
  const attacked = withPortLog(scheduled, 'Pirates are raiding the port! It waits for your orders.')
  return withNewNavalFight(attacked, { kind: 'portRaid', trip: null, pirates }, time, dice)
}

// --- New fights ---

/** The port with a new naval fight waiting, numbered "n1", "n2"... Its seed is mixed from the dice's seed, so no dice are rolled. */
export const withNewNavalFight = (port: Port, start: NavalFightStart, time: number, dice: SeededDice): Port => {
  const number = port.nextFightNumber
  const fight: NavalFight = { ...start, id: `n${number}`, seed: fightSeed(dice.seed, number), startedAt: time, battle: null, ships: [], wallCannons: 0 }
  return { ...port, fights: [...port.fights, fight], nextFightNumber: number + 1 }
}
