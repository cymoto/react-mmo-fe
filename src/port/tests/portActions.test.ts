import { describe, expect, it } from 'vitest'
import { SEA_ROWS } from '../../config/naval'
import { PORT_BUILDINGS, SAILOR_PRICE, SEA_RIFLEMAN_PRICE, SHIP_KINDS, TRADE_TRIP_HOURS, WALL_CANNON_PRICE } from '../../config/port'
import { applyAction } from '../../core/applyAction'
import { emptyResources } from '../../map/resources'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { hours } from '../port'
import { gameWithPort, LOTS_OF_COPPER, player, portShip, withBothBuildings } from './testPort'
import { toMoney } from '../../economy/money'

describe('port buildings', () => {
  it('are built once each, for their price', () => {
    const built = applyAction(gameWithPort(), { type: 'buildPortBuilding', building: 'shipyard', player })
    expect(built.port.buildings.shipyard).toBe(true)
    expect(built.copper).toBe(toMoney(LOTS_OF_COPPER - PORT_BUILDINGS.shipyard.price))
    expect(applyAction(built, { type: 'buildPortBuilding', building: 'shipyard', player })).toBe(built)
  })

  it('are refused when the player can’t afford them', () => {
    const poor = { ...gameWithPort(), copper: 0n }
    expect(applyAction(poor, { type: 'buildPortBuilding', building: 'merchantCorps', player })).toBe(poor)
  })
})

describe('wall cannons', () => {
  it('are built one at a time, for their price', () => {
    const built = applyAction(gameWithPort(), { type: 'buildWallCannon', player })
    expect(built.port.wallCannons).toBe(1)
    expect(built.copper).toBe(toMoney(LOTS_OF_COPPER - WALL_CANNON_PRICE))
  })

  it('stop at one a row of the naval map', () => {
    const full = gameWithPort({ wallCannons: SEA_ROWS })
    expect(applyAction(full, { type: 'buildWallCannon', player })).toBe(full)
  })
})

describe('ordering ships', () => {
  it('needs a Shipyard', () => {
    const game = gameWithPort()
    expect(applyAction(game, { type: 'orderShip', kind: 'escort', now: 0, player })).toBe(game)
  })

  it('is paid now and done after the kind’s build hours, one ship after another', () => {
    const game = withBothBuildings(gameWithPort())
    const one = applyAction(game, { type: 'orderShip', kind: 'escort', now: 1000, player })
    const two = applyAction(one, { type: 'orderShip', kind: 'transport', now: 2000, player })
    expect(two.copper).toBe(toMoney(LOTS_OF_COPPER - SHIP_KINDS.escort.price - SHIP_KINDS.transport.price))
    const [first, second] = two.port.shipOrders
    expect(first).toEqual({ kind: 'escort', startsAt: 1000, doneAt: 1000 + hours(SHIP_KINDS.escort.buildHours) })
    expect(second.startsAt).toBe(first.doneAt)
    expect(second.doneAt).toBe(first.doneAt + hours(SHIP_KINDS.transport.buildHours))
  })

  it('refuses pirate kinds', () => {
    const game = withBothBuildings(gameWithPort())
    expect(applyAction(game, { type: 'orderShip', kind: 'raider', now: 0, player })).toBe(game)
  })
})

describe('hiring sailors and riflemen', () => {
  it('pays per head and keeps them waiting in port', () => {
    const game = withBothBuildings(gameWithPort())
    const sailors = applyAction(game, { type: 'hirePortCrew', role: 'sailor', count: 3, player })
    const riflemen = applyAction(sailors, { type: 'hirePortCrew', role: 'rifleman', count: 2, player })
    expect(riflemen.port.sailors).toBe(3)
    expect(riflemen.port.riflemen).toBe(2)
    expect(riflemen.copper).toBe(toMoney(LOTS_OF_COPPER - 3 * SAILOR_PRICE - 2 * SEA_RIFLEMAN_PRICE))
  })

  it('needs a Shipyard and a whole count of 1 or more', () => {
    const noYard = gameWithPort()
    expect(applyAction(noYard, { type: 'hirePortCrew', role: 'sailor', count: 1, player })).toBe(noYard)
    const game = withBothBuildings(gameWithPort())
    expect(applyAction(game, { type: 'hirePortCrew', role: 'sailor', count: 0, player })).toBe(game)
    expect(applyAction(game, { type: 'hirePortCrew', role: 'sailor', count: 1.5, player })).toBe(game)
  })
})

