/**
 * Where each picture lives. The pictures are pixel SVGs in public/art/,
 * drawn by the scripts in scripts/. Files in public/ are served from the
 * site's root, so public/art/gear/dagger.svg is /art/gear/dagger.svg.
 */
import { BOSS_WEAPON_ART, ENEMIES } from '../config/enemies'
import type { SpellId } from '../game/battle/spells'
import type { GearId } from '../game/gear'

export function gearArt(id: GearId): string {
  return `/art/gear/${id}.svg`
}

export function spellArt(id: SpellId): string {
  return `/art/spells/${id}.svg`
}

/** An enemy's own picture, by its kind ("skeleton", or "boss"). */
export function enemyArt(kind: string): string {
  return `/art/enemies/${kind}.svg`
}

/** The weapon drawn beside an enemy, or null for a monster with none (see weaponArt in src/config/enemies.ts). */
export function enemyWeaponArt(kind: string): string | null {
  const path = kind === 'boss' ? BOSS_WEAPON_ART : (ENEMIES[kind]?.weaponArt ?? null)
  return path ? `/art/${path}.svg` : null
}
