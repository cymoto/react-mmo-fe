/**
 * Twin pistols (Noelani's, n): two shots a turn, at the same enemy or two different ones.
 * - Each shot goes through the aiming game, like a musket (see src/battle/minigames/aimAttempt.ts).
 * - Each reaches the pistols' range (5 tiles) and uses gunpowder (both in src/config/uniqueHeroes.ts).
 * - Each hits 1.5 times as hard as a musket: her unit's attack is built with twinPistolsAttackBonus
 *   (the musket's attack bonus times 1.5) in place of a weapon's bonus.
 * - She can walk between and after them (see heroTurn.ts).
 *
 * In the battle her shots are the Shoot command (the 'shootPistol' action, the same one the default
 * captain on a ship's deck uses; see src/battle/boarding/captainTurn.ts, which hands her shots to
 * fireTwinPistols), and a normal attack by her is a shot too (see attackUnit in playerTurn.ts).
 *
 * Pure: no React, no timers; every roll uses the seeded dice.
 */
import type { SeededDice } from '../../core/random'
import { UNIQUE_HEROES, type UniqueHeroId } from '../../config/uniqueHeroes'
import { WEAPONS } from '../../config/weapons'
import { addLog, findUnit, replaceUnit, type Battle } from '../../battle/battleState'
import { strike } from '../../battle/attacks/strike'
import { judgeAim } from '../../battle/minigames/aimAttempt'
import { withFacingToward } from '../../battle/board/facing'
import { canAfford, paySupplies } from '../../battle/party/supplies'
import { readyAdventurer } from '../../battle/turns/actingUnit'
import { endTurnIfEveryoneActed } from '../../battle/turns/endTurn'
import type { BattleUnit } from '../../battle/units'
import { afterHeroAction } from './heroTurn'
import { twinPistolsCanHit } from './twinPistolsReach'
import { twinPistolsOf } from './uniqueHeroUnit'

export { shotsLeft, twinPistolsCanHit } from './twinPistolsReach'

/**
 * The attack bonus a unique hero's twin pistols give (instead of a weapon's): the musket's bonus
 * times musketDamageTimes, rounded (n: 1.5x a musket); 0 for a hero without them. Whoever builds her battle unit adds it to her attack.
 */
export const twinPistolsAttackBonus = (heroId: UniqueHeroId): number => {
  const { pistols } = UNIQUE_HEROES[heroId]
  // A hero without twin pistols (Vairess fights with her fists) gets no pistol bonus.
  return pistols ? Math.round(WEAPONS.musket.bonus.attack * pistols.musketDamageTimes) : 0
}

/**
 * The unit holding its twin pistols: their reach, gunpowder and a physical hit, whatever its unit was
 * built with (its attack stays its own). A unit without twin pistols comes back as it is.
 */
export const withTwinPistolsInHand = (unit: BattleUnit): BattleUnit => {
  const pistols = twinPistolsOf(unit)
  if (!pistols) return unit
  return {
    ...unit,
    attackKind: 'physical',
    attackRange: pistols.range,
    minAttackRange: 1,
    arcs: false,
    cantMoveAndShoot: false,
    ammo: { kind: 'gunpowder', perAttack: pistols.gunpowderPerShot },
  }
}

/**
 * One shot of the twin pistols at an enemy. `aim` is how the aiming game went (see aimAttempt.ts):
 * a miss does no damage but still uses the shot and its gunpowder. Afterwards she stays ready to walk
 * the rest of her move, Dash, or fire her other shot (see heroTurn.ts). Hands back the same battle
 * when the shot isn't allowed (no shots left, out of reach, no gunpowder...).
 */
export const fireTwinPistols = (battle: Battle, unitId: string, targetId: string, dice: SeededDice, aim?: unknown): Battle => {
  const unit = readyAdventurer(battle, unitId)
  const target = findUnit(battle, targetId)
  if (!unit || !target || !twinPistolsCanHit(unit, target, battle.map) || !canAfford(battle, unit, 'pistol')) return battle

  const shot = judgeAim(withTwinPistolsInHand(unit), aim)
  // She turns toward the enemy first, so she faces it even if the shot misses.
  const turned = withFacingToward(unit, target.tile)
  const fired = replaceUnit(paySupplies(battle, turned, 'pistol'), afterHeroAction(battle, turned, 'shot'))
  const after = shot.missed ? missedLine(fired, unit, target, shot.tree === true) : hitWithPistols(fired, unit.id, target.id, dice, shot.power)
  return endTurnIfEveryoneActed(after, dice)
}

/** The shot lands (or is dodged): she holds the pistols for the strike, then has her own numbers back. */
const hitWithPistols = (battle: Battle, unitId: string, targetId: string, dice: SeededDice, power: number): Battle => {
  const own = findUnit(battle, unitId)!
  const struck = strike(replaceUnit(battle, withTwinPistolsInHand(own)), unitId, targetId, dice, { power })
  const after = findUnit(struck, unitId)!
  const { attackKind, attackRange, minAttackRange, arcs, cantMoveAndShoot, ammo } = own
  return replaceUnit(struck, { ...after, attackKind, attackRange, minAttackRange, arcs, cantMoveAndShoot, ammo })
}

/** The shot went wide (or into a tree): nothing happens to the target, it's only logged. */
const missedLine = (battle: Battle, unit: BattleUnit, target: BattleUnit, tree: boolean): Battle => {
  if (tree) return addLog(battle, `${unit.name}’s shot hits the tree in front of ${target.name}.`)
  return addLog(battle, `${unit.name}’s shot misses ${target.name}.`)
}
