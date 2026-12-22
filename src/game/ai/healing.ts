/**
 * Healing: what an enemy with a healing spell (a priest) does when an ally
 * is badly hurt.
 *
 * It heals the ally with the smallest share of HP left (itself included),
 * as long as someone is below HEAL_BELOW of their max HP, it can pay for
 * the spell, and it can walk to a tile in the spell's range this turn. Of
 * those tiles it picks the one furthest from the adventurers, to stay safe.
 */
import type { Battle } from '../battle/battleState'
import { distance, hasLineOfSight, type Tile } from '../battle/grid'
import { SPELLS, type SpellId } from '../battle/spells'
import type { BattleUnit } from '../battle/units'
import { livingAllies } from './battleView'
import { safestTile, walkableTiles } from './movement'

/** An ally counts as badly hurt below this share of their max HP. A first guess. */
export const HEAL_BELOW = 0.7

/** Where to walk and who to heal, or null if there's nobody to heal (or no way to). */
export function planHeal(battle: Battle, unit: BattleUnit, moveRange: number): { moveTo: Tile; targetId: string; spell: SpellId } | null {
  const spell = healingSpellOf(unit)
  if (!spell) return null
  const range = SPELLS[spell].range
  const tiles = walkableTiles(battle, unit, moveRange)
  for (const ally of badlyHurtFirst([unit, ...livingAllies(battle, unit)])) {
    // Healing itself works from anywhere; anyone else has to be in range of where it stops.
    const inRange = ally.id === unit.id ? tiles : tiles.filter((tile) => distance(tile, ally.tile) <= range && hasLineOfSight(battle.map, tile, ally.tile))
    if (inRange.length > 0) return { moveTo: safestTile(battle, inRange), targetId: ally.id, spell }
  }
  return null
}

/** The unit's healing spell, if it knows one and can pay for it now. */
function healingSpellOf(unit: BattleUnit): SpellId | undefined {
  return unit.spells.find((spell) => SPELLS[spell].targets === 'ally' && unit[SPELLS[spell].pays] >= SPELLS[spell].cost)
}

/** The badly hurt units, the one with the smallest share of HP left first. */
function badlyHurtFirst(units: BattleUnit[]): BattleUnit[] {
  const share = (unit: BattleUnit) => unit.hp / unit.maxHp
  return units.filter((unit) => share(unit) < HEAL_BELOW).sort((a, b) => share(a) - share(b))
}
