/**
 * The shared colours for gear tiers, used by every art script that draws a tier
 * (weapons, armor, amulets and the battle sprite sheets).
 *
 * n's tier art plan: don't tint a whole item. Only its metal parts change:
 * - Copper, Bronze, Silver, Gold: the tips and edges (blade edges, arrow and
 *   spear tips, the hammer's head rim) take that metal's colour.
 * - Gem tiers (Onyx up to Red diamond): the metal keeps today's colour, small
 *   gems are set into it, and the tips and edges take the gem's colour.
 * - Cloth robes and the combat suit change only their trim, buckles and clasps
 *   (plus small gems on gem tiers).
 *
 * The tier order and colours are the same as src/config/gearTiers.ts
 * (GEAR_TIER_COLORS), which the game's tier buttons use. Keep the two in step.
 *
 * Where the files go (the game's src/ui/art/art.ts and src/sprites/unitSprites.ts
 * build the same paths):
 * - Copper keeps today's file names: public/art/gear/<id>.svg and
 *   public/art/sprites/<weapons|hero-armor>/<id>.png.
 * - Every other tier goes in a tiers/ folder beside them, named <id>@<tier>:
 *   public/art/gear/tiers/<id>@sapphire.svg and
 *   public/art/sprites/weapons/tiers/<id>@sapphire.png.
 */
import { material } from '../pixel-canvas.mjs'

/** Every tier in order, lowest first (the same order as MONEY_TIERS in src/config/money.ts). */
export const TIER_IDS = [
  'copper', 'bronze', 'silver', 'gold',
  'onyx', 'amethyst', 'citrine', 'garnet', 'peridot', 'topaz', 'aquamarine', 'opal',
  'tanzanite', 'sapphire', 'emerald', 'ruby', 'diamond', 'alexandrite', 'redDiamond',
]

/** The four metal tiers; the rest are gems. */
export const METAL_TIER_IDS = TIER_IDS.slice(0, 4)

/** Each tier's base colour (the same as GEAR_TIER_COLORS in src/config/gearTiers.ts). */
export const TIER_COLORS = {
  copper: '#b4532a',
  bronze: '#c07a3a',
  silver: '#c9d1d6',
  gold: '#f5c542',
  onyx: '#3a3546',
  amethyst: '#8b3fd1',
  citrine: '#eea12a',
  garnet: '#8e1a2c',
  peridot: '#8aa32c',
  topaz: '#c9832a',
  aquamarine: '#7cc8dc',
  opal: '#e4e0da',
  tanzanite: '#5546c8',
  sapphire: '#1d48b8',
  emerald: '#1c9a50',
  ruby: '#d6213a',
  diamond: '#cdeefc',
  alexandrite: '#1aa69c',
  redDiamond: '#f2283c',
}

/** True for the gem tiers (Onyx and up): those get small gems set into the metal. */
export const isGemTier = (tier) => {
  return !METAL_TIER_IDS.includes(tier)
}

/**
 * The shaded colours for a tier's tips, edges and trim: { base, light, shade, edge }
 * (see material() in scripts/pixel-canvas.mjs).
 */
export const tierMaterial = (tier) => {
  return material(TIER_COLORS[tier])
}

/** The file name (no folder, no extension) for an item in a tier: "dagger" for Copper, "dagger@sapphire" otherwise. */
export const tieredName = (id, tier) => {
  return tier === 'copper' ? id : `${id}@${tier}`
}

/** The folder, under a picture's normal folder, that holds a tier's file: "" for Copper, "tiers" otherwise. */
export const tierFolder = (tier) => {
  return tier === 'copper' ? '' : 'tiers'
}
