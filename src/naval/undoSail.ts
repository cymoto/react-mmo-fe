/**
 * Taking a sail back (Escape on the sea battle screen), like taking a walk back on land.
 *
 * When one of the player's ships sails, it remembers where it was (Ship.sailedFrom: its tile,
 * facing and moves used). Escape then puts it back there with its moves back. Sailing again
 * straight after keeps the first record, so two legs in a row go back to where the first began.
 *
 * Any other order (firing, rifles, boarding, Done, End turn), or another ship sailing, clears
 * every record (runNavalCommand does that, see commands.ts). That way nothing that happened
 * after the sail can be undone with it, and the tile it left can't have been taken.
 */
import { findShip, shipAt, withLog, withShip, type NavalBattle } from './navalBattle'
import type { SailStart, Ship } from './ships'
import { shownSideOf } from './shownSide'

/** True if the ship has a sail it can take back. */
export const canUndoSail = (ship: Ship): boolean => {
  return Boolean(ship.sailedFrom)
}

/** Where the ship stands now, as a record to go back to. */
const startOf = (ship: Ship): SailStart => {
  return { tile: ship.tile, facing: ship.facing, movesUsed: ship.movesUsed ?? 0, shownSide: shownSideOf(ship) }
}

/**
 * The battle after a sail (`after`), with the sailing ship remembering where it was in `before`
 * (or where its earlier leg began, if it had one). When the sail did nothing, `after` as it is.
 */
export const withSailRecorded = (before: NavalBattle, after: NavalBattle, shipId: string): NavalBattle => {
  const was = findShip(before, shipId)
  const now = findShip(after, shipId)
  if (after === before || !was || !now) return after
  return withShip(after, { ...now, sailedFrom: was.sailedFrom ?? startOf(was) })
}

/** The battle with every ship's record cleared, except `keepId`'s (the ship sailing again). The same battle if none had one. */
export const withoutSailRecords = (battle: NavalBattle, keepId?: string): NavalBattle => {
  const clears = (ship: Ship) => canUndoSail(ship) && ship.id !== keepId
  if (!battle.ships.some(clears)) return battle
  return { ...battle, ships: battle.ships.map((ship) => (clears(ship) ? { ...ship, sailedFrom: null } : ship)) }
}

/** Puts the ship back where it was before it sailed. Hands back the same battle if there's no sail to take back. */
export const undoSail = (battle: NavalBattle, shipId: string): NavalBattle => {
  const ship = findShip(battle, shipId)
  const from = ship?.sailedFrom
  if (!ship || !from || !tileFreeFor(battle, ship, from)) return battle
  const shownSide = from.shownSide ?? shownSideOf(ship)
  const back = withShip(battle, { ...ship, tile: from.tile, facing: from.facing, shownSide, movesUsed: from.movesUsed, sailedFrom: null })
  return withLog(back, `${ship.name} goes back to ${from.tile.x + 1},${from.tile.y + 1}.`)
}

/** True if no other ship is on the tile the ship would go back to (a safety check: the records are cleared before that can happen). */
const tileFreeFor = (battle: NavalBattle, ship: Ship, from: SailStart): boolean => {
  const there = shipAt(battle, from.tile)
  return !there || there.id === ship.id
}
