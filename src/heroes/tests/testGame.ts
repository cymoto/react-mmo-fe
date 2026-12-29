/**
 * Small helpers that build game states and actions for the heroes and gear tests,
 * so each test only says what's special about it. Only test files use this.
 */
import { LOCAL_PLAYER, type Action } from '../../core/actions'
import { createNewGame, type GameState } from '../../core/gameState'
import type { Adventurer } from '../adventurers'
import { makeTestAdventurer } from './testAdventurer'

/**
 * A new game with one adventurer (id "a1", see makeTestAdventurer) on the roster.
 * `adventurer` changes that adventurer; `extra` changes the game (copper, stash and so on).
 */
export const gameWithAdventurer = (adventurer: Partial<Adventurer> = {}, extra: Partial<GameState> = {}): GameState => {
  return { ...createNewGame(0), adventurers: [makeTestAdventurer(adventurer)], ...extra }
}

/** The first adventurer on the roster (the only one, in most of these tests). */
export const firstAdventurer = (game: GameState): Adventurer => {
  return game.adventurers[0]
}

/**
 * An action for adventurer a1 from the local player, like testAction('respec').
 * Tests also send made-up values (a stat called "luck") to check the rules turn them away,
 * so the result is cast to Action rather than type-checked.
 */
export const testAction = (type: string, extra: object = {}): Action => {
  return { type, adventurer: 'a1', player: LOCAL_PLAYER, ...extra } as unknown as Action
}
