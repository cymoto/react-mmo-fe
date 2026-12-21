/**
 * Where each item's and spell's picture lives. The pictures are small pixel
 * SVGs in public/art/, drawn by scripts/draw-gear-art.mjs. Files in public/
 * are served from the site's root, so public/art/gear/dagger.svg is /art/gear/dagger.svg.
 */
import type { SpellId } from '../game/battle/spells'
import type { GearId } from '../game/gear'

export function gearArt(id: GearId): string {
  return `/art/gear/${id}.svg`
}

export function spellArt(id: SpellId): string {
  return `/art/spells/${id}.svg`
}
