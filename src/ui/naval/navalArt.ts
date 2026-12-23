/**
 * Where the naval pictures live: public/art/naval/, drawn by the scripts in
 * scripts/naval/. Files in public/ are served from the site's root, so
 * public/art/naval/ship-up.svg is /art/naval/ship-up.svg.
 */
import type { Facing } from '../../naval/facing'

/** A ship seen from above, sailing that way (drawn with white sails; the screen tints it by side). */
export function shipArt(facing: Facing): string {
  return `/art/naval/ship-${facing}.svg`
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
