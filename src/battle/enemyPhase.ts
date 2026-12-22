/**
 * The enemy turn. Each enemy, one after another, asks the AI module
 * (src/battle/ai) what to do, then does it: walks to the tile the AI picked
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
 *
 * Special enemies use their abilities (see abilities.ts): a bog slime heals
 * at the start of its turn, a wraith drains every hero near it instead of
 * attacking, and a powder keg blows up instead of hitting.
 *
 * An enemy priest heals instead of hitting when an ally is badly hurt, and
 * a hit on an adventurer with a sword and shield pauses the turn for the
 * parry arrow game (see parry.ts).
 */
import { decideTurn, type AiPlan } from './ai/decideTurn'
import type { AiMode } from './ai/brain'
import type { SeededDice } from '../core/random'
import { addLog, findUnit, livingUnits, replaceUnit, strike, type Battle } from './battleState'
import { blast, drainLife, drainTargets, regenerate } from './abilities'
import { rollParryArrows, triggersParry } from './parry'
import { withChangesScene } from './scenes'
import { canCast, castOn, SPELLS } from './spells'
import type { BattleUnit } from './units'

/** The first enemy turn's notes from quest events: walk 1 tile less, and the party takes half damage. */
export interface TurnNotes {
  slow: boolean
  shielded: boolean
}

export function runEnemyPhase(battle: Battle, dice: SeededDice): Battle {
  if (battle.result !== 'fighting') return battle
  const isFirst = battle.enemyPhasesDone === 0
  const done = { ...battle, enemyPhasesDone: battle.enemyPhasesDone + 1 }

  if (isFirst && hasHeadStart(battle)) {
    return addLog(done, 'Head start! The enemies lose their first turn.')
  }

  const notes = { slow: isFirst && battle.start.includes('slow'), shielded: isFirst && battle.start.includes('shield') }
  return enemiesAct(addLog(done, 'Enemy turn.'), enemyTurnOrder(battle), notes, dice)
}

/** The ids of the standing enemies, in the order they act on their turn. The screen shows it too. */
export function enemyTurnOrder(battle: Battle): string[] {
  return livingUnits(battle, 'enemy').map((enemy) => enemy.id)
}

/**
 * The enemies in `queue` act one after another. If one of them attacks
 * someone who can parry, the turn pauses there (battle.parry is set) and the
 * rest wait; answering the arrow game carries on with them (see playerTurn.ts).
 */
export function enemiesAct(battle: Battle, queue: readonly string[], notes: TurnNotes, dice: SeededDice): Battle {
  let current = battle
  for (let index = 0; index < queue.length; index++) {
    if (current.result !== 'fighting') break
    current = enemyAct(current, queue[index], dice, notes, queue.slice(index + 1))
    if (current.parry) break
  }
  return current
}

/** A head start counts unless an ambush cancels it out. */
export function hasHeadStart(battle: Battle): boolean {
  return battle.start.includes('headstart') && !battle.start.includes('ambush')
}

/** One enemy does what its AI decided: walk, remember its mode, then heal, hit, or wait for a parry. */
function enemyAct(battle: Battle, enemyId: string, dice: SeededDice, notes: TurnNotes, enemiesLeft: string[]): Battle {
  if (findUnit(battle, enemyId)!.hp <= 0) return battle
  // A bog slime heals a little before it does anything else.
  const start = withChangesScene(battle, regenerate(battle, enemyId), enemyId, 'regenerates', [], true)
  const enemy = findUnit(start, enemyId)!

  const moveRange = Math.max(1, enemy.moveRange - (notes.slow ? 1 : 0))
  const plan = decideTurn(start, enemyId, moveRange)
  const acted = { ...enemy, tile: plan.moveTo, ai: enemy.ai && { ...enemy.ai, mode: plan.mode } }
  const moved = announceModeChange(replaceUnit(start, acted), enemy, plan.mode)

  if (plan.spell) return enemyCasts(moved, acted, plan, dice)
  // A wraith drains everyone close by instead of attacking one hero.
  if (drainTargets(moved, acted).length > 0) return withChangesScene(moved, drainLife(moved, enemyId), enemyId, 'drains life')
  if (!plan.targetId) return moved
  // A powder keg blows up instead of hitting.
  if (acted.ability?.kind === 'blast') return withChangesScene(moved, blast(moved, enemyId, dice, notes.shielded), enemyId, 'blows up')
  const target = findUnit(moved, plan.targetId)!
  if (triggersParry(acted, target)) return startParry(moved, acted, target, dice, notes, enemiesLeft)
  return strike(moved, enemyId, plan.targetId, dice, notes.shielded)
}

/** An enemy priest casts its spell (Heal) on the ally the AI picked. */
function enemyCasts(battle: Battle, caster: BattleUnit, plan: AiPlan, dice: SeededDice): Battle {
  const target = findUnit(battle, plan.targetId!)!
  if (!canCast(caster, plan.spell!, target, battle.map)) return battle
  const result = castOn(caster, plan.spell!, target, dice)
  const cast = addLog(replaceUnit(replaceUnit(battle, result.caster), result.target), result.line)
  return withChangesScene(battle, cast, caster.id, `casts ${SPELLS[plan.spell!].name}`, [], target.id === caster.id)
}

/** Pauses the enemy turn on the arrow game, before the hit lands. */
function startParry(
  battle: Battle,
  attacker: BattleUnit,
  target: BattleUnit,
  dice: SeededDice,
  notes: TurnNotes,
  enemiesLeft: string[],
): Battle {
  // Copy only the two turn notes: the notes passed in can be a whole earlier PendingParry, whose
  // attacker, arrows and queue must not carry over into this new one.
  const parry = { attackerId: attacker.id, targetId: target.id, arrows: rollParryArrows(dice), enemiesLeft, slow: notes.slow, shielded: notes.shielded }
  return addLog({ ...battle, parry }, `${attacker.name} attacks ${target.name}. Parry!`)
}

/** Adds a log line when an enemy wakes up or starts to run, so players can see the AI change its mind. */
function announceModeChange(battle: Battle, before: BattleUnit, mode: AiMode): Battle {
  const wasMode = before.ai?.mode
  if (wasMode === mode) return battle
  if (wasMode === 'waiting') return addLog(battle, `${before.name} notices you!`)
  if (mode === 'fleeing') return addLog(battle, `${before.name} tries to get away!`)
  return battle
}
