/**
 * The messages the page's game state takes (see useGame.ts), and the "reducer" that applies one.
 *
 * A reducer is a function that takes the old state and one message and returns the new state.
 * React's useReducer runs it for every message the page sends.
 */
import type { Action } from '../core/actions'
import { applyAction } from '../core/applyAction'
import type { GameState } from '../core/gameState'

/**
 * Swapping in a whole saved game (the online one, or the practice game) isn't a game rule, so
 * it's a message of its own here. Everything else goes to the rules.
 */
export type GameMessage = Action | { type: 'loadGame'; state: GameState }

/** The state after one message: a whole new game for loadGame, otherwise whatever the rules say. */
export const gameReducer = (state: GameState, message: GameMessage): GameState => {
  return message.type === 'loadGame' ? message.state : applyAction(state, message)
}
