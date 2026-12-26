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
 * Pure: no React, no timers; every roll uses the seeded dice.
 */
import type { SeededDice } from '../../core/random'
import { findUnit, replaceUnit, type Battle } from '../battleState'
import { livingCartsAndPlayers } from '../ai/senses/battleView'
import { canHitFrom } from '../ai/senses/reach'
import { strike } from '../attacks/strike'
import { distance } from '../grid'
import type { BattleUnit } from '../units'

/** True for a unit with the pistol-and-sword ability (the Pirate Captain). */
export function isPistolAndSword(unit: BattleUnit): boolean {
  return unit.ability?.kind === 'pistolAndSword'
}

/**
 * The captain's two attacks this turn: the pistol, then the sword (see the top of this file).
 * `plannedTargetId` is the hero the AI picked, or null. Stops once the battle is over.
 */
export function pistolAndSwordTurn(battle: Battle, unitId: string, plannedTargetId: string | null, dice: SeededDice, halved: boolean): Battle {
  const shot = firePistol(battle, unitId, plannedTargetId, dice, halved)
  if (shot.result !== 'fighting') return shot
  return swingSword(shot, unitId, plannedTargetId, dice, halved)
}

// ---------------------------------------------------------------------------
// The pistol
// ---------------------------------------------------------------------------

/** The captain as its pistol: its attack and reach swapped for the pistol's. */
function withPistolInHand(captain: BattleUnit): BattleUnit {
  if (captain.ability?.kind !== 'pistolAndSword') return captain
  return { ...captain, attack: captain.ability.pistolAttack, attackRange: captain.ability.pistolRange, minAttackRange: 1 }
}

/**
 * Fires the pistol at the planned hero, or the nearest one it can hit. The captain holds
 * the pistol only for the shot: afterwards it's back to its own (sword) numbers.
 */
function firePistol(battle: Battle, unitId: string, plannedTargetId: string | null, dice: SeededDice, halved: boolean): Battle {
  const captain = findUnit(battle, unitId)!
  const pistol = withPistolInHand(captain)
  const target = pickTarget(battle, pistol, plannedTargetId)
  if (!target) return battle
  const shot = strike(replaceUnit(battle, pistol), unitId, target.id, dice, { halved })
  const after = findUnit(shot, unitId)!
  return replaceUnit(shot, { ...after, attack: captain.attack, attackRange: captain.attackRange, minAttackRange: captain.minAttackRange })
}

// ---------------------------------------------------------------------------
// The sword
// ---------------------------------------------------------------------------

/** Strikes the planned hero with the sword if they stand next to it, or else anyone next to it. */
function swingSword(battle: Battle, unitId: string, plannedTargetId: string | null, dice: SeededDice, halved: boolean): Battle {
  const captain = findUnit(battle, unitId)!
  const target = pickTarget(battle, captain, plannedTargetId)
  return target ? strike(battle, unitId, target.id, dice, { halved }) : battle
}

// ---------------------------------------------------------------------------
// Who to hit
// ---------------------------------------------------------------------------

/** The planned hero if `attacker` can still hit them from where it stands, else the nearest one it can hit, else nobody. */
function pickTarget(battle: Battle, attacker: BattleUnit, plannedTargetId: string | null): BattleUnit | undefined {
  const planned = plannedTargetId ? findUnit(battle, plannedTargetId) : undefined
  if (planned && canStrike(battle, attacker, planned)) return planned
  const inReach = livingCartsAndPlayers(battle).filter((unit) => canStrike(battle, attacker, unit))
  // sort keeps units the same distance away in the order they're listed.
  return inReach.sort((a, b) => distance(a.tile, attacker.tile) - distance(b.tile, attacker.tile))[0]
}

/** True if the target still stands and the attacker can hit them from where it is. */
function canStrike(battle: Battle, attacker: BattleUnit, target: BattleUnit): boolean {
  return target.hp > 0 && canHitFrom(battle.map, attacker.tile, attacker, target)
}
