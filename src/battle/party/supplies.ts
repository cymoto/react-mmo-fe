/**
 * Supplies in battle: what the party's attacks and spells use up.
 *
 * The party brings the kingdom's supplies on a quest (see questSupplies.ts),
 * and the battle keeps them in battle.supplies:
 * - a bow uses arrows, a musket or mortar uses gunpowder (the numbers are
 *   the weapon's "ammo" in src/config/weapons.ts),
 * - a spell uses magic crystals equal to its MP cost,
 * - a miracle uses reverence equal to its Divinity cost.
 * Noelani's twin pistols use gunpowder for each shot (see src/uniqueHeroes/combat/twinPistols.ts).
 * Without enough, that attack or spell can't be used. Enemies use no supplies, and neither does
 * the default captain's pistol on a ship's deck (guess, as before it was its own action; see boarding/captainTurn.ts).
 */
import type { SupplyKind } from '../../map/resources'
import type { Battle } from '../battleState'
import { SPELLS, type SpellId } from '../magic/spells'
import type { BattleUnit } from '../units'
import { twinPistolsOf } from '../../uniqueHeroes/combat/uniqueHeroUnit'

/** Something an adventurer can do that may cost supplies: a normal attack, the default captain's (or Noelani's) pistol shot, or casting a spell or miracle. */
export type SupplyMove = 'attack' | 'pistol' | SpellId

/** One move's cost: how much of which supply. */
export interface SupplyCost {
  kind: SupplyKind
  amount: number
}

/** What a normal attack ('attack') or a spell would use up, or null if it uses nothing. */
export const supplyCost = (unit: BattleUnit, move: SupplyMove): SupplyCost | null => {
  // Enemies use no supplies.
  if (unit.side !== 'party') return null
  // Noelani's twin pistols use gunpowder for every shot, Shoot or Attack (see src/uniqueHeroes/combat/twinPistols.ts).
  const pistols = twinPistolsOf(unit)
  if (pistols && (move === 'attack' || move === 'pistol')) return { kind: 'gunpowder', amount: pistols.gunpowderPerShot }
  // A bow, musket or mortar uses its ammo; any other weapon (unit.ammo is null) uses nothing.
  if (move === 'attack') return unit.ammo && { kind: unit.ammo.kind, amount: unit.ammo.perAttack }
  // The default captain's pistol uses nothing.
  if (move === 'pistol') return null
  const info = SPELLS[move]
  return { kind: info.pays === 'mp' ? 'crystals' : 'reverence', amount: info.cost }
}

/** True if the battle's supplies cover the move. */
export const canAfford = (battle: Battle, unit: BattleUnit, move: SupplyMove): boolean => {
  const cost = supplyCost(unit, move)
  return !cost || battle.supplies[cost.kind] >= cost.amount
}

/** The battle with the move's cost taken from its supplies (check canAfford first). */
export const paySupplies = (battle: Battle, unit: BattleUnit, move: SupplyMove): Battle => {
  const cost = supplyCost(unit, move)
  if (!cost) return battle
  return { ...battle, supplies: { ...battle.supplies, [cost.kind]: battle.supplies[cost.kind] - cost.amount } }
}
