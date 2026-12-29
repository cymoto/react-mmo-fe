import { describe, expect, it } from 'vitest'
import { SEA_ROWS } from '../../../config/naval'
import { SAILOR_PRICE, SEA_RIFLEMAN_PRICE } from '../../../config/port'
import { emptyResources } from '../../../map/resources'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { gameWithPort, portShip, withBothBuildings } from '../../../port/tests/testPort'
import {
  buildingBlockedReason,
  hireBlockedReason,
  hirePrice,
  orderBlockedReason,
  stockpileBlockedReason,
  tradeBlockedReason,
  wallCannonBlockedReason,
} from '../portButtons'
import { moneyToNumber, toMoney } from '../../../economy/money'

const broke = (game = gameWithPort()) => ({ ...game, copper: 0n })

describe('why a port button is greyed out', () => {
  it('a building: already built, or too dear', () => {
    expect(buildingBlockedReason(gameWithPort(), 'shipyard')).toBeNull()
    expect(buildingBlockedReason(withBothBuildings(gameWithPort()), 'shipyard')).toBe('Already built')
    expect(buildingBlockedReason(broke(), 'merchantCorps')).toBe('Not enough copper')
  })

  it('a wall cannon: the wall is full, or too dear', () => {
    expect(wallCannonBlockedReason(gameWithPort())).toBeNull()
    expect(wallCannonBlockedReason(gameWithPort({ wallCannons: SEA_ROWS }))).toBe('The wall is full')
    expect(wallCannonBlockedReason(broke())).toBe('Not enough copper')
  })

  it('a ship order: needs the Shipyard and the price', () => {
    expect(orderBlockedReason(gameWithPort(), 'escort')).toBe('Build the Shipyard first')
    expect(orderBlockedReason(withBothBuildings(gameWithPort()), 'escort')).toBeNull()
    expect(orderBlockedReason(broke(withBothBuildings(gameWithPort())), 'escort')).toBe('Not enough copper')
  })

  it('hiring: a price per head, at least one, and the copper for all of them', () => {
    expect(hirePrice('sailor', 3)).toBe(3 * SAILOR_PRICE)
    expect(hirePrice('rifleman', 2)).toBe(2 * SEA_RIFLEMAN_PRICE)
    const game = withBothBuildings(gameWithPort())
    expect(hireBlockedReason(game, 'sailor', 0)).toBe('Pick how many')
    expect(hireBlockedReason(game, 'sailor', 2)).toBeNull()
    expect(hireBlockedReason({ ...game, copper: toMoney(SAILOR_PRICE) }, 'sailor', 2)).toBe('Not enough copper')
  })

  it('a trade trip: needs ships with a sailor each (and no hero captain away), and cargo the kingdom has', () => {
    const base = withBothBuildings(gameWithPort({ ships: [portShip('s1', 'escort', 6, 4, 'a2'), portShip('s2', 'transport', 0, 0, 'a2'), portShip('s3')] }))
    const game = { ...base, adventurers: [makeTestAdventurer({ id: 'a2' })] }
    const cargo = { ...emptyResources(), copper: 100 }
    expect(tradeBlockedReason(game, cargo, [])).toBe('Pick a ship to send')
    expect(tradeBlockedReason(game, emptyResources(), ['s1'])).toBe('Pick some cargo')
    expect(tradeBlockedReason(game, cargo, ['s2'])).toBe('Each ship needs a sailor aboard')
    // s3 has no hero: it sails with the default captain.
    expect(tradeBlockedReason(game, cargo, ['s3'])).toBeNull()
    const questing = { ...game, activeQuest: { party: ['a2'] } } as unknown as typeof game
    expect(tradeBlockedReason(questing, cargo, ['s1'])).toBe('A ship’s captain is away on a quest')
    expect(tradeBlockedReason(game, { ...cargo, copper: moneyToNumber(game.copper) + 1 }, ['s1'])).toBe('The kingdom hasn’t that much')
    expect(tradeBlockedReason(game, { ...emptyResources(), arrows: 1 }, ['s1'])).toBe('The kingdom hasn’t that much')
    expect(tradeBlockedReason(game, cargo, ['s1'])).toBeNull()
  })

  it('shipping the stockpile home: something in it, and no raid waiting', () => {
    const full = gameWithPort({ stockpile: { ...emptyResources(), copper: 5 } })
    expect(stockpileBlockedReason(gameWithPort().port)).toBe('Nothing in the stockpile')
    expect(stockpileBlockedReason(full.port)).toBeNull()
    const raid = { id: 'n1', kind: 'portRaid' as const, trip: null, pirates: [], seed: 1, startedAt: 0, battle: null, ships: [], wallCannons: 0 }
    expect(stockpileBlockedReason({ ...full.port, fights: [raid] })).toBe('Pirates are raiding the port')
  })
})
