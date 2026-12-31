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
 * 3. "acting": the action popup is up: Attack (or Shoot), Spell, Miracle, Item, Wait. The line
 *    the cursor or mouse is on (`preview`) shows that move's range and who it would reach.
 *    On an Item line ("Potion → Bran") it's `previewItem` instead: the item's range, green
 *    for a defensive item and red for an offensive one, and who it would go on.
 * 4. "targeting": Attack or a spell was picked (`move`); now pick who it's for.
 * "idle" means nobody is picked. `hover` is the tile under the mouse (or the keyboard's cursor) while the menu is up.
 * Escape goes back one step (escapeStep): from a target to the popup, then the walk is undone (backToStart).
 *
 * The walk itself (its route, its steps, where the walker is drawn) is in walkSteps.ts, and
 * going back a step (Back, Escape, right-click) in stepBack.ts.
 */
import { findUnit, livingUnits, type Battle } from '../../../battle/battleState'
import type { Tile } from '../../../battle/grid'
import { walkRangeLeft } from '../../../battle/board/walkRange'
import { nextArrowPath, type Reachable } from '../../../battle/board/paths'
import { isAimed, type SpellId } from '../../../battle/magic/spells'
import type { BattleUnit } from '../../../battle/units'
import type { ItemId } from '../../../items/items'
import type { FaeTalentId } from '../../../config/faeTalents'

/**
 * "attack" for a normal attack, "pistol" for the default captain's pistol shot (his Shoot, apart from
 * his sword's Attack; see battle/boarding/captainTurn.ts) or one of Noelani's twin pistols' shots,
 * "dash" for Noelani's Dash (it's aimed at a tile, see uniqueHeroes/combat/dash.ts), one of Vairess's
 * aimed Fae talents (a TalentMove: Fairydust or Blink, aimed at a tile), or the id of a spell.
 */
export type Move = 'attack' | 'pistol' | 'dash' | TalentMove | SpellId

/**
 * Vairess's Fae talents that are aimed at a tile (see uniqueHeroes/combat/talents/): Fairydust's
 * square and Blink's landing. Her other talents (Sparkleshield, Fae trick) are used straight from the menu.
 */
export type TalentMove = Extract<FaeTalentId, 'fairydust' | 'blink'>

/** The aimed talents, as a list to check a move against. */
const TALENT_MOVES: readonly Move[] = ['fairydust', 'blink'] satisfies TalentMove[]

/** True for one of Vairess's aimed Fae talents (Fairydust, Blink). */
export const isTalentMove = (move: Move): move is TalentMove => {
  return TALENT_MOVES.includes(move)
}

/** An Item line of the popup the cursor is on: which item, and who it would go on (a unit id). */
export interface ItemPreview {
  item: ItemId
  target: string
}

export type Mode =
  | { kind: 'idle' }
  | { kind: 'moving'; unit: string; path: Tile[] }
  | { kind: 'walking'; unit: string; path: Tile[]; step: number }
  | { kind: 'acting'; unit: string; hover?: Tile; preview?: Move; previewItem?: ItemPreview }
  | { kind: 'targeting'; unit: string; move: Move; hover?: Tile; preview?: Move; previewItem?: ItemPreview }

/** The two modes where the adventurer's menu is open (picking a move, or picking who it's for). */
export type MenuMode = Extract<Mode, { kind: 'acting' | 'targeting' }>

/** Nobody picked. (A fresh object each time, like a new click: React redraws for each one.) */
export const idle = (): Mode => {
  return { kind: 'idle' }
}

/** True while the adventurer's menu is open. */
export const isMenuOpen = (mode: Mode): mode is MenuMode => {
  return mode.kind === 'acting' || mode.kind === 'targeting'
}

/** The move a click on an enemy would use: the one picked, or a normal attack while the menu is up with nothing picked. */
export const activeMove = (mode: MenuMode): Move => {
  return mode.kind === 'targeting' ? mode.move : 'attack'
}

/** The move whose range and targets the board shows: the menu button under the mouse, or else the active move. */
export const shownMove = (mode: MenuMode): Move => {
  return mode.preview ?? activeMove(mode)
}

/**
 * The mode with the cursor (or mouse) on a menu line: a move's line (`move`), an item's line
 * (`item`), or neither (both null, off the lines). Only the open menu remembers it.
 */
export const previewing = (mode: Mode, move: Move | null, item: ItemPreview | null = null): Mode => {
  return isMenuOpen(mode) ? { ...mode, preview: move ?? undefined, previewItem: item ?? undefined } : mode
}

/** The item line the cursor is on (its range and who it'd go on are shown), or null when it's on none. */
export const shownItem = (mode: Mode): ItemPreview | null => {
  return isMenuOpen(mode) ? (mode.previewItem ?? null) : null
}

/** The adventurer whose menu is open, or null when no menu is open. */
export const menuUnitOf = (mode: Mode): string | null => {
  return isMenuOpen(mode) ? mode.unit : null
}

/** The tile under the mouse while the menu is open, if any. */
export const hoveredTile = (mode: Mode): Tile | undefined => {
  return isMenuOpen(mode) ? mode.hover : undefined
}

/** The aimed spell (Fireball, Lightning Bolt) being aimed right now, if any. */
export const aimedSpellOf = (mode: Mode): SpellId | null => {
  return mode.kind === 'targeting' && isSpellMove(mode.move) && isAimed(mode.move) ? mode.move : null
}

/** True for a move that is a spell or miracle (not a normal attack, the pistol, Dash or a Fae talent). */
export const isSpellMove = (move: Move): move is SpellId => {
  return move !== 'attack' && move !== 'pistol' && move !== 'dash' && !isTalentMove(move)
}

/** The Fae talent Vairess is aiming right now (Fairydust or Blink), or null. */
export const aimedTalentOf = (mode: Mode): TalentMove | null => {
  return mode.kind === 'targeting' && isTalentMove(mode.move) ? mode.move : null
}

/** True while Noelani is picking where to Dash (see uniqueHeroes/combat/dash.ts). */
export const isDashing = (mode: Mode): mode is Extract<Mode, { kind: 'targeting' }> => {
  return mode.kind === 'targeting' && mode.move === 'dash'
}

/** Picking an adventurer: the arrow starts at their feet. */
export const startMoving = (unit: BattleUnit): Mode => {
  return { kind: 'moving', unit: unit.id, path: [unit.tile] }
}

/**
 * The mode to show, checked against the battle. If the battle moved on
 * (the turn ended, someone fell) a stale mode drops back to idle. And an
 * adventurer who has walked but not acted (say, after a reload) gets the menu.
 */
export const currentMode = (chosen: Mode, battle: Battle): Mode => {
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

/**
 * The mode after the mouse moves onto a tile, or null when nothing changes.
 * With the menu open it remembers the tile (for the forecast); while moving,
 * the gold arrow is stretched to the tile.
 */
export const modeOnHover = (mode: Mode, tile: Tile, selected: BattleUnit | undefined, reachable: Reachable): Mode | null => {
  // Back on the board, the menu button the mouse was on no longer counts.
  if (isMenuOpen(mode)) return { ...mode, hover: tile, preview: undefined, previewItem: undefined }
  if (mode.kind !== 'moving' || !selected) return null
  return { ...mode, path: nextArrowPath(mode.path, tile, reachable, walkRangeLeft(selected)) }
}

/** The mode after the mouse leaves the board: the remembered tile is forgotten. Null when there was none. */
export const modeOffBoard = (mode: Mode): Mode | null => {
  return isMenuOpen(mode) && mode.hover ? { ...mode, hover: undefined } : null
}
