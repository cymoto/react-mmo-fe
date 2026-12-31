/**
 * A choice with a stat check (choiceChecks.ts), like "Sneak in the back way (Agility check)":
 * the party's best at that stat rolls against the need with the quest's seeded dice. It passes
 * to the choice's own `next`, or fails to the check's `fail` scene, with its own effects and lines.
 */
import { describe, expect, it } from 'vitest'
import { LOCAL_PLAYER } from '../../../core/actions'
import type { GameState } from '../../../core/gameState'
import { makeTestAdventurer } from '../../../heroes/tests/testAdventurer'
import { PLAIN_STATS, rook } from '../../../quests/tests/testQuest'
import { checkChance, choiceLabel, rollCheck } from '../choiceChecks'
import { advanceUniqueQuest, nextScenesOf } from '../questScenes'
import type { SceneChoice, UniqueQuest } from '../questTypes'
import { startUniqueQuest } from '../uniqueQuestStart'
import { readyGame, TEST_QUEST } from './testUniqueQuest'

/** A sneaky choice: Agility 7 needed; failing it gets you spotted (and hurt). */
const SNEAK: SceneChoice = {
  label: 'Sneak in',
  next: 'fight',
  result: ['Nobody sees you.'],
  check: { stat: 'agility', need: 7, fail: { next: 'bye', effects: { hp: -2 }, result: ['A guard shouts.'] } },
}

/** The test quest with the sneaky choice at its first scene. */
const SNEAK_QUEST: UniqueQuest = { ...TEST_QUEST, scenes: { ...TEST_QUEST.scenes, hello: { ...TEST_QUEST.scenes.hello, kind: 'dialogue', lines: [{ speaker: 'narrator', text: 'Hm.' }], choices: [SNEAK] } } }
const BOOK = { [SNEAK_QUEST.id]: SNEAK_QUEST }

/** A game whose only hired hero has this Agility (Noelani, whose quest it is, has 6; your own character Rook has 4). */
const gameWithAgility = (agility: number): GameState => {
  const sneak = makeTestAdventurer({ id: 'a9', name: 'Wren', stats: { ...PLAIN_STATS, agility } })
  return { ...readyGame(), adventurers: [sneak, rook] }
}

/** The sneak quest started with Wren, and the seed it starts on set to this. */
const startedWith = (agility: number, seed = 1): GameState => {
  const state = startUniqueQuest(gameWithAgility(agility), { type: 'startUniqueQuest', quest: SNEAK_QUEST.id, party: ['a9'], player: LOCAL_PLAYER }, BOOK)
  return { ...state, activeQuest: { ...state.activeQuest!, seed } }
}

const pick = (state: GameState): GameState => advanceUniqueQuest(state, { type: 'advanceUniqueQuest', quest: state.activeQuest!.id, choice: 0, player: LOCAL_PLAYER }, BOOK)

describe('checkChance', () => {
  it('is 60% when the party’s best has exactly the need, 10% more for each point over', () => {
    const state = startedWith(7)
    expect(checkChance(SNEAK.check!, state.activeQuest!, state.adventurers)).toBeCloseTo(0.6)
    const nimble = startedWith(9)
    expect(checkChance(SNEAK.check!, nimble.activeQuest!, nimble.adventurers)).toBeCloseTo(0.8)
  })

  it('stays between 5% and 95%', () => {
    const clumsy = startedWith(0)
    // Noelani's Agility 6 is the party's best here: one under the need, so 60% - 10% = 50%.
    expect(checkChance(SNEAK.check!, clumsy.activeQuest!, clumsy.adventurers)).toBeCloseTo(0.5)
    const swift = startedWith(30)
    expect(checkChance(SNEAK.check!, swift.activeQuest!, swift.adventurers)).toBeCloseTo(0.95)
  })

  it('leaves out anyone who has fallen', () => {
    const state = startedWith(9)
    const wrenDown = { ...state.activeQuest!, hp: { ...state.activeQuest!.hp, a9: 0 } }
    expect(checkChance(SNEAK.check!, wrenDown, state.adventurers)).toBeCloseTo(0.5)
  })
})

describe('rollCheck', () => {
  it('rolls the quest’s dice: the same seed always gives the same result, and the seed moves on', () => {
    const state = startedWith(7, 77)
    const first = rollCheck(SNEAK.check!, state.activeQuest!, state.adventurers)
    expect(rollCheck(SNEAK.check!, state.activeQuest!, state.adventurers)).toEqual(first)
    expect(first.seed).not.toBe(77)
  })
})

describe('a checked choice in a quest', () => {
  it('goes to the choice’s own next scene when it passes, saying so', () => {
    // At 95% almost every seed passes; find one that does.
    const passing = [1, 2, 3, 4, 5].map((seed) => pick(startedWith(30, seed))).find((state) => state.activeQuest?.unique?.scene === 'fight')!
    expect(passing.activeQuest!.unique!.notes).toEqual(['Agility check passed (Wren, 30 Agility).', 'Nobody sees you.'])
  })

  it('goes to the fail scene with the fail effects when it fails, saying so', () => {
    // With a need of 20 the chance is the 5% floor, so almost every seed fails.
    const hard: SceneChoice = { ...SNEAK, check: { ...SNEAK.check!, need: 20 } }
    const quest: UniqueQuest = { ...SNEAK_QUEST, scenes: { ...SNEAK_QUEST.scenes, hello: { ...SNEAK_QUEST.scenes.hello, kind: 'dialogue', lines: [{ speaker: 'narrator', text: 'Hm.' }], choices: [hard] } } }
    const book = { [quest.id]: quest }
    const failed = [1, 2, 3, 4, 5]
      .map((seed) => {
        const state = startedWith(1, seed)
        return advanceUniqueQuest(state, { type: 'advanceUniqueQuest', quest: state.activeQuest!.id, choice: 0, player: LOCAL_PLAYER }, book)
      })
      .find((state) => state.activeQuest?.unique?.scene === 'bye')!
    expect(failed.activeQuest!.unique!.notes).toEqual(['Agility check failed (Noelani, 6 Agility).', 'A guard shouts.', 'Everyone loses 2 HP.'])
  })

  it('counts the fail scene as a way on from the scene', () => {
    expect(nextScenesOf(SNEAK_QUEST.scenes.hello)).toEqual(['fight', 'bye'])
  })
})

describe('choiceLabel', () => {
  it('is the plain label for a choice with no check', () => {
    expect(choiceLabel({ label: 'Go', next: null }, null, [])).toBe('Go')
  })

  it('names the check, and its chance during a quest', () => {
    expect(choiceLabel(SNEAK, null, [])).toBe('Sneak in (Agility check)')
    const state = startedWith(8)
    expect(choiceLabel(SNEAK, state.activeQuest, state.adventurers)).toBe('Sneak in (Agility check, 70%)')
  })
})
