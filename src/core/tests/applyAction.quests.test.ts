/**
 * Quests through applyAction, with the real story content from src/quests/story/data/.
 * questRun.test.ts tests the details with small made-up events.
 */
import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../actions'
import { applyAction } from '../applyAction'
import { playBattle } from '../../battle/tests/testBattlePlayer'
import { createNewGame, type GameState } from '../gameState'
import { QUEST_BOARD_SIZE } from '../../quests/questBoard'
import { choiceOddsAt } from '../../quests/questRun'
import { makeTestAdventurer } from '../../heroes/tests/testAdventurer'
import { addMoney } from '../../economy/money'
import { withEveryTownOpen } from '../../map/tests/testMap'
import { lockedTownIds } from '../../map/townUnlocks'

const START = 1_766_282_400_000

/** A new game with three strong heroes hired, ticked once (with every town open if asked). */
const hiredGame = (seed: number, everyTownOpen = false): GameState => {
  // Strong enough to win the battle at the end of a quest.
  const stats = { strength: 9, intelligence: 1, agility: 4, wisdom: 2, faith: 1, toughness: 9 }
  const party = ['a1', 'a2', 'a3'].map((id, i) => makeTestAdventurer({ id, name: ['Mira', 'Bram', 'Tess'][i], stats }))
  const newGame = { ...createNewGame(START, seed), adventurers: party }
  const game = everyTownOpen ? withEveryTownOpen(newGame) : newGame
  return applyAction(game, { type: 'tick', now: START, player: LOCAL_PLAYER })
}

describe('the quest board on tick', () => {
  // The usual quests on the board (the aid quest beside them is tested in quests/aid/tests/).
  const usualOffers = (state: GameState) => state.questOffers.filter((offer) => !offer.aid)

  it('fills the board on the first tick (with one aid quest too), and refills it after a quest is taken', () => {
    // Every town open, so the board holds just its usual number (no extra quests for locked towns).
    const game = hiredGame(1, true)
    expect(usualOffers(game)).toHaveLength(QUEST_BOARD_SIZE)
    expect(game.questOffers.filter((offer) => offer.aid)).toHaveLength(1)
    const started = applyAction(game, { type: 'startQuest', offer: 'q1', party: ['a1'], player: LOCAL_PLAYER })
    expect(usualOffers(started)).toHaveLength(QUEST_BOARD_SIZE - 1)
    const refilled = applyAction(started, { type: 'tick', now: START + 1000, player: LOCAL_PLAYER })
    expect(usualOffers(refilled).map((o) => o.id)).toEqual(['q2', 'q3', 'q4'])
  })

  it('has a quest for each locked town on a new game’s first tick (see map/townUnlocks.ts)', () => {
    const game = hiredGame(1)
    const locked = lockedTownIds(game.map)
    expect(usualOffers(game)).toHaveLength(Math.max(QUEST_BOARD_SIZE, locked.length))
    expect(usualOffers(game).map((offer) => offer.unlocks)).toEqual(locked)
  })
})

describe('a whole quest with the real events', () => {
  /** Starts the first quest on the board, always takes the last choice, and plays the battle at the end. */
  const play = (seed: number): { start: GameState; end: GameState; stopsSeen: number } => {
    const start = applyAction(hiredGame(seed), { type: 'startQuest', offer: 'q1', party: ['a1', 'a2', 'a3'], player: LOCAL_PLAYER })
    let state = start
    let stopsSeen = 0
    while (state.activeQuest) {
      const quest = state.activeQuest
      stopsSeen++
      if (quest.battle) {
        state = applyAction(playBattle(state), { type: 'continueQuest', quest: quest.id, player: LOCAL_PLAYER })
        continue
      }
      expect(quest.event.choices.length).toBeGreaterThan(0)
      // Every choice's odds can be worked out (or there are none), and looking at them changes nothing.
      quest.event.choices.forEach((_, index) => {
        const odds = choiceOddsAt(state, index)
        if (odds) expect(odds.chance).toBeGreaterThanOrEqual(0)
      })
      expect(state.activeQuest).toBe(quest)
      // No blank is left unfilled in what the player reads.
      expect(quest.event.text).not.toMatch(/\{\w+\}/)
      quest.event.choices.forEach((c) => expect(c.label).not.toMatch(/\{\w+\}/))
      state = applyAction(state, { type: 'pickChoice', quest: quest.id, choice: quest.event.choices.length - 1, player: LOCAL_PLAYER })
      state.activeQuest!.outcome!.forEach((line) => expect(line).not.toMatch(/\{\w+\}/))
      state = applyAction(state, { type: 'continueQuest', quest: quest.id, player: LOCAL_PLAYER })
    }
    return { start, end: state, stopsSeen }
  }

  it('plays every stop, and pays the reward when the party comes home, for many different seeds', () => {
    let cameHome = 0
    for (let seed = 1; seed <= 40; seed++) {
      const { start, end, stopsSeen } = play(seed)
      expect(stopsSeen).toBe(start.activeQuest!.stops)
      // Events can raise or lower the reward on the way, so this is the reward the party came home with.
      const reward = end.questResult?.cameHome ? end.questResult.copper : 0
      expect(end.copper).toBe(addMoney(start.copper, reward))
      if (end.questResult?.cameHome) cameHome++
    }
    // The party is strong, but battles have rolls, so now and then one is lost.
    expect(cameHome).toBeGreaterThanOrEqual(36)
    // 40 whole quests, each ending in a battle on the big 30 x 16 map: a few seconds,
    // more on a busy machine, so this test gets more than the usual 5 seconds.
  }, 20_000)

  it('plays out the same way twice for the same seed and choices', () => {
    expect(play(12).end).toEqual(play(12).end)
  })

  it('clears the result message with dismissQuestResult', () => {
    const { end } = play(3)
    expect(applyAction(end, { type: 'dismissQuestResult', player: LOCAL_PLAYER }).questResult).toBeNull()
  })
})

describe('adventurers away on a quest', () => {
  it('cannot be dismissed until they come home', () => {
    const onQuest = applyAction(hiredGame(1), { type: 'startQuest', offer: 'q1', party: ['a1'], player: LOCAL_PLAYER })
    const tried = applyAction(onQuest, { type: 'dismissAdventurer', adventurer: 'a1', player: LOCAL_PLAYER })
    expect(tried).toBe(onQuest)
    const other = applyAction(onQuest, { type: 'dismissAdventurer', adventurer: 'a2', player: LOCAL_PLAYER })
    expect(other.adventurers.map((a) => a.id)).toEqual(['a1', 'a3'])
  })
})
