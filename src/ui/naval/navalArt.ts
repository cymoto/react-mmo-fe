/**
 * Where the naval pictures live: public/art/naval/, drawn by the scripts in
 * scripts/naval/. Files in public/ are served from the site's root, so
 * public/art/naval/ship-up.svg is /art/naval/ship-up.svg.
 */
import type { Facing } from '../../naval/facing'
import type { NavalUnitKind } from '../../naval/shipKinds'

/** A ship seen from above, sailing that way (drawn with white sails; the screen tints it by side). */
export function shipArt(facing: Facing): string {
  return `/art/naval/ship-${facing}.svg`
}

/**
 * The picture for a unit of a kind (the port's sea battles): a ship kind's own picture for
 * the way it sails, /art/naval/ships/<kind>-<facing>.svg, or the wall cannon's picture.
 * (The playground still draws every ship with shipArt until the port's screens use this.)
 */
export function shipKindArt(kind: NavalUnitKind, facing: Facing): string {
  return kind === 'wall-cannon' ? PORT_RAID_ART.wallCannon : `/art/naval/ships/${kind}-${facing}.svg`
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
}

/** The port raid's pictures: a gun on the beach wall, and a tile of the wall itself (drawn by the port art step). */
export const PORT_RAID_ART = {
  wallCannon: '/art/naval/wall-cannon.svg',
  beachWall: '/art/naval/beach-wall.svg',
}
