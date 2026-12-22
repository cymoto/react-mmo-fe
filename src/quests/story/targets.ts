/**
 * Targets: who an effect happens to, from its "to" field, like { "heal": 15, "to": "party" }.
 * Each target name is one entry in the TARGETS table and gives a list of adventurer ids.
 *
 * In single player you choose for the whole party, so "voters" is the whole party
 * and "nonvoters" is nobody. Quest's class targets ("cleric", "pirate") became
 * best_ targets: "best_FAI" is whoever in the party has the most Faith.
 */
import type { StoryContext } from './context'
import { bestAt, partyMembers, type PartyMember } from './party'
import { statForCode } from './statCodes'

type TargetFinder = (ctx: StoryContext, members: PartyMember[]) => PartyMember[]

const TARGETS: Record<string, TargetFinder> = {
  party: (_ctx, members) => members,
  voters: (_ctx, members) => members,
  you: (_ctx, members) => members,
  nonvoters: () => [],
  random: (ctx, members) => oneRandom(members, ctx),
  random_voter: (ctx, members) => oneRandom(members, ctx),
  /** The first adventurer picked leads the party. */
  host: (_ctx, members) => members.slice(0, 1),
  /** The member with the lowest share of their HP left. */
  weakest: (_ctx, members) => oneOrNone(lowestHpShare(members)),
  strongest: (_ctx, members) => oneOrNone(bestAt(members, 'strength')),
}

/** The ids of the adventurers a target names. No target means the whole party. */
export function findTargets(target: string | undefined, ctx: StoryContext): string[] {
  const members = partyMembers(ctx)
  const name = target ?? 'party'
  const stat = bestStatOf(name)
  if (stat) return oneOrNone(bestAt(members, stat)).map((member) => member.id)
  const finder = TARGETS[name]
  return finder ? finder(ctx, members).map((member) => member.id) : []
}

/** True for a target in the table, or best_ followed by a stat code like best_WIS. */
export function isKnownTarget(target: string): boolean {
  return target in TARGETS || bestStatOf(target) !== undefined
}

/** The stat in a "best_FAI" style name, or undefined. */
function bestStatOf(name: string) {
  return name.startsWith('best_') ? statForCode(name.slice('best_'.length)) : undefined
}

function oneRandom(members: PartyMember[], ctx: StoryContext): PartyMember[] {
  return members.length === 0 ? [] : [ctx.dice.pickFrom(members)]
}

function oneOrNone(member: PartyMember | undefined): PartyMember[] {
  return member ? [member] : []
}

function lowestHpShare(members: readonly PartyMember[]): PartyMember | undefined {
  let weakest: PartyMember | undefined
  for (const member of members) {
    if (!weakest || member.hp / member.maxHp < weakest.hp / weakest.maxHp) weakest = member
  }
  return weakest
}
