/**
 * Gear tiers config: weapons and armor come in tiers, the same tiers as money.
 *
 * n: "For gear make everything copper then advance it up to gold then the tiers"
 * and "Make it linear flow increasing goodness". So every weapon and armor the
 * armory sells comes in 19 tiers, in the order of MONEY_TIERS (src/config/money.ts):
 * Copper (today's gear, unchanged), Bronze, Silver, Gold, then the 15 gems,
 * Onyx up to Red diamond. Each tier up is better by the same step:
 *
 * - bonus: every number in the item's `bonus` (attack, armor, spell power,
 *   miracle power) goes up by GEAR_TIER_BONUS_STEP per tier above Copper.
 * - needs: every stat in the item's `needs` goes up by GEAR_TIER_NEEDS_STEP per
 *   tier above Copper (n: "rise"). An item that needs nothing still needs nothing.
 * - price: the Copper price, counted in the tier's own money. Plate armor costs
 *   75,000 copper at Copper, so 75,000 bronze at Bronze, 75,000 sapphire at
 *   Sapphire (each tier is 100 times the one below, see MONEY_STEP).
 *
 * The rules that use these numbers are in src/gear/gearTiers.ts.
 */
import type { MoneyTierId } from './money'

/** How much each number in an item's bonus goes up per tier above Copper (first guess: 1). */
export const GEAR_TIER_BONUS_STEP = 1

/** How much each stat an item needs goes up per tier above Copper (first guess: 1). */
export const GEAR_TIER_NEEDS_STEP = 1

/**
 * Items whose id has this word in it come only in Copper (n: "every weapon except clubs").
 * Today that's the wooden club.
 */
export const COPPER_ONLY_WORD = 'club'

/**
 * The color of each tier, shown on the shop's tier buttons and used to tint the
 * item's picture and its battle sprite. The coins match the coin dots in
 * src/ui/shared/money.css, the gems match their icons (scripts/draw-money-art.mjs).
 * Copper gear is never tinted: it looks exactly as it always has.
 */
export const GEAR_TIER_COLORS: Record<MoneyTierId, string> = {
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

/**
 * How a tinted picture is drawn (see GearPicture.tsx and SpriteFigure.tsx): the
 * item's own picture is turned grey and brightened by this much, then the tier's
 * color is multiplied over it, so the shading stays and the color is the tier's.
 * Higher = lighter, brighter tints (first guess: 1.4).
 */
export const GEAR_TINT_BRIGHTNESS = 1.4
