/**
 * How the course arrow looks while the player steers a ship (n asked for both):
 *
 * - Its colour, step by step: green while the ship has used up to half its moves for the
 *   turn (COURSE_GREEN_SHARE), yellow after that, and red on its last move
 *   (COURSE_RED_LAST_MOVES), so the player can see how far the ship can still go.
 *   Moves sailed earlier this turn count too (a ship can sail, fire and sail on).
 * - Its cannons' reach: the tiles the ship's broadsides would reach from the arrow's end,
 *   facing the way of the arrow's last step (the same bands as inBroadside in cannons.ts).
 *   A side that already fired this turn, or has no cannons or no sailors free, is left out.
 *
 * These are plain rules (no React), so the screen only draws what they say.
 */
import { everyTile, type Tile } from '../battle/grid'
import { COURSE_GREEN_SHARE, COURSE_RED_LAST_MOVES } from '../config/naval'
import { inBroadside } from './cannons'
import { facingOfPath } from './movement'
import type { NavalBattle } from './navalBattle'
import { cannonsReady, shipMove, type Broadside, type Ship } from './ships'

/** The three colours a step of the course arrow can be. */
export type StepColour = 'green' | 'yellow' | 'red'

/** Both sides of a ship, the order their bands are checked in. */
const SIDES: readonly Broadside[] = ['port', 'starboard']

/**
 * The colour of one step. `moveNumber` is which of the ship's moves this turn the step uses
 * (1 for its first), out of `moves` it has a turn. The last moves are red even when they're
 * within the green share (a ship with 2 moves: green, then red).
 */
export const stepColour = (moveNumber: number, moves: number): StepColour => {
  if (moveNumber > moves - COURSE_RED_LAST_MOVES) return 'red'
  return moveNumber <= moves * COURSE_GREEN_SHARE ? 'green' : 'yellow'
}

/** The colour of each step of the arrow (the arrow starts on the ship's tile, so it has one fewer steps than tiles). */
export const courseStepColours = (ship: Ship, arrow: Tile[]): StepColour[] => {
  const movesBefore = ship.movesUsed ?? 0
  const moves = shipMove(ship)
  return arrow.slice(1).map((_tile, step) => stepColour(movesBefore + step + 1, moves))
}

/** The ship as it would be at the end of the arrow: on the arrow's last tile, facing the way of its last step. */
const shipAtEndOf = (ship: Ship, arrow: Tile[]): Ship => {
  return { ...ship, tile: arrow[arrow.length - 1], facing: facingOfPath(ship, arrow) }
}

/**
 * Every tile of the sea the ship's broadsides would reach from the end of the arrow (each once).
 * Nothing until the arrow has a step, and nothing from a side that can't fire this turn.
 */
export const courseCannonReach = (battle: NavalBattle, ship: Ship, arrow: Tile[]): Tile[] => {
  if (arrow.length < 2) return []
  const atEnd = shipAtEndOf(ship, arrow)
  const sides = SIDES.filter((side) => cannonsReady(ship, side) > 0)
  if (sides.length === 0) return []
  // everyTile wants a land map's shape; the sea has the same cols and rows, and no terrain lists.
  const tiles = everyTile({ cols: battle.sea.cols, rows: battle.sea.rows, walls: [], lakes: [], forests: [] })
  return tiles.filter((tile) => sides.some((side) => inBroadside(atEnd, side, tile)))
}
