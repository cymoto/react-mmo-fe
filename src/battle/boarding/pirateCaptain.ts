/**
 * The Pirate Captain: the pirates' captain in a boarding battle (n: "a new Pirate
 * Captain with a pistol and a sword who can use both each turn").
 *
 * Its 'pistolAndSword' ability (see its line in src/config/enemies.ts) gives it two
 * attacks on its turn, after it has walked where the AI picked (its normal attack is
 * the sword, so the AI walks it up next to someone):
 * 1. The pistol: a shot at the hero the AI picked if they're within PISTOL_RANGE, or else at
 *    the nearest one it can hit. It hits as hard as a musket (PISTOL_ATTACK).
 * 2. The sword: a normal strike at the hero the AI picked if they're still standing right
 *    next to it, or else at anyone next to it.
 * Each attack is its own fight scene. If nobody is in reach of one of them, that one is skipped.
 * (The captain's sword doesn't bring up the parry arrow game: the turn would have to pause
 * between its two attacks.)
 *
 * The player's default captain (a ship with no hero, see deckCrew.ts) has the same ability, on
 * the player's side. The player picks who he attacks, and pistolAndSwordAttack fires the pistol
 * at that enemy if it's within PISTOL_RANGE, then swings the sword at it if it's right next to him.
 *
 * Pure: no React, no timers; every roll uses the seeded dice.
 */
import type { SeededDice } from '../../core/random'
import { findUnit, replaceUnit, type Battle } from '../battleState'
import { livingCartsAndPlayers } from '../ai/senses/sides'
import { canHitFrom } from '../ai/senses/reach'
import { strike, type StrikeOptions } from '../attacks/strike'
import { distance } from '../grid'
import type { BattleUnit } from '../units'

/** True for a unit with the pistol-and-sword ability (the Pirate Captain). */
export const isPistolAndSword = (unit: BattleUnit): boolean => {
  return unit.ability?.kind === 'pistolAndSword'
}

/**
 * The captain's two attacks this turn: the pistol, then the sword (see the top of this file).
 * `plannedTargetId` is the hero the AI picked, or null. Stops once the battle is over.
 */
export const pistolAndSwordTurn = (battle: Battle, unitId: string, plannedTargetId: string | null, dice: SeededDice, halved: boolean): Battle => {
  const shot = firePistol(battle, unitId, plannedTargetId, dice, halved)
  if (shot.result !== 'fighting') return shot
  return swingSword(shot, unitId, plannedTargetId, dice, halved)
}

/**
 * The player's default captain attacks the enemy the player picked: the pistol first, if the enemy
 * is within its reach, then the sword, if the enemy still stands right next to him. `power` is how
 * the strike game went (see strikeAttempt.ts) and only changes the sword. Hands back the same
 * battle when the enemy is out of the pistol's reach too.
 */
export const pistolAndSwordAttack = (battle: Battle, unitId: string, targetId: string, dice: SeededDice, power = 1): Battle => {
  const shot = shootIfInReach(battle, unitId, targetId, dice)
  if (shot.result !== 'fighting') return shot
  return swingIfInReach(shot, unitId, targetId, dice, { power })
}

/** The pistol at this one enemy, if it's in the pistol's reach. */
const shootIfInReach = (battle: Battle, unitId: string, targetId: string, dice: SeededDice): Battle => {
  const target = findUnit(battle, targetId)
  const pistol = withPistolInHand(findUnit(battle, unitId)!)
  return target && canStrike(battle, pistol, target) ? shootPistol(battle, unitId, target.id, dice, {}) : battle
}

/** The sword at this one enemy, if it still stands next to him. */
const swingIfInReach = (battle: Battle, unitId: string, targetId: string, dice: SeededDice, options: StrikeOptions): Battle => {
  const target = findUnit(battle, targetId)
  return target && canStrike(battle, findUnit(battle, unitId)!, target) ? strike(battle, unitId, target.id, dice, options) : battle
}

// ---------------------------------------------------------------------------
// The pistol
// ---------------------------------------------------------------------------

/** The captain as its pistol: its attack and reach swapped for the pistol's. */
const withPistolInHand = (captain: BattleUnit): BattleUnit => {
  if (captain.ability?.kind !== 'pistolAndSword') return captain
  return { ...captain, attack: captain.ability.pistolAttack, attackRange: captain.ability.pistolRange, minAttackRange: 1 }
}

/**
 * Fires the pistol at the planned hero, or the nearest one it can hit. The captain holds
 * the pistol only for the shot: afterwards it's back to its own (sword) numbers.
 */
const firePistol = (battle: Battle, unitId: string, plannedTargetId: string | null, dice: SeededDice, halved: boolean): Battle => {
  const target = pickTarget(battle, withPistolInHand(findUnit(battle, unitId)!), plannedTargetId)
  return target ? shootPistol(battle, unitId, target.id, dice, { halved }) : battle
}

/** One pistol shot at the target: the captain holds the pistol for the shot, then is back to its own (sword) numbers. */
const shootPistol = (battle: Battle, unitId: string, targetId: string, dice: SeededDice, options: StrikeOptions): Battle => {
  const captain = findUnit(battle, unitId)!
  const shot = strike(replaceUnit(battle, withPistolInHand(captain)), unitId, targetId, dice, options)
  const after = findUnit(shot, unitId)!
  return replaceUnit(shot, { ...after, attack: captain.attack, attackRange: captain.attackRange, minAttackRange: captain.minAttackRange })
}

// ---------------------------------------------------------------------------
// The sword
// ---------------------------------------------------------------------------

/** Strikes the planned hero with the sword if they stand next to it, or else anyone next to it. */
const swingSword = (battle: Battle, unitId: string, plannedTargetId: string | null, dice: SeededDice, halved: boolean): Battle => {
  const captain = findUnit(battle, unitId)!
  const target = pickTarget(battle, captain, plannedTargetId)
  return target ? strike(battle, unitId, target.id, dice, { halved }) : battle
}

// ---------------------------------------------------------------------------
// Who to hit
// ---------------------------------------------------------------------------

/** The planned hero if `attacker` can still hit them from where it stands, else the nearest one it can hit, else nobody. */
const pickTarget = (battle: Battle, attacker: BattleUnit, plannedTargetId: string | null): BattleUnit | undefined => {
  const planned = plannedTargetId ? findUnit(battle, plannedTargetId) : undefined
  if (planned && canStrike(battle, attacker, planned)) return planned
  const inReach = livingCartsAndPlayers(battle).filter((unit) => canStrike(battle, attacker, unit))
  // sort keeps units the same distance away in the order they're listed.
  return inReach.sort((a, b) => distance(a.tile, attacker.tile) - distance(b.tile, attacker.tile))[0]
}

/** True if the target still stands and the attacker can hit them from where it is. */
const canStrike = (battle: Battle, attacker: BattleUnit, target: BattleUnit): boolean => {
  return target.hp > 0 && canHitFrom(battle.map, attacker.tile, attacker, target)
}
