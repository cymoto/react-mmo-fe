/**
 * Rolling a new seed for dice of their own (a quest's, a trip's, a sea fight's), so each one
 * plays out the same way every time it's loaded.
 */
import type { SeededDice } from '../core/random'

/** A new seed from these dice: a whole number from 0 to 4,294,967,295 (it fits in 32 bits), like every seed. */
export const rollSeed = (dice: SeededDice): number => {
  // dice.next() is a fraction from 0 up to (but not including) 1, so this never reaches 4,294,967,296.
  return Math.floor(dice.next() * 4_294_967_296)
}
