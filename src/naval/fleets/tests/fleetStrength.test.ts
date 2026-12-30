import { describe, expect, it } from 'vitest'
import { SHIP_KINDS, SHIP_STRENGTH_PER_CANNON, SHIP_STRENGTH_PER_HULL, STRENGTH_PER_RIFLEMAN, STRENGTH_PER_SAILOR } from '../../../config/port'
import type { FleetShip } from '../fleetBattles'
import { fleetStrength, settlesItself } from '../fleetStrength'

const playerFleet: FleetShip[] = [
  { id: 'ship-1', kind: 'escort', crew: 5, riflemen: 3, name: 'Gull' },
  { id: 'ship-2', kind: 'transport', crew: 2, riflemen: 8 },
]
const pirateFleet: FleetShip[] = [
  { id: 'pirate-1', kind: 'skiff', crew: 3, riflemen: 6 },
  { id: 'pirate-2', kind: 'raider', crew: 7, riflemen: 4 },
  { id: 'pirate-3', kind: 'skirmisher', crew: 5, riflemen: 3 },
]

describe('fleet strength', () => {
  it('adds up cannons, hull, sailors and riflemen for each ship', () => {
    const escort = SHIP_KINDS.escort
    const expected = escort.cannons * SHIP_STRENGTH_PER_CANNON + escort.hull * SHIP_STRENGTH_PER_HULL + 5 * STRENGTH_PER_SAILOR + 3 * STRENGTH_PER_RIFLEMAN
    expect(fleetStrength([playerFleet[0]])).toBeCloseTo(expected)
    expect(fleetStrength(playerFleet)).toBeCloseTo(expected + fleetStrength([playerFleet[1]]))
    expect(fleetStrength([])).toBe(0)
  })

  it('settles a fight by itself only when the player’s fleet is the stronger', () => {
    expect(settlesItself(pirateFleet, playerFleet)).toBe(fleetStrength(pirateFleet) > fleetStrength(playerFleet))
    expect(settlesItself(playerFleet, [])).toBe(true)
    expect(settlesItself(playerFleet, playerFleet)).toBe(false)
  })
})
