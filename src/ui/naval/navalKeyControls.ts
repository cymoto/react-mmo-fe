/**
 * What each key does on the sea battle screen, at each step (the modes in navalModes.ts). Every
 * key ends up calling the same things the mouse does (picking a ship, sailing, a popup line,
 * an order), so the keys and the mouse can be mixed freely. useNavalControls.ts builds these,
 * and useNavalKeys.ts listens for the keys.
 *
 * - Arrows or WASD: with nobody picked, move the teal cursor a tile; while steering, move the
 *   gold arrow's tip; in the popup, move its highlight up and down; while picking a target,
 *   go to the next or previous red ship.
 * - Enter or Space: pick the ship under the cursor (or your next ship, on open sea); sail to the
 *   arrow's tip (with no arrow drawn, open the popup where the ship is); pick the popup's line;
 *   use the order on the picked target.
 * - Escape: back a step; from the popup the sail is taken back (the rules undo it).
 * - Tab / Shift+Tab: your next / previous ship with something left to do.
 */
import type { Tile } from '../../battle/grid'
import type { NavalCommand } from '../../naval/commands'
import { shipAt, type NavalBattle } from '../../naval/navalBattle'
import type { Ship } from '../../naval/ships'
import type { Direction } from '../battle/keyboard/keys'
import { actingMode, escapeStep, nextShipToOrder, type NavalMode } from './navalModes'
import { arrowAfterKey, arrowStartingOn, type Order } from './navalOrders'
import { lineAfterStep, type ShipMenuLine } from './shipMenu'
import type { SeaCursor } from './useSeaCursor'

/** What the keys do. */
export interface NavalKeyControls {
  /** An arrow key or WASD. */
  move: (direction: Direction) => void
  /** Enter or Space. */
  confirm: () => void
  /** Escape. */
  back: () => void
  /** Tab (+1) or Shift+Tab (-1). */
  switchShip: (step: 1 | -1) => void
}

/** What the keys need from useNavalControls: the screen's state, and the same actions the mouse uses. */
export interface KeyParts {
  battle: NavalBattle
  mode: NavalMode
  setMode: (mode: NavalMode) => void
  /** Your picked ship, if any. */
  mine: Ship | undefined
  /** Your picked ship while it's being steered (and nothing is playing). */
  steering: Ship | undefined
  lines: ShipMenuLine[]
  targets: Ship[]
  arrow: Tile[]
  setArrow: (arrow: Tile[]) => void
  cursor: SeaCursor
  busy: boolean
  pickShip: (ship: Ship) => void
  pickLine: (index: number) => void
  sailTo: (ship: Ship, tile: Tile) => boolean
  giveOrder: (ship: Ship, order: Order, target: Ship) => void
  send: (command: NavalCommand) => NavalBattle | null
}

export const keyControlsFor = (parts: KeyParts): NavalKeyControls => {
  const { battle, mode, setMode, mine, steering, cursor, busy } = parts

  const move = (direction: Direction) => {
    // Down and right go forward through a list, up and left go back.
    const step = direction === 'down' || direction === 'right' ? 1 : -1
    if (mode.kind === 'idle') return cursor.step(direction)
    if (steering) return parts.setArrow(arrowAfterKey(battle, steering, parts.arrow, direction))
    if (mode.kind === 'acting' && (direction === 'up' || direction === 'down')) return setMode({ ...mode, line: lineAfterStep(parts.lines, mode.line, step) })
    const count = parts.targets.length
    if (mode.kind !== 'targeting' || count === 0) return
    const target = (mode.target + step + count) % count
    setMode({ ...mode, target })
    // The teal outline shows on the picked target (the mouse hides it, a key shows it again).
    cursor.placeOn(parts.targets[target].tile)
  }

  const confirm = () => {
    if (busy) return
    if (mode.kind === 'idle') return confirmOnCursor()
    if (steering) return confirmSteering(steering)
    if (mode.kind === 'acting') return parts.pickLine(mode.line)
    const target = mode.kind === 'targeting' ? parts.targets[mode.target] : undefined
    if (mine && target && mode.kind === 'targeting') parts.giveOrder(mine, mode.order, target)
  }

  /** Enter with nobody picked: the ship under the cursor (yours to order, an enemy's to look at), or else your next ship with something to do. */
  const confirmOnCursor = () => {
    const ship = shipAt(battle, cursor.tile)
    if (ship) return parts.pickShip(ship)
    switchShip(1)
  }

  /** Enter while steering: sail to the arrow's tip, or with no arrow drawn, open the popup where the ship is. */
  const confirmSteering = (ship: Ship) => {
    const course = arrowStartingOn(parts.arrow, ship)
    if (course.length > 1 && parts.sailTo(ship, course[course.length - 1])) return
    setMode(actingMode(battle, ship))
  }

  const back = () => {
    const step = busy ? null : escapeStep(mode, mine)
    if (!step) return
    if (step.undoSail && mine) parts.send({ kind: 'undoSail', shipId: mine.id })
    parts.setArrow([])
    setMode(step.next)
  }

  /** Not while picking a target (Escape first). */
  const switchShip = (step: 1 | -1) => {
    if (busy || mode.kind === 'targeting') return
    const next = nextShipToOrder(battle, mine?.id ?? null, step)
    if (!next) return
    parts.pickShip(next)
    // The cursor goes to it, so it's there once it's done.
    cursor.placeOn(next.tile)
  }

  return { move, confirm, back, switchShip }
}
