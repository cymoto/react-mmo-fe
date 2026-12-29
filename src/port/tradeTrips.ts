/**
 * A trade trip from the Merchant Corps (n): some cargo and some ships with their
 * crew sail off to trade with other kingdoms. It doesn't sail on the map. It takes
 * TRADE_TRIP_HOURS (24) hours, and every SEA_FIGHT_EVERY_HOURS (1) hour on the way
 * pirates may come at it (see portClock.ts).
 *
 * When pirates are too strong for it to beat them off by itself, the trip is
 * "frozen": its clock stops where it is at sea until the player fights it out.
 * Once it's moving again it has lost the time it stood still, so it gets home that much later.
 */
import { SEA_FIGHT_EVERY_HOURS, TRADE_TRIP_HOURS } from '../config/port'
import type { Resources } from '../map/resources'
import { hours, type PortShip } from './port'

export interface TradeTrip {
  /** "t1", "t2"... */
  id: string
  /** What it carries (taken from the kingdom when it left). */
  cargo: Resources
  /** The ships on the trip, with the crew and riflemen aboard. */
  ships: PortShip[]
  /** When it left, and when it gets home (both move on by the time it stood still). */
  leftAt: number
  arrivesAt: number
  /** When pirates next may come at it. */
  nextFightAt: number
  /** When pirates stopped it at sea, or null while it sails. */
  frozenAt: number | null
}

/** A trip leaving at `time`: home TRADE_TRIP_HOURS later, its first pirate check SEA_FIGHT_EVERY_HOURS in. */
export const newTradeTrip = (id: string, cargo: Resources, ships: PortShip[], time: number): TradeTrip => {
  return { id, cargo, ships, leftAt: time, arrivesAt: time + hours(TRADE_TRIP_HOURS), nextFightAt: time + hours(SEA_FIGHT_EVERY_HOURS), frozenAt: null }
}

/** True while the trip sails (it isn't stopped at sea by pirates). */
export const isSailing = (trip: TradeTrip): boolean => {
  return trip.frozenAt === null
}

/** The next thing due for a sailing trip: getting home, or a pirate check, whichever is sooner. */
export const nextTripEventAt = (trip: TradeTrip): number => {
  return Math.min(trip.arrivesAt, trip.nextFightAt)
}

/** The trip with its next pirate check moved SEA_FIGHT_EVERY_HOURS on. */
export const withNextFightLater = (trip: TradeTrip): TradeTrip => {
  return { ...trip, nextFightAt: trip.nextFightAt + hours(SEA_FIGHT_EVERY_HOURS) }
}

/** The trip stopped at sea at `time` (pirates it couldn't beat off by itself). */
export const frozenTrip = (trip: TradeTrip, time: number): TradeTrip => {
  return { ...trip, frozenAt: time }
}

/** The trip sailing again at `time`: when it left, its next check and when it gets home all move on by the time it stood still. */
export const unfrozenTrip = (trip: TradeTrip, time: number): TradeTrip => {
  if (trip.frozenAt === null) return trip
  const heldFor = Math.max(0, time - trip.frozenAt)
  return { ...trip, leftAt: trip.leftAt + heldFor, arrivesAt: trip.arrivesAt + heldFor, nextFightAt: trip.nextFightAt + heldFor, frozenAt: null }
}

/** The trip with this id, or undefined. */
export const findTrip = (trips: readonly TradeTrip[], id: string): TradeTrip | undefined => {
  return trips.find((trip) => trip.id === id)
}

/** The list with this trip swapped for a changed copy (matched by id). */
export const replaceTrip = (trips: readonly TradeTrip[], changed: TradeTrip): TradeTrip[] => {
  return trips.map((trip) => (trip.id === changed.id ? changed : trip))
}

/** The list without the trip with this id. */
export const withoutTrip = (trips: readonly TradeTrip[], id: string): TradeTrip[] => {
  return trips.filter((trip) => trip.id !== id)
}
