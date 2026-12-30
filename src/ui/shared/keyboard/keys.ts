/**
 * Which keyboard key means what in battle, as plain functions (so they can be tested).
 *
 * - The arrow keys and W, A, S, D are the four directions everywhere: the action
 *   popup's menu, picking a target, moving a spell's ground cursor, the parry arrows.
 * - On the aimers (the aiming game's crosshair and the strike game's marker), the arrow
 *   keys and WASD steer (see steeringDirectionOfKey and ui/battle/minigames/keyPush/), and only
 *   Space or Enter (or a click or tap) fires the shot or stops the marker (isAimerFireKey). The strike bar only
 *   goes left and right, so there W, S, up and down do nothing.
 * - On the casting circle, Space and any WASD key stop it (isSpaceLikeKey). The parry only
 *   reads WASD as arrows, and the spell's typing box takes it as letters.
 * - On the grid, Enter or Space confirms, Escape goes back a step, and Tab / Shift+Tab pick
 *   the next / previous adventurer who can still move.
 *
 * The `key` names are the ones the browser puts on a KeyboardEvent ("ArrowUp", "w", " ", "Enter").
 */
import type { Tile } from '../../../battle/grid'

/** One of the four ways the arrow keys (and WASD) point. */
export type Direction = 'up' | 'down' | 'left' | 'right'

/** What a key does on the battle grid. */
export type BattleKey = Direction | 'confirm' | 'back' | 'nextUnit' | 'previousUnit'

/** Which keys count as which direction: the arrow keys, and WASD (looked up in lower case). */
const KEY_TO_DIRECTION: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  a: 'left',
  s: 'down',
  d: 'right',
}

/** The `key` a keyboard event gives for the space bar. */
const SPACE = ' '

/** The direction a key stands for (WASD in either case, so Caps Lock doesn't matter), or undefined for any other key. */
export const directionOfKey = (key: string): Direction | undefined => {
  return KEY_TO_DIRECTION[key] ?? KEY_TO_DIRECTION[key.toLowerCase()]
}

/** True for W, A, S or D, in either case. */
export const isWasdKey = (key: string): boolean => {
  return key.length === 1 && 'wasd'.includes(key.toLowerCase())
}

/** True for the space bar only. */
export const isSpaceKey = (key: string): boolean => {
  return key === SPACE
}

/** True for a key that fires the shot or stops the marker on the aimers: Space or Enter. */
export const isAimerFireKey = (key: string): boolean => {
  return key === SPACE || key === 'Enter'
}

/** True for a key that works like Space on the casting circle: Space itself, or any WASD key. */
export const isSpaceLikeKey = (key: string): boolean => {
  return key === SPACE || isWasdKey(key)
}

/** Which ways an aimer can be steered: all four (the crosshair), or only left and right (the strike bar). */
export type SteerAxes = 'all' | 'sideways'

/** The way a key steers an aimer (arrows or WASD), or undefined for a key that doesn't steer it. */
export const steeringDirectionOfKey = (key: string, axes: SteerAxes): Direction | undefined => {
  const direction = directionOfKey(key)
  if (axes === 'sideways' && (direction === 'up' || direction === 'down')) return undefined
  return direction
}

/** What a key does on the battle grid, or null for a key the grid doesn't use. `shift` is whether Shift is held. */
export const battleKeyOf = (key: string, shift: boolean): BattleKey | null => {
  // Space works the same as Enter on the grid.
  if (key === 'Enter' || key === SPACE) return 'confirm'
  if (key === 'Escape') return 'back'
  if (key === 'Tab') return shift ? 'previousUnit' : 'nextUnit'
  return directionOfKey(key) ?? null
}

/** The keys a browser scrolls the page with: Space and the four arrow keys. */
const PAGE_SCROLL_KEYS = new Set([SPACE, 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

/** True for a key the browser would scroll the page with (the battle screen stops that, see useBattleKeys.ts). */
export const isPageScrollKey = (key: string): boolean => {
  return PAGE_SCROLL_KEYS.has(key)
}

/** How far one step that way moves on the grid. y counts down the screen, so "up" is y - 1. */
const STEPS: Record<Direction, Tile> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}

/** The tile one step from `tile` in that direction (it may be off the map: the caller checks). */
export const stepToward = (tile: Tile, direction: Direction): Tile => {
  const step = STEPS[direction]
  return { x: tile.x + step.x, y: tile.y + step.y }
}
