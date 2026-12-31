/**
 * Sea battles for the port: a fight at sea on a trade trip, and a pirate raid on the port.
 *
 * The port's screens (built later) keep their ships as FleetShips: a kind of ship and
 * the men aboard. These builders turn fleets into a NavalBattle, and survivingFleet turns
 * a finished battle back into the ships that come home.
 *
 * - createSeaFightBattle: open sea with a few rocks, the player's ships on the left,
 *   the pirates on the right.
 * - createPortRaidBattle: the same, but the far-left column is the port's beach wall,
 *   lined with wall cannons (one a row, on rows picked at random), and the port's
 *   ships wait just right of the wall.
 *
 * The pirates a challenge rating brings are in pirateFleets.ts, and whether a fight
 * settles itself without a battle (fleet strength) in fleetStrength.ts.
 *
 * Like every rule here these are pure: the same seed always gives the same battle.
 */
import { SHIP_KINDS, type ShipKind } from '../../config/port'
import type { Tile } from '../../battle/grid'
import type { BattleUnit } from '../../battle/units'
import { SeededDice } from '../../core/random'
import type { NavalBattle } from '../navalBattle'
import { BEACH_COLUMN, makeSea, type Sea } from '../sea'
import { kindOf } from '../shipKinds'
import { makeShip, type NavalSide, type Ship } from '../ships'
import { PIRATE_SHIP_NAMES, PLAYER_SHIP_NAMES, shipName } from '../shipNames'

/**
 * One ship of a fleet, as the port keeps it: its kind and the men aboard.
 * The id must be unique among both fleets in a battle (it's the ship's id in the battle,
 * so survivingFleet hands the same id back).
 */
export interface FleetShip {
  id: string
  kind: ShipKind
  crew: number
  riflemen: number
  name?: string
  /**
   * The player's ship's captain as a battle unit (a hero at full HP, or the default captain on a
   * ship with no hero; see port/captains.ts), for when it's boarded or boards. Null or missing: no
   * captain. Pirate ships always have the Pirate Captain.
   */
  captainUnit?: BattleUnit | null
}

/**
 * A fight at sea: the player's fleet on the left facing right, the pirates on the right facing left, rocks between.
 * `firstLine` is the battle log's first line (the naval playground passes its own).
 */
export const createSeaFightBattle = (playerFleet: FleetShip[], pirateFleet: FleetShip[], seed: number, firstLine = 'Pirates! Turn 1: your fleet’s orders.'): NavalBattle => {
  const dice = new SeededDice(seed)
  const sea = makeSea(dice)
  const ships = [...fleetOnSea(playerFleet, 'player', sea), ...fleetOnSea(pirateFleet, 'enemy', sea)]
  return startingBattle(sea, ships, dice, firstLine)
}

/**
 * A pirate raid on the port: the beach wall down the far-left column with up to
 * `wallCannons` wall cannons on it (one a row, rows picked at random, never more
 * than the sea has rows), the port's ships just right of the wall, the pirates on the right.
 */
export const createPortRaidBattle = (portShips: FleetShip[], wallCannons: number, pirateFleet: FleetShip[], seed: number): NavalBattle => {
  const dice = new SeededDice(seed)
  const sea: Sea = { ...makeSea(dice), beach: true }
  const walls = wallRows(wallCannons, sea.rows, dice).map(wallCannonOnRow)
  const ships = [...fleetOnSea(portShips, 'player', sea), ...walls, ...fleetOnSea(pirateFleet, 'enemy', sea)]
  return startingBattle(sea, ships, dice, 'Pirates are raiding the port! Turn 1: your orders.')
}

/** A new battle on the player's first turn, with the dice's moved-on seed. */
const startingBattle = (sea: Sea, ships: Ship[], dice: SeededDice, firstLine: string): NavalBattle => {
  return { sea, ships, turn: 1, result: null, log: [firstLine], events: [], seed: dice.seed }
}

// ---------------------------------------------------------------------------
// Putting fleets on the sea
// ---------------------------------------------------------------------------

