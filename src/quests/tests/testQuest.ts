/**
 * Shared helpers for the quest tests: make a game ready for a quest, start it,
 * pick choices, press "Continue" and play a quest to the end.
 * Only test files use this.
 */
import { LOCAL_PLAYER } from '../../core/actions'
import { createNewGame, type GameState } from '../../core/gameState'
import { playBattle } from '../../battle/tests/testBattlePlayer'
import type { Adventurer } from '../../heroes/adventurers'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { fillQuestBoard } from '../questBoard'
import { withEveryTownOpen } from '../../map/tests/testMap'
import { continueQuest, pickChoice, startQuest } from '../questRun'
import type { StoryLibrary } from '../story/types'

/** Every stat at 1. */
export const PLAIN_STATS = { strength: 1, intelligence: 1, agility: 1, wisdom: 1, faith: 1, toughness: 1 }
/** Strong enough to win the battle at the end of a quest on their own. */
export const STRONG_STATS = { ...PLAIN_STATS, strength: 9, toughness: 9, agility: 4 }

export const mira = makeTestAdventurer({ id: 'a1', name: 'Mira', stats: STRONG_STATS })
export const bram = makeTestAdventurer({ id: 'a2', name: 'Bram', stats: STRONG_STATS })
/** The player's own character in the tests that need one (see youWith). */
export const rook = makeTestAdventurer({ id: 'a3', name: 'Rook', stats: STRONG_STATS })

/** Like gameWith, with Rook on the roster too as the player's own character. */
export const youWith = (adventurers: Adventurer[], library: StoryLibrary, seed = 3): GameState => {
  return { ...gameWith([...adventurers, rook], library, seed), playerHeroId: rook.id }
}

/** A new game (from this seed) with these adventurers hired and the quest board filled from the library. */
export const gameWith = (adventurers: Adventurer[], library: StoryLibrary, seed = 3): GameState => {
  return fillQuestBoard({ ...createNewGame(0, seed), adventurers }, library)
}

/**
 * Like gameWith, but the first village ("v1") has a bandit camp on its road, so the board also offers a
 * quest to clear it. Every town is open, so "v1" isn't locked (see map/townUnlocks.ts).
 */
export const campGame = (adventurers: Adventurer[], library: StoryLibrary, seed = 3): GameState => {
  const game = withEveryTownOpen({ ...createNewGame(0, seed), adventurers })
  const [first, ...rest] = game.map.villages
  return fillQuestBoard({ ...game, map: { ...game.map, villages: [{ ...first, banditCamp: true }, ...rest] } }, library)
}

/** Starts a quest from the board (the first one unless an offer id is given) with this party. */
export const startWith = (state: GameState, party: string[], library: StoryLibrary, offer = state.questOffers[0].id): GameState => {
  return startQuest(state, { type: 'startQuest', offer, party, player: LOCAL_PLAYER }, library)
}

/** Picks a choice at the current stop, by its number in the list shown. */
export const pickAt = (state: GameState, choice: number): GameState => {
  return pickChoice(state, { type: 'pickChoice', quest: state.activeQuest!.id, choice, player: LOCAL_PLAYER })
}

/** Presses "Continue" on the quest under way. */
export const continueOn = (state: GameState, library: StoryLibrary): GameState => {
  return continueQuest(state, { type: 'continueQuest', quest: state.activeQuest!.id, player: LOCAL_PLAYER }, library)
}

/** Plays the quest under way to the end: the first choice at every event stop, and the battle with the test player. */
export const playToTheEnd = (state: GameState, library: StoryLibrary): GameState => {
  let current = state
  while (current.activeQuest) current = continueOn(current.activeQuest.battle ? playBattle(current) : pickAt(current, 0), library)
  return current
}

/**
 * Starts a fresh game and quest from seed 0, 1, 2... until the first stop is this event,
 * so a test can read that event's text. Gives up after 200 seeds so a broken test can't run forever.
 */
export const startAtEvent = (eventId: string, adventurers: Adventurer[], library: StoryLibrary): GameState => {
  for (let seed = 0; seed < 200; seed++) {
    const started = startWith(gameWith(adventurers, library, seed), adventurers.map((a) => a.id), library)
    if (started.activeQuest!.event.piece === eventId) return started
  }
  throw new Error(`No seed under 200 starts a quest at "${eventId}"`)
}
