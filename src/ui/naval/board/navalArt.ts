/**
 * Where the naval pictures live: public/art/naval/, drawn by the scripts in
 * scripts/naval/. Files in public/ are served from the site's root, so
 * public/art/naval/ships/escort-side.svg is /art/naval/ships/escort-side.svg.
 */
import { kindOf, type NavalUnitKind } from '../../../naval/shipKinds'
import type { Ship } from '../../../naval/ships'
import { shownSideOf } from '../../../naval/shownSide'

/**
 * The picture for a unit of a kind: a ship kind's own side-on picture (a 3/4 view, like the
 * characters), /art/naval/ships/<kind>-side.svg, drawn sailing RIGHT (bow to the right), or the
 * wall cannon's picture. A ship picture is 48 wide and 72 tall: the bottom 48 x 48 is its tile
 * (the hull), the top 24 its masts and sails sticking up over the tile above. The kinds are
 * Transport, Escort, Ship of the Line, and the pirates' Skiff, Skirmisher and Raider (see SHIP_KINDS
 * in src/config/port.ts). The player's kinds are in the port's colours; pirates are dark with black sails.
 */
export function shipKindArt(kind: NavalUnitKind): string {
  return kind === 'wall-cannon' ? NAVAL_ART.wallCannon : `/art/naval/ships/${kind}-side.svg`
}

/** A ship's picture on the sea board: which file, and whether to mirror it (flip it left to right, in CSS). */
export interface ShipPicture {
  src: string
  mirrored: boolean
}

/**
 * The picture the sea board draws for a ship (or wall cannon): its kind's side-on picture,
 * mirrored when the ship shows its left side (the picture is drawn facing right; see
 * src/naval/shownSide.ts for which side a ship shows). A wall cannon is never mirrored.
 * A ship from a battle saved before ships had kinds counts as its side's default kind.
 */
export function shipPicture(ship: Ship): ShipPicture {
  const kind = kindOf(ship)
  return { src: shipKindArt(kind), mirrored: kind !== 'wall-cannon' && shownSideOf(ship) === 'left' }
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
