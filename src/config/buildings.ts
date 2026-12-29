/**
 * Buildings config: what each village building costs and makes.
 * Change a number here and the whole game picks it up.
 *
 * - name: shown on the map.
 * - firstCost: the price of the first one in a village, in copper: the base number
 *   in priced(...) times PRICE_SCALE (5, see economy.ts), so priced(10_000) = 50,000 = 5 silver.
 *   Only prices are scaled: perSecond (what it makes) is not.
 * - priceGrowth: each one after that in the same village costs this many
 *   times the last (1.15 = 15% more). Garrisons and stables double (2), so
 *   stacking lots of them in one village gets expensive fast.
 * - makes / perSecond: the resource it makes, and how much each second.
 *   A garrison makes nothing; it guards the village and its road instead (see map.ts).
 *   A stable makes nothing either; it makes the village's convoys faster (see map.ts).
 *   A hospital makes a sickness in its village less likely, and a community center
 *   makes a festival more likely (how much: HOSPITAL_SICKNESS_CUT and
 *   COMMUNITY_CENTER_FESTIVAL_BOOST in map.ts).
 *
 * A new building also needs adding to the BuildingKind list in src/map/resources.ts.
 */
import type { BuildingInfo } from '../map/resources'
import { priced } from './economy'

export const BUILDINGS = {
  // The first mine in each village is 1 silver, left out of the 5x (n: "Make mines start out cheaper per village").
  copperMine: { name: 'Copper mine', firstCost: 10_000, priceGrowth: 1.15, makes: 'copper', perSecond: 1 },
  alchemist: { name: 'Alchemist shop', firstCost: priced(15_000), priceGrowth: 1.15, makes: 'gunpowder', perSecond: 0.05 },
  fletcher: { name: 'Fletcher', firstCost: priced(10_000), priceGrowth: 1.15, makes: 'arrows', perSecond: 0.1 },
  mageOutpost: { name: 'Mage outpost', firstCost: priced(20_000), priceGrowth: 1.15, makes: 'crystals', perSecond: 0.1 },
  temple: { name: 'Temple', firstCost: priced(15_000), priceGrowth: 1.15, makes: 'reverence', perSecond: 0.1 },
  garrison: { name: 'Garrison', firstCost: priced(20_000), priceGrowth: 2, makes: null, perSecond: 0 },
  stable: { name: 'Stable', firstCost: priced(15_000), priceGrowth: 2, makes: null, perSecond: 0 },
  // 3 gold each to start (1 gold = 1,000,000 copper), left out of the 5x. A guess, n can dial it.
  hospital: { name: 'Hospital', firstCost: 3_000_000, priceGrowth: 1.15, makes: null, perSecond: 0 },
  communityCenter: { name: 'Community center', firstCost: 3_000_000, priceGrowth: 1.15, makes: null, perSecond: 0 },
  // n: "add a new building type, farm. generates food" and "apothecary, makes medicine".
  // Nothing uses food or medicine yet; they pile up in the kingdom for later.
  farm: { name: 'Farm', firstCost: priced(10_000), priceGrowth: 1.15, makes: 'food', perSecond: 0.1 },
  apothecary: { name: 'Apothecary', firstCost: priced(15_000), priceGrowth: 1.15, makes: 'medicine', perSecond: 0.05 },
} satisfies Record<string, BuildingInfo>
