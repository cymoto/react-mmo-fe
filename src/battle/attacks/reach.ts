/**
 * Reach: who a unit's normal attack can hit from where it stands.
 *
 * A target is in reach when it's no nearer than the unit's closest reach
 * (a mortar can't hit anyone right next to it) and no further than its
 * furthest, and no mountain stands between them (shots fly over lakes; a
 * mortar's shots arc over mountains too). A musket can't shoot on a turn its
 * holder has walked. Noelani's normal attack is one of her twin pistols' shots (see src/uniqueHeroes/combat/twinPistols.ts).
 * The default captain's normal attack is his sword (his pistol is its own action,
 * Shoot: see boarding/captainTurn.ts), and once he has swung it this turn he can't attack again.
 * shotTilesFrom lists every tile a unit could shoot from any tile (the board tints them while a ranged adventurer picks where to walk).
 */
import { distance, everyTile, hasLineOfSight, isWall, sameTile, type BattleMap, type Tile } from '../grid'
import type { BattleUnit } from '../units'
import { hasClub, hasFists, hasTwinPistols } from '../../uniqueHeroes/combat/uniqueHeroUnit'
import { twinPistolsCanHit } from '../../uniqueHeroes/combat/twinPistolsReach'
import { hasActionLeft } from '../../uniqueHeroes/combat/oneAction'

/**
 * True if the unit can hit the target with a normal attack from where it
 * stands: an enemy still standing, within reach, with no mountain in the way
 * (shots fly over lakes; a mortar's shots arc over mountains too). A musket can't shoot on a turn its
 * holder has walked (taking the walk back lets it shoot again).
 */
export const canAttack = (unit: BattleUnit, target: BattleUnit, map: BattleMap): boolean => {
  // Noelani's normal attack is a shot of her twin pistols, while she has one left (see src/uniqueHeroes/combat/).
  if (hasTwinPistols(unit)) return twinPistolsCanHit(unit, target, map)
  if (target.side === unit.side || target.hp <= 0) return false
  // Vairess punches once a turn, and not after a Fae talent (see src/uniqueHeroes/combat/oneAction.ts).
  // Her lunge reaches further than the next tile; that needs the whole battle (canPunch in lunge.ts).
  if (hasFists(unit) && !hasActionLeft(unit)) return false
  // Penelope either smashes or uses Bodyguard each turn, never both (n: guard or attack).
  if (hasClub(unit) && !hasActionLeft(unit)) return false
  if (unit.cantMoveAndShoot && hasWalked(unit)) return false
  // The default captain swings his sword once a turn (see boarding/captainTurn.ts).
  if (unit.splitTurn?.slashed) return false
  return inReach(unit, unit.tile, target.tile) && canShootOver(unit, map, unit.tile, target.tile)
}

/** True if the target's tile is no nearer than the unit's closest reach and no further than its furthest. */
export const inReach = (unit: BattleUnit, from: Tile, to: Tile): boolean => {
  const steps = distance(from, to)
  return steps >= unit.minAttackRange && steps <= unit.attackRange
}

/**
 * Every tile the unit could shoot at if it stood on `from` (which needn't be where it stands now):
 * the same reach and line-of-sight rules as a normal attack, leaving out mountains (nobody stands
 * on one). The board tints these while a ranged adventurer picks where to walk.
 */
export const shotTilesFrom = (map: BattleMap, unit: BattleUnit, from: Tile): Tile[] => {
  return everyTile(map).filter((tile) => !isWall(map, tile) && inReach(unit, from, tile) && canShootOver(unit, map, from, tile))
}

/** True if nothing blocks a shot from one tile to another: a mortar arcs over everything, anything else needs a clear line (see hasLineOfSight). */
const canShootOver = (unit: BattleUnit, map: BattleMap, from: Tile, to: Tile): boolean => {
  return unit.arcs || hasLineOfSight(map, from, to)
}

/** True if the unit has stepped off the tile it started this turn on. */
export const hasWalked = (unit: BattleUnit): boolean => {
  return unit.movedFrom !== null && !sameTile(unit.movedFrom, unit.tile)
}
