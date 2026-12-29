/**
 * The enemy AI's state machine.
 *
 * A "state machine" is a simple way to give a character moods. At any moment
 * it is in exactly one state (here called a mode: waiting, attacking,
 * guarding, holding, shooting, kiting, fleeing, resting or charging), and a few rules say when
 * it switches to another. Each enemy turn we look at the battle and pick
 * the mode for this turn; the chosen mode then decides how the enemy moves
 * and who it hits (see modePlanners.ts).
 *
 * Picking the mode is one step: we go through MODE_RULES from the highest
 * priority down and take the first rule that applies. So a sentry still
 * asleep keeps waiting (priority 120) whatever else is going on, a chaos
 * siren that has run far enough rests (110) instead of running on (100),
 * a guardian who is also a coward flees when badly hurt (100) instead of
 * guarding (80), and a guardian holds a narrow gap (90) rather than guarding
 * in the open (80) whenever there's a gap worth holding.
 * To change how enemies behave, change the priorities or add a rule.
 * The numbers the rules use (how hurt, how close) live in src/config/ai.ts.
 */
import { FLEE_AT_HP_SHARE, KITE_WHEN_HERO_WITHIN, SENTRY_WAKE_STEPS } from '../../../config/ai'
import { REST_SAFE_STEPS } from '../../../config/restHeal'
import type { Battle } from '../../battleState'
import { distance } from '../../grid'
import type { BattleUnit } from '../../units'
import { brainOf, hasTag, type AiMode } from '../brain'
import { isRanged, livingPlayers, protectedAllies } from '../senses/sides'
import { stepCounter, stepsToNearestPlayer } from '../senses/steps'
import { chokepointToHold } from '../senses/chokepoints'

/** One way an enemy can behave, and when it applies. */
export interface ModeRule {
  mode: AiMode
  /** Higher numbers win when more than one rule applies. */
  priority: number
  applies: (battle: Battle, unit: BattleUnit) => boolean
}

// ---------------------------------------------------------------------------
// When each rule applies
// ---------------------------------------------------------------------------

/** A coward runs once it's badly hurt. */
const wantsToFlee = (unit: BattleUnit): boolean => {
  return hasTag(unit, 'coward') && isHurtEnoughToFlee(unit)
}

/**
 * A coward that heals by resting (the chaos siren) stops running once it's far enough away:
 * badly hurt, but no adventurer within REST_SAFE_STEPS steps. It then stands still to heal.
 */
const wantsToRest = (battle: Battle, unit: BattleUnit): boolean => {
  return unit.restHeals === true && wantsToFlee(unit) && stepsToNearestPlayer(battle, unit.tile) > REST_SAFE_STEPS
}

/** A guardian holds a narrow gap when there's one worth holding (see chokepoints.ts). */
const hasGapToHold = (battle: Battle, unit: BattleUnit): boolean => {
  return hasTag(unit, 'guardian') && chokepointToHold(battle, unit) !== null
}

/** A guardian guards in the open when it has frail or ranged allies to look after. */
const hasAlliesToGuard = (battle: Battle, unit: BattleUnit): boolean => {
  return hasTag(unit, 'guardian') && protectedAllies(battle, unit).length > 0
}

/** A ranged skirmisher backs off when an adventurer gets too close. */
const wantsToBackOff = (battle: Battle, unit: BattleUnit): boolean => {
  return hasTag(unit, 'skirmisher') && isRanged(unit) && isCrowded(battle, unit)
}

/** True when an adventurer is within KITE_WHEN_HERO_WITHIN tiles (right next to it, by default). */
const isCrowded = (battle: Battle, unit: BattleUnit): boolean => {
  return livingPlayers(battle).some((player) => distance(player.tile, unit.tile) <= KITE_WHEN_HERO_WITHIN)
}

/** True once the unit is down to FLEE_AT_HP_SHARE of its max HP (a third, by default) or less. */
const isHurtEnoughToFlee = (unit: BattleUnit): boolean => {
  return unit.hp <= unit.maxHp * FLEE_AT_HP_SHARE
}

// ---------------------------------------------------------------------------
// Sentries
// ---------------------------------------------------------------------------

/** True for a sentry that was waiting last turn and has nothing to wake it up yet. */
const isStillAsleep = (battle: Battle, unit: BattleUnit): boolean => {
  return brainOf(unit).mode === 'waiting' && !shouldWakeUp(battle, unit)
}

/** A sentry wakes up when it's been hurt or an adventurer walks within SENTRY_WAKE_STEPS steps. */
const shouldWakeUp = (battle: Battle, unit: BattleUnit): boolean => {
  return isHurt(unit) || isPlayerWithinWakeSteps(battle, unit)
}

/** True if the unit has lost any HP. */
const isHurt = (unit: BattleUnit): boolean => {
  return unit.hp < unit.maxHp
}

/** True if some adventurer is within SENTRY_WAKE_STEPS steps of the unit, walking around walls. */
const isPlayerWithinWakeSteps = (battle: Battle, unit: BattleUnit): boolean => {
  const stepsFromSentry = stepCounter(battle, unit.tile)
  return livingPlayers(battle).some((player) => stepsFromSentry(player.tile) <= SENTRY_WAKE_STEPS)
}

export const MODE_RULES: ModeRule[] = [
  // A sentry that was waiting last turn keeps waiting until someone comes near or it gets hurt.
  { mode: 'waiting', priority: 120, applies: (battle, unit) => isStillAsleep(battle, unit) },
  { mode: 'resting', priority: 110, applies: (battle, unit) => wantsToRest(battle, unit) },
  { mode: 'fleeing', priority: 100, applies: (_battle, unit) => wantsToFlee(unit) },
  { mode: 'holding', priority: 90, applies: (battle, unit) => hasGapToHold(battle, unit) },
  { mode: 'guarding', priority: 80, applies: (battle, unit) => hasAlliesToGuard(battle, unit) },
  // A charger rolls in close even with a long gun, so this beats shooting and kiting.
  { mode: 'charging', priority: 70, applies: (_battle, unit) => hasTag(unit, 'charger') },
  { mode: 'kiting', priority: 65, applies: (battle, unit) => wantsToBackOff(battle, unit) },
  { mode: 'shooting', priority: 60, applies: (_battle, unit) => isRanged(unit) },
  // The fallback: always applies, so every enemy gets some mode.
  { mode: 'attacking', priority: 0, applies: () => true },
]

/** The mode this enemy acts in this turn. */
export const nextMode = (battle: Battle, unit: BattleUnit): AiMode => {
  return rulesHighestPriorityFirst().find((rule) => rule.applies(battle, unit))!.mode
}

/** A copy of MODE_RULES sorted from the highest priority down. (Sorting is stable, so equal priorities keep their list order.) */
const rulesHighestPriorityFirst = (): ModeRule[] => {
  return [...MODE_RULES].sort((a, b) => b.priority - a.priority)
}
