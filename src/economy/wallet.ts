/**
 * The player's wallet: the money in state.copper (a BigInt count of copper, see money.ts).
 *
 * Every shop, hire and upgrade asks the same three things, so they live here:
 * can the player afford it, take the price out, put money in.
 * Each gives back a new state (or a yes/no) and never changes the one it was given.
 */
import type { GameState } from '../core/gameState'
import { addMoney, isAtLeast, subtractMoney, type MoneyLike } from './money'

/** True when the player has at least `price` in the wallet. */
export const canAfford = (state: GameState, price: MoneyLike): boolean => {
  return isAtLeast(state.copper, price)
}

/** The state with `price` taken out of the wallet. Check canAfford first: this doesn't. */
export const pay = (state: GameState, price: MoneyLike): GameState => {
  return { ...state, copper: subtractMoney(state.copper, price) }
}

/** The state with `amount` put into the wallet. */
export const earn = (state: GameState, amount: MoneyLike): GameState => {
  return { ...state, copper: addMoney(state.copper, amount) }
}
