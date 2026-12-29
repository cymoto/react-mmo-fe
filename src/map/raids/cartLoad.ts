/**
 * How much of a convoy's load comes home after an ambush (see fightBattles.ts).
 *
 * The load is split evenly across the convoy's carts (7 in an ambush, see
 * battle/garrison/ambushMap.ts), so each cart holds the same share of every
 * resource. Then, cart by cart:
 * - every hit it took spills CART_LOAD_LOSS_PER_HIT (5%) of what's left of its
 *   share, so two hits leave 95% of 95% of it;
 * - a destroyed cart (0 HP) loses its whole share.
 * What comes home is the sum of what each cart kept, rounded down once at the end.
 */
import { CART_LOAD_LOSS_PER_HIT } from '../../config/fights'
import { isAlive, type BattleUnit } from '../../battle/units'
import type { Resources } from '../resources'

/**
 * A tiny amount added before rounding down, so adding up seven sevenths that
 * should make exactly 95 doesn't come out as 94.99999 (decimals on a computer
 * aren't always exact) and lose a coin.
 */
const ROUNDING_SLACK = 1e-9

/** What part (0 to 1) of its own share one cart kept: none if destroyed, otherwise 95% for each hit it took. */
export const cartKeptPart = (cart: BattleUnit): number => {
  if (!isAlive(cart)) return 0
  return (1 - CART_LOAD_LOSS_PER_HIT) ** (cart.hitsTaken ?? 0)
}

/** What part (0 to 1) of the whole load the carts kept between them: the average of what each one kept. */
export const keptPartOfLoad = (carts: readonly BattleUnit[]): number => {
  if (carts.length === 0) return 1
  const total = carts.reduce((sum, cart) => sum + cartKeptPart(cart), 0)
  return total / carts.length
}

/** The load after the carts' losses: each resource times the part kept, rounded down. */
export const loadAfterCartLosses = (load: Resources, carts: readonly BattleUnit[]): Resources => {
  const kept = keptPartOfLoad(carts)
  if (kept === 1) return load
  // Object.entries turns { copper: 100, ... } into [['copper', 100], ...], and Object.fromEntries turns it back.
  return Object.fromEntries(Object.entries(load).map(([kind, amount]) => [kind, Math.floor(amount * kept + ROUNDING_SLACK)])) as Resources
}

/** How many hits the carts took between them. */
export const totalCartHits = (carts: readonly BattleUnit[]): number => {
  return carts.reduce((sum, cart) => sum + (cart.hitsTaken ?? 0), 0)
}

/** How many of the carts were destroyed. */
export const cartsDestroyed = (carts: readonly BattleUnit[]): number => {
  return carts.filter((cart) => !isAlive(cart)).length
}