describe('crewing a ship', () => {
  const game = gameWithPort({ ships: [portShip('s1', 'escort', 0, 0)], sailors: 5, riflemen: 5 })

  it('puts men waiting in port aboard, and takes them off again', () => {
    const aboard = applyAction(game, { type: 'crewShip', ship: 's1', crew: 4, riflemen: 2, player })
    expect(aboard.port.ships[0]).toMatchObject({ crew: 4, riflemen: 2 })
    expect(aboard.port).toMatchObject({ sailors: 1, riflemen: 3 })
    const off = applyAction(aboard, { type: 'crewShip', ship: 's1', crew: 1, riflemen: 0, player })
    expect(off.port).toMatchObject({ sailors: 4, riflemen: 5 })
  })

  it('refuses more than the kind has room for, or than are waiting', () => {
    const tooMany = SHIP_KINDS.escort.maxRiflemen + 1
    expect(applyAction(game, { type: 'crewShip', ship: 's1', crew: 0, riflemen: tooMany, player })).toBe(game)
    expect(applyAction(game, { type: 'crewShip', ship: 's1', crew: 6, riflemen: 0, player })).toBe(game)
    expect(applyAction(game, { type: 'crewShip', ship: 'nope', crew: 1, riflemen: 0, player })).toBe(game)
  })
})

describe('trade trips', () => {
  // s1 is captained by Vela (a2); s3 has no captain.
  const base = withBothBuildings(gameWithPort({ ships: [portShip('s1', 'escort', 6, 4, 'a2'), portShip('s2', 'transport', 0, 0, 'a3'), portShip('s3')] }))
  const heroes = [makeTestAdventurer({ id: 'a2', name: 'Vela' }), makeTestAdventurer({ id: 'a3', name: 'Oren' })]
  const game = { ...base, adventurers: heroes, map: { ...base.map, supplies: { ...base.map.supplies, arrows: 10 } } }
  const trip = (changes = {}) => ({ type: 'startTradeTrip' as const, cargo: { copper: 500, arrows: 4 }, ships: ['s1'], now: 5000, player, ...changes })

  it('take the cargo from the kingdom and the ships from port, for 24 hours', () => {
    const after = applyAction(game, trip())
    expect(after.copper).toBe(toMoney(LOTS_OF_COPPER - 500))
    expect(after.map.supplies.arrows).toBe(6)
    expect(after.port.ships.map((ship) => ship.id)).toEqual(['s2', 's3'])
    const [sailing] = after.port.trips
    expect(sailing).toMatchObject({ id: 't1', leftAt: 5000, arrivesAt: 5000 + hours(TRADE_TRIP_HOURS), frozenAt: null })
    expect(sailing.cargo).toEqual({ ...emptyResources(), copper: 500, arrows: 4 })
    expect(sailing.ships.map((ship) => ship.id)).toEqual(['s1'])
  })

  it('need a Merchant Corps', () => {
    const noCorps = { ...game, port: { ...game.port, buildings: { shipyard: true, merchantCorps: false } } }
    expect(applyAction(noCorps, trip())).toBe(noCorps)
  })

  it('refuse more cargo than the kingdom has, or no cargo at all', () => {
    expect(applyAction(game, trip({ cargo: { arrows: 11 } }))).toBe(game)
    expect(applyAction(game, trip({ cargo: { copper: LOTS_OF_COPPER + 1 } }))).toBe(game)
    expect(applyAction(game, trip({ cargo: {} }))).toBe(game)
    expect(applyAction(game, trip({ cargo: { copper: -5 } }))).toBe(game)
  })

  it('refuse no ships, a ship named twice, a ship not in port, or one with no sailor aboard', () => {
    expect(applyAction(game, trip({ ships: [] }))).toBe(game)
    expect(applyAction(game, trip({ ships: ['s1', 's1'] }))).toBe(game)
    expect(applyAction(game, trip({ ships: ['s9'] }))).toBe(game)
    expect(applyAction(game, trip({ ships: ['s2'] }))).toBe(game)
  })

  it('refuse a ship with no captain, or whose captain is away on a quest (n: every ship needs a captain)', () => {
    expect(applyAction(game, trip({ ships: ['s3'] }))).toBe(game)
    const questing = { ...game, activeQuest: { party: ['a2'] } } as unknown as typeof game
    expect(applyAction(questing, trip())).toBe(questing)
  })
})

describe('moving the stockpile home', () => {
  it('sends its copper to the player and the rest to the kingdom’s supplies', () => {
    const game = gameWithPort({ stockpile: { ...emptyResources(), copper: 300, crystals: 2 } })
    const home = applyAction(game, { type: 'shipStockpileHome', player })
    expect(home.copper).toBe(toMoney(LOTS_OF_COPPER + 300))
    expect(home.map.supplies.crystals).toBe(game.map.supplies.crystals + 2)
    expect(home.port.stockpile).toEqual(emptyResources())
  })

  it('is refused when it’s empty or while pirates raid the port', () => {
    const empty = gameWithPort()
    expect(applyAction(empty, { type: 'shipStockpileHome', player })).toBe(empty)
    const raid = { id: 'n1', kind: 'portRaid' as const, trip: null, pirates: [], seed: 1, startedAt: 0, battle: null, ships: [], wallCannons: 0 }
    const raided = gameWithPort({ stockpile: { ...emptyResources(), copper: 300 }, fights: [raid] })
    expect(applyAction(raided, { type: 'shipStockpileHome', player })).toBe(raided)
  })
})
