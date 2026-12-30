import { describe, expect, it } from 'vitest'
import { CARGO_CR_PER_COPPER, SEA_FIGHT_EVERY_HOURS, SHIP_KINDS, TRADE_RETURN_SHARE, TRADE_TRIP_HOURS } from '../../config/port'
import { applyAction } from '../../core/applyAction'
import { isNavalFightLetter } from '../../mail/navalFightLetters'
import { emptyResources, type Resources } from '../../map/resources'
import { hours, newPort, type Port } from '../port'
import { advancePort, advancePortInGame } from '../portClock'
import { RAID_WINDOW_MS } from '../raids/portRaids'
import { newTradeTrip } from '../tradeTrips'
import { gameWithPort, player, portShip } from './testPort'

/** Copper worth exactly this challenge rating. */
const cargoRated = (rating: number): Resources => {
  return { ...emptyResources(), copper: Math.ceil(rating / CARGO_CR_PER_COPPER) }
}

/** A port at time 0 with these changes; its first raid is far away unless a test sets it. */
const testPort = (changes: Partial<Port> = {}): Port => {
  return { ...newPort(0, 7), nextRaidAt: hours(1000), ...changes }
}

// Both have a hero captain. (A ship with no hero defends the port too, with the default captain.)
const strongShip = portShip('s1', 'ship-of-the-line', SHIP_KINDS['ship-of-the-line'].maxCrew, SHIP_KINDS['ship-of-the-line'].maxRiflemen, 'a2')
const weakShip = portShip('s2', 'transport', 1, 0, 'a3')

describe('the Shipyard, as time passes', () => {
  it('finishes each ship when it’s due, with nobody aboard', () => {
    const port = testPort({ shipOrders: [{ kind: 'escort', startsAt: 0, doneAt: hours(4) }, { kind: 'transport', startsAt: hours(4), doneAt: hours(6) }] })
    const at5 = advancePort(port, hours(5))
    expect(at5.ships).toEqual([{ id: 's1', kind: 'escort', crew: 0, riflemen: 0, name: 'Escort 1', captain: null }])
    expect(at5.shipOrders).toHaveLength(1)
    const at6 = advancePort(at5, hours(6))
    expect(at6.ships.map((ship) => ship.name)).toEqual(['Escort 1', 'Transport 2'])
    expect(at6.shipOrders).toEqual([])
  })
})

describe('trade trips, as time passes', () => {
  it('come home after 24 hours with the cargo grown, into the port’s stockpile, and the ships back in port', () => {
    const cargo = { ...emptyResources(), copper: 1000, arrows: 10 }
    const port = testPort({ trips: [newTradeTrip('t1', cargo, [weakShip], 0)] })
    const before = advancePort(port, hours(TRADE_TRIP_HOURS) - 1)
    expect(before.trips).toHaveLength(1)
    const home = advancePort(before, hours(TRADE_TRIP_HOURS))
    expect(home.trips).toEqual([])
    expect(home.ships).toEqual([weakShip])
    expect(home.stockpile.copper).toBe(Math.floor(1000 * TRADE_RETURN_SHARE))
    expect(home.stockpile.arrows).toBe(Math.floor(10 * TRADE_RETURN_SHARE))
  })

  it('meet no pirates when the cargo’s rating is 0', () => {
    const port = testPort({ trips: [newTradeTrip('t1', cargoRated(0), [weakShip], 0)] })
    const after = advancePort(port, hours(SEA_FIGHT_EVERY_HOURS))
    expect(after.fights).toEqual([])
    expect(after.trips[0].frozenAt).toBeNull()
  })

  it('beat off pirates by themselves when stronger, with no losses, and get home on time', () => {
    const port = testPort({ trips: [newTradeTrip('t1', cargoRated(2), [strongShip], 0)] })
    const home = advancePort(port, hours(TRADE_TRIP_HOURS))
    expect(home.fights).toEqual([])
    expect(home.ships).toEqual([strongShip])
    expect(home.log.some((line) => line.includes('beat off'))).toBe(true)
  })

  it('stop at sea when the pirates are stronger, with a sea fight waiting and a letter in the Mail', () => {
    const game = gameWithPort({ nextRaidAt: hours(1000), trips: [newTradeTrip('t1', cargoRated(3), [weakShip], 0)] })
    const after = advancePortInGame(game, hours(30))
    const [trip] = after.port.trips
    expect(trip.frozenAt).toBe(hours(SEA_FIGHT_EVERY_HOURS))
    const [fight] = after.port.fights
    expect(fight).toMatchObject({ id: 'n1', kind: 'seaFight', trip: 't1', startedAt: hours(1), battle: null })
    expect(fight.pirates.length).toBeGreaterThan(0)
    const letters = after.mail.letters.filter(isNavalFightLetter)
    expect(letters).toHaveLength(1)
    expect(letters[0]).toMatchObject({ fight: 'n1', fightKind: 'seaFight', sentAt: hours(1), read: false })
  })
})

