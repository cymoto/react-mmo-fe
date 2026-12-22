/**
 * Effects on the party's heroes: their HP, and their stats for the rest of the
 * quest or only for the next battle.
 *
 * - stat:           { "stat": "STR", "add": 2, "to": "voters" }  lasts until the quest ends.
 * - buffNextBattle: { "buffNextBattle": "STR", "add": 1, "to": "best_STR" }  lasts only the
 *                   next battle, then it's cleared (see battleStop.ts). Story stat checks don't see it.
 * - heal / hurt:    { "heal": 15, "to": "party" }  HP now, kept between 1 and max HP.
 */
import { STAT_INFO, type StatName, type Stats } from '../../../heroes/stats'
import type { StoryContext } from '../context'
import { partyMembers } from '../party'
import { statForCode } from '../statCodes'
import { findTargets } from '../targets'
import { needsNumber, nameList, numberField, signed, targetedMembers, targetOf, type EffectStep, type EffectType } from './effectType'
import { feelingFor } from './statWords'

export const PARTY_EFFECTS: Record<string, EffectType> = {
  /** Raise (or with a negative number, lower) a stat for the rest of the quest. */
  stat: {
    fields: ['add', 'to'],
    check: (step) => checkStatChange(step, 'stat'),
    run: (step, ctx) => changeStats(step, ctx, String(step.stat), ctx.run.statBonus, 'for the rest of the quest'),
  },
  /** Raise (or lower) a stat for the next battle only, applied to that hero's battle unit. */
  buffNextBattle: {
    fields: ['add', 'to'],
    check: (step) => checkStatChange(step, 'buffNextBattle'),
    run: (step, ctx) => changeStats(step, ctx, String(step.buffNextBattle), ctx.run.nextFight.buffs, 'for the next fight'),
  },
  /** Get HP back now, up to max HP. The party list shows HP, so there's no extra line. */
  heal: {
    fields: ['to'],
    check: (step) => needsNumber(step, 'heal'),
    run: (step, ctx) => changeHp(step, ctx, Number(step.heal)),
  },
  /** Lose HP now, but never below 1. */
  hurt: {
    fields: ['to'],
    check: (step) => needsNumber(step, 'hurt'),
    run: (step, ctx) => changeHp(step, ctx, -Number(step.hurt)),
  },
}

/** A stat change needs a known stat code and a number to add. */
function checkStatChange(step: EffectStep, name: string): string[] {
  const problems = statForCode(step[name]) ? [] : [`has an unknown stat "${String(step[name])}"`]
  return [...problems, ...needsNumber(step, 'add')]
}

/**
 * Adds "add" to one stat of everyone the step targets, in `bonuses` (the quest's
 * stat changes or the next battle's), and says so: "Mira feels stronger for the next fight (+1 STR)."
 */
function changeStats(step: EffectStep, ctx: StoryContext, code: string, bonuses: Record<string, Partial<Stats>>, howLong: string): string | undefined {
  const stat = statForCode(code)
  const amount = numberField(step, 'add')
  const members = targetedMembers(step, ctx)
  if (!stat || members.length === 0) return undefined
  for (const member of members) bonuses[member.id] = addToStat(bonuses[member.id] ?? {}, stat, amount)
  return feelLine(members.map((member) => member.name), stat, amount, howLong)
}

function addToStat(bonus: Partial<Stats>, stat: StatName, amount: number): Partial<Stats> {
  return { ...bonus, [stat]: (bonus[stat] ?? 0) + amount }
}

/** "Mira feels stronger for the next fight (+1 STR)." or "Mira and Bram feel slower ... (-2 AGI)." */
function feelLine(names: string[], stat: StatName, amount: number, howLong: string): string {
  const verb = names.length === 1 ? 'feels' : 'feel'
  return `${nameList(names)} ${verb} ${feelingFor(stat, amount)} ${howLong} (${signed(amount)} ${STAT_INFO[stat].short}).`
}

/**
 * Adds (or with a negative amount, takes) HP, kept between 1 and max HP.
 * Someone at 0 HP has fallen in a battle, and story effects leave them alone.
 */
function changeHp(step: EffectStep, ctx: StoryContext, amount: number): undefined {
  const targets = findTargets(targetOf(step), ctx)
  for (const member of partyMembers(ctx)) {
    if (!targets.includes(member.id) || member.hp <= 0) continue
    ctx.run.hp[member.id] = Math.min(member.maxHp, Math.max(1, member.hp + amount))
  }
  return undefined
}
