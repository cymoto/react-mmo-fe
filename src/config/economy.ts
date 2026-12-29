/**
 * Economy config: one dial for every price in the game.
 *
 * n: "make everything 5x as much so that way theres more idling to be done
 * (keep mines at generating only 1 copper)".
 *
 * So every price the player pays in copper (buildings, gear, spells, miracles,
 * recruits, temple blessings and respecs, troops, troop upkeep, garrison
 * levels) is its base number times PRICE_SCALE. The base numbers stay
 * written in their own config files, wrapped in priced(...), so the price a
 * screen shows and the price the game charges always match.
 *
 * Income is NOT scaled: the kingdom's 1 copper a second (map.ts) and each
 * building's output (buildings.ts) stay as they are. Neither are rewards,
 * loot or trade offers' exchange rates (mail.ts).
 */

/** Every price is this many times its base number (5 = five times as much). */
export const PRICE_SCALE = 5

/** A price in copper: the base number times PRICE_SCALE, e.g. priced(500) = 2,500. */
export const priced = (baseCopper: number): number => {
  return baseCopper * PRICE_SCALE
}
