import { describe, expect, it } from 'vitest'
import { PIRATE_FLEET_MAX_SHIPS, PIRATE_SHIP_KINDS, SHIP_KINDS, type ShipKind, type ShipKindInfo } from '../../../config/port'
import { SeededDice } from '../../../core/random'
import { pirateFleetFor } from '../pirateFleets'

/** A kind's numbers, with the optional ones (like fleetPoints) readable on any kind. */
const info = (kind: ShipKind): ShipKindInfo => SHIP_KINDS[kind]

describe('the pirates a challenge rating brings', () => {
  it('is no fleet at all at rating 0', () => {
    expect(pirateFleetFor(0, new SeededDice(1))).toEqual([])
  })

  it('spends the rating on pirate ships, never more than it has', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      for (const rating of [1, 2, 5, 9]) {
        const fleet = pirateFleetFor(rating, new SeededDice(seed))
        const spent = fleet.reduce((sum, ship) => sum + (info(ship.kind).fleetPoints ?? 0), 0)
        expect(spent).toBeLessThanOrEqual(rating)
        expect(fleet.length).toBeGreaterThan(0)
        for (const ship of fleet) expect(PIRATE_SHIP_KINDS).toContain(ship.kind)
      }
    }
  })

  it('spends it all, as long as the ship limit allows', () => {
    const fleet = pirateFleetFor(5, new SeededDice(8))
    expect(fleet.reduce((sum, ship) => sum + (info(ship.kind).fleetPoints ?? 0), 0)).toBe(5)
  })

  it('gives each ship its kind’s pirate crew and riflemen, and an id of its own', () => {
    const fleet = pirateFleetFor(6, new SeededDice(2))
    for (const ship of fleet) {
      expect(ship.crew).toBe(info(ship.kind).pirateCrew)
      expect(ship.riflemen).toBe(info(ship.kind).pirateRiflemen)
    }
    expect(new Set(fleet.map((ship) => ship.id)).size).toBe(fleet.length)
  })

  it(`never sends more than ${PIRATE_FLEET_MAX_SHIPS} ships`, () => {
    expect(pirateFleetFor(1000, new SeededDice(3))).toHaveLength(PIRATE_FLEET_MAX_SHIPS)
  })

  it('is the same fleet for the same dice', () => {
    expect(pirateFleetFor(7, new SeededDice(4))).toEqual(pirateFleetFor(7, new SeededDice(4)))
  })
})
