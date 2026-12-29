/**
 * Odds: what a quest choice's success chance is, and why, for the screen to
 * show beside it, like "Send your strongest (Bill, 5 STR, 50% success chance)".
 *
 * A choice's result hangs on its first real check, the condition of its first
 * "if" step that is a gamble:
 * - a stat check: a roll, more likely the more the party's best is over the
 *   need (an "at most" check is sure or hopeless),
 * - a stat roll (statChance): more likely the better that stat,
 * - a plain coin flip (chance).
 * Vote checks and tags don't count: in single player the whole party always
 * agrees, and a tag is either there or not. A choice with no check that sends
 * the best at a stat (like "to": "best_STR") still names who goes.
 *
 * This is only for showing: it's given a throwaway copy of the quest's dice
 * (see choiceOddsAt in questChoices.ts), so showing odds changes nothing in the game.
 */
import { checkCondition, conditionName, isStatRoll, statChanceOf, statRollChanceOf, type ConditionFields } from './conditions'
import type { StoryContext } from './context'
import { bestAt, partyMembers, type PartyMember } from './party'
import { codeInBestName, statForCode } from './statCodes'
import { membersNamed } from './targets'
import type { StatName } from '../../heroes/stats'
import type { Condition, Step, StoryChoice } from './types'

/** The chance a choice works (0 to 1), and who and which stat it hangs on, when one does. */
export interface ChoiceOdds {
  chance: number
  /** The party member whose stat decides it. */
  who?: string
  /** The stat's code, like "STR", and that member's value. */
  stat?: string
  value?: number
  /** True when nothing is left to chance: the choice only sends that member (no check), so no percent is shown. */
  noCheck?: boolean
}

/** The odds of the choice, or null when it always goes the same way and names nobody. */
export const choiceOdds = (choice: StoryChoice, ctx: StoryContext): ChoiceOdds | null => {
  const steps = choice.chosen ?? []
  return firstCheckOdds(steps, ctx) ?? sentForStat(steps, ctx)
}

/** "Bill, 5 STR, 50% success chance", "25% success chance" or "Bill, 5 STR" (when nothing is left to chance). */
export const describeOdds = (odds: ChoiceOdds): string => {
  const parts: string[] = []
  if (odds.who && odds.stat) parts.push(odds.who, `${odds.value} ${odds.stat}`)
  if (!odds.noCheck) parts.push(`${Math.round(odds.chance * 100)}% success chance`)
  return parts.join(', ')
}

/** The odds of the first "if" step whose condition is a gamble, or null when no step's is. */
const firstCheckOdds = (steps: readonly Step[], ctx: StoryContext): ChoiceOdds | null => {
  for (const step of steps) {
    const check = conditionOfIf(step)
    const odds = check ? conditionOdds(check, ctx) : null
    if (odds) return odds
  }
  return null
}

/** The condition of an { "if": ... } step, or undefined for any other step. */
const conditionOfIf = (step: Step): Condition | undefined => {
  return typeof step === 'object' && step !== null && 'if' in step ? (step.if as Condition) : undefined
}

/** The odds a condition is true, or null when it's no gamble (a vote check, a tag). */
const conditionOdds = (condition: Condition, ctx: StoryContext): ChoiceOdds | null => {
  // A plain-string condition (one of Quest's old class names) isn't one this game knows, so it's no gamble.
  if (typeof condition === 'string') return null
  const c = condition as ConditionFields
  switch (conditionName(condition)) {
    case 'chance':
      return { chance: asChance(Number(c.chance)) }
    case 'statChance':
      // The chance is worked out before the best member is named. Both can roll a "random" who, so keep this order.
      return withBest({ chance: statChanceOf(c, ctx) }, c.statChance, c.who, ctx)
    case 'stat':
      return withBest({ chance: statCheckChance(c, ctx) }, c.stat, c.who, ctx)
    case 'all':
      return combinedOdds(c.all as Condition[], ctx, chanceAllPass)
    case 'any':
      return combinedOdds(c.any as Condition[], ctx, chanceAnyPasses)
    case 'not':
      return oddsAgainst(conditionOdds(c.not as Condition, ctx))
    default:
      return null
  }
}

/** A stat check's chance: a roll's chance, or 1 or 0 for an "at most" check (which reads the party, never the dice). */
const statCheckChance = (c: ConditionFields, ctx: StoryContext): number => {
  if (isStatRoll(c)) return statRollChanceOf(c, ctx)
  return checkCondition(c, ctx) ? 1 : 0
}

/** The odds of "not" the condition: the same member named, with the opposite chance. Null stays null. */
const oddsAgainst = (odds: ChoiceOdds | null): ChoiceOdds | null => {
  return odds && { ...odds, chance: 1 - odds.chance }
}

/**
 * The odds of all / any of these parts, from each part's chance put together by
 * `chanceOfAll`. Parts that are no gamble are left out; null when none is a gamble.
 * The first part that names a member names them for the whole.
 */
const combinedOdds = (parts: Condition[], ctx: StoryContext, chanceOfAll: (odds: ChoiceOdds[]) => number): ChoiceOdds | null => {
  const odds = parts.map((part) => conditionOdds(part, ctx)).filter((part): part is ChoiceOdds => part !== null)
  if (odds.length === 0) return null
  const named = odds.find((part) => part.who)
  return { ...named, chance: chanceOfAll(odds) }
}

/** "all": every part must pass, so the chances multiply. */
const chanceAllPass = (odds: ChoiceOdds[]): number => {
  return odds.reduce((product, part) => product * part.chance, 1)
}

/** "any": one passing is enough, so it fails only when every part fails. */
const chanceAnyPasses = (odds: ChoiceOdds[]): number => {
  return 1 - odds.reduce((product, part) => product * (1 - part.chance), 1)
}

/** The odds with the best member at that stat (by its code) among those "who" names, and their value. */
const withBest = (odds: ChoiceOdds, code: unknown, who: unknown, ctx: StoryContext): ChoiceOdds => {
  const stat = statForCode(code)
  // Only look for members when the stat is known: a "random" who would roll the dice.
  if (!stat) return odds
  const best = bestAt(membersNamed(who, ctx), stat)
  return best ? { ...odds, ...naming(best, stat, String(code)) } : odds
}

/** For a choice with no check: the member a "best_STR"-style target sends, with their stat. */
const sentForStat = (steps: readonly Step[], ctx: StoryContext): ChoiceOdds | null => {
  for (const step of steps) {
    const code = bestStatCodeIn(step)
    const stat = statForCode(code)
    const best: PartyMember | undefined = stat ? bestAt(partyMembers(ctx), stat) : undefined
    if (best && stat && code) return { chance: 1, ...naming(best, stat, code), noCheck: true }
  }
  return null
}

/** The odds fields that name a member and their stat, like { who: 'Bill', stat: 'STR', value: 5 }. */
const naming = (member: PartyMember, stat: StatName, code: string): Pick<ChoiceOdds, 'who' | 'stat' | 'value'> => {
  return { who: member.name, stat: code, value: member.stats[stat] }
}

/** The stat code in a step's "best_" target, like "STR" for { "hurt": 3, "to": "best_STR" }, or undefined. */
const bestStatCodeIn = (step: Step): string | undefined => {
  const target = typeof step === 'object' && step !== null ? step.to : undefined
  return typeof target === 'string' ? codeInBestName(target) : undefined
}

/** The number as a chance: kept between 0 and 1, and 0 when it isn't a real number (like a typo in the content). */
const asChance = (chance: number): number => {
  return Math.min(1, Math.max(0, Number.isFinite(chance) ? chance : 0))
}
