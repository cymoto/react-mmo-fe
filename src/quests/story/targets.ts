/**
 * Targets: who an effect happens to, from its "to" field, like { "heal": 15, "to": "party" }.
 * Conditions use the same names in their "who" field, like { "stat": "FAI", "atLeast": 5, "who": "random" }.
 * Each target name is one entry in the TARGETS table and gives a list of party members.
 *
 * In single player you choose for the whole party, so "voters" is the whole party
 * and "nonvoters" is nobody. Quest's class targets ("cleric", "pirate") became
 * best_ targets: "best_FAI" is whoever in the party has the most Faith.
 */
import type { StoryContext } from './context'
import { bestAt, partyMembers, type PartyMember } from './party'
import { codeInBestName, STAT_CODES, statForCode } from './statCodes'
import type { StatName } from '../../heroes/stats'

/** Picks the members a target name means, out of the whole party (in pick order). */
type TargetFinder = (ctx: StoryContext, members: PartyMember[]) => PartyMember[]

/** The name used when a step or condition gives no target: the whole party. */
const WHOLE_PARTY = 'party'

/** A list of one member picked with the quest's dice, or [] for an empty party. */
const oneRandom = (members: PartyMember[], ctx: StoryContext): PartyMember[] => {
  return members.length === 0 ? [] : [ctx.dice.pickFrom(members)]
}

/** [member], or [] when there's no member. */
const oneOrNone = (member: PartyMember | undefined): PartyMember[] => {
  return member ? [member] : []
}

/** The member with the smallest share of their HP left (the first one picked wins a tie), or undefined for an empty party. */
const lowestHpShare = (members: readonly PartyMember[]): PartyMember | undefined => {
  let weakest: PartyMember | undefined
  for (const member of members) {
    if (!weakest || hpShare(member) < hpShare(weakest)) weakest = member
  }
  return weakest
}

/** How much of their HP a member has left, from 0 (fallen) to 1 (full). */
const hpShare = (member: PartyMember): number => {
  return member.hp / member.maxHp
}

const TARGETS: Record<string, TargetFinder> = {
  party: (_ctx, members) => members,
  /** Everyone who voted for the choice. In single player that's the whole party. */
  voters: (_ctx, members) => members,
  you: (_ctx, members) => members,
  /** Everyone who voted against. Nobody in single player. */
  nonvoters: () => [],
  /** One member, picked with the quest's dice. */
  random: (ctx, members) => oneRandom(members, ctx),
  random_voter: (ctx, members) => oneRandom(members, ctx),
  /** The member with the lowest share of their HP left. */
  weakest: (_ctx, members) => oneOrNone(lowestHpShare(members)),
  strongest: (_ctx, members) => oneOrNone(bestAt(members, 'strength')),
}

/** The ids of the adventurers a target names. No target means the whole party. */
export const findTargets = (target: string | undefined, ctx: StoryContext): string[] => {
  const members = partyMembers(ctx)
  const name = target ?? WHOLE_PARTY
  const stat = bestStatIn(name)
  if (stat) return oneOrNone(bestAt(members, stat)).map((member) => member.id)
  const finder = TARGETS[name]
  return finder ? finder(ctx, members).map((member) => member.id) : []
}

/**
 * The party members a target names, in pick order. No target (or anything that
 * isn't a string, from loaded JSON) means the whole party. A "random" target
 * rolls the dice once.
 */
export const membersNamed = (target: unknown, ctx: StoryContext): PartyMember[] => {
  const ids = findTargets(typeof target === 'string' ? target : undefined, ctx)
  return partyMembers(ctx).filter((member) => ids.includes(member.id))
}

/** Every target name a story file may use, for the checker's "allowed" list: the table's, then best_STR and the other stat codes. */
export const TARGET_NAMES: readonly string[] = [...Object.keys(TARGETS), ...Object.keys(STAT_CODES).map((code) => `best_${code}`)]

/** True for a target in the table, or best_ followed by a stat code like best_WIS. */
export const isKnownTarget = (target: string): boolean => {
  return target in TARGETS || bestStatIn(target) !== undefined
}

/** The stat in a "best_FAI" style name, or undefined for any other name. */
const bestStatIn = (name: string): StatName | undefined => {
  const code = codeInBestName(name)
  return code === undefined ? undefined : statForCode(code)
}
