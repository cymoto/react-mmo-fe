/**
 * The Pirate Captain: the pirates' captain in a boarding battle (n: "a new Pirate
 * Captain with a pistol and a sword who can use both each turn").
 *
 * Its 'pistolAndSword' ability (see its line in src/config/enemies.ts) gives it two
 * attacks on its turn, after it has walked where the AI picked (its normal attack is
 * the sword, so the AI walks it up next to someone). n: "shoot one target and slash another":
 * 1. The sword's target: the hero the AI picked if they stand right next to it, or else
 *    the nearest one next to it.
 * 2. The pistol: a shot at the weakest hero (least HP) within PISTOL_RANGE other than the
 *    sword's target, or at the sword's target when nobody else is in reach. It hits as hard
 *    as a musket (PISTOL_ATTACK). It fires first, then the sword swings.
 * Each attack is its own fight scene. If nobody is in reach of one of them, that one is skipped.
 * (The captain's sword doesn't bring up the parry arrow game: the turn would have to pause
 * between its two attacks.)
 *
 * The player's default captain (a ship with no hero, see deckCrew.ts) has the same ability, on
 * the player's side, but there the pistol and the sword are two separate actions, Shoot and
 * Attack (see captainTurn.ts). This file lends it the pistol shot (shootPistol).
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
  const captain = findUnit(battle, unitId)!
  const swordTarget = pickTarget(battle, captain, plannedTargetId)
  const shot = firePistol(battle, unitId, swordTarget, dice, halved)
  if (shot.result !== 'fighting') return shot
  return swingSword(shot, unitId, swordTarget?.id ?? plannedTargetId, dice, halved)
}

// ---------------------------------------------------------------------------
// The pistol
// ---------------------------------------------------------------------------

/** The captain as its pistol: its attack and reach swapped for the pistol's (a unit with no pistol comes back as it is). */
export const withPistolInHand = (captain: BattleUnit): BattleUnit => {
  if (captain.ability?.kind !== 'pistolAndSword') return captain
  return { ...captain, attack: captain.ability.pistolAttack, attackRange: captain.ability.pistolRange, minAttackRange: 1 }
}

/**
 * Fires the pistol at the weakest hero in its reach other than the sword's target, or at the
 * sword's target when nobody else is in reach (see the top of this file).
 */
const firePistol = (battle: Battle, unitId: string, swordTarget: BattleUnit | undefined, dice: SeededDice, halved: boolean): Battle => {
  const target = pistolTarget(battle, withPistolInHand(findUnit(battle, unitId)!), swordTarget)
  return target ? shootPistol(battle, unitId, target.id, dice, { halved }) : battle
}

/** Who the pistol shoots: the weakest hero it can hit who isn't the sword's target, or else the sword's target if it can hit them. */
const pistolTarget = (battle: Battle, pistol: BattleUnit, swordTarget: BattleUnit | undefined): BattleUnit | undefined => {
  const inReach = livingCartsAndPlayers(battle).filter((unit) => canStrike(battle, pistol, unit))
  const others = inReach.filter((unit) => unit.id !== swordTarget?.id)
  // sort keeps units with the same HP in the order they're listed.
  return others.sort((a, b) => a.hp - b.hp)[0] ?? inReach.find((unit) => unit.id === swordTarget?.id)
}

/**
 * One pistol shot at the target: the captain holds the pistol for the shot, then is back to its own (sword) numbers.
 * Also the player's default captain's Shoot (see captainTurn.ts).
 */
export const shootPistol = (battle: Battle, unitId: string, targetId: string, dice: SeededDice, options: StrikeOptions): Battle => {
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
