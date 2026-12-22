/**
 * Supplies in battle: what the party's attacks and spells use up.
 *
 * The party brings the kingdom's supplies on a quest (see questSupplies.ts),
 * and the battle keeps them in battle.supplies:
 * - a bow uses arrows, a musket or mortar uses gunpowder (the numbers are
 *   the weapon's "ammo" in src/config/weapons.ts),
 * - a spell uses magic crystals equal to its MP cost,
 * - a miracle uses reverence equal to its Divinity cost.
 * Without enough, that attack or spell can't be used. Enemies use no supplies.
 */
import type { SupplyKind } from '../map/resources'
import type { Battle } from './battleState'
import { SPELLS, type SpellId } from './spells'
import type { BattleUnit } from './units'

/** One move's cost: how much of which supply. */
export interface SupplyCost {
  kind: SupplyKind
  amount: number
}

/** What a normal attack ('attack') or a spell would use up, or null if it uses nothing. */
export function supplyCost(unit: BattleUnit, move: 'attack' | SpellId): SupplyCost | null {
  if (unit.side !== 'party') return null
  if (move === 'attack') return unit.ammo && { kind: unit.ammo.kind, amount: unit.ammo.perAttack }
  const info = SPELLS[move]
  return { kind: info.pays === 'mp' ? 'crystals' : 'reverence', amount: info.cost }
}

/** True if the battle's supplies cover the move. */
export function canAfford(battle: Battle, unit: BattleUnit, move: 'attack' | SpellId): boolean {
  const cost = supplyCost(unit, move)
  return !cost || battle.supplies[cost.kind] >= cost.amount
}

/** The battle with the move's cost taken from its supplies (check canAfford first). */
export function paySupplies(battle: Battle, unit: BattleUnit, move: 'attack' | SpellId): Battle {
  const cost = supplyCost(unit, move)
  if (!cost) return battle
  return { ...battle, supplies: { ...battle.supplies, [cost.kind]: battle.supplies[cost.kind] - cost.amount } }
}
