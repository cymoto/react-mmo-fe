/**
 * Shared helpers for the unique hero quest tests: a small written quest to play, a game
 * ready for it, and short ways to start it, pick at a scene and press Continue.
 * Only test files use this.
 */
import { LOCAL_PLAYER, type Action } from '../../../core/actions'
import { applyAction } from '../../../core/applyAction'
import type { GameState } from '../../../core/gameState'
import { createNewGame } from '../../../core/gameState'
import { continueQuest } from '../../../quests/questContinue'
import { mira, rook } from '../../../quests/tests/testQuest'
import { advanceUniqueQuest } from '../questScenes'
import { startUniqueQuest } from '../uniqueQuestStart'
import type { UniqueQuest } from '../questTypes'

/**
 * A short quest for Noelani, under the id of her first quest so it counts as the next of her chain:
 * hello (talk, 3 choices) -> climb (an event) or the fight -> bye (talk) -> won.
 */
export const TEST_QUEST: UniqueQuest = {
  id: 'noelani-1',
  heroId: 'noelani',
  step: 1,
  name: 'the test trail',
  blurb: 'A test.',
  place: 'Testford',
  reward: { copper: 100, experience: 10 },
  challengeRating: 1,
  seed: 42,
  cast: { noelani: { uniqueHero: 'noelani' }, bob: { name: 'Bob', portrait: null } },
  start: 'hello',
  scenes: {
    hello: {
      kind: 'dialogue',
      lines: [
        { speaker: 'noelani', text: 'Hi, {you}.' },
        { speaker: 'you', side: 'right', text: 'Hi.' },
      ],
      choices: [
        { label: 'Fight', next: 'fight' },
        { label: 'Climb', next: 'climb', effects: { hp: -3 }, result: ['Ouch.'] },
        { label: 'Go home rich', next: null, effects: { rewardCopper: 50 } },
      ],
    },
    climb: { kind: 'event', title: 'A cliff', text: ['It is tall.'], next: 'fight' },
    fight: { kind: 'battle', foe: 'Bob’s gang', enemies: [{ kind: 'bandit', name: 'Bob', hpPercent: 100 }, { kind: 'bandit_archer' }], next: 'bye' },
    bye: { kind: 'dialogue', lines: [{ speaker: 'bob', side: 'right', text: 'You win.' }] },
  },
}

/** The test quest's book of quests, to hand to the rules in place of the real one. */
export const TEST_BOOK: Record<string, UniqueQuest> = { [TEST_QUEST.id]: TEST_QUEST }

/** A new game with Mira hired, Rook as your own character, and gunpowder in store for Noelani's pistols. */
export const readyGame = (): GameState => {
  const game = createNewGame(0, 3)
  return { ...game, adventurers: [mira, rook], playerHeroId: rook.id, map: { ...game.map, supplies: { ...game.map.supplies, gunpowder: 50 } } }
}

/** Starts the test quest with these picks. */
export const startTest = (state: GameState, party: string[] = [mira.id]): GameState => {
  return startUniqueQuest(state, { type: 'startUniqueQuest', quest: TEST_QUEST.id, party, player: LOCAL_PLAYER }, TEST_BOOK)
}

/** Goes on from the scene the quest is at: with a choice's number at a scene with choices. */
export const advance = (state: GameState, choice?: number): GameState => {
  return advanceUniqueQuest(state, { type: 'advanceUniqueQuest', quest: state.activeQuest!.id, choice, player: LOCAL_PLAYER }, TEST_BOOK)
}

/** Presses Continue after a battle. */
export const continueAfterBattle = (state: GameState): GameState => {
  return continueQuest(state, { type: 'continueQuest', quest: state.activeQuest!.id, player: LOCAL_PLAYER }, undefined, TEST_BOOK)
}

/** Sends an action through applyAction as the local player, the way the screens do (for the real quests' play-throughs). */
export const send = (state: GameState, action: Record<string, unknown>): GameState => {
  return applyAction(state, { ...action, player: LOCAL_PLAYER } as Action)
}
