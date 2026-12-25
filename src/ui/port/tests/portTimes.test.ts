import { describe, expect, it } from 'vitest'
import { emptyResources } from '../../../map/resources'
import { hours } from '../../../port/port'
import { frozenTrip, newTradeTrip } from '../../../port/tradeTrips'
import { orderStatusText, tripStatusText } from '../portTimes'

describe('port countdowns', () => {
  it('says whether a ship order is being built or waiting its turn, and when it’s done', () => {
    const order = { kind: 'escort' as const, startsAt: hours(2), doneAt: hours(6) }
    expect(orderStatusText(order, hours(3))).toBe('Building, done in 3 hours')
    expect(orderStatusText(order, hours(1))).toBe('Waiting its turn, done in 5 hours')
  })

  it('says when a trip gets home, or that pirates stopped it (its clock stands still)', () => {
    const trip = newTradeTrip('t1', emptyResources(), [], 0)
    expect(tripStatusText(trip, hours(4))).toBe('Home in 20 hours')
    expect(tripStatusText(frozenTrip(trip, hours(4)), hours(9))).toBe('Stopped by pirates (20 hours left)')
  })
})
