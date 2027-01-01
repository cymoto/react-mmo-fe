/**
 * Healing: what an enemy with a healing spell (a priest) does when an ally
 * is badly hurt.
 *
 * It heals the ally with the smallest share of HP left (itself included),
 * as long as someone is below HEAL_BELOW of their max HP, it can pay for
 * the spell, and it can walk to a tile in the spell's range this turn. Of
 * those tiles it picks the one furthest from the adventurers, to stay safe.
 */
// How hurt an ally must be before it's healed lives in the config, so it's easy to change.
import { HEAL_BELOW } from '../../../config/ai'
import type { Battle } from '../../battleState'
import { distance, hasLineOfSight, type Tile } from '../../grid'
import { SPELLS, type SpellId } from '../../magic/spells'
import type { BattleUnit } from '../../units'
import { livingAllies } from '../senses/sides'
import { safestTile, walkableTiles } from '../movement/walkOptions'

/** A heal for this turn: where to walk, who to heal, and with which spell. */
export interface HealPlan {
  moveTo: Tile
  targetId: string
  spell: SpellId
}

/** Where to walk and who to heal, or null if there's nobody to heal (or no way to). */
export const planHeal = (battle: Battle, unit: BattleUnit, moveRange: number): HealPlan | null => {
  const spell = healingSpellOf(unit)
  if (!spell) return null
  const tiles = walkableTiles(battle, unit, moveRange)
  // The worst hurt first; if it can't get in range of that one, try the next.
  for (const patient of badlyHurtFirst(selfAndAllies(battle, unit))) {
    const castFrom = tilesToHealFrom(battle, unit, patient, tiles, SPELLS[spell].range)
    if (castFrom.length > 0) return { moveTo: safestTile(battle, castFrom), targetId: patient.id, spell }
  }
  return null
}

/** The healer itself, then its living allies: everyone it might heal. */
const selfAndAllies = (battle: Battle, healer: BattleUnit): BattleUnit[] => {
  return [healer, ...livingAllies(battle, healer)]
}

/**
 * Of the tiles the healer can walk to, the ones it could heal `patient`
 * from. Healing itself works from anywhere; anyone else has to be within
 * the spell's range of where it stops, with no mountain in between.
 */
const tilesToHealFrom = (battle: Battle, healer: BattleUnit, patient: BattleUnit, tiles: Tile[], range: number): Tile[] => {
  if (patient.id === healer.id) return tiles
  const canReachPatientFrom = (tile: Tile) => distance(tile, patient.tile) <= range && hasLineOfSight(battle.map, tile, patient.tile)
  return tiles.filter(canReachPatientFrom)
}

/** The unit's healing spell, if it knows one and can pay for it now. */
const healingSpellOf = (unit: BattleUnit): SpellId | undefined => {
  return unit.spells.find((spell) => SPELLS[spell].effect === 'heal' && canPayFor(unit, spell))
}

/** True if the unit has enough MP (or divinity, for a miracle) left to cast the spell. */
const canPayFor = (unit: BattleUnit, spell: SpellId): boolean => {
  return unit[SPELLS[spell].pays] >= SPELLS[spell].cost
}

/** The badly hurt units, the one with the smallest share of HP left first. */
const badlyHurtFirst = (units: BattleUnit[]): BattleUnit[] => {
  return units.filter(isBadlyHurt).sort((a, b) => shareOfHpLeft(a) - shareOfHpLeft(b))
}

/** True below HEAL_BELOW of max HP. */
export const isBadlyHurt = (unit: BattleUnit): boolean => {
  return shareOfHpLeft(unit) < HEAL_BELOW
}

/** How much of its HP the unit has left, from 0 (none) to 1 (full). */
const shareOfHpLeft = (unit: BattleUnit): number => {
  return unit.hp / unit.maxHp
}
