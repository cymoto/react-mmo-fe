/**
 * Cannons: broadsides from the long sides of a ship.
 *
 * A ship's kind gives it its cannons, half on its port (left) side and half on
 * its starboard (right) side (see shipKinds.ts; a Transport has none). Port
 * cannons only shoot to port, starboard only to starboard (n). A broadside
 * reaches a band of tiles beside the ship: from 1 to its range (CANNON_RANGE)
 * tiles out to that side, and at most its spread (CANNON_SPREAD) tiles ahead or
 * behind (so the target has to be roughly beside the ship, not in front of it).
 * Each side fires once a turn, and a ship may fire both, before, after or
 * between its legs of sailing.
 *
 * Each cannon fired takes a sailor (see cannonsReady in ships.ts: one sailor
 * steers, every cannon fired that turn needs one more, both sides together).
 * Every cannon fired rolls to hit, and each hit knocks CANNON_DAMAGE off the
 * target's hull. A ship whose hull reaches 0 sinks; a wall cannon is knocked
 * out. A wall cannon is fired the same way: its one starboard gun, straight out
 * to sea along its row, no crew needed. (Rocks and other ships don't block
 * cannonballs in this first version.)
 */
import { countOf } from './words'
import type { Tile } from '../battle/grid'
import { CANNON_DAMAGE, CANNON_HIT_CHANCE } from '../config/naval'
import type { SeededDice } from '../core/random'
import { offsetAlong, portOf, starboardOf, type Facing } from './facing'
import {
  canStillAct,
  findShip,
  opponentOf,
  shipsOf,
  withEvent,
  withLog,
  withoutShip,
  withResultChecked,
  withShip,
  type NavalBattle,
} from './navalBattle'
import { statsOf } from './shipKinds'
import { cannonsReady, type Broadside, type Ship } from './ships'

/** The way a broadside points: the ship's left (port) or right (starboard) as it faces. */
export const broadsideDirection = (ship: Ship, side: Broadside): Facing => {
  return side === 'port' ? portOf(ship.facing) : starboardOf(ship.facing)
}

/** True if the tile is in that broadside's band: 1 to the ship's cannon range out, at most its spread ahead or behind. */
export const inBroadside = (ship: Ship, side: Broadside, tile: Tile): boolean => {
  const { cannonRange, cannonSpread } = statsOf(ship)
  const out = offsetAlong(ship.tile, tile, broadsideDirection(ship, side))
  const ahead = offsetAlong(ship.tile, tile, ship.facing)
  return out >= 1 && out <= cannonRange && Math.abs(ahead) <= cannonSpread
}

/** True if the ship can still fire that side this turn (not fired it yet, and a sailor free to work a cannon there). */
export const canFireSide = (battle: NavalBattle, ship: Ship, side: Broadside): boolean => {
  return canStillAct(battle, ship) && cannonsReady(ship, side) > 0
}

/** The change that marks that side as fired, with `cannons` more of the crew's cannons used this turn. */
const markFired = (ship: Ship, side: Broadside, cannons: number): Partial<Ship> => {
  const cannonsFired = (ship.cannonsFired ?? 0) + cannons
  return side === 'port' ? { firedPort: true, cannonsFired } : { firedStarboard: true, cannonsFired }
}

/** The other side's ships that broadside could hit now. */
export const broadsideTargets = (battle: NavalBattle, ship: Ship, side: Broadside): Ship[] => {
  if (!canFireSide(battle, ship, side)) return []
  return shipsOf(battle, opponentOf(ship.side)).filter((target) => inBroadside(ship, side, target.tile))
}

/** Fires one broadside at a target. Hands back the same battle if it can't. */
export const fireBroadside = (battle: NavalBattle, shipId: string, side: Broadside, targetId: string, dice: SeededDice): NavalBattle => {
  const ship = findShip(battle, shipId)
  const target = findShip(battle, targetId)
  if (!ship || !target || !broadsideTargets(battle, ship, side).includes(target)) return battle
  const cannons = cannonsReady(ship, side)
  const balls = rollBalls(cannons, dice)
  const hits = balls.filter(Boolean).length
  const damage = hits * CANNON_DAMAGE
  const hull = Math.max(0, target.hull - damage)
  const sunk = hull === 0
  let next = withShip(battle, { ...ship, ...markFired(ship, side, cannons) })
  next = sunk ? withoutShip(next, target.id) : withShip(next, { ...target, hull })
  next = withLog(next, broadsideLine(ship, target, side, cannons, hits, damage, sunk))
  next = withEvent(next, { kind: 'broadside', shipId, targetId, side, from: ship.tile, to: target.tile, cannons, hits, balls, damage, sunk })
  return withResultChecked(next)
}

/** Rolls each cannon, in the order they fire: true for a ball that hits, false for one that misses. */
const rollBalls = (cannons: number, dice: SeededDice): boolean[] => {
  return Array.from({ length: cannons }, () => dice.next() < CANNON_HIT_CHANCE)
}

/** The battle log's line for a broadside, like "Corsair fires its port broadside at Red Maw: 2 of 4 cannons hit for 6 hull damage." */
const broadsideLine = (ship: Ship, target: Ship, side: Broadside, cannons: number, hits: number, damage: number, sunk: boolean): string => {
  const shot = `${ship.name} fires its ${side} broadside at ${target.name}: ${hits} of ${countOf(cannons, 'cannon', 'cannons')} hit for ${damage} hull damage.`
  return sunk ? `${shot} ${target.name} sinks!` : shot
}
