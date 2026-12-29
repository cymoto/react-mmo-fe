/**
 * How each armor changes from tier to tier (n's tier art plan), used by
 * scripts/draw-armor-art.mjs to draw one picture per tier.
 *
 * The armor itself is never recoloured. Only a few parts take the tier's colour:
 * - Metal armor (plate, chain mail): its metal rims and edges (plate's ridge,
 *   belt, cuffs and pauldron rims; the mail helmet's brim and the trim stripes).
 * - Leather armor: only its metal bits (the buckle, goggle frames, shoulder
 *   studs and the stud on the chest).
 * - Cloth (robes, padded vest, combat suit): only the trim, buckles and clasps.
 * - Gem tiers (Onyx and up) also set small gems into the armor, and the chest
 *   or collar clasp becomes that gem.
 *
 * Each function takes the armor's own look (its colours, see look() in
 * draw-armor-art.mjs) and a tier id, and returns the look for that tier.
 * The parts they set (rim, buckle, studs, metal, clasp, gems) are explained
 * where the bodies and heads use them (scripts/armor-art/bodies.mjs, heads.mjs).
 */
import { material, tint } from '../pixel-canvas.mjs'
import { TIER_COLORS, isGemTier, tierMaterial } from '../tier-art/tierPalette.mjs'

/** The tier's colour as a material, and its gem material on gem tiers (null on metal tiers). */
const tierBits = (tier) => {
  return { metal: tierMaterial(tier), gems: isGemTier(tier) ? tierMaterial(tier) : null }
}

/** A buckle in the tier's colour, a little lighter so it stands out on a belt of the same colour. */
const buckleIn = (metal) => {
  return material(tint(metal.base, 0.3))
}

/** The clasp gem: the tier's gem on gem tiers, else the armor's own gem. */
const claspGem = (look, tier) => {
  return isGemTier(tier) ? TIER_COLORS[tier] : look.gem
}

/**
 * Plate armor: every gold rim (ridge, belt, cuffs, knee and pauldron rims,
 * cheek guards) is metal trim, so the trim itself takes the tier's colour.
 */
export const plateTier = (look, tier) => {
  const { metal, gems } = tierBits(tier)
  return { ...look, trim: metal, gem: claspGem(look, tier), gems }
}

/** Chain mail: the helmet's brim, the trim stripes and the belt take the tier's colour; the mail stays steel. */
export const chainTier = (look, tier) => {
  const { metal, gems } = tierBits(tier)
  return { ...look, rim: metal, buckle: buckleIn(metal), gem: claspGem(look, tier), gems }
}

/**
 * Leather armor: the leather and its straps stay; only the metal bits change:
 * the buckle, the goggle frames, studs on the shoulder pads and the chest stud.
 */
export const leatherTier = (look, tier) => {
  const { metal, gems } = tierBits(tier)
  const chestStud = isGemTier(tier) ? TIER_COLORS[tier] : metal.base
  return { ...look, buckle: buckleIn(metal), metal, studs: metal, gem: chestStud, gems }
}

/** Robes: all the trim (front stripe, hem, cuffs and hood collar) takes the tier's colour. */
export const robeTier = (look, tier) => {
  const { metal, gems } = tierBits(tier)
  return { ...look, trim: metal, gem: claspGem(look, tier), gems }
}

/**
 * The padded vest: its trim stripes, belt, buckle and hood collar take the tier's
 * colour; the padded knee and hand guards (also trim coloured today) stay.
 */
export const paddedTier = (look, tier) => {
  const { metal, gems } = tierBits(tier)
  return { ...look, rim: metal, buckle: buckleIn(metal), gem: claspGem(look, tier), gems }
}

/**
 * The combat suit: the brown suit, gloves, boots and neck wrap stay; the thin belt,
 * its buckle and a new clasp on the neck wrap take the tier's colour.
 */
export const combatSuitTier = (look, tier) => {
  const { metal, gems } = tierBits(tier)
  return { ...look, rim: metal, buckle: buckleIn(metal), clasp: metal, gems }
}
