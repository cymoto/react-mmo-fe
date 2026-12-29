/**
 * The walk on the battle grid (the "walking" mode, see battleModes.ts): the
 * tiles it goes through, one step at a time (useWalkingTimer.ts ticks it on),
 * where the walker is drawn meanwhile, and who plays the walk animation.
 */
import { sameTile, tileKey, type Tile } from '../../../battle/grid'
import type { Reachable } from '../../../battle/board/paths'
import type { BattleUnit } from '../../../battle/units'
import type { Mode } from './battleModes'

/** The "walking" mode: the adventurer is stepping along the arrow, tile `step` of `path`. */
type WalkingMode = Extract<Mode, { kind: 'walking' }>

/** How long the adventurer takes to step onto each tile while walking, in milliseconds. */
export const STEP_MS = 130

/** The tiles to walk through to `tile`: the gold arrow if it ends there, or else the shortest way. */
export const walkRoute = (arrow: Tile[], tile: Tile, reachable: Reachable): Tile[] => {
  return sameTile(arrow[arrow.length - 1], tile) ? arrow : reachable.get(tileKey(tile))!
}

/** While walking: one more step along the arrow, or the menu once the last tile is reached. */
export const afterWalkStep = (mode: WalkingMode): Mode => {
  return isLastStep(mode) ? { kind: 'acting', unit: mode.unit } : { ...mode, step: mode.step + 1 }
}

/** How long to wait before the next walking step: none at the end (the menu shows at once), else STEP_MS. */
export const walkStepDelay = (mode: WalkingMode): number => {
  return isLastStep(mode) ? 0 : STEP_MS
}

/** True on the walk's last tile. */
const isLastStep = (mode: WalkingMode): boolean => {
  return mode.step >= mode.path.length - 1
}

/** Where to draw a unit: the walking adventurer is drawn partway along the arrow, everyone else on their tile. */
export const drawnTile = (mode: Mode, unit: BattleUnit): Tile => {
  // A step the walk doesn't have (an empty walk, or past its end) falls back to the walker's own tile.
  return mode.kind === 'walking' && unit.id === mode.unit ? (mode.path[mode.step] ?? unit.tile) : unit.tile
}

/** True while this adventurer plays the walk animation: from the moment they're picked until they stop walking. */
export const playsWalk = (mode: Mode, unit: BattleUnit): boolean => {
  return (mode.kind === 'moving' || mode.kind === 'walking') && mode.unit === unit.id
}

/** True while this adventurer is stepping along the arrow. */
export const isWalking = (mode: Mode, unit: BattleUnit): boolean => {
  return mode.kind === 'walking' && mode.unit === unit.id
}
