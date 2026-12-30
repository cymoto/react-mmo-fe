/**
 * The sea battle's action popup menu, as plain data and functions (NavalActionPopup.tsx draws it).
 * It's the land battle's popup (src/ui/battle/controls/actionPopup.ts) for a ship:
 *
 *   Port cannons        the broadside from the ship's left side
 *   Starboard cannons   the broadside from its right side
 *   Rifles              the riflemen fire at a ship right alongside (sharing a side, not diagonal)
 *   Board               the riflemen and captain go over onto a ship alongside
 *   Wait                this ship is done for the turn
 *
 * A wall cannon on the beach wall has one gun and no riflemen, so its menu is just Shoot (its one
 * side's cannon) and Wait.
 *
 * A line that can't be used now is greyed out, with the reason under it (worked out from the
 * naval rules: in range, the side facing the target, crew to work the guns, riflemen aboard...).
 * The arrow keys (or WASD) move a cursor up and down it, skipping greyed-out lines.
 */
import { BOARDING_RANGE, RIFLE_RANGE } from '../../config/naval'
import { boardingTargets } from '../../naval/boarding/boarding'
import { broadsideTargets } from '../../naval/cannons'
import type { NavalBattle } from '../../naval/navalBattle'
import { rifleTargets } from '../../naval/rifles'
import { isWallCannon } from '../../naval/shipKinds'
import { cannonsOnSide, cannonsReady, hasFiredSide, type Broadside, type Ship } from '../../naval/ships'
import { countOf } from '../../naval/words'
import type { Order } from './navalOrders'

/** What a line of the menu is for: one of the orders that need a target, or Wait. */
export type ShipMenuId = Order | 'wait'

/** One line of the menu. */
export interface ShipMenuLine {
  id: ShipMenuId
  label: string
  /** False draws it greyed out; the cursor skips it and picking it does nothing. */
  enabled: boolean
  /** Why it's greyed out (shown under it), like "Fired this turn". Missing when it can be used. */
  reason?: string
}

/** Every line of the menu for one of the player's ships, each greyed out with its reason when it can't be used now. */
export const shipMenuLines = (battle: NavalBattle, ship: Ship): ShipMenuLine[] => {
  if (isWallCannon(ship)) return wallCannonLines(battle, ship)
  return [
    lineFor('port', 'Port cannons', broadsideReason(battle, ship, 'port')),
    lineFor('starboard', 'Starboard cannons', broadsideReason(battle, ship, 'starboard')),
    lineFor('rifles', 'Rifles', riflesReason(battle, ship)),
    lineFor('board', 'Board', boardReason(battle, ship)),
    { id: 'wait', label: 'Wait', enabled: true },
  ]
}

/** A wall cannon's menu: Shoot with its one gun (whichever side it's on), then Wait. */
const wallCannonLines = (battle: NavalBattle, ship: Ship): ShipMenuLine[] => {
  const side: Broadside = cannonsOnSide(ship, 'port') > 0 ? 'port' : 'starboard'
  return [lineFor(side, 'Shoot', broadsideReason(battle, ship, side)), { id: 'wait', label: 'Wait', enabled: true }]
}

/** A line, usable when there's no reason against it. */
const lineFor = (id: ShipMenuId, label: string, reason: string | undefined): ShipMenuLine => {
  return reason ? { id, label, enabled: false, reason } : { id, label, enabled: true }
}

/** Why that side's cannons can't fire now, or undefined when they can (the first reason that applies). */
const broadsideReason = (battle: NavalBattle, ship: Ship, side: Broadside): string | undefined => {
  if (cannonsOnSide(ship, 'port') + cannonsOnSide(ship, 'starboard') === 0) return 'No cannons on this ship'
  if (cannonsOnSide(ship, side) === 0) return 'No cannons on this side'
  if (hasFiredSide(ship, side)) return 'Fired this turn'
  if (cannonsReady(ship, side) === 0) return 'No crew free to work the guns'
  if (broadsideTargets(battle, ship, side).length === 0) return 'No enemy on that side in range'
  return undefined
}

/** Why the riflemen can't fire now, or undefined when they can. */
const riflesReason = (battle: NavalBattle, ship: Ship): string | undefined => {
  const notReady = riflemenNotReady(ship)
  if (notReady) return notReady
  if (rifleTargets(battle, ship).length === 0) return tooFarReason(RIFLE_RANGE)
  return undefined
}

/** Why the ship can't board now, or undefined when it can (boarding sends the riflemen over, so it needs them ready). */
const boardReason = (battle: NavalBattle, ship: Ship): string | undefined => {
  const notReady = riflemenNotReady(ship)
  if (notReady) return notReady
  if (boardingTargets(battle, ship).length === 0) return tooFarReason(BOARDING_RANGE)
  return undefined
}

/** Why no enemy ship is close enough: a range of 1 means right alongside, more counts the tiles. */
const tooFarReason = (range: number): string => {
  return range === 1 ? 'Not alongside an enemy ship' : `No enemy ship within ${countOf(range, 'tile', 'tiles')}`
}

/** Why the riflemen aren't ready (none aboard, or they fired this turn), or undefined when they are. */
const riflemenNotReady = (ship: Ship): string | undefined => {
  if (ship.riflemen <= 0) return 'No riflemen aboard'
  if (ship.riflesFired) return 'Riflemen fired this turn'
  return undefined
}

/** Where the cursor starts: the first line that can be used (Wait, at worst). */
export const firstUsableLine = (lines: ShipMenuLine[]): number => {
  return Math.max(0, lines.findIndex((line) => line.enabled))
}

/**
 * The next usable line going one way (`step` is +1 for down, -1 for up), wrapping round the
 * ends. Stays put when no other line can be used.
 */
export const lineAfterStep = (lines: ShipMenuLine[], from: number, step: 1 | -1): number => {
  for (let tries = 1; tries <= lines.length; tries++) {
    // The extra "+ lines.length * tries" keeps the remainder positive when going up past the top.
    const index = (from + step * tries + lines.length * tries) % lines.length
    if (lines[index].enabled) return index
  }
  return from
}
