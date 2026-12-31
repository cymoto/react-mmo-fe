/**
 * The Expeditions board: one card for each of the seven resources, rolled from the game's seed
 * (so an older save without a board gets the same cards every time), and a fresh card for a
 * resource once its trip is taken.
 */
import { describe, expect, it } from 'vitest'
import { createNewGame } from '../../../core/gameState'
import { RESOURCE_KINDS } from '../../../map/resources'
import { EXPEDITION_KIND } from '../../kinds/questKinds'
import { expeditionBoardOf, expeditionHaul, expeditionsOnOffer, offerFor, withOfferTaken } from '../expeditionBoard'

describe('expeditionsOnOffer', () => {
  it('shows one card for each resource, in the resources’ order', () => {
    const cards = expeditionsOnOffer(createNewGame(0, 3))
    expect(cards.map((card) => card.resource)).toEqual([...RESOURCE_KINDS])
  })

  it('gives each card a risk, stops in range, its resource’s title and the haul for them', () => {
    for (const card of expeditionsOnOffer(createNewGame(0, 3))) {
      expect(['low', 'medium', 'high']).toContain(card.risk)
      expect(card.stops).toBeGreaterThanOrEqual(EXPEDITION_KIND.stops.min)
      expect(card.stops).toBeLessThanOrEqual(EXPEDITION_KIND.stops.max)
      expect(card.title).toBe(EXPEDITION_KIND.resources[card.resource].title)
      const perStop = EXPEDITION_KIND.resources[card.resource].haulPerStop
      expect(card.haul).toBe(Math.round(perStop * card.stops * EXPEDITION_KIND.risks[card.risk].haulTimes))
    }
  })

  it('rolls the same board for the same game every time, and another for another seed', () => {
    expect(expeditionsOnOffer(createNewGame(0, 3))).toEqual(expeditionsOnOffer(createNewGame(99, 3)))
    expect(expeditionsOnOffer(createNewGame(0, 3))).not.toEqual(expeditionsOnOffer(createNewGame(0, 4)))
  })
})

describe('expeditionHaul', () => {
  it('is the haul per stop times the stops times the risk', () => {
    const perStop = EXPEDITION_KIND.resources.arrows.haulPerStop
    expect(expeditionHaul({ resource: 'arrows', risk: 'medium', stops: 4, seed: 1 })).toBe(Math.round(perStop * 4 * 1.5))
    expect(expeditionHaul({ resource: 'arrows', risk: 'high', stops: 3, seed: 1 })).toBe(perStop * 3 * 2)
  })
})

describe('withOfferTaken', () => {
  it('rolls a new card for that resource, in the same place, and leaves the others alone', () => {
    const game = createNewGame(0, 3)
    const before = expeditionBoardOf(game)
    const after = withOfferTaken(game, 'food').expeditionBoard!
    expect(after.offers.map((offer) => offer.resource)).toEqual([...RESOURCE_KINDS])
    expect(after.rolled).toBe(before.rolled + 1)
    const foodIndex = RESOURCE_KINDS.indexOf('food')
    expect(after.offers[foodIndex].seed).not.toBe(before.offers[foodIndex].seed)
    expect(after.offers.filter((_offer, index) => index !== foodIndex)).toEqual(before.offers.filter((_offer, index) => index !== foodIndex))
  })

  it('finds the card for a resource', () => {
    const game = createNewGame(0, 3)
    expect(offerFor(game, 'medicine')?.resource).toBe('medicine')
  })
})
