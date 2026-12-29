/**
 * Picking by weight: an item with weight 2 comes up twice as often as one with weight 1,
 * and weight 0 means never. It uses one roll of the seeded dice, so the same seed picks the same item.
 */
import type { SeededDice } from '../../core/random'

/** One item from the list, or undefined when the list is empty or every weight is 0. */
export const pickWeighted = <T>(items: readonly T[], weightOf: (item: T) => number, dice: SeededDice): T | undefined => {
  const weights = items.map((item) => usableWeight(weightOf(item)))
  const total = weights.reduce((sum, weight) => sum + weight, 0)
  if (total <= 0) return undefined

  // Lay every item's weight end to end on a line, roll a point on it,
  // and find whose stretch of the line the point landed in.
  let roll = dice.next() * total
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i]
    if (roll < 0) return items[i]
  }
  // Only rounding gets here (the roll was a hair short of the total), so it's the last real item.
  return items[weights.findLastIndex((weight) => weight > 0)]
}

/** A weight below 0, or one that isn't a real number (NaN, from a weight missing in the data), counts as 0. */
const usableWeight = (weight: number): number => {
  return Number.isFinite(weight) ? Math.max(0, weight) : 0
}
