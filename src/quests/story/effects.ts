/**
 * Effects: what happens when you pick a choice.
 *
 * A choice's "chosen" list is run one step at a time. A plain string is
 * narration. An object is an effect, and which effect it is comes from its
 * key: { "heal": 15, "to": "party" } is a heal.
 *
 * Every kind of effect is one entry in the EFFECTS table below. Each entry
 * (an EffectType, see consequences/effectType.ts) keeps together the fields it
 * reads, how the loader checks it, what it does, and the line the player sees
 * about it. The rewards and consequences live in the consequences/ folder,
 * grouped by what they change: the party, the next battle, the rewards, or an expedition.
 * A new kind of effect is one new entry in one of those groups.
 *
 * Effects change the context's working copy of the run (see context.ts).
 */
import { checkCondition } from './conditions'
import type { StoryContext } from './context'
import { fillBlanks } from './fillBlanks'
import { partyWords } from './party'
import type { Condition, Step } from './types'
import type { EffectType } from './consequences/effectType'
import { hintFor } from '../../contentCheck/wordHints'
import { BATTLE_EFFECTS } from './consequences/battleConsequences'
import { PARTY_EFFECTS } from './consequences/partyConsequences'
import { REWARD_EFFECTS } from './consequences/rewardConsequences'
import { EXPEDITION_EFFECTS } from './consequences/expeditionConsequences'

/** Runs the "then" steps when the "if" condition holds (rolled), else the "else" steps. Their lines go onto ctx.lines. */
const runBranch = (step: Record<string, unknown>, ctx: StoryContext): undefined => {
  const holds = checkCondition(step.if as Condition, ctx, 'rolled')
  runSteps(stepList(holds ? step.then : step.else), ctx)
  return undefined
}

/** Gives the run the tag, once. Nothing is said: tags are hidden notes for later events. */
const addRunTag = (tag: string, ctx: StoryContext): undefined => {
  if (!ctx.run.tags.includes(tag)) ctx.run.tags.push(tag)
  return undefined
}

/** Runs every step in order. Each step's line for the player (if any) goes onto ctx.lines. */
export const runSteps = (steps: readonly Step[], ctx: StoryContext): void => {
  for (const step of steps) runStep(step, ctx)
}

/** Runs one step: narration goes straight onto ctx.lines, an effect runs from the EFFECTS table. */
const runStep = (step: Step, ctx: StoryContext): void => {
  if (typeof step === 'string') {
    ctx.lines.push(narration(step, ctx))
    return
  }
  const name = effectName(step)
  // Unknown effects do nothing here. The loader reports them when the game starts.
  const line = name ? EFFECTS[name].run(step, ctx) : undefined
  if (line) ctx.lines.push(line)
}

/** Which effect a step is ("say" for plain text), or undefined if it isn't one the table knows. */
export const effectName = (step: Step): string | undefined => {
  if (typeof step === 'string') return 'say'
  return Object.keys(step).find((key) => key in EFFECTS)
}

/** A line of narration with the quest's and the party's blanks filled. */
const narration = (text: string, ctx: StoryContext): string => {
  return fillBlanks(text, { ...ctx.words, ...partyWords(ctx) })
}

/** The value as a list of steps, or [] (an "if" with no "else" has nothing to run). */
const stepList = (value: unknown): Step[] => {
  return Array.isArray(value) ? (value as Step[]) : []
}

/** The effects that steer the story itself: narration, branches and tags. */
const STORY_EFFECTS: Record<string, EffectType> = {
  /** Narration, the same as a plain string step. */
  say: { fields: [], run: (step, ctx) => narration(String(step.say), ctx) },
  /** Runs "then" if the condition holds, else "else". A stat check here is a roll (see conditions.ts). */
  if: { fields: ['then', 'else'], run: (step, ctx) => runBranch(step, ctx) },
  /** Gives the quest a tag that later choices and events can check with hasTag. */
  addTag: { fields: [], run: (step, ctx) => addRunTag(String(step.addTag), ctx) },
}

/** Every kind of effect, by name. */
export const EFFECTS: Record<string, EffectType> = { ...STORY_EFFECTS, ...PARTY_EFFECTS, ...BATTLE_EFFECTS, ...REWARD_EFFECTS, ...EXPEDITION_EFFECTS }

/** Every effect's name, for the checker's "allowed" list. */
export const EFFECT_NAMES: readonly string[] = Object.keys(EFFECTS)

/**
 * Problems with one effect step, for the loader: fields the effect doesn't use
 * (often a typo) and values it doesn't know. Empty when the step is fine.
 */
export const effectProblems = (step: Record<string, unknown>): string[] => {
  const name = effectName(step)
  if (!name) return []
  const type = EFFECTS[name]
  const allowed = [name, ...type.fields]
  const unknownFields = Object.keys(step).filter((key) => !allowed.includes(key))
  return [
    ...unknownFields.map((field) => `effect "${name}" has an unknown field "${field}"${hintFor(field, allowed)}`),
    ...(type.check?.(step) ?? []).map((problem) => `effect "${name}" ${problem}`),
  ]
}
