import { describe, expect, it } from 'vitest'
import { RESOURCE_VALUES, TRADE_FAIRNESS_MAX, TRADE_FAIRNESS_MIN, TRADE_OFFER_LIFETIME_MS, TRADE_VALUE_MAX, TRADE_VALUE_MIN } from '../../config/mail'
import { LOCAL_PLAYER } from '../../core/actions'
import { createNewGame, type GameState } from '../../core/gameState'
import { SeededDice } from '../../core/random'
import { acceptTrade, cantAcceptReason, denyTrade, offerValue, rollTradeOffer, type TradeOffer } from '../tradeOffers'
import { makeTestOffer } from './testOffer'

/** A new game with these letters in its inbox. */
function gameWithLetters(letters: TradeOffer[], changes: Partial<GameState> = {}): GameState {
  const game = createNewGame(0, 1)
  return { ...game, ...changes, mail: { ...game.mail, letters } }
}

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

describe('accepting a trade', () => {
  const accept = (id: string) => ({ type: 'acceptTrade' as const, letter: id, player: LOCAL_PLAYER })

  it('pays what they want and gets what they give, and the letter leaves the inbox', () => {
    const game = gameWithLetters([makeTestOffer()], { copper: 1500 })
    const after = acceptTrade(game, accept('m1'))
    expect(after.copper).toBe(500)
    expect(after.map.supplies.arrows).toBe(game.map.supplies.arrows + 100)
    expect(after.mail.letters).toEqual([])
  })

  it('works for supplies both ways', () => {
    const offer = makeTestOffer({ gives: { resource: 'crystals', amount: 30 }, wants: { resource: 'gunpowder', amount: 20 } })
    const game = gameWithLetters([offer])
    const stocked = { ...game, map: { ...game.map, supplies: { ...game.map.supplies, gunpowder: 25 } } }
    const after = acceptTrade(stocked, accept('m1'))
    expect(after.map.supplies.gunpowder).toBe(5)
    expect(after.map.supplies.crystals).toBe(stocked.map.supplies.crystals + 30)
  })

  it('pays them in copper when that is what they give', () => {
    const offer = makeTestOffer({ gives: { resource: 'copper', amount: 900 }, wants: { resource: 'arrows', amount: 100 } })
    const game = gameWithLetters([offer])
    const stocked = { ...game, map: { ...game.map, supplies: { ...game.map.supplies, arrows: 100 } } }
    const after = acceptTrade(stocked, accept('m1'))
    expect(after.copper).toBe(stocked.copper + 900)
    expect(after.map.supplies.arrows).toBe(0)
  })

  it('is refused when you have too little of what they want', () => {
    const game = gameWithLetters([makeTestOffer()], { copper: 999 })
    expect(acceptTrade(game, accept('m1'))).toBe(game)
  })

  it('does nothing for a letter that is not in the inbox', () => {
    const game = gameWithLetters([makeTestOffer()], { copper: 5000 })
    expect(acceptTrade(game, accept('m7'))).toBe(game)
  })
})

describe('why a trade cannot be accepted', () => {
  it('is null when you have enough', () => {
    expect(cantAcceptReason(gameWithLetters([], { copper: 1000 }), makeTestOffer())).toBeNull()
  })

  it('names what you are short of', () => {
    expect(cantAcceptReason(gameWithLetters([], { copper: 10 }), makeTestOffer())).toBe('Not enough copper')
    const wantsArrows = makeTestOffer({ wants: { resource: 'arrows', amount: 5 } })
    expect(cantAcceptReason(gameWithLetters([]), wantsArrows)).toBe('Not enough arrows')
  })
})

describe('denying a trade', () => {
  it('takes the letter out of the inbox and changes nothing else', () => {
    const game = gameWithLetters([makeTestOffer({ id: 'm1' }), makeTestOffer({ id: 'm2' })], { copper: 5000 })
    const after = denyTrade(game, { type: 'denyTrade', letter: 'm1', player: LOCAL_PLAYER })
    expect(after.mail.letters.map((letter) => letter.id)).toEqual(['m2'])
    expect(after.copper).toBe(5000)
  })
})
