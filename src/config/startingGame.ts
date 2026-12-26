/**
 * What a brand-new game starts with. Only fresh saves use these; an existing
 * save keeps whatever it already has. Change them freely.
 */
import { moneyOf } from '../economy/money'

/** The money a new game starts with: 10 silver (2 silver until prices went up 5x; n asked for 10). Like all money, it's counted in copper (see economy/money.ts). */
export const STARTING_COPPER = moneyOf(10, 'silver')
