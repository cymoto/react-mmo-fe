/**
 * Your turn in a battle. For each adventurer you can:
 * - walk to a tile in range (and take it back before acting),
 * - then attack an enemy in reach, cast a spell or miracle (or aim one at a tile), or wait.
 *   (The default captain on a ship's deck has two: Attack swings his sword, and Shoot fires his
 *   pistol, each once a turn with a walk between them; see boarding/captainTurn.ts. Noelani shoots her
 *   twin pistols twice and can Dash, with walks between; Vairess lunges and punches once, or uses one
 *   Fae talent, walking before and after; see src/uniqueHeroes/combat/.)
 *   Attacks with a bow, musket or mortar, and every spell and miracle, use
 *   up the party's supplies (see supplies.ts); without enough, they can't be used.
 * Acting greys the adventurer out until your next turn. Once everyone has
 * acted, or you press End turn, the enemies take their turn.
 *
 * A ranged attack comes with how the aiming game went (see aimAttempt.ts):
 * a bullseye hits a little harder, and a miss does no damage but still uses
 * the ammo and the adventurer's turn (the shot was fired).
 * A melee attack comes with how the strike game went (see strikeAttempt.ts):
 * stopped in the green it hits harder, in the yellow a bit softer, in the red
 * only weakly. It always lands (a dodge roll aside).
 *
 * Every command checks that it's allowed. If it isn't (wrong unit, out of
 * range, battle over...), the same battle comes back unchanged, because an
 * action can come from anywhere (a click, or later another player's browser).
 *
 * This file has walking, attacking and waiting. Casting is in playerCasting.ts,
 * ending the turn (and answering the parry game) in endTurn.ts, and who may act
 * in actingUnit.ts. Who can be hit is in reach.ts, the start of your next turn
 * in newTurn.ts.
 */
import type { SeededDice } from '../../core/random'
import { addLog, findUnit, moveTargets, replaceUnit, type Battle } from '../battleState'
import { tileKey, type Tile } from '../grid'
import { canAttack } from '../attacks/reach'
import { judgeAim } from '../minigames/aimAttempt'
import { judgeStrike } from '../minigames/strikeAttempt'
import { strike } from '../attacks/strike'
import { afterUsing } from '../boarding/captainTurn'
import { canAfford, paySupplies } from '../party/supplies'
import type { BattleUnit } from '../units'
import { counterAttack } from '../attacks/counterAttack'
import { done, readyAdventurer } from './actingUnit'
import { endTurnIfEveryoneActed } from './endTurn'
import { facingOf, withFacingToward } from '../board/facing'
import { hasClub, hasFists, hasTwinPistols } from '../../uniqueHeroes/combat/uniqueHeroUnit'
import { markedAttacked } from '../../uniqueHeroes/combat/oneAction'
import { fireTwinPistols } from '../../uniqueHeroes/combat/twinPistols'
import { punchAt } from '../../uniqueHeroes/combat/lunge'

// Other files (the screen, the tests) import these from here, so every command of
// your turn stays available from playerTurn.ts.
export { canAttack, inReach } from '../attacks/reach'
export { mpRegen } from './newTurn'
export { canCastOnUnit, castSpell, castSpellAt } from './playerCasting'
export { answerParry, endTurn } from './endTurn'
export { canShootPistol, shootPistolAt } from '../boarding/captainTurn'
export { dashTo } from '../../uniqueHeroes/combat/dash'

// ---------------------------------------------------------------------------
// Walking
// ---------------------------------------------------------------------------

/**
 * Walk an adventurer to a tile. They can still act afterward. They turn the way they walked
 * (left or right, from where they stood to where they stop; see board/facing.ts), and the
 * facing they had is kept so the walk can be taken back.
 */
