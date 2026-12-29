/**
 * What the player is in the middle of on the sea battle screen (the "mode"), and where
 * picking a ship, an order or Escape takes them, as plain functions (useNavalControls.ts
 * keeps the mode in React state). It follows the land battle (src/ui/battle/controls/battleModes.ts):
 *
 *   idle       nobody picked (an enemy ship may be shown in the panel under the board)
 *   steering   one of your ships is picked: the blue tiles it can reach light up and the
 *              gold arrow follows the mouse (or the keys); clicking a blue tile sails there
 *   acting     the popup menu is open beside the ship (Port cannons, Starboard cannons,
 *              Rifles, Board, Wait), with the keyboard's cursor on one line
 *   targeting  an order with several targets was picked: they light up red and one is picked
 *
 * A ship can sail, fire and sail on, so after an order it goes back to steering while it has
 * moves left, or to the menu while it can still fire.
 */
import { findShip, shipsOf, type NavalBattle } from '../../naval/navalBattle'
import { canSail } from '../../naval/movement'
import { hasAnythingLeft, shipOptions } from '../../naval/shipOptions'
import type { Ship } from '../../naval/ships'
import { canUndoSail } from '../../naval/undoSail'
import type { Order } from './navalOrders'
import { firstUsableLine, shipMenuLines } from './shipMenu'

export type NavalMode =
  /** `viewing`: an enemy ship clicked to see it (shown in the panel), or null. */
  | { kind: 'idle'; viewing: string | null }
  | { kind: 'steering'; shipId: string }
  /** `line`: which line of the popup the keyboard's cursor is on. */
  | { kind: 'acting'; shipId: string; line: number }
  /** `target`: which of the order's targets is picked (by the keys or the mouse), as an index into them. */
  | { kind: 'targeting'; shipId: string; order: Order; line: number; target: number }

/** Nobody picked, nothing shown. */
export const idleMode = (): NavalMode => {
  return { kind: 'idle', viewing: null }
}

/** The picked ship's id (yours), or null with nobody picked. */
export const shipIdOf = (mode: NavalMode): string | null => {
  return mode.kind === 'idle' ? null : mode.shipId
}

/** The popup open for a ship, its cursor on the first line it can use. */
export const actingMode = (battle: NavalBattle, ship: Ship): NavalMode => {
  return { kind: 'acting', shipId: ship.id, line: firstUsableLine(shipMenuLines(battle, ship)) }
}

/** Picking one of your ships: steer it when it can sail, or open its menu straight away when it can't (a wall cannon, or out of moves). */
export const modeForPicked = (battle: NavalBattle, ship: Ship): NavalMode => {
  return canSail(battle, ship) ? { kind: 'steering', shipId: ship.id } : actingMode(battle, ship)
}

/** After an order (in the battle it led to): the same ship again while it has anything left, otherwise nobody. */
export const modeAfterOrder = (battle: NavalBattle, shipId: string): NavalMode => {
  const ship = findShip(battle, shipId)
  if (!ship || battle.result || battle.boarding || !hasAnythingLeft(shipOptions(battle, ship))) return idleMode()
  return modeForPicked(battle, ship)
}

/** What Escape does: the mode it goes to, and whether the rules should take the ship's sail back. */
export interface EscapeStep {
  next: NavalMode
  undoSail: boolean
}

/**
 * Escape, one step back: from picking a target to the menu; from the menu back to steering (and
 * the sail just made is taken back, so another tile can be picked); from steering to nobody
 * picked. Null with nobody picked (nothing to undo). `ship` is the picked ship.
 */
export const escapeStep = (mode: NavalMode, ship: Ship | undefined): EscapeStep | null => {
  if (mode.kind === 'targeting') return { next: { kind: 'acting', shipId: mode.shipId, line: mode.line }, undoSail: false }
  if (mode.kind === 'acting') return { next: { kind: 'steering', shipId: mode.shipId }, undoSail: Boolean(ship && canUndoSail(ship)) }
  if (mode.kind === 'steering') return { next: idleMode(), undoSail: false }
  return null
}

/**
 * Tab (+1) or Shift+Tab (-1): your next (or previous) ship that still has something to do,
 * after `currentId` (or the first one, with nobody picked), wrapping round. Undefined when none has.
 */
export const nextShipToOrder = (battle: NavalBattle, currentId: string | null, step: 1 | -1): Ship | undefined => {
  const ready = shipsOf(battle, 'player').filter((ship) => hasAnythingLeft(shipOptions(battle, ship)))
  if (ready.length === 0) return undefined
  const at = ready.findIndex((ship) => ship.id === currentId)
  if (at < 0) return step === 1 ? ready[0] : ready[ready.length - 1]
  return ready[(at + step + ready.length) % ready.length]
}
