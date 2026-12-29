/**
 * Facing: which way a unit looks on the battle board, left or right. The board flips a
 * unit's picture to match (see unitClasses in src/ui/battle/board/boardLook.ts).
 *
 * - A battle starts with the party facing right and the enemies facing left (toward each other).
 * - A walk turns the unit the way it went across the board: from where it stood to where it
 *   stopped. A walk straight up or down (no change left or right) keeps the facing it had.
 * - An attack or a spell turns the unit toward whoever, or wherever, it aims at, unless that's
 *   straight above or below it.
 * - Carts and gate doors (structures) never turn.
 *
 * A unit only gets a `facing` once it has turned; until then (and in battles saved before
 * facing) facingOf works it out from the unit's side, so nothing has to set it at the start.
 */
import { findUnit, replaceUnit, type Battle } from '../battleState'
import type { Tile } from '../grid'
import type { BattleUnit, Side } from '../units'
import { isStructure } from './structures'

/** Which way a unit looks: 'left' or 'right'. */
export type Facing = 'left' | 'right'

/** How each side faces when a battle starts: the party right, the enemies left. */
export const startingFacing = (side: Side): Facing => {
  return side === 'party' ? 'right' : 'left'
}

/** The way a unit faces now: the facing it has, or its side's starting facing if it hasn't turned yet. */
export const facingOf = (unit: BattleUnit): Facing => {
  return unit.facing ?? startingFacing(unit.side)
}

/**
 * The facing after going from one tile to another: right if `to` is further right, left if it's
 * further left, and `current` (no change) if it's in the same column.
 */
export const facingAfterMove = (current: Facing, from: Tile, to: Tile): Facing => {
  if (to.x > from.x) return 'right'
  if (to.x < from.x) return 'left'
  return current
}

/**
 * A copy of the unit turned toward a tile: the tile it walks to (call it before moving the
 * unit), or the tile of whoever it attacks or casts at. A cart or door comes back as it was.
 */
export const withFacingToward = (unit: BattleUnit, tile: Tile): BattleUnit => {
  if (isStructure(unit)) return unit
  const facing = facingAfterMove(facingOf(unit), unit.tile, tile)
  return facing === facingOf(unit) ? unit : { ...unit, facing }
}

/**
 * The battle with one unit turned toward a tile (see withFacingToward). The same battle comes
 * back when nothing turned: it already faces that way, the tile is straight above or below, or
 * the unit is a cart or door.
 */
export const turnToward = (battle: Battle, unitId: string, tile: Tile): Battle => {
  const unit = findUnit(battle, unitId)
  if (!unit) return battle
  const turned = withFacingToward(unit, tile)
  return turned === unit ? battle : replaceUnit(battle, turned)
}
