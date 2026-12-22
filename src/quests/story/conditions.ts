/**
 * Conditions: hidden checks inside the story, like { "stat": "FAI", "atLeast": 5 }.
 * A choice with "requires" only shows when its condition is true, and an
 * { "if": ..., "then": [...], "else": [...] } effect runs one list or the other.
 *
 * Each kind of condition is one entry in the CONDITIONS table below, keyed by its
 * name, so adding a new kind is adding one entry.
 *
 * Quest's vote conditions (votes, share, unanimous) still work. In single player
 * you make every choice for the whole party, so every party member counts as voting for it.
 */
import type { StoryContext } from './context'
import { partyMembers, type PartyMember } from './party'
import { findTargets } from './targets'
import { statForCode } from './statCodes'
import type { Condition } from './types'

type ConditionCheck = (condition: Record<string, unknown>, ctx: StoryContext) => boolean

const CONDITIONS: Record<string, ConditionCheck> = {
  /** Someone in "who" (default the party) has that stat at least / at most this much. */
  stat: (c, ctx) => membersIn(c.who, ctx).some((member) => statInRange(member, c)),
  /** A seeded roll with chance base + perPoint × the best of that stat in "who". */
  statChance: (c, ctx) => ctx.dice.next() < statChanceOf(c, ctx),
  /** A seeded coin flip that is true this share of the time. */
  chance: (c, ctx) => ctx.dice.next() < Number(c.chance),
  /** At least this many voted for the choice. Here the whole party votes. */
  votes: (c, ctx) => ctx.run.party.length >= Number(c.votes),
  /** At least this share of the party voted for it. Here it's always all of them. */
  share: () => true,
  /** Everyone voted for it. Always true in single player. */
  unanimous: () => true,
  /** The party has at least this many members. */
  party: (c, ctx) => ctx.run.party.length >= Number(c.party),
  /** An earlier effect this quest gave the run this tag. */
  hasTag: (c, ctx) => ctx.run.tags.includes(String(c.hasTag)),
  all: (c, ctx) => conditionList(c.all).every((inner) => checkCondition(inner, ctx)),
  any: (c, ctx) => conditionList(c.any).some((inner) => checkCondition(inner, ctx)),
  not: (c, ctx) => !checkCondition(c.not as Condition, ctx),
}

/** True when the condition holds. An unknown condition is false (the loader reports those). */
export function checkCondition(condition: Condition, ctx: StoryContext): boolean {
  const name = conditionName(condition)
  if (!name || typeof condition === 'string') return false
  return CONDITIONS[name](condition, ctx)
}

/** Which kind of condition this is (the first key that's in the table), or undefined. */
export function conditionName(condition: Condition): string | undefined {
  if (typeof condition === 'string') return undefined
  return Object.keys(condition).find((key) => key in CONDITIONS)
}

/** True when the table knows this condition. Quest's plain class names like "cleric" aren't known here. */
export function isKnownCondition(condition: Condition): boolean {
  return conditionName(condition) !== undefined
}

/** The inner conditions of all/any, for the loader to check too. */
export function innerConditions(condition: Condition): Condition[] {
  if (typeof condition === 'string') return []
  if ('all' in condition) return conditionList(condition.all)
  if ('any' in condition) return conditionList(condition.any)
  if ('not' in condition) return [condition.not as Condition]
  return []
}

function conditionList(value: unknown): Condition[] {
  return Array.isArray(value) ? (value as Condition[]) : []
}

/** The party members a "who" names, using the same names as effect targets. Default: the party. */
export function membersIn(who: unknown, ctx: StoryContext): PartyMember[] {
  const ids = findTargets(typeof who === 'string' ? who : undefined, ctx)
  return partyMembers(ctx).filter((member) => ids.includes(member.id))
}

function statInRange(member: PartyMember, c: Record<string, unknown>): boolean {
  const stat = statForCode(c.stat)
  if (!stat) return false
  const value = member.stats[stat]
  const atLeast = typeof c.atLeast === 'number' ? c.atLeast : -Infinity
  const atMost = typeof c.atMost === 'number' ? c.atMost : Infinity
  return value >= atLeast && value <= atMost
}

/** base + perPoint × the best value of that stat in "who", kept between 0 and 1. */
export function statChanceOf(c: Record<string, unknown>, ctx: StoryContext): number {
  const stat = statForCode(c.statChance)
  const best = stat ? Math.max(0, ...membersIn(c.who, ctx).map((member) => member.stats[stat])) : 0
  const chance = Number(c.base ?? 0) + Number(c.perPoint ?? 0) * best
  return Math.min(1, Math.max(0, chance))
}
