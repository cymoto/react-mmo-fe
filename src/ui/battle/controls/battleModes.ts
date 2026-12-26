/**
 * The steps the player goes through on the battle grid (the "mode"), and
 * the plain functions that work out the next step. useBattleControls.ts
 * keeps the current mode in React state and calls these; keeping them here,
 * away from React, means each one can be tested on its own.
 *
 * The steps for one adventurer, like Fire Emblem:
 * 1. "moving": an adventurer is picked and starts its walk animation. Reachable
 *    tiles turn blue, and a gold arrow (`path`) follows the mouse.
 * 2. "walking": the adventurer steps along the arrow, one tile (`step`) at a time.
 * 3. "acting": the action popup is up: Attack (or Shoot), Spell, Miracle, Wait. The line
 *    the cursor or mouse is on (`preview`) shows that move's range and who it would reach.
 * 4. "targeting": Attack or a spell was picked (`move`); now pick who it's for.
 * "idle" means nobody is picked. `hover` is the tile under the mouse (or the keyboard's cursor) while the menu is up.
 * Escape goes back one step (escapeStep): from a target to the popup, then the walk is undone (backToStart).
 */
import { findUnit, livingUnits, type Battle } from '../../../battle/battleState'
import { sameTile, tileKey, type Tile } from '../../../battle/grid'
import { currentMoveRange } from '../../../battle/statusEffects/haste'
import { nextArrowPath, type Reachable } from '../../../battle/board/paths'
import { isAimed, type SpellId } from '../../../battle/magic/spells'
import type { BattleUnit } from '../../../battle/units'

/** How long the adventurer takes to step onto each tile while walking, in milliseconds. */
export const STEP_MS = 130

/** "attack" for a normal attack, or the id of a spell. */
export type Move = 'attack' | SpellId

export type Mode =
  | { kind: 'idle' }
  | { kind: 'moving'; unit: string; path: Tile[] }
  | { kind: 'walking'; unit: string; path: Tile[]; step: number }
  | { kind: 'acting'; unit: string; hover?: Tile; preview?: Move }
  | { kind: 'targeting'; unit: string; move: Move; hover?: Tile; preview?: Move }

/** The two modes where the adventurer's menu is open (picking a move, or picking who it's for). */
export type MenuMode = Extract<Mode, { kind: 'acting' | 'targeting' }>

/** Nobody picked. (A fresh object each time, like a new click: React redraws for each one.) */
export function idle(): Mode {
  return { kind: 'idle' }
}

/** True while the adventurer's menu is open. */
export function isMenuOpen(mode: Mode): mode is MenuMode {
  return mode.kind === 'acting' || mode.kind === 'targeting'
}

/** The move a click on an enemy would use: the one picked, or a normal attack while the menu is up with nothing picked. */
export function activeMove(mode: MenuMode): Move {
  return mode.kind === 'targeting' ? mode.move : 'attack'
}

/** The move whose range and targets the board shows: the menu button under the mouse, or else the active move. */
export function shownMove(mode: MenuMode): Move {
  return mode.preview ?? activeMove(mode)
}

/** The mode with the mouse on a menu button (`move`), or off the buttons (null). Only the open menu remembers it. */
export function previewing(mode: Mode, move: Move | null): Mode {
  return isMenuOpen(mode) ? { ...mode, preview: move ?? undefined } : mode
}

/** The adventurer whose menu is open, or null when no menu is open. */
export function menuUnitOf(mode: Mode): string | null {
  return isMenuOpen(mode) ? mode.unit : null
}

/** The tile under the mouse while the menu is open, if any. */
export function hoveredTile(mode: Mode): Tile | undefined {
  return isMenuOpen(mode) ? mode.hover : undefined
}

/** The aimed spell (Fireball, Lightning Bolt) being aimed right now, if any. */
export function aimedSpellOf(mode: Mode): SpellId | null {
  return mode.kind === 'targeting' && mode.move !== 'attack' && isAimed(mode.move) ? mode.move : null
}

/** Picking an adventurer: the arrow starts at their feet. */
export function startMoving(unit: BattleUnit): Mode {
  return { kind: 'moving', unit: unit.id, path: [unit.tile] }
}

/**
 * The mode to show, checked against the battle. If the battle moved on
 * (the turn ended, someone fell) a stale mode drops back to idle. And an
 * adventurer who has walked but not acted (say, after a reload) gets the menu.
 */
export function currentMode(chosen: Mode, battle: Battle): Mode {
  if (battle.result !== 'fighting' || battle.parry) return idle()
  if ('unit' in chosen) {
    const unit = findUnit(battle, chosen.unit)
    const stillReady = unit && unit.hp > 0 && !unit.acted
    const fitsMoving = chosen.kind !== 'moving' || !unit?.moved
    if (stillReady && fitsMoving) return chosen
  }
  const halfway = livingUnits(battle, 'party').find((unit) => unit.moved && !unit.acted)
  return halfway ? { kind: 'acting', unit: halfway.id } : idle()
}

