/**
 * The shape of one kind of effect (reward or consequence) a quest choice can have.
 *
 * Everything about one kind of effect lives together in one object:
 * - which fields it reads besides its own name (so the loader can report typos),
 * - how to check its values when the game starts (so bad content is caught early),
 * - what it does to the quest's run, and the line the player sees about it.
 *
 * Adding a new kind of effect is writing one of these objects and putting it in
 * the table in effects.ts. See src/quests/story/data/README.md for a walk-through.
 */
import type { StoryContext } from '../context'
import { partyMembers } from '../party'
import { findTargets } from '../targets'

/** One effect step as written in events.json, like { "heal": 15, "to": "party" }. */
export type EffectStep = Record<string, unknown>

export interface EffectType {
  /** The fields it reads besides its own name, like ["to"] or ["count"]. Any other field is reported as a problem. */
  fields: readonly string[]
  /**
   * Does the effect to the context's working copy of the run, and gives back the
   * line the player sees about it (like "Mira feels stronger for the next fight (+1 STR).").
   * Gives back nothing when there's nothing worth saying.
   */
  run: (step: EffectStep, ctx: StoryContext) => string | undefined
  /** Problems with the step's values, like an unknown stat code. Left out when there's nothing to check. */
  check?: (step: EffectStep) => string[]
}

/** The step's "to" field, or undefined (which means the whole party). */
export function targetOf(step: EffectStep): string | undefined {
  return typeof step.to === 'string' ? step.to : undefined
}

/** The names of the party members a step's "to" names, picked once (a "random" target rolls the dice). */
export function targetedMembers(step: EffectStep, ctx: StoryContext) {
  const ids = findTargets(targetOf(step), ctx)
  return partyMembers(ctx).filter((member) => ids.includes(member.id))
}

/** A number field, or the fallback when it's missing. */
export function numberField(step: EffectStep, field: string, fallback = 0): number {
  return typeof step[field] === 'number' ? (step[field] as number) : fallback
}

/** A problem list with one problem when the field isn't a number. */
export function needsNumber(step: EffectStep, field: string): string[] {
  return typeof step[field] === 'number' ? [] : ['needs a number']
}

/** "+2" or "-1": a change with its sign. */
export function signed(amount: number): string {
  return amount > 0 ? `+${amount}` : `${amount}`
}

/** "Mira", "Mira and Bram", "Mira, Bram and Tess". */
export function nameList(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}

/** The text with its first letter in capitals, like "The Bone Abbot" from "the Bone Abbot". */
export function capitalizeFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
