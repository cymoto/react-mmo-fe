/**
 * The walking part of one enemy's turn (see enemyPhase.ts): the enemy steps
 * onto the tile its AI picked, remembers the mode it acted in for next turn,
 * and turns to face where it walked and then whoever it's about to hit. The
 * log notes when the AI changes its mind (a sentry wakes, a coward runs).
 */
import type { AiPlan } from '../ai/decideTurn'
import type { AiMode } from '../ai/brain'
import { addLog, findUnit, replaceUnit, type Battle } from '../battleState'
import type { Tile } from '../grid'
import { withFacingToward } from '../board/facing'
import type { BreathDirection } from '../abilities/flameBreath'
import type { BattleUnit } from '../units'

/**
 * The enemy walks to the tile the AI picked and remembers its new mode (and the log notes a change of heart).
 * It turns the way it walked, then toward whoever (or whichever way) it's about to hit (see board/facing.ts).
 */
export const walkAndRemember = (battle: Battle, enemy: BattleUnit, plan: AiPlan): { battle: Battle; enemy: BattleUnit } => {
  const stepped = { ...withFacingToward(enemy, plan.moveTo), tile: plan.moveTo, ai: enemy.ai && { ...enemy.ai, mode: plan.mode } }
  const aimedAt = aimedTile(battle, stepped, plan)
  const walked = aimedAt ? withFacingToward(stepped, aimedAt) : stepped
  return { battle: announceModeChange(replaceUnit(battle, walked), enemy, plan.mode), enemy: walked }
}

/**
 * The tile the enemy aims at after walking, to turn toward: its target's, or for the dragon's
 * flame breath one step the way it breathes. Null when it aims at nobody.
 */
const aimedTile = (battle: Battle, enemy: BattleUnit, plan: AiPlan): Tile | null => {
  if (plan.breath) return { x: enemy.tile.x + BREATH_SIDEWAYS_STEP[plan.breath], y: enemy.tile.y }
  const target = plan.targetId ? findUnit(battle, plan.targetId) : undefined
  return target ? target.tile : null
}

/** How far left (-1) or right (+1) each way of breathing fire goes. Up and down go neither way, so the dragon keeps its facing. */
const BREATH_SIDEWAYS_STEP: Record<BreathDirection, number> = { up: 0, down: 0, left: -1, right: 1 }

/** Adds a log line when an enemy wakes up or starts to run, so players can see the AI change its mind. */
const announceModeChange = (battle: Battle, before: BattleUnit, mode: AiMode): Battle => {
  const wasMode = before.ai?.mode
  if (wasMode === mode) return battle
  if (wasMode === 'waiting') return addLog(battle, `${before.name} notices you!`)
  if (mode === 'fleeing') return addLog(battle, `${before.name} tries to get away!`)
  return battle
}
