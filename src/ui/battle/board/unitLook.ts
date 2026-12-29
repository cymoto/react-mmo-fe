/**
 * How the units on the battle board look, worked out as plain values: which
 * units are drawn at all, each one's CSS classes (picked, done, fallen,
 * mirrored...) and the box it sits in. BattleBoard.tsx only draws what these say.
 */
import { hasBarrier } from '../../../battle/statusEffects/barrier'
import type { Battle } from '../../../battle/battleState'
import { tileKey, type Tile } from '../../../battle/grid'
import { isStructure } from '../../../battle/board/structures'
import type { BattleUnit } from '../../../battle/units'
import { isDrawnFacingRight } from '../../../sprites/unitSprites'
import { facingOf } from '../../../battle/board/facing'

/**
 * True for an ally who has fallen, on a tile nobody stands on now (only they can be revived, see revive.ts).
 * A broken door or cart isn't one: it's gone, and the gateway it stood in is open.
 */
export const isLyingAlly = (battle: Battle, unit: BattleUnit): boolean => {
  const someoneThere = battle.units.some((other) => other.hp > 0 && tileKey(other.tile) === tileKey(unit.tile))
  return unit.side === 'party' && !isStructure(unit) && unit.hp <= 0 && !someoneThere
}

/** The units drawn on the board: everyone standing, and fallen allies lying where nobody stands. */
export const unitsOnBoard = (battle: Battle): BattleUnit[] => {
  return battle.units.filter((unit) => unit.hp > 0 || isLyingAlly(battle, unit))
}

/**
 * Which party slot (0 to 3) an adventurer is in, which picks their colour when they have no armor
 * picture. -1 for an enemy (enemies don't use it).
 */
export const partyIndexOf = (battle: Battle, unitId: string): number => {
  return battle.units.filter((unit) => unit.side === 'party').findIndex((unit) => unit.id === unitId)
}

/**
 * A unit's CSS classes on the board: red-tinted for an enemy, gold-ringed while picked (or while
 * being parried at), grey once it has acted, faded once fallen, and glowing under a Barrier.
 * A cart or door gets "unit-structure", and a unit whose picture faces the other way from where
 * it looks now gets "unit-flipped" (see isFlipped).
 */
export const unitClasses = (battle: Battle, unit: BattleUnit, selectedId: string | undefined): string => {
  const classes = ['unit', unit.side === 'enemy' ? 'unit-enemy' : '']
  if (selectedId === unit.id || battle.parry?.targetId === unit.id) classes.push('unit-selected')
  // A cart or door is always "done" (it never acts), so it isn't greyed out: it gets its own look instead.
  if (isStructure(unit)) classes.push('unit-structure')
  else if (unit.side === 'party' && unit.acted && unit.hp > 0) classes.push('unit-done')
  // The picture is mirrored when the unit looks the other way from how it's drawn (see isFlipped).
  if (isFlipped(unit)) classes.push('unit-flipped')
  // A fallen ally lies faded where they fell, so Revive can be cast on them.
  if (unit.hp <= 0) classes.push('unit-fallen')
  // A teal glow around anyone with a Barrier miracle up (see barrier.ts).
  if (hasBarrier(unit)) classes.push('unit-barrier')
  return classes.join(' ')
}

/**
 * True when the unit's picture has to be mirrored: it looks one way on the board (its facing, see
 * src/battle/board/facing.ts) but its picture is drawn looking the other. Heroes, troops and bandits
 * are drawn facing right and monsters facing left (see isDrawnFacingRight), so a hero who walked
 * left is flipped, and so is a bandit at the start (enemies start facing left). Carts and doors never flip.
 */
export const isFlipped = (unit: BattleUnit): boolean => {
  if (isStructure(unit)) return false
  const drawnFacing = isDrawnFacingRight(unit) ? 'right' : 'left'
  return facingOf(unit) !== drawnFacing
}

/** Where a unit's box sits on the board, as CSS percents of the board's size (so the board can be any width). */
export const unitBox = (tile: Tile, cols: number, rows: number): { left: string; top: string; width: string; height: string; padding: string } => {
  return { left: `${(tile.x * 100) / cols}%`, top: `${(tile.y * 100) / rows}%`, width: `${100 / cols}%`, height: `${100 / rows}%`, padding: unitPadding(cols) }
}

/** How much of a tile, on each side, is left empty round a unit's sprite (0.02 = 2%). Small, so the sprite fills its tile. */
const UNIT_PADDING_SHARE = 0.02

/**
 * The little gap round a unit's sprite, as CSS padding. CSS works out a % padding from the whole
 * board's width (the box the unit sits in), not the unit's own, so the gap is a share of one tile
 * divided out by the number of columns. (A fixed "1% 2%" in the CSS used to be wider than half a
 * tile on a 30-wide board, which left the sprites no room at all, so none showed.)
 */
const unitPadding = (cols: number): string => {
  const share = `${(100 / cols) * UNIT_PADDING_SHARE}%`
  return `${share} ${share}`
}
