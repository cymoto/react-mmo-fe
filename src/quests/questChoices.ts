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
import { maxHp } from '../heroes/stats'
import type { ActiveQuest } from './activeQuest'
import { storyContextFor } from './questContext'
import type { StoryRun } from './story/context'
import { runSteps } from './story/effects'
import { choiceOdds, type ChoiceOdds } from './story/odds'

/**
 * Runs the picked choice and keeps what happened, ready for "Continue".
 * Nothing changes if it's another quest, a choice was already made, the
 * battle is on, or there's no choice with that number.
 */
export function pickChoice(state: GameState, action: PickChoiceAction): GameState {
  const quest = state.activeQuest
  if (!quest || quest.id !== action.quest || quest.outcome !== null || quest.battle) return state
  const choice = quest.event.choices[action.choice]
  if (!choice) return state

  const ctx = storyContextFor(quest, state)
  runSteps(choice.chosen ?? [], ctx)
  const outcome = outcomeLines(ctx.lines, badlyHurtLines(ctx.run, state), quest)
  // The changed run goes back on the quest, with the dice's moved-on seed.
  return { ...state, activeQuest: { ...quest, ...ctx.run, seed: ctx.dice.seed, outcome } }
}

/**
 * What the player reads after a choice, in this order: what the choice did,
 * who's badly hurt now, then the event's aftermath line as the party moves on.
 */
function outcomeLines(choiceLines: readonly string[], hurtLines: readonly string[], quest: ActiveQuest): string[] {
  const aftermath = quest.event.aftermath ? [quest.event.aftermath] : []
  return [...choiceLines, ...hurtLines, ...aftermath]
}

/** "Mira is badly hurt." for each party member still standing with a quarter of their HP or less. */
export function badlyHurtLines(run: StoryRun, state: GameState): string[] {
  // flatMap lets each member give zero or one line, all in one list.
  return run.party.flatMap((id) => {
    const adventurer = findAdventurer(state.adventurers, id)
    const hp = run.hp[id] ?? 0
    const badly = adventurer && hp > 0 && hp <= maxHp(adventurer.stats, adventurer.level) * BADLY_HURT_SHARE
    return badly ? [`${adventurer.name} is badly hurt.`] : []
  })
}

/**
 * The success chance of one of the current event's choices, and why (see story/odds.ts),
 * for the screen to show beside it. Null when the choice always goes the same way.
 * It only reads: the dice it uses are a throwaway copy, so the game doesn't change.
 */
export function choiceOddsAt(state: GameState, choiceIndex: number): ChoiceOdds | null {
  const quest = state.activeQuest
  const choice = quest?.event.choices[choiceIndex]
  return quest && choice ? choiceOdds(choice, storyContextFor(quest, state)) : null
}
