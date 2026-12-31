/**
 * Conditions: hidden checks inside the story, like { "stat": "FAI", "atLeast": 5 }.
 * A choice with "requires" only shows when its condition is true, and an
 * { "if": ..., "then": [...], "else": [...] } effect runs one list or the other.
 *
 * Each kind of condition is one entry in the CONDITIONS table below, keyed by its
 * name, so adding a new kind is adding one entry.
 *
 * Conditions are checked one of two ways:
 * - 'sure' (the default), for deciding whether a choice or event shows: a stat check
 *   is simply true or false.
 * - 'rolled', for an "if" inside an event: a stat check with "atLeast" is a dice roll,
 *   more likely the higher the party's best is over the need (see statRollChanceOf).
 *
 * Quest's vote conditions (votes, share, unanimous) still work. In single player
 * you make every choice for the whole party, so every party member counts as voting for it.
 */
import type { StoryContext } from './context'
import type { PartyMember } from './party'
import { membersNamed } from './targets'
import { statForCode } from './statCodes'
import type { Condition } from './types'
import { STAT_ROLL_AT_NEED, STAT_ROLL_CEILING, STAT_ROLL_FLOOR, STAT_ROLL_PER_POINT } from '../../config/quests'

/** 'sure' checks a stat against its need; 'rolled' rolls the dice for it (see the top of this file). */
export type CheckMode = 'sure' | 'rolled'

/** A condition object's fields as loaded from JSON, like { stat: 'FAI', atLeast: 5, who: 'random' }. */
export type ConditionFields = Record<string, unknown>

/** Checks one kind of condition: true when it holds. */
type ConditionCheck = (condition: ConditionFields, ctx: StoryContext, mode: CheckMode) => boolean

/** True when the condition holds. An unknown condition is false (the loader reports those). */
export const checkCondition = (condition: Condition, ctx: StoryContext, mode: CheckMode = 'sure'): boolean => {
  const name = conditionName(condition)
  // conditionName already gives undefined for a string; the typeof check tells TypeScript it's an object below.
  if (!name || typeof condition === 'string') return false
  return CONDITIONS[name](condition, ctx, mode)
}

/** Which kind of condition this is (the first key that's in the table), or undefined. */
export const conditionName = (condition: Condition): string | undefined => {
  if (typeof condition === 'string') return undefined
  return Object.keys(condition).find((key) => key in CONDITIONS)
}

/** True when the table knows this condition. Quest's plain class names like "cleric" aren't known here. */
export const isKnownCondition = (condition: Condition): boolean => {
  return conditionName(condition) !== undefined
}

/** The inner conditions of all/any/not, for the loader to check too. Empty for every other kind. */
export const innerConditions = (condition: Condition): Condition[] => {
  if (typeof condition === 'string') return []
  if ('all' in condition) return conditionList(condition.all)
  if ('any' in condition) return conditionList(condition.any)
  if ('not' in condition) return [condition.not as Condition]
  return []
}

/** A stat condition: a dice roll inside an "if" when it has a need, otherwise a sure check of the party's stats. */
const checkStat = (c: ConditionFields, ctx: StoryContext, mode: CheckMode): boolean => {
  if (mode === 'rolled' && isStatRoll(c)) return rollsUnder(ctx, () => statRollChanceOf(c, ctx))
  return someoneHasStatInRange(c, ctx)
}

/**
 * One dice roll: true when it lands under the chance (0 to 1).
 * The dice roll comes first and the chance is worked out after, because working
 * out the chance can roll too (a "random" who picks someone). Keep that order,
 * or saved quests would roll differently.
 */
const rollsUnder = (ctx: StoryContext, chanceOf: () => number): boolean => {
  const roll = ctx.dice.next()
  return roll < chanceOf()
}

/** A list of conditions from loaded JSON, or an empty list when it isn't one. */
const conditionList = (value: unknown): Condition[] => {
  return Array.isArray(value) ? (value as Condition[]) : []
}

/** The sure stat check: someone in "who" has the stat between "atLeast" and "atMost" (either can be left out). */
const someoneHasStatInRange = (c: ConditionFields, ctx: StoryContext): boolean => {
  // "who" uses the same names as effect targets (see targets.ts). Left out, it's the whole party.
  return membersNamed(c.who, ctx).some((member) => statInRange(member, c))
}

