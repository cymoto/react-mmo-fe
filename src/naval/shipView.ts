/**
 * Which of its kind's pictures a ship shows on the sea board (n: "make ship art for ship
 * facing up and down for all ships").
 *
 * Every ship kind has three pictures (public/art/naval/ships/, drawn by
 * scripts/naval/draw-ship-kinds.mjs):
 * - <kind>-side.svg: side-on, bow to the RIGHT. A ship facing right shows it as drawn,
 *   a ship facing left shows it mirrored (flipped left to right by the screen).
 * - <kind>-up.svg: sailing up the screen, so we see its stern and the bow points away from us.
 * - <kind>-down.svg: sailing down the screen, bow toward us.
 *
 * It goes by the ship's facing alone, so while a ship glides along its course the screen
 * can pass each step's facing and the picture turns with it, step by step.
 */
import type { Ship } from './ships'

/** The three ways a ship is drawn: from the side, from behind (sailing up) and from the front (sailing down). */
export type ShipView = 'side' | 'up' | 'down'

/** Which picture to show, and whether to mirror it (only a side view facing left is mirrored). */
export interface ShipViewPose {
  view: ShipView
  mirrored: boolean
}

/** The picture a ship shows for the way it faces now. */
export const shipViewOf = (ship: Ship): ShipViewPose => {
  if (ship.facing === 'up' || ship.facing === 'down') return { view: ship.facing, mirrored: false }
  return { view: 'side', mirrored: ship.facing === 'left' }
}
