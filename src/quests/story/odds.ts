/**
 * Odds: what a quest choice's success chance is, and why, for the screen to
 * show beside it, like "Send your strongest (Bill, 5 STR, 50% success chance)".
 *
 * A choice's result hangs on its first real check: a stat check (a roll, more
 * likely the more the party's best is over the need; an "at most" check is sure
 * or hopeless), a stat roll (more likely the better that stat), or a plain coin flip. Vote checks don't count:
 * in single player the whole party always agrees. A choice with no check that
 * sends the best at a stat (like "to": "best_STR") still names who goes.
 *
 * This only reads the party and never rolls the dice, so showing odds
 * changes nothing in the game.
 */
import { checkCondition, conditionName, isStatRoll, membersIn, statChanceOf, statRollChanceOf } from './conditions'
import type { StoryContext } from './context'
import { bestAt, partyMembers, type PartyMember } from './party'
import { statForCode } from './statCodes'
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
export function choiceOdds(choice: StoryChoice, ctx: StoryContext): ChoiceOdds | null {
  for (const step of choice.chosen ?? []) {
    const check = checkOf(step)
    const odds = check ? conditionOdds(check, ctx) : null
    if (odds) return odds
  }
  return sentForStat(choice.chosen ?? [], ctx)
}

/** "Bill, 5 STR, 50% success chance", "25% success chance" or "Bill, 5 STR" (when nothing is left to chance). */
export function describeOdds(odds: ChoiceOdds): string {
  const parts: string[] = []
  if (odds.who && odds.stat) parts.push(odds.who, `${odds.value} ${odds.stat}`)
  if (!odds.noCheck) parts.push(`${Math.round(odds.chance * 100)}% success chance`)
  return parts.join(', ')
}

/** The condition of an { "if": ... } step, or undefined for any other step. */
function checkOf(step: Step): Condition | undefined {
  return typeof step === 'object' && step !== null && 'if' in step ? (step.if as Condition) : undefined
}

/** The odds a condition is true, or null when it's no gamble (a vote check, a tag). */
function conditionOdds(condition: Condition, ctx: StoryContext): ChoiceOdds | null {
  // A plain-string condition (one of Quest's old class names) isn't one this game knows, so it's no gamble.
  if (typeof condition === 'string') return null
  const c = condition as Record<string, unknown>
  const kind = conditionName(condition)
  if (kind === 'chance') return { chance: clamp(Number(c.chance)) }
  if (kind === 'statChance') return withBest({ chance: statChanceOf(c, ctx) }, c.statChance, c.who, ctx)
  if (kind === 'stat') return withBest({ chance: statCheckChance(condition, ctx) }, c.stat, c.who, ctx)
  if (kind === 'all' || kind === 'any') return combined(kind, c[kind] as Condition[], ctx)
  if (kind === 'not') {
    const inner = conditionOdds(c.not as Condition, ctx)
    return inner && { ...inner, chance: 1 - inner.chance }
  }
  return null
}

/** A stat check's chance: a roll's chance, or 1 or 0 for an "at most" check (which reads the party, never the dice). */
function statCheckChance(condition: Condition, ctx: StoryContext): number {
  const c = condition as Record<string, unknown>
  if (isStatRoll(c)) return statRollChanceOf(c, ctx)
  return checkCondition(condition, ctx) ? 1 : 0
}

/** "all": every part must pass (chances multiply). "any": one passing is enough. Parts that are no gamble are left out. */
function combined(kind: 'all' | 'any', parts: Condition[], ctx: StoryContext): ChoiceOdds | null {
  const odds = parts.map((part) => conditionOdds(part, ctx)).filter((part): part is ChoiceOdds => part !== null)
  if (odds.length === 0) return null
  const chance =
    kind === 'all' ? odds.reduce((product, part) => product * part.chance, 1) : 1 - odds.reduce((product, part) => product * (1 - part.chance), 1)
  const named = odds.find((part) => part.who)
  return { ...named, chance }
}

/** The odds with the best party member at that stat named, and their value. */
function withBest(odds: ChoiceOdds, code: unknown, who: unknown, ctx: StoryContext): ChoiceOdds {
  const stat = statForCode(code)
  const best = stat ? bestAt(membersIn(who, ctx), stat) : undefined
  return best && stat ? { ...odds, who: best.name, stat: String(code), value: best.stats[stat] } : odds
}

/** For a choice with no check: the member a "best_STR"-style target sends, with their stat. */
function sentForStat(steps: Step[], ctx: StoryContext): ChoiceOdds | null {
  for (const step of steps) {
    const code = bestStatCodeIn(step)
    const stat = statForCode(code)
    const best: PartyMember | undefined = stat ? bestAt(partyMembers(ctx), stat) : undefined
    if (best && stat && code) return { chance: 1, who: best.name, stat: code, value: best.stats[stat], noCheck: true }
  }
  return null
}

/** The stat code in a step's "best_" target, like "STR" for { "hurt": 3, "to": "best_STR" }, or undefined. */
function bestStatCodeIn(step: Step): string | undefined {
  const target = typeof step === 'object' && step !== null ? step.to : undefined
  return typeof target === 'string' && target.startsWith('best_') ? target.slice('best_'.length) : undefined
}

/** The chance kept between 0 and 1, and 0 when it isn't a real number (like a typo in the content). */
function clamp(chance: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(chance) ? chance : 0))
}
