/**
 * The walking part of one enemy's turn (see enemyPhase.ts): the enemy steps
 * onto the tile its AI picked, remembers the mode it acted in for next turn,
 * and turns to face where it walked and then whoever it's about to hit. The
 * log notes when the AI changes its mind (a sentry wakes, a coward runs).
 * The tiles it walks through are written down for the screen, which plays the
 * walk tile by tile before the enemy's attack (see scenes/enemyWalks.ts).
 */
import type { AiPlan } from '../ai/decideTurn'
import type { AiMode } from '../ai/brain'
import { addLog, findUnit, moveTargets, replaceUnit, type Battle } from '../battleState'
import { tileKey, type Tile } from '../grid'
import { facingOf, withFacingToward } from '../board/facing'
import { recordWalk } from '../scenes/enemyWalks'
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
  const recorded = recordWalk(battle, enemy.id, walkPath(battle, enemy, plan.moveTo), facingOf(enemy))
  return { battle: announceModeChange(replaceUnit(recorded, walked), enemy, plan.mode), enemy: walked }
}

/**
 * The tiles the enemy walks through to `to`, starting where it stands: the shortest way that
 * the walking rules allow (round walls, lakes and the party, see moveTargets in battleState.ts).
 * The AI already checked the tile is in reach, so the search can go as far as the whole map
 * without changing the answer. If there's no such way after all, it just goes from one tile to the other.
 */
const walkPath = (battle: Battle, enemy: BattleUnit, to: Tile): Tile[] => {
  const wholeMap = battle.map.cols * battle.map.rows
  return moveTargets(battle, enemy, wholeMap).get(tileKey(to)) ?? [enemy.tile, to]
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
