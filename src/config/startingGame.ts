/**
 * What a brand-new game starts with. Only fresh saves use these; an existing
 * save keeps whatever it already has. Change them freely.
 */

/** Copper in one silver coin: 100 copper make a bronze, 100 bronze a silver (see economy/coins.ts). */
const COPPER_PER_SILVER = 100 * 100

/** The money a new game starts with: 10 silver (2 silver until prices went up 5x; n asked for 10), counted in copper like all money. */
export const STARTING_COPPER = 10 * COPPER_PER_SILVER
