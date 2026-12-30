import { describe, expect, it } from 'vitest'
import { CARGO_CR_PER_COPPER, PORT_RAID_MIN_CR, SHIP_STRENGTH_PER_CANNON, SHIP_STRENGTH_PER_HULL, WALL_CANNON_HP } from '../../../config/port'
import { SeededDice } from '../../../core/random'
import { emptyResources } from '../../../map/resources'
import type { FleetShip } from '../../../naval/fleets/fleetBattles'
import { fleetStrength } from '../../../naval/fleets/fleetStrength'
import { hours } from '../../port'
import { defenseSettlesItself, hasDefense, nextRaidTimeAfter, portDefenseStrength, RAID_WINDOW_MS, raidChallengeRating, wallCannonStrength } from '../portRaids'

const skiff: FleetShip = { id: 'pirate-1', kind: 'skiff', crew: 3, riflemen: 6 }
const escort: FleetShip = { id: 's1', kind: 'escort', crew: 6, riflemen: 4 }

describe('port raids', () => {
  it('come twice a day, one in each 12-hour window', () => {
    expect(RAID_WINDOW_MS).toBe(hours(12))
    const dice = new SeededDice(5)
    const first = nextRaidTimeAfter(hours(3), dice)
    expect(first).toBeGreaterThanOrEqual(hours(12))
    expect(first).toBeLessThan(hours(24))
    const second = nextRaidTimeAfter(first, dice)
    expect(second).toBeGreaterThanOrEqual(hours(24))
    expect(second).toBeLessThan(hours(36))
  })

  it('are as strong as the stockpile is valuable, but never below the least rating', () => {
    expect(raidChallengeRating(emptyResources())).toBe(PORT_RAID_MIN_CR)
    const copper = Math.ceil(7 / CARGO_CR_PER_COPPER)
    expect(raidChallengeRating({ ...emptyResources(), copper })).toBe(7)
  })

  it('count each wall cannon as a one-cannon ship with the wall cannon hull', () => {
    expect(wallCannonStrength()).toBeCloseTo(SHIP_STRENGTH_PER_CANNON + WALL_CANNON_HP * SHIP_STRENGTH_PER_HULL)
    expect(portDefenseStrength([escort], 2)).toBeCloseTo(fleetStrength([escort]) + 2 * wallCannonStrength())
  })

  it('are beaten off by themselves when the port is stronger than the pirates', () => {
    expect(defenseSettlesItself([escort], 0, [skiff])).toBe(true)
    expect(defenseSettlesItself([], 0, [skiff])).toBe(false)
  })

  it('find no defense in a port with no ships and no wall cannons', () => {
    expect(hasDefense([], 0)).toBe(false)
    expect(hasDefense([], 1)).toBe(true)
    expect(hasDefense([escort], 0)).toBe(true)
  })
})

// The port's clock walks from event to event, so the next raid must always be later
// than now, or the clock would never move on (and the page would freeze).
describe('nextRaidTimeAfter at the edges', () => {
  it('is always strictly later than the time given, on a window edge, a hair before one, and for many rolls', () => {
    const dice = new SeededDice(9)
    for (const time of [0, RAID_WINDOW_MS, RAID_WINDOW_MS - 0.5, RAID_WINDOW_MS * 7 + 1]) {
      for (let roll = 0; roll < 100; roll++) expect(nextRaidTimeAfter(time, dice)).toBeGreaterThan(time)
    }
  })
})
