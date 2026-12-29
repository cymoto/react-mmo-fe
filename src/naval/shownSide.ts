/**
 * Which side of a ship the screen shows.
 *
 * Ships are drawn side-on (a 3/4 view, like the characters), so the picture only
 * ever shows the ship sailing left or right (n). Sailing left or right turns the
 * picture that way; sailing up or down keeps the side it last showed. This is only
 * how it looks: where its cannons fire from still follows its real facing (see
 * cannons.ts), so a ship sailing up still has its broadsides east and west.
 *
 * The sea board no longer uses this for the picture: ships now have up and down pictures too,
 * so the picture goes by facing alone (see shipView.ts). The shown side is still kept on each
 * ship and its sail events, for the record.
 */
import type { Tile } from '../battle/grid'
import { directionBetween, type Facing } from './facing'
import type { NavalSide, Ship } from './ships'

/** The two ways a ship's picture can point. */
export type ShownSide = 'left' | 'right'

/** The side a ship shows before it has sailed left or right: the player's ships point right at the pirates, the pirates left. */
const STARTING_SIDE: Record<NavalSide, ShownSide> = { player: 'right', enemy: 'left' }

/** The facing as a shown side when it is left or right, or `otherwise` when it is up or down. */
const sideOfFacing = (facing: Facing, otherwise: ShownSide): ShownSide => {
  return facing === 'left' || facing === 'right' ? facing : otherwise
}

/**
 * The side the ship shows now. A ship from a battle saved before ships had a shown side
 * goes by its facing if that's left or right, or else its side's starting side.
 */
export const shownSideOf = (ship: Ship): ShownSide => {
  return ship.shownSide ?? sideOfFacing(ship.facing, STARTING_SIDE[ship.side])
}

/** The side shown after sailing the path from `start`: the way of its last left or right step (still `start` if it only went up and down). */
export const shownSideAfter = (start: ShownSide, path: Tile[]): ShownSide => {
  let side = start
  for (let step = 1; step < path.length; step++) side = sideOfFacing(directionBetween(path[step - 1], path[step]), side)
  return side
}
