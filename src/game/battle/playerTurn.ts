/**
 * Your turn in a battle. For each adventurer you can:
 * - walk to a tile in range (and take it back before acting),
 * - then attack an enemy in reach, cast a spell or miracle, or wait.
 * Acting greys the adventurer out until your next turn. Once everyone has
 * acted, or you press End turn, the enemies take their turn.
 *
 * Every command checks that it's allowed. If it isn't (wrong unit, out of
 * range, battle over...), the same battle comes back unchanged, because an
 * action can come from anywhere (a click, or later another player's browser).
 */
import type { SeededDice } from '../random'
import { addLog, afterHurt, findUnit, livingUnits, moveTargets, replaceUnit, strike, type Battle } from './battleState'
import { distance, tileKey, type Tile } from './grid'
import { runEnemyPhase } from './enemyPhase'
import { canCast, castOn, isSpellId } from './spells'
import type { BattleUnit } from './units'

/** Walk an adventurer to a tile. They can still act afterward. */
export function moveUnit(battle: Battle, unitId: string, to: Tile): Battle {
  const unit = readyAdventurer(battle, unitId)
  if (!unit || unit.moved || !moveTargets(battle, unit).has(tileKey(to))) return battle
  return replaceUnit(battle, { ...unit, tile: { x: to.x, y: to.y }, moved: true, movedFrom: unit.tile })
}

/** Take back a move, as long as the adventurer hasn't acted yet. */
export function cancelMove(battle: Battle, unitId: string): Battle {
  const unit = readyAdventurer(battle, unitId)
  if (!unit || !unit.movedFrom) return battle
  return replaceUnit(battle, { ...unit, tile: unit.movedFrom, moved: false, movedFrom: null })
}

/** A normal attack on an enemy within the adventurer's reach. */
export function attackUnit(battle: Battle, unitId: string, targetId: string, dice: SeededDice): Battle {
  const unit = readyAdventurer(battle, unitId)
  const target = findUnit(battle, targetId)
  if (!unit || !target || target.side !== 'enemy' || target.hp <= 0) return battle
  if (distance(unit.tile, target.tile) > unit.attackRange) return battle

  const struck = strike(replaceUnit(battle, done(unit)), unit.id, target.id, dice)
  return endTurnIfEveryoneActed(struck, dice)
}

/** Cast a spell or miracle the adventurer knows on a target in range. */
export function castSpell(battle: Battle, unitId: string, spell: string, targetId: string, dice: SeededDice): Battle {
  const unit = readyAdventurer(battle, unitId)
  const target = findUnit(battle, targetId)
  if (!unit || !target || !isSpellId(spell) || !canCast(unit, spell, target)) return battle

  const result = castOn(done(unit), spell, target)
  const cast = addLog(replaceUnit(replaceUnit(battle, result.caster), result.target), result.line)
  return endTurnIfEveryoneActed(afterHurt(cast, result.target), dice)
}

/** Do nothing more this turn. */
export function waitUnit(battle: Battle, unitId: string, dice: SeededDice): Battle {
  const unit = readyAdventurer(battle, unitId)
  if (!unit) return battle
  return endTurnIfEveryoneActed(replaceUnit(battle, done(unit)), dice)
}

/** The enemies take their turn, then it's your turn again. */
export function endTurn(battle: Battle, dice: SeededDice): Battle {
  if (battle.result !== 'fighting') return battle
  const afterEnemies = runEnemyPhase(battle, dice)
  return afterEnemies.result === 'fighting' ? startPlayerTurn(afterEnemies) : afterEnemies
}

/** MP comes back each turn: half the adventurer's resistance (Wisdom), rounded down. */
export function mpRegen(unit: BattleUnit): number {
  return Math.floor(unit.resistance / 2)
}

/** A new turn: everyone can move and act again, and gets some MP back. */
function startPlayerTurn(battle: Battle): Battle {
  const turn = battle.turn + 1
  const units = battle.units.map((unit) =>
    unit.side === 'party'
      ? { ...unit, moved: false, acted: false, movedFrom: null, mp: Math.min(unit.maxMp, unit.mp + mpRegen(unit)) }
      : unit,
  )
  return addLog({ ...battle, units, turn }, `Turn ${turn}.`)
}

function endTurnIfEveryoneActed(battle: Battle, dice: SeededDice): Battle {
  const everyoneActed = livingUnits(battle, 'party').every((unit) => unit.acted)
  return everyoneActed ? endTurn(battle, dice) : battle
}

/** The adventurer, if the battle is still on and they're standing and haven't acted this turn. */
function readyAdventurer(battle: Battle, unitId: string): BattleUnit | undefined {
  const unit = findUnit(battle, unitId)
  if (battle.result !== 'fighting' || !unit || unit.side !== 'party' || unit.hp <= 0 || unit.acted) return undefined
  return unit
}

/** The adventurer after acting: greyed out, and the move can't be taken back any more. */
function done(unit: BattleUnit): BattleUnit {
  return { ...unit, moved: true, acted: true, movedFrom: null }
}
