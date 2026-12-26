/**
 * Where the naval pictures live: public/art/naval/, drawn by the scripts in
 * scripts/naval/. Files in public/ are served from the site's root, so
 * public/art/naval/ship-up.svg is /art/naval/ship-up.svg.
 */
import type { Facing } from '../../../naval/facing'
import { kindOf, type NavalUnitKind } from '../../../naval/shipKinds'
import type { Ship } from '../../../naval/ships'

/** A ship seen from above, sailing that way (drawn with white sails; the screen tints it by side). */
export function shipArt(facing: Facing): string {
  return `/art/naval/ship-${facing}.svg`
}

/**
 * The picture for a unit of a kind (the port's sea battles): a ship kind's own picture for the way
 * it sails, /art/naval/ships/<kind>-<facing>.svg, or the wall cannon's picture. The kinds are
 * Transport, Escort, Ship of the Line, and the pirates' Skiff, Skirmisher and Raider (see SHIP_KINDS
 * in src/config/port.ts). The player's kinds have white sails (the screen tints them by side);
 * pirates have black sails with a skull.
 */
export function shipKindArt(kind: NavalUnitKind, facing: Facing): string {
  return kind === 'wall-cannon' ? NAVAL_ART.wallCannon : `/art/naval/ships/${kind}-${facing}.svg`
}

/**
 * The picture the sea board draws for a ship (or wall cannon): its kind's own picture for the
 * way it faces. A ship from a battle saved before ships had kinds counts as its side's default kind.
 */
export function shipPicture(ship: Ship): string {
  return shipKindArt(kindOf(ship), ship.facing)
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
