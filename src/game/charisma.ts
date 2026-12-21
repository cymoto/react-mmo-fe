/**
 * Charisma discount: your best adventurer's Charisma takes a small cut off
 * prices at the shop and the inn (and the armory, later).
 */
import type { GameState } from './gameState'

/** Each point of the best Charisma takes 1% off. */
export const DISCOUNT_PER_CHARISMA = 0.01
/** The discount never goes past 25%. */
export const MAX_DISCOUNT = 0.25

/** The share of the price taken off, from 0 (nothing) to 0.25 (a quarter). */
export function charismaDiscount(state: GameState): number {
  const best = Math.max(0, ...state.adventurers.map((adventurer) => adventurer.stats.charisma))
  return Math.min(best * DISCOUNT_PER_CHARISMA, MAX_DISCOUNT)
}

/** The price after the Charisma discount, rounded to whole copper. */
export function priceAfterCharisma(state: GameState, price: number): number {
  return Math.round(price * (1 - charismaDiscount(state)))
}