export const moveUnit = (battle: Battle, unitId: string, to: Tile): Battle => {
  const unit = readyAdventurer(battle, unitId)
  if (!unit || unit.moved || !moveTargets(battle, unit).has(tileKey(to))) return battle
  const turned = withFacingToward(unit, to)
  return replaceUnit(battle, { ...turned, tile: { x: to.x, y: to.y }, moved: true, movedFrom: unit.tile, facingBeforeMove: facingOf(unit) })
}

/** Take back a move, as long as the adventurer hasn't acted yet. They face the way they did before it. */
export const cancelMove = (battle: Battle, unitId: string): Battle => {
  const unit = readyAdventurer(battle, unitId)
  if (!unit || !unit.movedFrom) return battle
  const facing = unit.facingBeforeMove ?? facingOf(unit)
  return replaceUnit(battle, { ...unit, tile: unit.movedFrom, moved: false, movedFrom: null, facing })
}

// ---------------------------------------------------------------------------
// Acting: attack, cast, wait
// ---------------------------------------------------------------------------

/**
 * A normal attack on an enemy within the adventurer's reach.
 * `aim` is what the screen measured in the aiming game, for a ranged attack (see aimAttempt.ts);
 * `strike` is where the marker stopped in the strike game, for a melee attack (see strikeAttempt.ts).
 * Left out, it's a plain attack. A missed shot does no damage, but the ammo and the turn are used.
 */
export const attackUnit = (battle: Battle, unitId: string, targetId: string, dice: SeededDice, aim?: unknown, strikeGame?: unknown): Battle => {
  const unit = readyAdventurer(battle, unitId)
  // Noelani's normal attack is one of her twin pistols' shots (see src/uniqueHeroes/combat/twinPistols.ts).
  if (unit && hasTwinPistols(unit)) return fireTwinPistols(battle, unitId, targetId, dice, aim)
  // Vairess's normal attack is a lunge and a punch (see src/uniqueHeroes/combat/lunge.ts).
  if (unit && hasFists(unit)) return punchAt(battle, unitId, targetId, dice, strikeGame)
  const target = findUnit(battle, targetId)
  if (!unit || !target || !canAttack(unit, target, battle.map) || !canAfford(battle, unit, 'attack')) return battle

  const shot = judgeAim(unit, aim)
  // Only one of the two games applies to any attack (ranged or melee); the other one's power is 1.
  const power = shot.power * judgeStrike(unit, strikeGame).power
  // The adventurer turns toward the enemy first, so they face it even if the shot misses.
  const turned = withFacingToward(unit, target.tile)
  // Attacking ends the adventurer's go; the default captain's sword leaves him his pistol (see afterUsing).
  const used = afterUsing(battle, turned, 'sword')
  // Penelope's smash also writes down that she attacked, so Bodyguard can't follow it (n: guard or attack).
  const fired = replaceUnit(paySupplies(battle, turned, 'attack'), hasClub(unit) ? markedAttacked(used) : used)
  const after = shot.missed ? missedShot(fired, unit, target, shot.tree === true) : strike(fired, unit.id, target.id, dice, { power })
  // An enemy with a counter attack hits back at a melee hit, if it's still standing (see counterAttack.ts).
  const countered = shot.missed ? after : counterAttack(after, unit.id, target.id, dice)
  return endTurnIfEveryoneActed(countered, dice)
}

/** The shot went wide: nothing happens to the target, it's only logged. (The aiming card already showed the miss, so there's no fight scene.) */
const missedShot = (battle: Battle, unit: BattleUnit, target: BattleUnit, tree: boolean): Battle => {
  if (tree) return addLog(battle, `${unit.name}’s shot hits the tree in front of ${target.name}.`)
  return addLog(battle, `${unit.name}’s shot misses ${target.name}.`)
}

/** Do nothing more this turn. */
export const waitUnit = (battle: Battle, unitId: string, dice: SeededDice): Battle => {
  const unit = readyAdventurer(battle, unitId)
  if (!unit) return battle
  return endTurnIfEveryoneActed(replaceUnit(battle, done(unit)), dice)
}
