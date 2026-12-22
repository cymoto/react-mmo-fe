/**
 * Your turn in a battle. For each adventurer you can:
 * - walk to a tile in range (and take it back before acting),
 * - then attack an enemy in reach, cast a spell or miracle (or aim one at a tile), or wait.
 *   Attacks with a bow, musket or mortar, and every spell and miracle, use
 *   up the party's supplies (see supplies.ts); without enough, they can't be used.
 * Acting greys the adventurer out until your next turn. Once everyone has
 * acted, or you press End turn, the enemies take their turn.
 *
 * During the enemy turn, a hit on an adventurer with a sword and shield
 * pauses for the parry arrow game; answerParry carries the turn on.
 *
 * Every command checks that it's allowed. If it isn't (wrong unit, out of
 * range, battle over...), the same battle comes back unchanged, because an
 * action can come from anywhere (a click, or later another player's browser).
 */
import { wearDownBarriers } from './barrier'
import { wearDownHaste } from './haste'
import { meltIce } from './iceWall'
import { withChangesScene } from './scenes'
import type { SeededDice } from '../core/random'
import { addLog, afterHurt, findUnit, livingUnits, moveTargets, replaceUnit, strike, type Battle } from './battleState'
import { distance, hasLineOfSight, sameTile, tileKey, type BattleMap, type Tile } from './grid'
import { enemiesAct, runEnemyPhase } from './enemyPhase'
import { parryMatches, type PendingParry } from './parry'
import { canCastAt, castAt } from './aimedSpells'
import { canRevive } from './revive'
import { canCast, castOn, isSpellId, SPELLS, type SpellId } from './spells'
import { canAfford, paySupplies } from './supplies'
import { currentStance, type BattleUnit } from './units'
import { gearInfo } from '../gear/gear'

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

/**
 * True if the unit can hit the target with a normal attack from where it
 * stands: an enemy still standing, within reach, with no mountain in the way
 * (shots fly over lakes; a mortar's shots arc over mountains too). A musket can't shoot on a turn its holder has
 * walked (taking the walk back lets it shoot again).
 */
export function canAttack(unit: BattleUnit, target: BattleUnit, map: BattleMap): boolean {
  if (target.side === unit.side || target.hp <= 0) return false
  if (unit.cantMoveAndShoot && hasWalked(unit)) return false
  return inReach(unit, unit.tile, target.tile) && (unit.arcs || hasLineOfSight(map, unit.tile, target.tile))
}

/** True if the target's tile is no nearer than the unit's closest reach and no further than its furthest. */
export function inReach(unit: BattleUnit, from: Tile, to: Tile): boolean {
  const steps = distance(from, to)
  return steps >= unit.minAttackRange && steps <= unit.attackRange
}

/** True if the unit has stepped off the tile it started this turn on. */
function hasWalked(unit: BattleUnit): boolean {
  return unit.movedFrom !== null && !sameTile(unit.movedFrom, unit.tile)
}

/** A normal attack on an enemy within the adventurer's reach. */
export function attackUnit(battle: Battle, unitId: string, targetId: string, dice: SeededDice): Battle {
  const unit = readyAdventurer(battle, unitId)
  const target = findUnit(battle, targetId)
  if (!unit || !target || !canAttack(unit, target, battle.map) || !canAfford(battle, unit, 'attack')) return battle

  const paid = paySupplies(battle, unit, 'attack')
  const struck = strike(replaceUnit(paid, done(unit)), unit.id, target.id, dice)
  return endTurnIfEveryoneActed(struck, dice)
}

/** Cast a spell or miracle the adventurer knows on a target in range. */
export function castSpell(battle: Battle, unitId: string, spell: string, targetId: string, dice: SeededDice): Battle {
  const unit = readyAdventurer(battle, unitId)
  const target = findUnit(battle, targetId)
  if (!unit || !target || !isSpellId(spell) || !canCastOnUnit(battle, unit, spell, target) || !canAfford(battle, unit, spell)) return battle

  const result = castOn(done(unit), spell, target, dice)
  const paid = paySupplies(battle, unit, spell)
  const cast = addLog(replaceUnit(replaceUnit(paid, result.caster), result.target), result.line)
  const shown = withChangesScene(battle, cast, unit.id, `casts ${SPELLS[spell].name}`, [], target.id === unit.id)
  return endTurnIfEveryoneActed(afterHurt(shown, result.target), dice)
}

/** True if the spell can go on that unit: Revive on a fallen ally (see revive.ts), anything else on someone standing. */
export function canCastOnUnit(battle: Battle, unit: BattleUnit, spell: SpellId, target: BattleUnit): boolean {
  return SPELLS[spell].targets === 'fallen' ? canRevive(battle, unit, spell, target) : canCast(unit, spell, target, battle.map)
}

