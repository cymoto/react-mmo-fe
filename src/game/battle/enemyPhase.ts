/**
 * The enemy turn. Each enemy, one after another:
 * 1. picks the nearest adventurer (fewest steps around walls; on a tie, the one with less HP),
 * 2. walks the fewest steps to a tile from where it can hit them, or, if it
 *    can't get that close this turn, as close to them as it can,
 * 3. hits them if they're in range now, or else hits whoever is in range
 *    (the one with the least HP).
 *
 * The fight's "start" notes from quest events only change the first enemy turn:
 * - headstart: the enemies lose that turn (unless it's also an ambush),
 * - slow: they walk 1 tile less,
 * - shield: the party takes half damage.
 */
import type { SeededDice } from '../random'
import { addLog, findUnit, livingUnits, moveTargets, replaceUnit, strike, type Battle } from './battleState'
import { distance, tileKey, type Tile } from './grid'
import { stepsToEverywhere } from './paths'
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

/** One enemy walks and maybe hits. */
function enemyAct(battle: Battle, enemyId: string, dice: SeededDice, slow: boolean, shielded: boolean): Battle {
  const enemy = findUnit(battle, enemyId)!
  if (enemy.hp <= 0) return battle
  const target = nearestAdventurer(battle, enemy)
  if (!target) return battle

  const moveRange = Math.max(1, enemy.moveRange - (slow ? 1 : 0))
  const walked = { ...enemy, tile: bestTile(battle, enemy, target, moveRange) }
  const moved = replaceUnit(battle, walked)

  const victim = inRange(walked, target) ? target : weakestInRange(moved, walked)
  return victim ? strike(moved, walked.id, victim.id, dice, shielded) : moved
}

/** The adventurer the enemy can walk to in the fewest steps. On a tie, the one with less HP. */
function nearestAdventurer(battle: Battle, enemy: BattleUnit): BattleUnit | undefined {
  const steps = stepsToEverywhere(battle.map, enemy.tile)
  const stepsTo = (unit: BattleUnit) => steps.get(tileKey(unit.tile)) ?? Infinity
  return [...livingUnits(battle, 'party')].sort((a, b) => stepsTo(a) - stepsTo(b) || a.hp - b.hp)[0]
}

/**
 * Where the enemy stops: the closest tile (fewest steps) from where it can hit
 * the target, or, if none is reachable, the reachable tile nearest the target.
 */
function bestTile(battle: Battle, enemy: BattleUnit, target: BattleUnit, moveRange: number): Tile {
  const paths = [...moveTargets(battle, enemy, moveRange).values()]
  const endOf = (path: Tile[]) => path[path.length - 1]

  const hitting = paths.filter((path) => distance(endOf(path), target.tile) <= enemy.attackRange)
  if (hitting.length > 0) return endOf(shortest(hitting))

  const stepsToTarget = stepsToEverywhere(battle.map, target.tile)
  const away = (path: Tile[]) => stepsToTarget.get(tileKey(endOf(path))) ?? Infinity
  const closest = Math.min(...paths.map(away))
  return endOf(shortest(paths.filter((path) => away(path) === closest)))
}

/** The path with the fewest steps. On a tie, the first one found. */
function shortest(paths: Tile[][]): Tile[] {
  return paths.reduce((best, path) => (path.length < best.length ? path : best))
}

function inRange(attacker: BattleUnit, target: BattleUnit): boolean {
  return distance(attacker.tile, target.tile) <= attacker.attackRange
}

/** The adventurer with the least HP that the attacker can hit from where it stands. */
function weakestInRange(battle: Battle, attacker: BattleUnit): BattleUnit | undefined {
  const reachable = livingUnits(battle, 'party').filter((unit) => inRange(attacker, unit))
  return reachable.sort((a, b) => a.hp - b.hp)[0]
}