/** True when the member's stat (by its code in "stat") is at least "atLeast" and at most "atMost". */
const statInRange = (member: PartyMember, c: ConditionFields): boolean => {
  const stat = statForCode(c.stat)
  if (!stat) return false
  const value = member.stats[stat]
  // A missing limit is no limit: -Infinity and Infinity let every value through.
  const atLeast = typeof c.atLeast === 'number' ? c.atLeast : -Infinity
  const atMost = typeof c.atMost === 'number' ? c.atMost : Infinity
  return value >= atLeast && value <= atMost
}

/** base + perPoint × the best value of that stat in "who", kept between 0 and 1. */
export const statChanceOf = (c: ConditionFields, ctx: StoryContext): number => {
  const best = bestStatValue(c.statChance, c.who, ctx)
  const chance = Number(c.base ?? 0) + Number(c.perPoint ?? 0) * best
  return keepBetween(0, 1, chance)
}

/** True for a stat check that becomes a roll inside an "if": one with a need ("atLeast") and no upper limit. */
export const isStatRoll = (c: ConditionFields): boolean => {
  return typeof c.atLeast === 'number' && c.atMost === undefined
}

/**
 * The chance a stat roll passes: 60% when the best in "who" has exactly the needed
 * stat, 10% more for each point over and 10% less for each point under, kept
 * between 5% and 95% (numbers in config/quests.ts).
 */
export const statRollChanceOf = (c: ConditionFields, ctx: StoryContext): number => {
  const best = bestStatValue(c.stat, c.who, ctx)
  const pointsOverTheNeed = best - Number(c.atLeast)
  const chance = STAT_ROLL_AT_NEED + STAT_ROLL_PER_POINT * pointsOverTheNeed
  return keepBetween(STAT_ROLL_FLOOR, STAT_ROLL_CEILING, chance)
}

/** The highest value of the stat (by its code, like "STR") among the members "who" names; 0 for an unknown stat or nobody. */
const bestStatValue = (code: unknown, who: unknown, ctx: StoryContext): number => {
  const stat = statForCode(code)
  if (!stat) return 0
  // The 0 in the list makes an empty "who" give 0 (Math.max of nothing would be -Infinity).
  return Math.max(0, ...membersNamed(who, ctx).map((member) => member.stats[stat]))
}

/** The value, raised to `low` or lowered to `high` if it's outside them. */
const keepBetween = (low: number, high: number, value: number): number => {
  return Math.min(high, Math.max(low, value))
}

/** Every kind of condition, by its name (the key that marks it, like "stat" or "hasTag"). */
const CONDITIONS: Record<string, ConditionCheck> = {
  /** Sure: someone in "who" (default the party) has that stat at least / at most this much. Rolled: a stat roll. */
  stat: checkStat,
  /** A seeded roll with chance base + perPoint × the best of that stat in "who". */
  statChance: (c, ctx) => rollsUnder(ctx, () => statChanceOf(c, ctx)),
  /** A seeded coin flip that is true this share of the time. */
  chance: (c, ctx) => rollsUnder(ctx, () => Number(c.chance)),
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
  /** On an expedition: { "scouted": true } once this stop's site was scouted ({ "scouted": false } before). False on any other quest. */
  scouted: (c, ctx) => ctx.run.expedition !== undefined && ctx.run.expedition.scouted === (c.scouted !== false),
  /** On an expedition: this stop's site holds this, like { "siteIs": "dragon" } (see "insides" in expeditions.json). False on any other quest. */
  siteIs: (c, ctx) => ctx.run.expedition?.site?.inside === String(c.siteIs),
  /** Every condition in the list holds (checked in order, stopping at the first that doesn't). */
  all: (c, ctx, mode) => conditionList(c.all).every((inner) => checkCondition(inner, ctx, mode)),
  /** At least one condition in the list holds (checked in order, stopping at the first that does). */
  any: (c, ctx, mode) => conditionList(c.any).some((inner) => checkCondition(inner, ctx, mode)),
  /** The condition inside doesn't hold. */
  not: (c, ctx, mode) => !checkCondition(c.not as Condition, ctx, mode),
}

/** The name of every kind of condition, like "stat" or "hasTag" (the JSON Schema's test checks it lists them all). */
export const CONDITION_NAMES: readonly string[] = Object.keys(CONDITIONS)
