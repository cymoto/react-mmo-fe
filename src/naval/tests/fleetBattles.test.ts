import { describe, expect, it } from 'vitest'
import { SEA_ROWS } from '../../config/naval'
import {
  PIRATE_FLEET_MAX_SHIPS,
  PIRATE_SHIP_KINDS,
  SHIP_KINDS,
  SHIP_STRENGTH_PER_CANNON,
  SHIP_STRENGTH_PER_HULL,
  type ShipKind,
  type ShipKindInfo,
  STRENGTH_PER_RIFLEMAN,
  STRENGTH_PER_SAILOR,
} from '../../config/port'
import { SeededDice } from '../../core/random'
import {
  createPortRaidBattle,
  createSeaFightBattle,
  fleetStrength,
  pirateFleetFor,
  settlesItself,
  survivingFleet,
  type FleetShip,
} from '../fleetBattles'
import { findShip, shipsOf, withoutShip, withResultChecked, withShip } from '../navalBattle'
import { isOpenWater } from '../sea'
import { isWallCannon } from '../shipKinds'

/** A kind's numbers, with the optional ones (like fleetPoints) readable on any kind. */
const info = (kind: ShipKind): ShipKindInfo => SHIP_KINDS[kind]

const playerFleet: FleetShip[] = [
  { id: 'ship-1', kind: 'escort', crew: 5, riflemen: 3, name: 'Gull' },
  { id: 'ship-2', kind: 'transport', crew: 2, riflemen: 8 },
]
const pirateFleet: FleetShip[] = [
  { id: 'pirate-1', kind: 'skiff', crew: 3, riflemen: 6 },
  { id: 'pirate-2', kind: 'raider', crew: 7, riflemen: 4 },
  { id: 'pirate-3', kind: 'skirmisher', crew: 5, riflemen: 3 },
]

describe('a fight at sea', () => {
  const battle = createSeaFightBattle(playerFleet, pirateFleet, 7)

  it('puts the player’s ships on the left facing right, with their own ids, kinds and men', () => {
    const mine = shipsOf(battle, 'player')
    expect(mine.map((ship) => ship.id)).toEqual(['ship-1', 'ship-2'])
    expect(mine[0]).toMatchObject({ kind: 'escort', crew: 5, riflemen: 3, name: 'Gull', facing: 'right', tile: { x: 1 }, hull: SHIP_KINDS.escort.hull })
    expect(mine[1]).toMatchObject({ kind: 'transport', crew: 2, riflemen: 8 })
    expect(mine[1].name).toBeTruthy()
  })

  it('puts the pirates on the right facing left', () => {
    const pirates = shipsOf(battle, 'enemy')
    expect(pirates.map((ship) => ship.kind)).toEqual(['skiff', 'raider', 'skirmisher'])
    for (const ship of pirates) expect(ship).toMatchObject({ facing: 'left', tile: { x: battle.sea.cols - 2 } })
    expect(pirates[1].hull).toBe(SHIP_KINDS.raider.hull)
  })

  it('is open sea with rocks, no beach, and the same battle for the same seed', () => {
    expect(battle.sea.beach).toBeFalsy()
    expect(createSeaFightBattle(playerFleet, pirateFleet, 7)).toEqual(battle)
    expect(battle).toMatchObject({ turn: 1, result: null })
  })

  it('spreads a fleet bigger than the sea is tall over a second column', () => {
    const big = Array.from({ length: SEA_ROWS + 2 }, (_, at) => ({ id: `s${at}`, kind: 'transport' as const, crew: 1, riflemen: 1 }))
    const ships = shipsOf(createSeaFightBattle(big, pirateFleet, 1), 'player')
    expect(new Set(ships.map((ship) => `${ship.tile.x},${ship.tile.y}`)).size).toBe(big.length)
    expect(ships.filter((ship) => ship.tile.x === 2)).toHaveLength(2)
  })
})

