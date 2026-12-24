/**
 * Cannons: broadsides from the long sides of a ship.
 *
 * A ship has CANNONS_PER_SIDE cannons on its port (left) side and as many on
 * its starboard (right) side. Port cannons only shoot to port, starboard only
 * to starboard (n). A broadside reaches a band of tiles beside the ship:
 * from 1 to CANNON_RANGE tiles out to that side, and at most CANNON_SPREAD
 * tiles ahead or behind (so the target has to be roughly beside the ship,
 * not in front of it). Each side fires once a turn, and a ship may fire both,
 * before, after or between its legs of sailing.
 *
 * Every working cannon (see workingCannons: it takes crew to fire one) rolls
 * to hit, and each hit knocks CANNON_DAMAGE off the target's hull. A ship whose
 * hull reaches 0 sinks. (Rocks and other ships don't block cannonballs in this first version.)
 */
import { countOf } from './words'
import type { Tile } from '../battle/grid'
import { CANNON_DAMAGE, CANNON_HIT_CHANCE, CANNON_RANGE, CANNON_SPREAD } from '../config/naval'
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
import { workingCannons, type Broadside, type Ship } from './ships'

/** The way a broadside points: the ship's left (port) or right (starboard) as it faces. */
export function broadsideDirection(ship: Ship, side: Broadside): Facing {
  return side === 'port' ? portOf(ship.facing) : starboardOf(ship.facing)
}

/** True if the tile is in that broadside's band: 1 to CANNON_RANGE tiles out, at most CANNON_SPREAD ahead or behind. */
export function inBroadside(ship: Ship, side: Broadside, tile: Tile): boolean {
  const out = offsetAlong(ship.tile, tile, broadsideDirection(ship, side))
  const ahead = offsetAlong(ship.tile, tile, ship.facing)
  return out >= 1 && out <= CANNON_RANGE && Math.abs(ahead) <= CANNON_SPREAD
}

/** True if the ship can still fire that side this turn (not fired it yet, and crew to work a cannon). */
export function canFireSide(battle: NavalBattle, ship: Ship, side: Broadside): boolean {
  return canStillAct(battle, ship) && !hasFiredSide(ship, side) && workingCannons(ship) > 0
}

/** True if that side's cannons already fired this turn. */
function hasFiredSide(ship: Ship, side: Broadside): boolean {
  return side === 'port' ? ship.firedPort : ship.firedStarboard
}

/** The change that marks that side as fired. */
function markFired(side: Broadside): Partial<Ship> {
  return side === 'port' ? { firedPort: true } : { firedStarboard: true }
}

/** The other side's ships that broadside could hit now. */
export function broadsideTargets(battle: NavalBattle, ship: Ship, side: Broadside): Ship[] {
  if (!canFireSide(battle, ship, side)) return []
  return shipsOf(battle, opponentOf(ship.side)).filter((target) => inBroadside(ship, side, target.tile))
}

/** Fires one broadside at a target. Hands back the same battle if it can't. */
export function fireBroadside(battle: NavalBattle, shipId: string, side: Broadside, targetId: string, dice: SeededDice): NavalBattle {
  const ship = findShip(battle, shipId)
  const target = findShip(battle, targetId)
  if (!ship || !target || !broadsideTargets(battle, ship, side).includes(target)) return battle
  const cannons = workingCannons(ship)
  const hits = countHits(cannons, dice)
  const damage = hits * CANNON_DAMAGE
  const hull = Math.max(0, target.hull - damage)
  const sunk = hull === 0
  let next = withShip(battle, { ...ship, ...markFired(side) })
  next = sunk ? withoutShip(next, target.id) : withShip(next, { ...target, hull })
  next = withLog(next, broadsideLine(ship, target, side, cannons, hits, damage, sunk))
  next = withEvent(next, { kind: 'broadside', shipId, targetId, side, from: ship.tile, to: target.tile, cannons, hits, damage, sunk })
  return withResultChecked(next)
}

/** Rolls each cannon: how many hit. */
function countHits(cannons: number, dice: SeededDice): number {
  let hits = 0
  for (let cannon = 0; cannon < cannons; cannon++) if (dice.next() < CANNON_HIT_CHANCE) hits++
  return hits
}

/** The battle log's line for a broadside, like "Corsair fires its port broadside at Red Maw: 2 of 4 cannons hit for 6 hull damage." */
function broadsideLine(ship: Ship, target: Ship, side: Broadside, cannons: number, hits: number, damage: number, sunk: boolean): string {
  const shot = `${ship.name} fires its ${side} broadside at ${target.name}: ${hits} of ${countOf(cannons, 'cannon', 'cannons')} hit for ${damage} hull damage.`
  return sunk ? `${shot} ${target.name} sinks!` : shot
}
