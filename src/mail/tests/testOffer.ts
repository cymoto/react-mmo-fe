import type { TradeOffer } from '../tradeOffers'

/** A trade offer letter for tests: 100 arrows for 1000 copper. */
export const makeTestOffer = (overrides: Partial<TradeOffer> = {}): TradeOffer => {
  return {
    kind: 'trade',
    id: 'm1',
    from: 'Valdor',
    gives: { resource: 'arrows', amount: 100 },
    wants: { resource: 'copper', amount: 1000 },
    sentAt: 0,
    expiresAt: 2 * 60 * 60 * 1000,
    read: false,
    ...overrides,
  }
}
