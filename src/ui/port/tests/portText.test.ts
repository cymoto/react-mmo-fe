/** The Port panel's words: ship crews and captains, order and trip countdowns, and a trip's pirate danger. */
import { describe, expect, it } from 'vitest'
import { gameWithPort, portShip } from '../../../port/tests/testPort'
import { captainText, cannonsPerTurnText, crewLimits } from '../shipText'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { emptyResources } from '../../../map/resources'
import { hours } from '../../../port/port'
import { frozenTrip, newTradeTrip } from '../../../port/tradeTrips'
import { orderStatusText, tripStatusText } from '../portTimes'
import { CARGO_CR_PER_COPPER } from '../../../config/port'
import { fleetStrength } from '../../../naval/fleets/fleetStrength'
import { challengeRating } from '../../../port/cargo'
import { dangerText, tripDanger, typicalPirateStrength } from '../tripDanger'

describe('ship words on the Port panel', () => {
  it('says how many cannons the crew can fire a turn: one sailor steers, each cannon takes one more', () => {
    expect(cannonsPerTurnText('escort', 0)).toBe('Needs a sailor to sail')
    expect(cannonsPerTurnText('escort', 1)).toBe('Can fire 0 of 4 cannons a turn')
    expect(cannonsPerTurnText('escort', 3)).toBe('Can fire 2 of 4 cannons a turn')
    expect(cannonsPerTurnText('escort', 6)).toBe('Can fire 4 of 4 cannons a turn')
    expect(cannonsPerTurnText('transport', 2)).toBe('No cannons')
  })

  it('lets a ship take on men up to its kind’s room, from those waiting in port', () => {
    const ship = portShip('s1', 'escort', 2, 1)
    expect(crewLimits(ship, gameWithPort({ sailors: 1, riflemen: 10 }).port)).toEqual({ crew: 3, riflemen: 4 })
    expect(crewLimits(ship, gameWithPort({ sailors: 50, riflemen: 0 }).port)).toEqual({ crew: 6, riflemen: 1 })
  })
})

describe('captainText', () => {
  it('names the ship’s hero captain, or says it sails with the default captain', () => {
    const game = { ...gameWithPort(), adventurers: [makeTestAdventurer({ id: 'a2', name: 'Vela' })] }
    expect(captainText(game, portShip('s1', 'escort', 1, 0, 'a2'))).toBe('Captain Vela')
    expect(captainText(game, portShip('s1'))).toBe('default captain')
  })
})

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

/** Cargo worth this challenge rating, in copper. */
const cargoRated = (rating: number) => ({ ...emptyResources(), copper: Math.ceil(rating / CARGO_CR_PER_COPPER) })

describe('a trade trip’s pirate danger', () => {
  it('takes the challenge rating from the cargo, and the fleet’s strength from the ships', () => {
    const ships = [portShip('s1')]
    const danger = tripDanger(cargoRated(3), ships)
    expect(danger.rating).toBe(challengeRating(cargoRated(3)))
    expect(danger.ours).toBe(fleetStrength(ships))
  })

  it('has no pirates for a rating of 0, and stronger pirates for a higher one', () => {
    expect(typicalPirateStrength(0)).toBe(0)
    expect(typicalPirateStrength(6)).toBeGreaterThan(typicalPirateStrength(2))
    expect(typicalPirateStrength(4)).toBe(typicalPirateStrength(4))
  })

  it('says it in one line: no danger, likely beaten off, or likely stopped', () => {
    expect(dangerText({ rating: 0, ours: 5, theirs: 0 })).toBe('No pirate danger')
    expect(dangerText({ rating: 3, ours: 20, theirs: 9.4 })).toBe('Pirate danger: rating 3. Your fleet 20 vs pirates about 9.4: likely to beat them off')
    expect(dangerText({ rating: 3, ours: 5, theirs: 9.4 })).toBe('Pirate danger: rating 3. Your fleet 5 vs pirates about 9.4: likely stopped, and you fight it out')
  })
})
