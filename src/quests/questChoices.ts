/**
 * Making a choice at an event stop, and the odds shown beside each choice.
 *
 * Picking a choice runs its steps (narration and effects, see story/effects.ts)
 * on a working copy of the quest, then saves the changed copy and the lines
 * the player reads (the "outcome") into a new game state, ready for "Continue".
 */
import type { PickChoiceAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { BADLY_HURT_SHARE } from '../config/quests'
import { findAdventurer } from '../heroes/adventurers'
import { heroMaxHp } from '../gear/gear'
import { playerHeroFell, type ActiveQuest } from './activeQuest'
import { questFailedLine } from './battleStop'
import { playerHero } from '../heroes/playerCharacter'
import { storyContextFor } from './questContext'
import type { StoryRun } from './story/context'
import { runSteps } from './story/effects'
import { choiceOdds, type ChoiceOdds } from './story/odds'

/**
 * Runs the picked choice and keeps what happened, ready for "Continue".
 * Nothing changes if it's another quest, a choice was already made, the
 * battle (or an aid quest's sea fight) is on, or there's no choice with that number.
 */
export const pickChoice = (state: GameState, action: PickChoiceAction): GameState => {
  const quest = state.activeQuest
  if (!quest || quest.id !== action.quest || quest.outcome !== null || quest.battle || quest.aid?.seaBattle) return state
  const choice = quest.event.choices[action.choice]
  if (!choice) return state

  const ctx = storyContextFor(quest, state)
  runSteps(choice.chosen ?? [], ctx)
  const outcome = [...ctx.lines, ...badlyHurtLines(ctx.run, state), ...endingLines(ctx.run, state, quest)]
  // The changed run goes back on the quest, with the dice's moved-on seed.
  return { ...state, activeQuest: { ...quest, ...ctx.run, seed: ctx.dice.seed, outcome } }
}

/**
 * The last line the player reads after a choice (after what the choice did and who's
 * badly hurt): the event's aftermath line as the party moves on, or nothing when it has none.
 * If your own character has fallen, the party doesn't move on: "<name> has fallen. The quest has failed." ends it instead.
 */
const endingLines = (run: StoryRun, state: GameState, quest: ActiveQuest): string[] => {
  const you = playerHero(state)
  if (you && playerHeroFell(run, you.id)) return [questFailedLine(you.name)]
  return quest.event.aftermath ? [quest.event.aftermath] : []
}

/** "Mira is badly hurt." for each party member still standing with a quarter of their HP or less. */
export const badlyHurtLines = (run: StoryRun, state: GameState): string[] => {
  // flatMap lets each member give zero or one line, all in one list.
  return run.party.flatMap((id) => {
    const adventurer = findAdventurer(state.adventurers, id)
    const hp = run.hp[id] ?? 0
    const badly = adventurer && hp > 0 && hp <= heroMaxHp(adventurer) * BADLY_HURT_SHARE
    return badly ? [`${adventurer.name} is badly hurt.`] : []
  })
}

/**
 * The success chance of one of the current event's choices, and why (see story/odds.ts),
 * for the screen to show beside it. Null when the choice always goes the same way.
 * It only reads: the dice it uses are a throwaway copy, so the game doesn't change.
 */
export const choiceOddsAt = (state: GameState, choiceIndex: number): ChoiceOdds | null => {
  const quest = state.activeQuest
  const choice = quest?.event.choices[choiceIndex]
  return quest && choice ? choiceOdds(choice, storyContextFor(quest, state)) : null
}
