/**
 * Which way a ship points, and the sides of a ship.
 *
 * A ship faces the way it last sailed (n): up, down, left or right on the
 * screen. It can't turn without moving. Its port side is its own left as it
 * faces, and its starboard side its own right (the sailors' words), so a ship
 * facing up has port to the west and starboard to the east, and a ship
 * facing down has them the other way round.
 */
import type { Tile } from '../battle/grid'

export type Facing = 'up' | 'down' | 'left' | 'right'

/** Every facing, in the order courses are tried. */
export const FACINGS: readonly Facing[] = ['up', 'right', 'down', 'left']

/** How far one step that way moves x and y. y counts down the screen, so "up" is y - 1. */
const STEPS: Record<Facing, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
}

/** The tile one step from `tile`, that way. */
export const stepToward = (tile: Tile, facing: Facing): Tile => {
  const { dx, dy } = STEPS[facing]
  return { x: tile.x + dx, y: tile.y + dy }
}

/** The way straight back. */
export const oppositeOf = (facing: Facing): Facing => {
  return FACINGS[(FACINGS.indexOf(facing) + 2) % 4]
}

/** A ship's port (left) side, as it faces: a quarter turn anticlockwise. */
export const portOf = (facing: Facing): Facing => {
  return FACINGS[(FACINGS.indexOf(facing) + 3) % 4]
}

/** A ship's starboard (right) side, as it faces: a quarter turn clockwise. */
export const starboardOf = (facing: Facing): Facing => {
  return FACINGS[(FACINGS.indexOf(facing) + 1) % 4]
}

/** The way from one tile to the tile next to it (they must touch). */
export const directionBetween = (from: Tile, to: Tile): Facing => {
  if (to.x > from.x) return 'right'
  if (to.x < from.x) return 'left'
  return to.y < from.y ? 'up' : 'down'
}

/** How far a tile is along a facing from another tile (negative when it's behind). */
export const offsetAlong = (from: Tile, to: Tile, facing: Facing): number => {
  const { dx, dy } = STEPS[facing]
  return (to.x - from.x) * dx + (to.y - from.y) * dy
}