describe('pirate raids, as time passes', () => {
  const stockpile = cargoRated(3)

  it('pass by a port with nothing in its stockpile, and the next raid is rolled for the next window', () => {
    const port = testPort({ nextRaidAt: hours(1), ships: [weakShip] })
    const after = advancePort(port, hours(2))
    expect(after.fights).toEqual([])
    expect(after.nextRaidAt).toBeGreaterThanOrEqual(RAID_WINDOW_MS)
    expect(after.nextRaidAt).toBeLessThan(2 * RAID_WINDOW_MS)
  })

  it('take the whole stockpile from a port with no ships and no wall cannons', () => {
    const after = advancePort(testPort({ nextRaidAt: hours(1), stockpile }), hours(2))
    expect(after.stockpile).toEqual(emptyResources())
    expect(after.fights).toEqual([])
  })

  it('are beaten off by a strong enough port', () => {
    const after = advancePort(testPort({ nextRaidAt: hours(1), stockpile, ships: [strongShip, { ...strongShip, id: 's3' }], wallCannons: 4 }), hours(2))
    expect(after.stockpile).toEqual(stockpile)
    expect(after.fights).toEqual([])
  })

  it('are beaten off by ships with no hero too: the default captains defend the port', () => {
    const noHeroes = [{ ...strongShip, captain: null }, { ...strongShip, id: 's3', captain: null }]
    const after = advancePort(testPort({ nextRaidAt: hours(1), stockpile, ships: noHeroes, wallCannons: 4 }), hours(2))
    expect(after.stockpile).toEqual(stockpile)
    expect(after.fights).toEqual([])
  })

  it('wait in the Mail when the port is too weak, and no new raid comes while one waits', () => {
    const game = gameWithPort({ nextRaidAt: hours(1), stockpile, ships: [weakShip] })
    const raided = advancePortInGame(game, hours(2))
    expect(raided.port.fights).toEqual([expect.objectContaining({ kind: 'portRaid', trip: null })])
    expect(raided.mail.letters.filter(isNavalFightLetter)[0]).toMatchObject({ fightKind: 'portRaid' })
    const dayLater = advancePortInGame(raided, hours(60))
    expect(dayLater.port.fights).toHaveLength(1)
  })
})

describe('the port’s clock', () => {
  it('gives the same result run once or step by step', () => {
    const port = testPort({ nextRaidAt: hours(1), stockpile: cargoRated(3), ships: [weakShip], trips: [newTradeTrip('t1', cargoRated(2), [strongShip], 0)] })
    const once = advancePort(port, hours(30))
    let steps = port
    for (let hour = 1; hour <= 30; hour++) steps = advancePort(steps, hours(hour))
    expect(steps).toEqual(once)
  })

  it('moves on with the world map on every tick', () => {
    const game = gameWithPort({ shipOrders: [{ kind: 'escort', startsAt: 0, doneAt: 1000 }] })
    const ticked = applyAction(game, { type: 'tick', now: 2000, player })
    expect(ticked.port.ships.map((ship) => ship.kind)).toEqual(['escort'])
    expect(ticked.port.clock).toBe(2000)
  })
})

describe('the port while the game was closed', () => {
  it('counts all the time away, so a trip comes home even after two days', () => {
    const trip = newTradeTrip('t1', cargoRated(0), [weakShip], 0)
    const game = { ...gameWithPort({ trips: [trip], nextRaidAt: hours(1000) }), lastTickAt: 0 }
    const back = applyAction(game, { type: 'resume', now: hours(48), player })
    expect(back.port.trips).toEqual([])
    expect(back.port.ships).toEqual([weakShip])
    expect(back.port.clock).toBe(hours(48))
  })
})