/** The tiles to walk through to `tile`: the gold arrow if it ends there, or else the shortest way. */
export function walkRoute(arrow: Tile[], tile: Tile, reachable: Reachable): Tile[] {
  return sameTile(arrow[arrow.length - 1], tile) ? arrow : reachable.get(tileKey(tile))!
}

/** While walking: one more step along the arrow, or the menu once the last tile is reached. */
export function afterWalkStep(mode: Extract<Mode, { kind: 'walking' }>): Mode {
  return isLastStep(mode) ? { kind: 'acting', unit: mode.unit } : { ...mode, step: mode.step + 1 }
}

/** How long to wait before the next walking step: none at the end (the menu shows at once), else STEP_MS. */
export function walkStepDelay(mode: Extract<Mode, { kind: 'walking' }>): number {
  return isLastStep(mode) ? 0 : STEP_MS
}

function isLastStep(mode: Extract<Mode, { kind: 'walking' }>): boolean {
  return mode.step >= mode.path.length - 1
}

/**
 * The mode after the mouse moves onto a tile, or null when nothing changes.
 * With the menu open it remembers the tile (for the forecast); while moving,
 * the gold arrow is stretched to the tile.
 */
export function modeOnHover(mode: Mode, tile: Tile, selected: BattleUnit | undefined, reachable: Reachable): Mode | null {
  // Back on the board, the menu button the mouse was on no longer counts.
  if (isMenuOpen(mode)) return { ...mode, hover: tile, preview: undefined }
  if (mode.kind !== 'moving' || !selected) return null
  return { ...mode, path: nextArrowPath(mode.path, tile, reachable, currentMoveRange(selected)) }
}

/** The mode after the mouse leaves the board: the remembered tile is forgotten. Null when there was none. */
export function modeOffBoard(mode: Mode): Mode | null {
  return isMenuOpen(mode) && mode.hover ? { ...mode, hover: undefined } : null
}

/** What going back a step does: the mode to go to, and (from the menu) whose walk to take back. */
export interface StepBack {
  next: Mode
  cancelMoveOf?: string
}

/**
 * Going back one step (Back, Esc or right-click): from picking a target to the menu; from the menu
 * to before the walk (the rules undo it); from moving to nobody picked. Null when there's nothing to undo.
 */
export function stepBack(mode: Mode): StepBack | null {
  if (mode.kind === 'targeting') return { next: { kind: 'acting', unit: mode.unit } }
  if (mode.kind === 'acting') return { next: idle(), cancelMoveOf: mode.unit }
  if (mode.kind === 'moving') return { next: idle() }
  return null
}

/**
 * Escape: takes the adventurer all the way back to where they started their walk, still
 * picked so another square can be chosen (the rules undo the walk). While moving it lets go.
 * Null when there's nothing to undo.
 */
export function backToStart(mode: Mode, unit: BattleUnit | undefined): StepBack | null {
  if (isMenuOpen(mode) && unit) {
    const start = unit.movedFrom ?? unit.tile
    return { next: { kind: 'moving', unit: unit.id, path: [start] }, cancelMoveOf: unit.id }
  }
  if (mode.kind === 'moving') return { next: idle() }
  return null
}

/**
 * Escape, one step at a time: from picking a target back to the popup; from the popup the walk is
 * undone and the adventurer stays picked on the tile they started from (backToStart); while picking
 * where to walk it lets go. Null when there's nothing to undo. (Closing an open submenu comes first,
 * in useActionPopup.ts.)
 */
export function escapeStep(mode: Mode, unit: BattleUnit | undefined): StepBack | null {
  if (mode.kind === 'targeting') return { next: { kind: 'acting', unit: mode.unit } }
  return backToStart(mode, unit)
}

/** Where to draw a unit: the walking adventurer is drawn partway along the arrow, everyone else on their tile. */
export function drawnTile(mode: Mode, unit: BattleUnit): Tile {
  return mode.kind === 'walking' && unit.id === mode.unit ? mode.path[mode.step] : unit.tile
}

/** True while this adventurer plays the walk animation: from the moment they're picked until they stop walking. */
export function playsWalk(mode: Mode, unit: BattleUnit): boolean {
  return (mode.kind === 'moving' || mode.kind === 'walking') && mode.unit === unit.id
}

/** True while this adventurer is stepping along the arrow. */
export function isWalking(mode: Mode, unit: BattleUnit): boolean {
  return mode.kind === 'walking' && mode.unit === unit.id
}
