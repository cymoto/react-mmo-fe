/**
 * navalOrders: plain functions that turn what the player did on the sea battle
 * screen into the orders the rules understand (src/naval/commands.ts), used by
 * useNavalControls.ts. Being plain functions, they're tested without drawing anything.
 */
import { sameTile, tileKey, type Tile } from '../../battle/grid'
import type { Sea } from '../../naval/sea'
import { stepToward, type Direction } from '../battle/keyboard/keys'
import type { NavalCommand } from '../../naval/commands'
import { nextShipArrow, shipReachable } from '../../naval/movement'
import type { NavalBattle } from '../../naval/navalBattle'
import type { ShipOptions } from '../../naval/shipOptions'
import type { Broadside, Ship } from '../../naval/ships'

/** The orders that need a target: a broadside from one side, the rifles, or boarding. */
export type Order = Broadside | 'rifles' | 'board'

/** The arrow if it starts on the ship's tile; otherwise (a new ship, or it has just sailed a leg) a fresh arrow at its bow. */
export const arrowStartingOn = (arrow: Tile[], ship: Ship): Tile[] => {
  return arrow.length > 0 && sameTile(arrow[0], ship.tile) ? arrow : [ship.tile]
}

/**
 * The order to sail along the arrow, if it ends on the tile. Otherwise (a tap with no
 * mouse moving first) it tries growing the arrow to the tile, and failing that takes
 * the shortest course there from the ship. Null when the ship can't get there.
 */
export const sailCommand = (battle: NavalBattle, ship: Ship, arrow: Tile[], tile: Tile): NavalCommand | null => {
  const grown = nextShipArrow(battle, ship, arrowStartingOn(arrow, ship), tile)
  const endsThere = sameTile(grown[grown.length - 1], tile)
  const path = endsThere ? grown : shipReachable(battle, ship).get(tileKey(tile))
  return path && path.length > 1 ? { kind: 'move', shipId: ship.id, path } : null
}

/** The command for an order button used on a target: rifles, boarding, or a broadside from one side. */
export const orderCommand = (ship: Ship, order: Order, target: Ship): NavalCommand => {
  if (order === 'rifles') return { kind: 'rifles', shipId: ship.id, targetId: target.id }
  if (order === 'board') return { kind: 'board', shipId: ship.id, targetId: target.id }
  return { kind: 'broadside', shipId: ship.id, side: order, targetId: target.id }
}

/** The targets for an order, from the ship's options. */
export const targetsFor = (options: ShipOptions, order: Order): Ship[] => {
  return order === 'board' ? options.board.map((option) => option.ship) : options[order]
}

/** The tile one step that way from `tile`, or the same tile when that would leave the sea (the keyboard's cursor stops at the edges). */
export const seaCursorStep = (sea: Sea, tile: Tile, direction: Direction): Tile => {
  const next = stepToward(tile, direction)
  const onSea = next.x >= 0 && next.y >= 0 && next.x < sea.cols && next.y < sea.rows
  return onSea ? next : tile
}

/**
 * The gold arrow after an arrow key (or WASD) while steering: its tip moves one tile that way,
 * so it grows by a legal step, or shrinks back when the step goes back over it (nextShipArrow).
 */
export const arrowAfterKey = (battle: NavalBattle, ship: Ship, arrow: Tile[], direction: Direction): Tile[] => {
  const current = arrowStartingOn(arrow, ship)
  const tip = current[current.length - 1]
  return nextShipArrow(battle, ship, current, stepToward(tip, direction))
}
