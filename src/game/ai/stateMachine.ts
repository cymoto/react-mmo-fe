/**
 * The enemy AI's state machine.
 *
 * A "state machine" is a simple way to give a character moods. At any moment
 * it is in exactly one state (here called a mode: waiting, attacking,
 * guarding, kiting or fleeing), and a few rules say when it switches to
 * another. Each enemy turn we look at the battle and pick the mode for this
 * turn; the chosen mode then decides how the enemy moves and who it hits
 * (see decideTurn.ts).
 *
 * Picking the mode works in two steps:
 * 1. A waiting sentry keeps waiting until something wakes it up.
 * 2. Otherwise we go through MODE_RULES from the highest priority down and
 *    take the first rule that applies. So a guardian who is also a coward
 *    flees when badly hurt (priority 100) instead of guarding (priority 80).
 * To change how enemies behave, change the priorities or add a rule.
 */
import type { Battle } from '../battle/battleState'
import type { BattleUnit } from '../battle/units'
import { livingAllies, livingPlayers, stepCounter } from './battleView'
import { brainOf, hasTag, type AiMode } from './brain'

/** One way an enemy can behave, and when it applies. */
export interface ModeRule {
  mode: AiMode
  /** Higher numbers win when more than one rule applies. */
  priority: number
  applies: (battle: Battle, unit: BattleUnit) => boolean
}

/** A coward flees once its HP is at or below this share of its max HP. */
export const FLEE_AT_HP_SHARE = 1 / 3

/** A sentry wakes up when an adventurer is this many steps away or closer. */
export const SENTRY_WAKE_STEPS = 3

export const MODE_RULES: ModeRule[] = [
  { mode: 'fleeing', priority: 100, applies: (_battle, unit) => hasTag(unit, 'coward') && isBadlyHurt(unit) },
  { mode: 'guarding', priority: 80, applies: (battle, unit) => hasTag(unit, 'guardian') && vulnerableAllies(battle, unit).length > 0 },
  { mode: 'kiting', priority: 60, applies: (_battle, unit) => hasTag(unit, 'skirmisher') && unit.attackRange >= 2 },
  { mode: 'attacking', priority: 0, applies: () => true },
]

/** The mode this enemy acts in this turn. */
export function nextMode(battle: Battle, unit: BattleUnit): AiMode {
  if (brainOf(unit).mode === 'waiting' && !shouldWakeUp(battle, unit)) return 'waiting'
  const byPriority = [...MODE_RULES].sort((a, b) => b.priority - a.priority)
  return byPriority.find((rule) => rule.applies(battle, unit))!.mode
}

/** The allies tagged "vulnerable" that a guardian should protect (never itself). */
export function vulnerableAllies(battle: Battle, unit: BattleUnit): BattleUnit[] {
  return livingAllies(battle, unit).filter((ally) => hasTag(ally, 'vulnerable'))
}

function isBadlyHurt(unit: BattleUnit): boolean {
  return unit.hp <= unit.maxHp * FLEE_AT_HP_SHARE
}

/** A sentry wakes up when it's been hurt or an adventurer walks close. */
function shouldWakeUp(battle: Battle, unit: BattleUnit): boolean {
  const stepsFromSentry = stepCounter(battle, unit.tile)
  const someoneClose = livingPlayers(battle).some((player) => stepsFromSentry(player.tile) <= SENTRY_WAKE_STEPS)
  return unit.hp < unit.maxHp || someoneClose
}
