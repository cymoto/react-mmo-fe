/**
 * Penelope's Bodyguard (n, 2026-12-31): the `bodyguard` battle action. With an ally on one of the 4 tiles
 * next to her (up, down, left or right), she guards them: every hit meant for them lands on her instead,
 * until the start of your next turn (the link itself, and when it breaks, is in guardLinks.ts).
 *
 * - She can guard any friendly unit standing next to her, but not a cart or a gate door.
 * - Using it takes her attack that turn (n: guard OR attack): it goes through the one-action rule in
 *   oneAction.ts, so she can't attack after it, and can't use it after attacking.
 * - Once a turn, one ally at a time; she can't switch allies the same turn. The same ally every turn is fine.
 * - Her walk before it is locked in, and she may walk what's left after it (heroTurn.ts), though leaving
 *   the ally's side breaks the guard.
 *
 * Like every command, it checks that it's allowed; if it isn't, the same battle comes back.
 * Pure: no React, no timers.
 */
import type { BodyguardSkill } from '../../config/uniqueHeroes'
import type { SeededDice } from '../../core/random'
import { addLog, livingUnits, type Battle } from '../../battle/battleState'
import { distance } from '../../battle/grid'
import { isStructure } from '../../battle/board/structures'
import { withFacingToward } from '../../battle/board/facing'
import { readyAdventurer } from '../../battle/turns/actingUnit'
import { endTurnIfEveryoneActed } from '../../battle/turns/endTurn'
import type { BattleUnit } from '../../battle/units'
import { uniqueHeroOf } from './uniqueHeroUnit'
import { hasActionLeft, hasAttackedThisTurn, hasGuardedThisTurn } from './oneAction'
import { afterHeroAction } from './heroTurn'
import { withGuardLink } from './guardLinks'

/** The Bodyguard skill this unit has (Penelope's), or undefined for anyone without it. */
export const bodyguardOf = (unit: BattleUnit): BodyguardSkill | undefined => {
  return uniqueHeroOf(unit)?.bodyguard
}

/** True for a unit with Bodyguard: its menu has a "Bodyguard" line. */
export const hasBodyguard = (unit: BattleUnit): boolean => {
  return bodyguardOf(unit) !== undefined
}

/** The friendly units she could guard from where she stands: standing next to her, not a cart or door, not herself. */
export const guardableAllies = (battle: Battle, unit: BattleUnit): BattleUnit[] => {
  return livingUnits(battle, unit.side).filter((ally) => ally.id !== unit.id && !isStructure(ally) && distance(ally.tile, unit.tile) === 1)
}

/** True if the unit can use Bodyguard now: she has it, her one action is still free, and an ally stands next to her. */
export const canBodyguard = (battle: Battle, unit: BattleUnit): boolean => {
  return noBodyguardReason(battle, unit) === undefined
}

/**
 * Why Bodyguard can't be used now, for the greyed-out menu line, or undefined when it can:
 * she already guarded or attacked this turn, or nobody is next to her.
 */
export const noBodyguardReason = (battle: Battle, unit: BattleUnit): string | undefined => {
  if (!hasBodyguard(unit)) return 'No Bodyguard'
  if (hasGuardedThisTurn(unit)) return 'Already guarding this turn'
  if (!hasActionLeft(unit)) return hasAttackedThisTurn(unit) ? 'Already attacked this turn' : 'Already acted this turn'
  if (guardableAllies(battle, unit).length === 0) return 'No ally next to her'
  return undefined
}

/** What the log says when she starts guarding (n): "Penelope guards Bran." */
export const guardsLine = (guard: BattleUnit, ally: BattleUnit): string => {
  return `${guard.name} guards ${ally.name}.`
}

/**
 * The unit (Penelope) guards the ally next to her: both halves of the link are set (guardLinks.ts), her
 * one action this turn is used up (she turns toward the ally), and the log says so. She stays ready to walk on.
 */
export const bodyguardAlly = (battle: Battle, unitId: string, allyId: string, dice: SeededDice): Battle => {
  const unit = readyAdventurer(battle, unitId)
  if (!unit || !canBodyguard(battle, unit)) return battle
  const ally = guardableAllies(battle, unit).find((one) => one.id === allyId)
  if (!ally) return battle
  const used = afterHeroAction(battle, withFacingToward(unit, ally.tile), 'guard')
  const guarding = { ...battle, units: withGuardLink(battle.units, used, ally) }
  return endTurnIfEveryoneActed(addLog(guarding, guardsLine(unit, ally)), dice)
}