/** Cast an aimed spell (Fireball, Lightning Bolt) at a tile. See aimedSpells.ts for what it hits. */
export function castSpellAt(battle: Battle, unitId: string, spell: string, at: Tile, dice: SeededDice): Battle {
  const unit = readyAdventurer(battle, unitId)
  if (!unit || !isSpellId(spell) || !canCastAt(battle, unit, spell, at) || !canAfford(battle, unit, spell)) return battle
  const paid = paySupplies(battle, unit, spell)
  const cast = castAt(replaceUnit(paid, done(unit)), unit.id, spell, { x: at.x, y: at.y }, dice)
  return endTurnIfEveryoneActed(withChangesScene(battle, cast, unit.id, `casts ${SPELLS[spell].name}`), dice)
}

/**
 * Swap to the adventurer's secondary weapon, or back. It takes no action, so
 * they can still attack after, but only before they've acted this turn.
 * (A musket picked up after walking still can't shoot that turn.)
 */
export function switchWeapon(battle: Battle, unitId: string): Battle {
  const unit = readyAdventurer(battle, unitId)
  if (!unit || !unit.spareWeapon) return battle
  const switched = { ...unit, ...unit.spareWeapon, spareWeapon: currentStance(unit) }
  const name = switched.weapon ? gearInfo(switched.weapon).name : 'bare hands'
  return addLog(replaceUnit(battle, switched), `${unit.name} switches to the ${name}.`)
}

/** Do nothing more this turn. */
export function waitUnit(battle: Battle, unitId: string, dice: SeededDice): Battle {
  const unit = readyAdventurer(battle, unitId)
  if (!unit) return battle
  return endTurnIfEveryoneActed(replaceUnit(battle, done(unit)), dice)
}

/** The enemies take their turn, then it's your turn again. */
export function endTurn(battle: Battle, dice: SeededDice): Battle {
  if (battle.result !== 'fighting' || battle.parry) return battle
  return afterEnemyTurn(runEnemyPhase(battle, dice))
}

/**
 * The answer to the parry arrow game: the keys pressed, like ["up", "left"].
 * The right arrows in order block the hit; anything else lets it land. Then
 * the rest of the enemies take their turn (which may pause for another parry).
 */
export function answerParry(battle: Battle, keys: readonly string[], dice: SeededDice): Battle {
  const parry = battle.parry
  if (battle.result !== 'fighting' || !parry) return battle
  const cleared = { ...battle, parry: null }
  const answered = resolveParry(cleared, parry, keys, dice)
  const notes = { slow: parry.slow, shielded: parry.shielded }
  return afterEnemyTurn(enemiesAct(answered, parry.enemiesLeft, notes, dice))
}

/**
 * The parried hit: blocked with the right arrows, landing otherwise. If either side has fallen
 * (or gone) since the arrow game came up, there's no hit left to block, so nothing happens.
 */
function resolveParry(battle: Battle, parry: PendingParry, keys: readonly string[], dice: SeededDice): Battle {
  const attacker = findUnit(battle, parry.attackerId)
  const target = findUnit(battle, parry.targetId)
  if (!attacker || !target || attacker.hp <= 0 || target.hp <= 0) return battle
  if (parryMatches(parry.arrows, keys)) return addLog(battle, `${target.name} parries ${attacker.name}!`)
  // The parry card already showed this attack, so it gets no second fight scene.
  return strike(battle, attacker.id, target.id, dice, parry.shielded, false)
}

/** Once the enemies are done (and not paused on a parry), it's your turn again. */
function afterEnemyTurn(battle: Battle): Battle {
  return battle.result === 'fighting' && !battle.parry ? startPlayerTurn(battle) : battle
}

/** MP comes back each turn: half the adventurer's resistance (Wisdom), rounded down. */
export function mpRegen(unit: BattleUnit): number {
  return Math.floor(unit.resistance / 2)
}

/** A new turn: everyone can move and act again, gets some MP back, Barriers and Haste wear down by a turn, and old ice melts. */
function startPlayerTurn(battle: Battle): Battle {
  const turn = battle.turn + 1
  const units = wearDownHaste(wearDownBarriers(battle.units)).map((unit) =>
    unit.side === 'party'
      ? { ...unit, moved: false, acted: false, movedFrom: null, mp: Math.min(unit.maxMp, unit.mp + mpRegen(unit)) }
      : unit,
  )
  return addLog(meltIce({ ...battle, units, turn }), `Turn ${turn}.`)
}

function endTurnIfEveryoneActed(battle: Battle, dice: SeededDice): Battle {
  const everyoneActed = livingUnits(battle, 'party').every((unit) => unit.acted)
  return everyoneActed ? endTurn(battle, dice) : battle
}

/** The adventurer, if the battle is still on and they're standing and haven't acted this turn. */
function readyAdventurer(battle: Battle, unitId: string): BattleUnit | undefined {
  const unit = findUnit(battle, unitId)
  if (battle.result !== 'fighting' || battle.parry || !unit || unit.side !== 'party' || unit.hp <= 0 || unit.acted) return undefined
  return unit
}

/** The adventurer after acting: greyed out, and the move can't be taken back any more. */
function done(unit: BattleUnit): BattleUnit {
  return { ...unit, moved: true, acted: true, movedFrom: null }
}
