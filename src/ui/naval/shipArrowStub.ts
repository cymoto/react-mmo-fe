/**
 * TEMPORARY stand-ins for the new ship-arrow rules, so this branch builds.
 *
 * Another branch adds the real functions to src/naval/movement.ts (and the
 * new move command to src/naval/commands.ts) with these same signatures. At
 * merge, the screen's imports from this file are pointed at those files and
 * this file is deleted. The bodies here are rough placeholders built on the
 * old rules (courses with a facing), not the real thing.
 */
import { sameTile, tileKey, type Tile } from '../../battle/grid'
import { nextArrowPath, type Reachable } from '../../battle/paths'
import { SHIP_CAN_REVERSE, SHIP_MOVE } from '../../config/naval'
import { runNavalCommand as runOldCommand, type NavalCommand as OldCommand } from '../../naval/commands'
import { directionBetween, oppositeOf, type Facing } from '../../naval/facing'
import { canSail } from '../../naval/movement'
import { findShip, shipAt, type NavalBattle } from '../../naval/navalBattle'
import { isOpenWater } from '../../naval/sea'
import type { Ship } from '../../naval/ships'

/** The agreed command list: a move now carries the whole path (it starts on the ship's tile). */
export type NavalCommand = Exclude<OldCommand, { kind: 'move' }> | { kind: 'move'; shipId: string; path: Tile[] }

/** Placeholder: turns a path move into the old (tile, facing) move. */
export function runNavalCommand(battle: NavalBattle, command: NavalCommand): NavalBattle {
  if (command.kind !== 'move') return runOldCommand(battle, command)
  const ship = findShip(battle, command.shipId)
  const tip = command.path[command.path.length - 1]
  if (!ship || !tip) return battle
  return runOldCommand(battle, { kind: 'move', shipId: ship.id, tile: tip, facing: facingOfPath(ship, command.path) })
}

/** The way of the path's last step, or the ship's own facing if the path is just its tile. */
export function facingOfPath(ship: Ship, path: Tile[]): Facing {
  if (path.length < 2) return ship.facing
  return directionBetween(path[path.length - 2], path[path.length - 1])
}

/** True if the path can grow by `next`: touching the tip, not straight back, open water, within SHIP_MOVE. */
export function canExtendPath(battle: NavalBattle, ship: Ship, path: Tile[], next: Tile): boolean {
  const tip = path[path.length - 1]
  if (!tip || Math.abs(tip.x - next.x) + Math.abs(tip.y - next.y) !== 1) return false
  if (!SHIP_CAN_REVERSE && directionBetween(tip, next) === oppositeOf(facingOfPath(ship, path))) return false
  const other = shipAt(battle, next)
  return path.length - 1 < SHIP_MOVE && isOpenWater(battle.sea, next) && (!other || other.id === ship.id)
}

/** Placeholder: a breadth-first search over paths, keeping the first (shortest) path found to each tile (its own tile too, like the battle grid). */
export function shipReachable(battle: NavalBattle, ship: Ship): Reachable {
  const reachable: Reachable = new Map()
  if (!canSail(battle, ship)) return reachable
  const seen = new Set<string>()
  let frontier: Tile[][] = [[ship.tile]]
  while (frontier.length > 0) {
    const next: Tile[][] = []
    for (const path of frontier) {
      const tip = path[path.length - 1]
      const key = `${tileKey(tip)}:${facingOfPath(ship, path)}`
      if (seen.has(key)) continue
      seen.add(key)
      if (!reachable.has(tileKey(tip))) reachable.set(tileKey(tip), path)
      for (const step of neighbours(tip)) if (canExtendPath(battle, ship, path, step)) next.push([...path, step])
    }
    frontier = next
  }
  return reachable
}

/** Placeholder: the main game's arrow, but a grown step must also be a legal ship step. */
export function nextShipArrow(battle: NavalBattle, ship: Ship, current: Tile[], target: Tile): Tile[] {
  const reachable = shipReachable(battle, ship)
  const next = nextArrowPath(current, target, reachable, SHIP_MOVE)
  const grewByOne = next.length === current.length + 1 && sameTile(next[next.length - 1], target)
  if (grewByOne && !canExtendPath(battle, ship, current, target)) return reachable.get(tileKey(target)) ?? current
  return next
}

function neighbours(tile: Tile): Tile[] {
  return [
    { x: tile.x, y: tile.y - 1 },
    { x: tile.x + 1, y: tile.y },
    { x: tile.x, y: tile.y + 1 },
    { x: tile.x - 1, y: tile.y },
  ]
}
