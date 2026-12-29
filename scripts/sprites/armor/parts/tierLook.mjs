/**
 * How an armor's colours change in a gear tier (n's tier art plan, see
 * scripts/tier-art/tierPalette.mjs and scripts/sprites/tierParts.mjs).
 *
 * - Metal armor (plate, chain mail, the metal buckle and studs on leather) takes
 *   the tier's colour on its metal rims, buckles and studs, Copper's included.
 * - Cloth (the robes, the padded vest, the combat suit) has no metal edges, so
 *   only its trim, buckles and clasps change. A Copper cloth item keeps its own
 *   trim colour (it looks exactly as it always has); Bronze and up take the tier's.
 * - On gem tiers (Onyx and up) the gems and clasps are the tier's gem colour, and
 *   small gems are set into the trim or metal (each armor file says where).
 */
import { material } from '../../frame.mjs'
import { edgeMaterial, gemColor, gemMaterial, PLAIN_TIER } from '../../tierParts.mjs'

/** Plain steel: what a buckle or clasp is made of on a gem tier, with the gem set into it. */
const GEM_SETTING = material('#c4cad8')

/** True for Copper: a cloth item's own colours, unchanged. */
export const isPlainCloth = (tier) => {
  return tier === PLAIN_TIER
}

/**
 * A robe's look in a tier: its trim (the front stripe, sash, hem, cuff and collar)
 * in the tier's colour from Bronze up, and its gem (the sash gem and collar clasp)
 * in the tier's gem colour on gem tiers. `hemGem` is the colour of the small gems
 * set in a row just above the hem, or null when there are none (Copper to Gold).
 */
export const robeLookIn = (look, tier) => {
  if (isPlainCloth(tier)) return { ...look, hemGem: null }
  return { ...look, trim: edgeMaterial(tier), gem: gemMaterial(tier, look.gem), hemGem: gemColor(tier) }
}

/**
 * The material for a buckle or clasp in this tier: Copper to Gold's own metal colour, or
 * plain steel on a gem tier (where a gem is set into it, so the gem shows against the metal).
 * A cloth item in Copper keeps its own buckle, `plain`.
 */
export const buckleIn = (tier, plain, { cloth = false } = {}) => {
  if (cloth && isPlainCloth(tier)) return plain
  return gemColor(tier) ? GEM_SETTING : edgeMaterial(tier)
}
