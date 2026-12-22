import { describe, expect, it } from 'vitest'
import { RESOURCE_VALUES, TRADE_FAIRNESS_MAX, TRADE_FAIRNESS_MIN, TRADE_OFFER_LIFETIME_MS, TRADE_VALUE_MAX, TRADE_VALUE_MIN } from '../../config/mail'
import { SeededDice } from '../../core/random'
import * as trading from '../trading'
import { acceptTrade, cantAcceptReason, denyTrade, offerValue, rollTradeOffer } from '../tradeOffers'

/** 300 offers rolled from different seeds, to check every one keeps the rules. */
const MANY_OFFERS = Array.from({ length: 300 }, (_, i) => rollTradeOffer(new SeededDice(i), `m${i}`, 0))

describe('rolling a trade offer', () => {
  it('never trades a resource for the same resource', () => {
    for (const offer of MANY_OFFERS) expect(offer.gives.resource).not.toBe(offer.wants.resource)
  })

  it('asks for something worth between the smallest and biggest trade', () => {
    for (const offer of MANY_OFFERS) {
      expect(offerValue(offer.wants)).toBeGreaterThanOrEqual(TRADE_VALUE_MIN)
      expect(offerValue(offer.wants)).toBeLessThanOrEqual(TRADE_VALUE_MAX)
    }
  })

  it('gives something worth about the same as it asks for (inside the fair range)', () => {
    for (const offer of MANY_OFFERS) {
      const fairness = offerValue(offer.gives) / offerValue(offer.wants)
      expect(fairness).toBeGreaterThanOrEqual(TRADE_FAIRNESS_MIN)
      expect(fairness).toBeLessThanOrEqual(TRADE_FAIRNESS_MAX)
    }
  })

  it('trades whole amounts of at least 1', () => {
    for (const offer of MANY_OFFERS) {
      for (const side of [offer.gives, offer.wants]) {
        expect(Number.isInteger(side.amount)).toBe(true)
        expect(side.amount).toBeGreaterThanOrEqual(1)
      }
    }
  })

  it('uses every resource on both sides now and then', () => {
    for (const kind of Object.keys(RESOURCE_VALUES)) {
      expect(MANY_OFFERS.some((offer) => offer.gives.resource === kind)).toBe(true)
      expect(MANY_OFFERS.some((offer) => offer.wants.resource === kind)).toBe(true)
    }
  })

  it('is unread, comes from a named kingdom, and runs out after a while', () => {
    const offer = rollTradeOffer(new SeededDice(5), 'm9', 1000)
    expect(offer).toMatchObject({ kind: 'trade', id: 'm9', sentAt: 1000, expiresAt: 1000 + TRADE_OFFER_LIFETIME_MS, read: false })
    expect(offer.from.length).toBeGreaterThan(0)
  })

  it('comes out the same for the same seed', () => {
    expect(rollTradeOffer(new SeededDice(11), 'm1', 0)).toEqual(rollTradeOffer(new SeededDice(11), 'm1', 0))
  })
})

describe('what goods are worth', () => {
  it('is the amount times the value of one item', () => {
    expect(offerValue({ resource: 'arrows', amount: 10 })).toBe(10 * RESOURCE_VALUES.arrows)
  })
})

describe('the trading functions', () => {
  it('can still be imported from this file (they live in trading.ts)', () => {
    expect(acceptTrade).toBe(trading.acceptTrade)
    expect(denyTrade).toBe(trading.denyTrade)
    expect(cantAcceptReason).toBe(trading.cantAcceptReason)
  })
})