describe('a pirate raid on the port', () => {
  const battle = createPortRaidBattle(playerFleet, 4, pirateFleet, 3)
  const walls = battle.ships.filter(isWallCannon)

  it('has a beach wall down the far-left column that no ship can sail onto', () => {
    expect(battle.sea.beach).toBe(true)
    for (let y = 0; y < battle.sea.rows; y++) expect(isOpenWater(battle.sea, { x: 0, y })).toBe(false)
  })

  it('lines the wall with the wall cannons, one a row on rows picked at random, on the player’s side', () => {
    expect(walls).toHaveLength(4)
    expect(new Set(walls.map((wall) => wall.tile.y)).size).toBe(4)
    for (const wall of walls) expect(wall).toMatchObject({ side: 'player', kind: 'wall-cannon', tile: { x: 0 }, crew: 0, riflemen: 0 })
    expect(createPortRaidBattle(playerFleet, 4, pirateFleet, 3)).toEqual(battle)
    const otherRows = createPortRaidBattle(playerFleet, 4, pirateFleet, 99).ships.filter(isWallCannon).map((wall) => wall.tile.y)
    expect(otherRows).not.toEqual(walls.map((wall) => wall.tile.y))
  })

  it(`never has more wall cannons than rows (${SEA_ROWS})`, () => {
    expect(createPortRaidBattle([], 99, pirateFleet, 1).ships.filter(isWallCannon)).toHaveLength(SEA_ROWS)
    expect(createPortRaidBattle(playerFleet, 0, pirateFleet, 1).ships.filter(isWallCannon)).toHaveLength(0)
  })

  it('puts the port’s ships just right of the wall, and the pirates on the right', () => {
    const ships = shipsOf(battle, 'player').filter((ship) => !isWallCannon(ship))
    for (const ship of ships) expect(ship.tile.x).toBe(1)
    for (const pirate of shipsOf(battle, 'enemy')) expect(pirate.tile.x).toBe(battle.sea.cols - 2)
  })

  it('is lost only once every ship and wall cannon of the port is gone', () => {
    let next = battle
    for (const ship of shipsOf(battle, 'player').filter((one) => !isWallCannon(one))) next = withoutShip(next, ship.id)
    expect(withResultChecked(next).result).toBeNull()
    for (const wall of walls) next = withoutShip(next, wall.id)
    expect(withResultChecked(next).result).toBe('lost')
  })
})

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

describe('the fleet that comes home', () => {
  const battle = createSeaFightBattle(playerFleet, pirateFleet, 7)

  it('lists the player’s ships still afloat, with the men they have left', () => {
    const hurt = withShip(battle, { ...findShip(battle, 'ship-1')!, crew: 2, riflemen: 1 })
    expect(survivingFleet(hurt)).toEqual([
      { id: 'ship-1', kind: 'escort', crew: 2, riflemen: 1, name: 'Gull', captainUnit: null },
      { id: 'ship-2', kind: 'transport', crew: 2, riflemen: 8, name: findShip(battle, 'ship-2')!.name, captainUnit: null },
    ])
  })

  it('leaves out sunk ships and ships the pirates took', () => {
    const sunk = withoutShip(battle, 'ship-1')
    const taken = withShip(sunk, { ...findShip(sunk, 'ship-2')!, side: 'enemy' })
    expect(survivingFleet(taken)).toEqual([])
  })

  it('leaves out pirate ships the player took: they don’t join the port', () => {
    const prize = withShip(battle, { ...findShip(battle, 'pirate-1')!, side: 'player' })
    expect(survivingFleet(prize).map((ship) => ship.id)).toEqual(['ship-1', 'ship-2'])
  })

  it('leaves out the wall cannons after a raid', () => {
    expect(survivingFleet(createPortRaidBattle(playerFleet, 3, pirateFleet, 1)).map((ship) => ship.id)).toEqual(['ship-1', 'ship-2'])
  })
})
