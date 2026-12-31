/**
 * Stat checks on a unique hero's quest choices (see ChoiceCheck in questTypes.ts), like
 * "Sneak in the back way (Agility check)" or "Talk your way in (Wisdom check)".
 *
 * The party member still standing with the best of that stat rolls, the same way a usual quest's
 * stat rolls work (the numbers are in src/config/quests.ts): 60% when they have exactly the stat
 * the check needs, 10% more for each point over and 10% less for each point under, never below
 * 5% or above 95%. The roll uses the quest's own seeded dice, so the same quest played the same
 * way always rolls the same (and the moved-on seed is saved back on the quest).
 *
 * Passing goes on as the choice says; failing goes the check's `fail` way. Either way a line at
 * the top of the next scene says how it went, like "Agility check passed (Wren, 7 Agility)."
 */
import { STAT_ROLL_AT_NEED, STAT_ROLL_CEILING, STAT_ROLL_FLOOR, STAT_ROLL_PER_POINT } from '../../config/quests'
import { SeededDice } from '../../core/random'
import { findAdventurer, type Adventurer } from '../../heroes/adventurers'
import { STAT_INFO } from '../../heroes/stats'
import type { ActiveQuest } from '../../quests/activeQuest'
import type { ChoiceCheck, SceneChoice } from './questTypes'

/** Who in the party is best at the check's stat (and how good), or null when nobody is standing. */
interface BestMember {
  name: string
  value: number
}

/** The party member still standing with the most of the check's stat (the first of them on a tie), or null. */
const bestAtStat = (check: ChoiceCheck, quest: ActiveQuest, roster: readonly Adventurer[]): BestMember | null => {
  let best: BestMember | null = null
  for (const id of quest.party) {
    const member = findAdventurer(roster, id)
    // Someone at 0 HP has fallen, so they can't sneak or talk for the party.
    if (!member || (quest.hp[id] ?? 0) <= 0) continue
    const value = member.stats[check.stat]
    if (!best || value > best.value) best = { name: member.name, value }
  }
  return best
}

/** The chance (0 to 1) the check passes: 60% at the need, 10% more or less for each point over or under, kept between 5% and 95%. */
export const checkChance = (check: ChoiceCheck, quest: ActiveQuest, roster: readonly Adventurer[]): number => {
  const best = bestAtStat(check, quest, roster)?.value ?? 0
  const chance = STAT_ROLL_AT_NEED + STAT_ROLL_PER_POINT * (best - check.need)
  return Math.min(STAT_ROLL_CEILING, Math.max(STAT_ROLL_FLOOR, chance))
}

/** How a check went: passed or not, the quest's moved-on dice seed, and the line that says so. */
export interface CheckRoll {
  passed: boolean
  seed: number
  line: string
}

/** Rolls the check with the quest's dice. It changes nothing itself: save `seed` back on the quest. */
export const rollCheck = (check: ChoiceCheck, quest: ActiveQuest, roster: readonly Adventurer[]): CheckRoll => {
  const dice = new SeededDice(quest.seed)
  const passed = dice.next() < checkChance(check, quest, roster)
  return { passed, seed: dice.seed, line: checkLine(check, passed, bestAtStat(check, quest, roster)) }
}

/** "Agility check passed (Wren, 7 Agility)." or "Wisdom check failed (Rook, 3 Wisdom).", or with nobody named (the Info preview has no party): "Agility check passed." */
export const checkLine = (check: ChoiceCheck, passed: boolean, best: BestMember | null = null): string => {
  const stat = STAT_INFO[check.stat].label
  const who = best ? ` (${best.name}, ${best.value} ${stat})` : ''
  return `${stat} check ${passed ? 'passed' : 'failed'}${who}.`
}

/** The choice as it plays out after its check: itself when it passed, or its fail way (same words on the button) when it failed. */
export const choiceAfterCheck = (choice: SceneChoice, passed: boolean): SceneChoice => {
  if (passed || !choice.check) return choice
  const { fail } = choice.check
  return { label: choice.label, next: fail.next, effects: fail.effects, result: fail.result }
}

/**
 * The words on a choice's button: its label, plus the check it rolls, like "Sneak in (Agility check, 70%)".
 * The chance only shows during a quest (the Info preview has no party, so it shows just "(Agility check)").
 */
export const choiceLabel = (choice: SceneChoice, quest: ActiveQuest | null | undefined, roster: readonly Adventurer[]): string => {
  if (!choice.check) return choice.label
  const stat = STAT_INFO[choice.check.stat].label
  if (!quest) return `${choice.label} (${stat} check)`
  const percent = Math.round(checkChance(choice.check, quest, roster) * 100)
  return `${choice.label} (${stat} check, ${percent}%)`
}
