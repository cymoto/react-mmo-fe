import { describe, expect, it } from 'vitest'
import { TRADE_TRIP_HOURS } from '../../config/port'
import { applyAction } from '../../core/applyAction'
import { emptyResources } from '../../map/resources'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { hours } from '../port'
import { gameWithPort, LOTS_OF_COPPER, player, portShip, withBothBuildings } from './testPort'
import { toMoney } from '../../economy/money'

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

  // (Which captains can sail is checked in captains.test.ts: captainCanSail.)
  it('let a ship with no hero sail with the default captain, but refuse one whose hero captain is away on a quest', () => {
    expect(applyAction(game, trip({ ships: ['s3'] })).port.trips[0].ships.map((ship) => ship.id)).toEqual(['s3'])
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
