import { describe, expect, it } from 'vitest'
import { RESOURCE_VALUES } from '../../config/mail'
import { CARGO_CR_PER_COPPER, TRADE_RETURN_SHARE } from '../../config/port'
import { emptyResources } from '../../map/resources'
import { cargoFrom, cargoValue, challengeRating, isWholePile, returnedCargo } from '../cargo'

describe('cargo', () => {
  it('is worth each resource times its trade value', () => {
    const pile = { ...emptyResources(), copper: 100, gunpowder: 2 }
    expect(cargoValue(pile)).toBe(100 + 2 * RESOURCE_VALUES.gunpowder)
  })

  it('has a challenge rating of its value times the multiplier, rounded down', () => {
    const copper = Math.ceil(2.5 / CARGO_CR_PER_COPPER)
    expect(challengeRating({ ...emptyResources(), copper })).toBe(2)
    expect(challengeRating({ ...emptyResources(), copper: 1 })).toBe(0)
  })

  it('comes back from a trade trip the same resources times the return share, rounded down', () => {
    const back = returnedCargo({ ...emptyResources(), copper: 1000, arrows: 7 })
    expect(back.copper).toBe(Math.floor(1000 * TRADE_RETURN_SHARE))
    expect(back.arrows).toBe(Math.floor(7 * TRADE_RETURN_SHARE))
    expect(back.crystals).toBe(0)
  })

  it('fills in resources left out as 0', () => {
    expect(cargoFrom({ arrows: 3 })).toEqual({ ...emptyResources(), arrows: 3 })
  })

  it('only trusts piles of whole numbers of 0 or more', () => {
    expect(isWholePile(cargoFrom({ copper: 5 }))).toBe(true)
    expect(isWholePile(cargoFrom({ copper: -1 }))).toBe(false)
    expect(isWholePile(cargoFrom({ copper: 1.5 }))).toBe(false)
  })
})
