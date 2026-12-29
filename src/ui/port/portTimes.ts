/**
 * Countdowns on the Port panel: a ship being built, and a trade trip at sea.
 * The screens pass the port's own clock (port.clock), which moves on with every tick.
 */
import type { ShipOrder } from '../../port/port'
import type { TradeTrip } from '../../port/tradeTrips'
import { secondsUntil } from '../shared/text/countdowns'
import { formatDuration } from '../shared/text/formatDuration'

/** "Building, done in 3 hours", or "Waiting its turn, done in 5 hours" while the ship before it is still being built. */
export const orderStatusText = (order: ShipOrder, clock: number): string => {
  const doneIn = formatDuration(secondsUntil(order.doneAt, clock))
  return clock < order.startsAt ? `Waiting its turn, done in ${doneIn}` : `Building, done in ${doneIn}`
}

/** "Home in 20 hours", or "Stopped by pirates (20 hours left)" while it's frozen at sea (its time doesn't run). */
export const tripStatusText = (trip: TradeTrip, clock: number): string => {
  if (trip.frozenAt !== null) return `Stopped by pirates (${formatDuration(secondsUntil(trip.arrivesAt, trip.frozenAt))} left)`
  return `Home in ${formatDuration(secondsUntil(trip.arrivesAt, clock))}`
}
