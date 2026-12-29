/**
 * A shared test helper for the save tests: a game with one adventurer out on a quest.
 */
import { LOCAL_PLAYER } from '../actions'
import { applyAction } from '../applyAction'
import { createNewGame, type GameState } from '../gameState'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'

/** A game (from moment 1000) with one adventurer, a1, out on the first quest on the board. */
export const gameOnQuest = (): GameState => {
  const game = { ...createNewGame(1000), adventurers: [makeTestAdventurer()] }
  const ticked = applyAction(game, { type: 'tick', now: 1000, player: LOCAL_PLAYER })
  return applyAction(ticked, { type: 'startQuest', offer: 'q1', party: ['a1'], player: LOCAL_PLAYER })
}
