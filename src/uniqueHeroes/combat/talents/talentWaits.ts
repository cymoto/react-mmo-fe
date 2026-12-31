/**
 * Vairess's Fae talents and their cooldowns (n, 2026-12-31).
 *
 * Her battle unit carries her `talents` (copied from her config line). When she uses one, its wait
 * starts at the talent's `cooldownTurns` (src/config/faeTalents.ts) in `talentWaits`. At the start of
 * each of your turns every wait goes down by one (newTurn.ts calls countDownTalentWaits), and at 0 it's
 * dropped: the talent is ready again. So the turn she uses it is turn 1, and a 6-turn cooldown used on
 * turn 1 is back on turn 7. Every battle starts with all of them ready (a new battle unit has no waits).
 *
 * Only the config and types are used here, so the turn code can call this without a loop of imports.
 * Pure: no React, no timers.
 */
import { FAE_TALENTS, type FaeTalentId } from '../../../config/faeTalents'
import type { BattleUnit } from '../../../battle/units'

/** The unit's Fae talents, in menu order (none for an ordinary unit). */
export const talentsOf = (unit: BattleUnit): FaeTalentId[] => {
  return unit.talents ?? []
}

/** True for a unit with Fae talents (Vairess): it gets the "Fae talents" menu. */
export const hasFaeTalents = (unit: BattleUnit): boolean => {
  return talentsOf(unit).length > 0
}

/** How many more of her turns until the unit can use the talent again (0 when it's ready). */
export const talentTurnsToWait = (unit: BattleUnit, talent: FaeTalentId): number => {
  return unit.talentWaits?.[talent] ?? 0
}

/** True when the unit has the talent and its cooldown is over. */
export const isTalentReady = (unit: BattleUnit, talent: FaeTalentId): boolean => {
  return talentsOf(unit).includes(talent) && talentTurnsToWait(unit, talent) === 0
}

/** The unit right after using the talent: its wait starts at the talent's cooldown. */
export const startTalentWait = (unit: BattleUnit, talent: FaeTalentId): BattleUnit => {
  const cooldown = FAE_TALENTS[talent].cooldownTurns
  if (cooldown <= 0) return unit
  return { ...unit, talentWaits: { ...unit.talentWaits, [talent]: cooldown } }
}

/** The unit at the start of a new turn: one turn less on every wait, each dropped once it's over (no waits left drops the field). */
export const countDownTalentWaits = (unit: BattleUnit): BattleUnit => {
  if (!unit.talentWaits) return unit
  const left = Object.entries(unit.talentWaits)
    .map(([talent, turns]) => [talent, (turns ?? 0) - 1] as const)
    .filter(([, turns]) => turns > 0)
  // "talentWaits: _old" takes the field out; the rest of the unit is kept as `rest`.
  const { talentWaits: _old, ...rest } = unit
  return left.length > 0 ? { ...rest, talentWaits: Object.fromEntries(left) } : rest
}
