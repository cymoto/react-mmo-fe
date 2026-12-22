/**
 * Who and where the picked adventurer's move can be used on, and the hit
 * forecast under the mouse. These are plain functions of the battle and the
 * current mode (see battleModes.ts), so the board's red, teal and orange
 * highlights can be tested without drawing anything.
 */
import { aimTiles, canCastAt, hitTiles } from '../../battle/aimedSpells'
import { findUnit, livingUnits, type Battle } from '../../battle/battleState'
import { hitForecast, type HitForecast } from '../../battle/forecast'
import { sameTile, tileKey, type Tile } from '../../battle/grid'
import { canAttack, canCastOnUnit } from '../../battle/playerTurn'
import { isAimed, type SpellId } from '../../battle/spells'
import { canAfford } from '../../battle/supplies'
import type { BattleUnit } from '../../battle/units'
import { activeMove, aimedSpellOf, hoveredTile, isMenuOpen, type Mode, type Move } from './battleModes'

/** The hit the mouse is on right now: who would hit whom, and what it would do. */
export interface Forecast {
  attacker: BattleUnit
  target: BattleUnit
  hit: HitForecast
}

/** True if the unit can use this move on the target from where it stands (Revive goes on a fallen ally). */
export function canUse(battle: Battle, unit: BattleUnit, move: Move, target: BattleUnit): boolean {
  return move === 'attack' ? canAttack(unit, target, battle.map) : canCastOnUnit(battle, unit, move, target)
}

/** True if the move can be used at all from here: on some unit, or (for an aimed spell) at some tile. */
export function hasAnyUse(battle: Battle, unit: BattleUnit, move: Move): boolean {
  // Out of arrows, gunpowder, crystals or reverence for this move.
  if (!canAfford(battle, unit, move)) return false
  if (move !== 'attack' && isAimed(move)) return aimTiles(battle, unit, move).some((tile) => canCastAt(battle, unit, move, tile))
  return battle.units.some((target) => canUse(battle, unit, move, target))
}

/** Ids of who the current move can be used on. While acting (before picking), it's enemies a normal attack reaches. */
export function targetIds(battle: Battle, mode: Mode, unit: BattleUnit | undefined): Set<string> {
  if (!unit || !isMenuOpen(mode)) return new Set()
  const move = activeMove(mode)
  if (!canAfford(battle, unit, move)) return new Set()
  return new Set(battle.units.filter((target) => canUse(battle, unit, move, target)).map((target) => target.id))
}

/** What aiming a spell like Fireball shows on the board. */
export interface Aiming {
  /** The aimed spell being aimed, or null when not aiming one. */
  aiming: SpellId | null
  /** Tile keys the spell can be aimed at. */
  aimable: Set<string>
  /** Tile keys the spell would hit, aimed at the tile under the mouse. */
  aimHits: Set<string>
  /** The tile under the mouse (while the menu is open). */
  hovered: Tile | undefined
}

/**
 * For an aimed spell (Fireball, Lightning Bolt): the spell being aimed, the tiles it can be aimed at,
 * the tiles it would hit from the tile under the mouse, and that tile. Empty sets when not aiming
 * (or when the party can't pay for the spell).
 */
export function aimingInfo(battle: Battle, mode: Mode, selected: BattleUnit | undefined): Aiming {
  const aiming = aimedSpellOf(mode)
  const hovered = hoveredTile(mode)
  const canAim = aiming && selected && canAfford(battle, selected, aiming)
  const aimable = canAim ? keysOf(aimTiles(battle, selected, aiming)) : new Set<string>()
  const aimsHere = canAim && hovered && aimable.has(tileKey(hovered))
  const aimHits = aimsHere ? keysOf(hitTiles(battle, selected, aiming, hovered)) : new Set<string>()
  return { aiming, aimable, aimHits, hovered }
}

/**
 * The forecast for the enemy under the mouse, if the current move (or a
 * normal attack, while the menu is up) can hit it. Heals and aimed spells
 * get none: a heal isn't a hit, and an aimed spell shows its tiles instead
 * (the caller leaves aimed spells out).
 */
export function forecastAt(battle: Battle, mode: Mode, unit: BattleUnit | undefined, targets: Set<string>, tile: Tile | undefined): Forecast | null {
  if (!unit || !tile || !isMenuOpen(mode)) return null
  const target = livingUnits(battle, 'enemy').find((enemy) => sameTile(enemy.tile, tile))
  if (!target || !targets.has(target.id)) return null
  return { attacker: unit, target, hit: hitForecast(unit, activeMove(mode), target, battle.map) }
}

/** The enemy with this id, if it's still standing. */
export function livingEnemy(battle: Battle, id: string | null): BattleUnit | undefined {
  const unit = id ? findUnit(battle, id) : undefined
  return unit && unit.side === 'enemy' && unit.hp > 0 ? unit : undefined
}

/** Whoever stands on the tile, or else an ally who fell there (only Revive can be used on them). */
export function unitOnTile(battle: Battle, tile: Tile): BattleUnit | undefined {
  const standing = livingUnits(battle, 'party').concat(livingUnits(battle, 'enemy')).find((unit) => sameTile(unit.tile, tile))
  return standing ?? battle.units.find((unit) => unit.side === 'party' && unit.hp <= 0 && sameTile(unit.tile, tile))
}

/** The tiles' keys (like "2,5") as a Set, for quick "is this tile in it?" checks. */
export function keysOf(tiles: Tile[]): Set<string> {
  return new Set(tiles.map(tileKey))
}