/**
 * A fleet's ships on the sea: the player's in column 1 (just right of the edge, or
 * of the beach wall) facing right, the pirates' in the second column from the right
 * facing left. A fleet with more ships than the sea has rows goes on into the next column in.
 */
const fleetOnSea = (fleet: FleetShip[], side: NavalSide, sea: Sea): Ship[] => {
  const player = side === 'player'
  const tiles = fleetTiles(fleet.length, player ? BEACH_COLUMN + 1 : sea.cols - 2, player ? 1 : -1, sea.rows)
  const names = player ? PLAYER_SHIP_NAMES : PIRATE_SHIP_NAMES
  return fleet.map((ship, index) =>
    makeShip({
      id: ship.id,
      kind: ship.kind,
      name: ship.name ?? shipName(names, index),
      side,
      tile: tiles[index],
      facing: player ? 'right' : 'left',
      crew: ship.crew,
      riflemen: ship.riflemen,
      // Only the player's ships carry their captain; pirates always have the Pirate Captain.
      captain: player ? (ship.captainUnit ?? null) : undefined,
    }),
  )
}

/**
 * Where `count` ships start: down `column`, spread evenly from top to bottom.
 * Once a column is full (one ship a row), the rest go one column further in (`inward` is +1 or -1).
 */
const fleetTiles = (count: number, column: number, inward: 1 | -1, rows: number): Tile[] => {
  const tiles: Tile[] = []
  for (let first = 0; first < count; first += rows) {
    const inThisColumn = Math.min(rows, count - first)
    const x = column + inward * (first / rows)
    for (let at = 0; at < inThisColumn; at++) tiles.push({ x, y: Math.floor(((at + 0.5) * rows) / inThisColumn) })
  }
  return tiles
}

/** The rows the wall cannons stand on: `count` different rows picked at random (at most every row), top to bottom. */
const wallRows = (count: number, rows: number, dice: SeededDice): number[] => {
  const free = Array.from({ length: rows }, (_, row) => row)
  const picked: number[] = []
  while (picked.length < Math.min(count, rows)) {
    const row = dice.pickFrom(free)
    free.splice(free.indexOf(row), 1)
    picked.push(row)
  }
  return picked.sort((a, b) => a - b)
}

/**
 * A wall cannon on the beach wall, on that row. It faces up the wall, so its starboard
 * gun looks out to sea along its row (see naval/shipKinds.ts). It has no crew or riflemen.
 */
const wallCannonOnRow = (row: number): Ship => {
  return makeShip({ id: `wall-${row + 1}`, name: `Wall cannon (row ${row + 1})`, kind: 'wall-cannon', side: 'player', tile: { x: BEACH_COLUMN, y: row }, facing: 'up', crew: 0, riflemen: 0 })
}

// ---------------------------------------------------------------------------
// After the battle
// ---------------------------------------------------------------------------

/**
 * The player's ships that come home from a battle, with the crew and riflemen they have left.
 * Sunk ships are gone, ships the pirates took stay with the pirates, wall cannons aren't
 * ships, and pirate ships the player took don't join the port (only ships the port built
 * come back; one the pirates took and the player took back does come home).
 */
export const survivingFleet = (battle: NavalBattle): FleetShip[] => {
  return battle.ships.filter((ship) => ship.side === 'player' && isPortBuilt(ship)).map(toFleetShip)
}

/** True if the ship is one of the kinds the player's Shipyard builds (not a pirate kind, not a wall cannon). */
const isPortBuilt = (ship: Ship): boolean => {
  const kind = kindOf(ship)
  return kind !== 'wall-cannon' && SHIP_KINDS[kind].owner === 'player'
}

/** A battle ship back as a fleet ship: its id, kind, name, the men left aboard and its captain (none if it was taken and retaken). */
const toFleetShip = (ship: Ship): FleetShip => {
  return { id: ship.id, kind: kindOf(ship) as ShipKind, crew: ship.crew, riflemen: ship.riflemen, name: ship.name, captainUnit: ship.captain ?? null }
}
