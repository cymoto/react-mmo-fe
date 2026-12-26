/**
 * Amulets config: the numbers behind the amulet slot (see src/gear/amulets.ts).
 *
 * n: "Amulets": one amulet per hero, with tiers from Copper up to Red diamond, in the
 * same order as the money tiers (src/config/money.ts). A Copper amulet gives 1 stat
 * point that you choose, and each tier up gives 1 more, so Red diamond gives 19.
 * Each amulet is priced in its own metal or gem.
 */
import { priced } from './economy'

/** Stat points a Copper amulet (the first tier) gives. */
export const AMULET_FIRST_TIER_POINTS = 1

/** Extra stat points for each tier up from Copper (n: "each tier up gives 1 more"). */
export const AMULET_POINTS_PER_TIER = 1

/**
 * The Copper amulet's price in copper: priced(2_000) = 10,000 copper (1 silver).
 * Every tier up costs the same count of its own unit: the Bronze amulet is 10,000 bronze
 * (1 gold), the Gold amulet 10,000 gold, the Red diamond amulet 10,000 red diamond.
 * So each tier costs 100 times the one below. (A guess, easy to change.)
 */
export const AMULET_COPPER_PRICE = priced(2_000)
