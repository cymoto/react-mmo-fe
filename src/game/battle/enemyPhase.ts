/**
 * The enemy turn. Each enemy, one after another, asks the AI module
 * (src/game/ai) what to do, then does it: walks to the tile the AI picked
 * and hits the adventurer it picked, if any. How each enemy chooses depends
 * on its AI tags: a plain enemy charges the nearest adventurer, a guardian
 * protects vulnerable allies, an assassin hunts the weakest adventurer, and so on.
 *
 * The mode the AI chose (attacking, guarding, fleeing...) is saved on the
 * enemy, so next turn's choice can depend on it.
 *
 * The fight's "start" notes from quest events only change the first enemy turn:
 * - headstart: the enemies lose that turn (unless it's also an ambush),
 * - slow: they walk 1 tile less,
 * - shield: the party takes half damage.
 */
import { decideTurn } from '../ai/decideTurn'
import type { AiMode } from '../ai/brain'
import type { SeededDice } from '../random'
import { addLog, findUnit, livingUnits, replaceUnit, strike, type Battle } from './battleState'
import type { BattleUnit } from './units'

export function runEnemyPhase(battle: Battle, dice: SeededDice): Battle {
  if (battle.result !== 'fighting') return battle
  const isFirst = battle.enemyPhasesDone === 0
  const done = { ...battle, enemyPhasesDone: battle.enemyPhasesDone + 1 }

  if (isFirst && hasHeadStart(battle)) {
    return addLog(done, 'Head start! The enemies lose their first turn.')
  }

  let current = addLog(done, 'Enemy turn.')
  const slow = isFirst && battle.start.includes('slow')
  const shielded = isFirst && battle.start.includes('shield')
  for (const enemy of livingUnits(battle, 'enemy')) {
    if (current.result !== 'fighting') break
    current = enemyAct(current, enemy.id, dice, slow, shielded)
  }
  return current
}

/** A head start counts unless an ambush cancels it out. */
export function hasHeadStart(battle: Battle): boolean {
  return battle.start.includes('headstart') && !battle.start.includes('ambush')
}

/** One enemy does what its AI decided: walk, remember its mode, and maybe hit. */
function enemyAct(battle: Battle, enemyId: string, dice: SeededDice, slow: boolean, shielded: boolean): Battle {
  const enemy = findUnit(battle, enemyId)!
  if (enemy.hp <= 0) return battle

  const moveRange = Math.max(1, enemy.moveRange - (slow ? 1 : 0))
  const plan = decideTurn(battle, enemyId, moveRange)
  const acted = { ...enemy, tile: plan.moveTo, ai: enemy.ai && { ...enemy.ai, mode: plan.mode } }
  const moved = announceModeChange(replaceUnit(battle, acted), enemy, plan.mode)

  return plan.targetId ? strike(moved, enemyId, plan.targetId, dice, shielded) : moved
}

/** Adds a log line when an enemy wakes up or starts to run, so players can see the AI change its mind. */
function announceModeChange(battle: Battle, before: BattleUnit, mode: AiMode): Battle {
  const wasMode = before.ai?.mode
  if (wasMode === mode) return battle
  if (wasMode === 'waiting') return addLog(battle, `${before.name} notices you!`)
  if (mode === 'fleeing') return addLog(battle, `${before.name} tries to get away!`)
  return battle
}
