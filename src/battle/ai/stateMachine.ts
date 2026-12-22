/**
 * The enemy AI's state machine.
 *
 * A "state machine" is a simple way to give a character moods. At any moment
 * it is in exactly one state (here called a mode: waiting, attacking,
 * guarding, holding, shooting, kiting or fleeing), and a few rules say when
 * it switches to another. Each enemy turn we look at the battle and pick
 * the mode for this turn; the chosen mode then decides how the enemy moves
 * and who it hits (see decideTurn.ts).
 *
 * Picking the mode works in two steps:
 * 1. A waiting sentry keeps waiting until something wakes it up.
 * 2. Otherwise we go through MODE_RULES from the highest priority down and
 *    take the first rule that applies. So a guardian who is also a coward
 *    flees when badly hurt (priority 100) instead of guarding (priority 80),
 *    and a guardian holds a narrow gap (90) rather than guarding in the open
 *    (80) whenever there's a gap worth holding.
 * To change how enemies behave, change the priorities or add a rule.
 */
import { FLEE_AT_HP_SHARE, KITE_WHEN_HERO_WITHIN, SENTRY_WAKE_STEPS } from '../../config/ai'
import type { Battle } from '../battleState'
import { distance } from '../grid'
import type { BattleUnit } from '../units'
import { livingPlayers, protectedAllies, stepCounter } from './battleView'
import { brainOf, hasTag, type AiMode } from './brain'
import { chokepointToHold } from './chokepoints'

/** One way an enemy can behave, and when it applies. */
export interface ModeRule {
  mode: AiMode
  /** Higher numbers win when more than one rule applies. */
  priority: number
  applies: (battle: Battle, unit: BattleUnit) => boolean
}

// The numbers live in src/config/ai.ts; they're passed on here for anyone who reads them from this file.
export { FLEE_AT_HP_SHARE, SENTRY_WAKE_STEPS }

export const MODE_RULES: ModeRule[] = [
  { mode: 'fleeing', priority: 100, applies: (_battle, unit) => hasTag(unit, 'coward') && isBadlyHurt(unit) },
  { mode: 'holding', priority: 90, applies: (battle, unit) => hasTag(unit, 'guardian') && chokepointToHold(battle, unit) !== null },
  { mode: 'guarding', priority: 80, applies: (battle, unit) => hasTag(unit, 'guardian') && protectedAllies(battle, unit).length > 0 },
  { mode: 'kiting', priority: 65, applies: (battle, unit) => hasTag(unit, 'skirmisher') && isRanged(unit) && isCrowded(battle, unit) },
  { mode: 'shooting', priority: 60, applies: (_battle, unit) => isRanged(unit) },
  { mode: 'attacking', priority: 0, applies: () => true },
]

/** The mode this enemy acts in this turn. */
export function nextMode(battle: Battle, unit: BattleUnit): AiMode {
  if (brainOf(unit).mode === 'waiting' && !shouldWakeUp(battle, unit)) return 'waiting'
  const byPriority = [...MODE_RULES].sort((a, b) => b.priority - a.priority)
  return byPriority.find((rule) => rule.applies(battle, unit))!.mode
}

/** True for an enemy that hits from further than the tile next to it: archers, riflemen, mages. */
function isRanged(unit: BattleUnit): boolean {
  return unit.attackRange >= 2
}

/** True when an adventurer is within KITE_WHEN_HERO_WITHIN tiles (right next to it, by default). */
function isCrowded(battle: Battle, unit: BattleUnit): boolean {
  return livingPlayers(battle).some((player) => distance(player.tile, unit.tile) <= KITE_WHEN_HERO_WITHIN)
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
