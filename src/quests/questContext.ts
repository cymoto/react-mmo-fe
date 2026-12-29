/**
 * The story context for a quest: the bundle of things a story event's
 * effects and conditions can see and change (see story/context.ts).
 *
 * Every stage that runs story rules (setting up a stop, running a choice,
 * showing a choice's odds) starts by making one of these.
 */
import { SeededDice } from '../core/random'
import type { GameState } from '../core/gameState'
import type { QuestBetweenStops } from './activeQuest'
import { storyRunOf } from './activeQuest'
import { copyRun, type StoryContext } from './story/context'

/**
 * A fresh working context for the quest: a copy of its run (so effects can
 * change it freely), dice that start from the quest's saved seed, and the
 * words that stay the same all quest ({place} and {villain}).
 */
export const storyContextFor = (quest: QuestBetweenStops, state: GameState): StoryContext => {
  return {
    run: copyRun(storyRunOf(quest)),
    roster: state.adventurers,
    dice: new SeededDice(quest.seed),
    lines: [],
    words: { place: quest.place, villain: quest.villain },
  }
}
