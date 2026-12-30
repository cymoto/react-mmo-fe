/**
 * Where each picture lives. The pictures are pixel SVGs in public/art/,
 * drawn by the scripts in scripts/, plus the quest event pictures: small
 * 96 x 54 PNGs copied from the Quest game (assets/story/scenes). Files in public/ are served from the
 * site's root, so public/art/gear/dagger.svg is /art/gear/dagger.svg.
 */
import { BOSS_WEAPON_ART, ENEMIES } from '../../config/enemies'
import type { SpellId } from '../../battle/magic/spells'
import type { StructureKind } from '../../battle/units'
import type { GearId } from '../../gear/gear'
import { splitTier } from '../../gear/gearTiers'
import type { AmuletTier } from '../../gear/amulets'
import type { BanditArmorId } from '../../config/banditArmor'
import type { TroopOutfitId } from '../../config/troopOutfits'
import type { MoneyTierId } from '../../config/money'
import type { ItemId } from '../../items/items'

/** A gem tier's picture, like /art/money/sapphire.svg (drawn by scripts/draw-money-art.mjs). Coins have no picture: they're CSS dots. */
export const gemArt = (id: MoneyTierId): string => {
  return `/art/money/${id}.svg`
}

/**
 * An item's still picture. Each tier has its own picture (only its tips and edges,
 * trim and small gems change; drawn by scripts/draw-weapon-art.mjs and draw-armor-art.mjs):
 * - Copper keeps the plain name: /art/gear/dagger.svg
 * - every other tier sits in tiers/, named like the item's id: /art/gear/tiers/dagger@sapphire.svg
 */
export const gearArt = (id: GearId): string => {
  const tier = splitTier(id)?.tier ?? 'copper'
  return tier === 'copper' ? `/art/gear/${id}.svg` : `/art/gear/tiers/${id}.svg`
}

/** An amulet's shop picture, like /art/gear/amulet-gold.svg (drawn by scripts/draw-amulet-art.mjs). Amulets have no battle sprite. */
export const amuletArt = (tier: AmuletTier): string => {
  return `/art/gear/amulet-${tier}.svg`
}

/** A usable item's picture, like /art/items/potion.svg (drawn by scripts/draw-gear-art.mjs from scripts/gear-art/items.mjs). */
export const itemArt = (item: ItemId): string => {
  return `/art/items/${item}.svg`
}

/** A bandit armor's still picture (bandit armor is never sold, so it isn't in gear/). */
export const banditArmorArt = (id: BanditArmorId): string => {
  return `/art/bandit-armor/${id}.svg`
}

/** A troop outfit's still picture, like the pirate's garb (never sold either, so it has a folder of its own). */
export const troopOutfitArt = (id: TroopOutfitId): string => {
  return `/art/troop-outfits/${id}.svg`
}

/** A quest event's picture, by the image name in src/quests/story/data/events.json (like "wolves"). */
export const eventArt = (image: string): string => {
  return `/art/events/${image}.png`
}

export const spellArt = (id: SpellId): string => {
  return `/art/spells/${id}.svg`
}

/** An enemy's own picture, by its kind ("skeleton", or "boss"). */
export const enemyArt = (kind: string): string => {
  return `/art/enemies/${kind}.svg`
}

/** The picture of the convoy's cart or a gate door (drawn by scripts/draw-fight-art.mjs). */
export const structureArt = (kind: StructureKind): string => {
  return `/art/structures/${kind}.svg`
}

/** The weapon drawn beside an enemy, or null for a monster with none (see weaponArt in src/config/enemies.ts). */
export const enemyWeaponArt = (kind: string): string | null => {
  const path = kind === 'boss' ? BOSS_WEAPON_ART : (ENEMIES[kind]?.weaponArt ?? null)
  return path ? `/art/${path}.svg` : null
}

/**
 * The world map's pictures (drawn by scripts/draw-map-art.mjs). The port town sits on the shore,
 * and the shore strip repeats from top to bottom down the map's left edge.
 */
export const MAP_ART = {
  castle: '/art/map/castle.svg',
  village: '/art/map/village.svg',
  convoy: '/art/map/convoy.svg',
  portTown: '/art/map/port-town.svg',
  banditCamp: '/art/map/bandit-camp.svg',
  roadDirt: '/art/map/road-dirt.svg',
  shore: '/art/map/shore.svg',
  /** Drawn over a locked town (see map/townUnlocks.ts). */
  padlock: '/art/map/padlock.svg',
}
