/**
 * Cargo: a pile of resources a trade trip carries, or the port's stockpile.
 *
 * - cargoValue: what a pile is worth in copper (each resource at its trade value, config/mail.ts).
 * - challengeRating: how dangerous a pile makes a trip or a raid (n: "add a multiplier to the
 *   whole value of the cargo and then round down"), see CARGO_CR_PER_COPPER in config/port.ts.
 * - returnedCargo: what a trade trip brings back (n: the same resources, 1.1 times over).
 * - cargoFrom: a full pile from the few amounts a screen sends (missing ones are 0).
 */
import { RESOURCE_VALUES } from '../config/mail'
import { CARGO_CR_PER_COPPER, TRADE_RETURN_SHARE } from '../config/port'
import { emptyResources, RESOURCE_KINDS, type Resources } from '../map/resources'

/** What the pile is worth in copper: each resource times its trade value, added up. */
export const cargoValue = (pile: Resources): number => {
  return RESOURCE_KINDS.reduce((total, kind) => total + pile[kind] * RESOURCE_VALUES[kind], 0)
}

/** How dangerous the pile is: its value times CARGO_CR_PER_COPPER, rounded down. 0 means pirates leave it alone. */
export const challengeRating = (pile: Resources): number => {
  return Math.floor(cargoValue(pile) * CARGO_CR_PER_COPPER)
}

/** What a trip brings home: each resource it carried times TRADE_RETURN_SHARE, rounded down. */
export const returnedCargo = (cargo: Resources): Resources => {
  return eachKind((kind) => Math.floor(cargo[kind] * TRADE_RETURN_SHARE))
}

/** A full pile from some amounts (a resource left out counts as 0). */
export const cargoFrom = (amounts: Partial<Resources>): Resources => {
  return eachKind((kind) => amounts[kind] ?? 0)
}

/** True when every amount in the pile is a whole number of 0 or more (so a pile from a screen can be trusted). */
export const isWholePile = (pile: Resources): boolean => {
  return RESOURCE_KINDS.every((kind) => Number.isInteger(pile[kind]) && pile[kind] >= 0)
}

/** A pile made by working out each resource's amount. */
const eachKind = (amountOf: (kind: (typeof RESOURCE_KINDS)[number]) => number): Resources => {
  const pile = emptyResources()
  for (const kind of RESOURCE_KINDS) pile[kind] = amountOf(kind)
  return pile
}
