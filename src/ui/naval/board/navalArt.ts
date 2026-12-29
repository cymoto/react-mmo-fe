/**
 * Where the naval pictures live: public/art/naval/, drawn by the scripts in
 * scripts/naval/. Files in public/ are served from the site's root, so
 * public/art/naval/ships/escort-side.svg is /art/naval/ships/escort-side.svg.
 */
import { kindOf, type NavalUnitKind } from '../../../naval/shipKinds'
import type { Ship } from '../../../naval/ships'
import { shipViewOf, type ShipView } from '../../../naval/shipView'

/**
 * The picture for a unit of a kind, seen one way (a 3/4 view, like the characters):
 * /art/naval/ships/<kind>-<view>.svg, where the view is
 * - side (the default): side-on, drawn sailing RIGHT (bow to the right),
 * - up: sailing up the screen, so we see the stern and the bow points away from us,
 * - down: sailing down the screen, bow toward us;
 * or the wall cannon's picture, whatever the view. Every ship picture is 48 wide and 72 tall:
 * the bottom 48 x 48 is its tile (the hull), the top 24 its masts and sails sticking up over the
 * tile above. The kinds are Transport, Escort, Ship of the Line, and the pirates' Skiff, Skirmisher
 * and Raider (see SHIP_KINDS in src/config/port.ts). The player's kinds are in the port's colours;
 * pirates are dark with black sails.
 */
export const shipKindArt = (kind: NavalUnitKind, view: ShipView = 'side'): string =>
  kind === 'wall-cannon' ? NAVAL_ART.wallCannon : `/art/naval/ships/${kind}-${view}.svg`

/** A ship's picture on the sea board: which file, and whether to mirror it (flip it left to right, in CSS). */
export interface ShipPicture {
  src: string
  mirrored: boolean
}

/**
 * The picture the sea board draws for a ship (or wall cannon), from the way it faces (see
 * src/naval/shipView.ts): its kind's up picture facing up, its down picture facing down, and its
 * side-on picture facing right, or mirrored facing left (the side picture is drawn facing right).
 * A wall cannon is never mirrored. A ship from a battle saved before ships had kinds counts as its
 * side's default kind.
 */
export const shipPicture = (ship: Ship): ShipPicture => {
  const kind = kindOf(ship)
  const { view, mirrored } = shipViewOf(ship)
  return { src: shipKindArt(kind, view), mirrored: kind !== 'wall-cannon' && mirrored }
}

/** The rest of the naval pictures, by name. */
export const NAVAL_ART = {
  deck: '/art/naval/ship-deck.svg',
  rifleman: '/art/naval/sailor-rifleman.svg',
  riflemanFiring: '/art/naval/sailor-rifleman-fire.svg',
  riflemanDown: '/art/naval/sailor-rifleman-down.svg',
  cannonball: '/art/naval/cannonball.svg',
  splash: '/art/naval/splash.svg',
  musketFlash: '/art/naval/musket-flash.svg',
  // A port raid: one tile of the stone sea wall on the beach, and a wall cannon (and a knocked-out one) laid over it.
  beachWall: '/art/naval/beach-wall.svg',
  wallCannon: '/art/naval/wall-cannon.svg',
  wallCannonDown: '/art/naval/wall-cannon-down.svg',
}
