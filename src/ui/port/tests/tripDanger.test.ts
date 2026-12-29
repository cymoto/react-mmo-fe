import { describe, expect, it } from 'vitest'
import { CARGO_CR_PER_COPPER } from '../../../config/port'
import { emptyResources } from '../../../map/resources'
import { fleetStrength } from '../../../naval/fleetStrength'
import { challengeRating } from '../../../port/cargo'
import { portShip } from '../../../port/tests/testPort'
import { dangerText, tripDanger, typicalPirateStrength } from '../tripDanger'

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
