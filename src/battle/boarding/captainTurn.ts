/**
 * The default captain's turn on a ship's deck (n: "captains should be able to shoot with pistol
 * for range attack AND attack with sword same turn").
 *
 * The default captain (a ship with no hero assigned, see deckCrew.ts) carries a pistol and a
 * sword. On your turn they're two separate actions:
 * - Shoot: the pistol, at an enemy up to PISTOL_RANGE away (through the aiming game, like a musket),
 * - Attack: the sword, at an enemy right next to him (through the strike game).
 * Each can be used once a turn, at any enemy, in either order. He can walk part of his move,
 * use one, walk the rest of his move, then use the other. His go ends once he has used both,
 * or when he waits. (Only the default captain has the pistol: a hero made captain fights with
 * their own gear, like on land.)
 *
 * What he has used so far is kept on him (`splitTurn`, see units.ts) and cleared at the start of
 * your next turn (newTurn.ts). The Pirate Captain uses the same pistol (shootPistol in pirateCaptain.ts).
 *
 * Pure: no React, no timers; every roll uses the seeded dice.
 */
import type { SeededDice } from '../../core/random'
import { addLog, findUnit, moveTargets, replaceUnit, type Battle } from '../battleState'
import { distance, tileKey } from '../grid'
import { canAttack } from '../attacks/reach'
import { judgeAim } from '../minigames/aimAttempt'
import { withFacingToward } from '../board/facing'
import { walkRangeLeft } from '../board/walkRange'
import { done, readyAdventurer } from '../turns/actingUnit'
import { endTurnIfEveryoneActed } from '../turns/endTurn'
import type { BattleUnit, SplitTurn } from '../units'
import { isPistolAndSword, shootPistol, withPistolInHand } from './pirateCaptain'

/** The default captain's two weapons, each its own action once a turn. */
export type CaptainWeapon = 'pistol' | 'sword'

// ---------------------------------------------------------------------------
// Shoot (the pistol)
// ---------------------------------------------------------------------------

/** True if the unit can fire its pistol at the target now: it has one, hasn't fired it this turn, and the target is in its reach. */
export const canShootPistol = (battle: Battle, unit: BattleUnit, target: BattleUnit): boolean => {
  if (!isPistolAndSword(unit) || hasUsed(unit, 'pistol')) return false
  // canAttack says no to anyone who has swung his sword this turn, so the pistol is asked about without that record.
  const pistol: BattleUnit = { ...withPistolInHand(unit), splitTurn: undefined }
  return canAttack(pistol, target, battle.map)
}

/**
 * The default captain fires his pistol at an enemy (the Shoot action). `aim` is how the aiming game
 * went (see aimAttempt.ts): a miss does no damage but still uses the pistol. Afterwards he can still
 * walk the rest of his move and swing his sword, unless he already has. Hands back the same battle
 * when the shot isn't allowed.
 */
export const shootPistolAt = (battle: Battle, unitId: string, targetId: string, dice: SeededDice, aim?: unknown): Battle => {
  const unit = readyAdventurer(battle, unitId)
  const target = findUnit(battle, targetId)
  if (!unit || !target || !canShootPistol(battle, unit, target)) return battle

  const shot = judgeAim(withPistolInHand(unit), aim)
  // He turns toward the enemy first, so he faces it even if the shot misses.
  const turned = withFacingToward(unit, target.tile)
  const fired = replaceUnit(battle, afterUsing(battle, turned, 'pistol'))
  const after = shot.missed ? addLog(fired, `${unit.name}’s pistol shot misses ${target.name}.`) : shootPistol(fired, unit.id, target.id, dice, { power: shot.power })
  return endTurnIfEveryoneActed(after, dice)
}

// ---------------------------------------------------------------------------
// After either weapon
// ---------------------------------------------------------------------------

/** True if the unit has already used this weapon this turn. */
export const hasUsed = (unit: BattleUnit, weapon: CaptainWeapon): boolean => {
  return weapon === 'pistol' ? unit.splitTurn?.shot === true : unit.splitTurn?.slashed === true
}

/**
 * The unit once it has used one of its weapons. With both used, its go is over (greyed out). Otherwise
 * it stays ready: the walk so far can't be taken back any more, and it may walk whatever is left of
 * its move (nothing left: it stays where it is, with its menu up for the other weapon).
 * A unit with no pistol just ends its go, as after any attack.
 */
export const afterUsing = (battle: Battle, unit: BattleUnit, weapon: CaptainWeapon): BattleUnit => {
  if (!isPistolAndSword(unit)) return done(unit)
  const used = usedNow(battle, unit, weapon)
  const marked = { ...unit, splitTurn: used }
  if (used.shot && used.slashed) return done(marked)
  return { ...marked, movedFrom: null, moved: walkRangeLeft(marked) === 0 }
}

/** What the unit has used once this weapon is added, with the walk it just made counted against its move. */
const usedNow = (battle: Battle, unit: BattleUnit, weapon: CaptainWeapon): SplitTurn => {
  return {
    shot: hasUsed(unit, 'pistol') || weapon === 'pistol',
    slashed: hasUsed(unit, 'sword') || weapon === 'sword',
    stepsUsed: (unit.splitTurn?.stepsUsed ?? 0) + stepsOfThisWalk(battle, unit),
  }
}

/**
 * How many steps the walk the unit just made took (0 if it didn't walk): the length of the walking
 * path from where it started to where it stands, by the same walking rules (round walls and enemies).
 */
const stepsOfThisWalk = (battle: Battle, unit: BattleUnit): number => {
  if (!unit.movedFrom) return 0
  const path = moveTargets(battle, { ...unit, tile: unit.movedFrom }).get(tileKey(unit.tile))
  // No path back (it shouldn't happen): count the straight steps between the two tiles.
  return path ? path.length - 1 : distance(unit.movedFrom, unit.tile)
}
