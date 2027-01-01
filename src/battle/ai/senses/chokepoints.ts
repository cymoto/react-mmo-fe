/**
 * Chokepoints: narrow gaps a guardian can stand in to keep the adventurers
 * away from its frail allies, like holding a bridge or a mountain pass.
 *
 * A tile is a chokepoint when both of these are true:
 * 1. It's narrow: at most CHOKEPOINT_MAX_OPEN_SIDES of its four sides can be
 *    walked onto (the rest are mountains, lakes, ice or the map edge).
 * 2. It matters: if the tile were blocked, some adventurer's walk to a
 *    protected ally would get at least CHOKEPOINT_MIN_DETOUR steps longer,
 *    or be cut off completely. That means the tile lies on every shortest
 *    way from that adventurer to that ally, so it's truly "in between".
 *
 * To test point 2 we just pretend the tile is a mountain and count the steps
 * again (breadth-first search, see paths.ts). Only narrow tiles that lie on
 * a shortest walk get this check (see walksThrough), so it stays quick on
 * the big maps too.
 *
 * Only terrain counts here, not units: a gap stays a gap even while a
 * guardian stands in it. Ice Wall's ice is part of the map's walls, so a gap
 * filled with ice is no gap at all.
 *
 * Everything here is pure: it only reads the map and the units.
 */
import { CHOKEPOINT_MAX_OPEN_SIDES, CHOKEPOINT_MIN_DETOUR } from '../../../config/ai'
import type { Battle } from '../../battleState'
import { everyTile, isBlocked, neighbors, sameTile, tileKey, type BattleMap, type Tile } from '../../grid'
import { stepsToEverywhere } from '../../board/paths'
import type { BattleUnit } from '../../units'
import { livingPlayers, protectedAllies } from './sides'
import { stepCounter } from './steps'
import { isFreeFor } from './reach'

/** A chokepoint, and how many adventurer-to-ally walks it cuts (more is a better place to stand). */
export interface Chokepoint {
  tile: Tile
  walksCut: number
}

/** How many of the tile's four sides can be walked onto. The map edge counts as closed. */
export const openSides = (map: BattleMap, tile: Tile): number => {
  return neighbors(map, tile).filter((next) => !isBlocked(map, next)).length
}

/**
 * Every chokepoint between the `heroes` and the `allies` (any hero to any
 * ally), in map order: row by row from the top, left to right.
 */
export const findChokepoints = (map: BattleMap, heroes: Tile[], allies: Tile[]): Chokepoint[] => {
  const walks = walksBetween(map, heroes, allies)
  if (walks.length === 0) return []
  const occupied = [...heroes, ...allies]
  const isOccupied = (tile: Tile) => occupied.some((other) => sameTile(other, tile))
  return narrowTiles(map)
    .filter((tile) => !isOccupied(tile))
    .map((tile) => ({ tile, walksCut: walksCutBy(map, tile, walksThrough(walks, tile)) }))
    .filter((point) => point.walksCut > 0)
}

/**
 * The chokepoint this guardian should hold, or null if there's none worth
 * holding (then it guards the usual way).
 *
 * It leaves out gaps it can't walk to and gaps another unit already stands
 * in (like a second guardian). Of the rest it takes the one that cuts off
 * the most walks, then the one it can get to in the fewest steps.
 */
export const chokepointToHold = (battle: Battle, guardian: BattleUnit): Tile | null => {
  const stepsFromGuardian = stepCounter(battle, guardian.tile)
  const choices = chokepointsFor(battle, guardian).filter((point) => canTake(battle, guardian, stepsFromGuardian, point))
  if (choices.length === 0) return null
  return [...choices].sort(mostWalksCutThenNearest(stepsFromGuardian))[0].tile
}

/** The chokepoints between the living adventurers and the allies this guardian protects. */
const chokepointsFor = (battle: Battle, guardian: BattleUnit): Chokepoint[] => {
  const heroes = livingPlayers(battle).map((hero) => hero.tile)
  const allies = protectedAllies(battle, guardian).map((ally) => ally.tile)
  return findChokepoints(battle.map, heroes, allies)
}

/** True if the guardian can walk to the gap at all, and nobody else stands in it. */
const canTake = (battle: Battle, guardian: BattleUnit, stepsFromGuardian: (to: Tile) => number, point: Chokepoint): boolean => {
  return stepsFromGuardian(point.tile) < Infinity && isFreeFor(battle, point.tile, guardian)
}

/**
 * Sorts chokepoints best first: most walks cut, then the shortest walk for
 * the guardian. (Only reachable gaps get sorted, so the step counts are real
 * numbers and subtracting them is safe.)
 */
const mostWalksCutThenNearest = (stepsFromGuardian: (to: Tile) => number): (a: Chokepoint, b: Chokepoint) => number => {
  return (a, b) => b.walksCut - a.walksCut || stepsFromGuardian(a.tile) - stepsFromGuardian(b.tile)
}

/**
 * One adventurer's walk to one ally: where it starts, where it ends, how many
 * steps it takes now, and the steps from each end to every tile (kept so we
 * can tell which tiles lie on a shortest way between them, see walksThrough).
 */
interface Walk {
  from: Tile
  to: Tile
  steps: number
  stepsFromStart: Map<string, number>
  stepsFromEnd: Map<string, number>
}

/** Every walk from a hero to an ally that's possible at all (walls can shut some off). */
const walksBetween = (map: BattleMap, heroes: Tile[], allies: Tile[]): Walk[] => {
  // One search from each ally, shared by every hero's walk to it.
  const fromAllies = allies.map((ally) => stepsToEverywhere(map, ally))
  const walks: Walk[] = []
  for (const from of heroes) {
    const stepsFromStart = stepsToEverywhere(map, from)
    allies.forEach((to, index) => {
      const count = stepsFromStart.get(tileKey(to))
      if (count !== undefined) walks.push({ from, to, steps: count, stepsFromStart, stepsFromEnd: fromAllies[index] })
    })
  }
  return walks
}

/**
 * The walks that `tile` lies on a shortest way of: the steps from the start to
 * the tile plus the steps from the tile to the end add up to the walk's steps.
 * Blocking any other tile leaves that walk's shortest way open (no detour), so
 * only these walks need the slow "pretend it's a mountain" check. On a big map
 * that skips most tiles, which keeps the enemies' turn quick.
 */
const walksThrough = (walks: Walk[], tile: Tile): Walk[] => {
  const key = tileKey(tile)
  return walks.filter((walk) => (walk.stepsFromStart.get(key) ?? Infinity) + (walk.stepsFromEnd.get(key) ?? Infinity) === walk.steps)
}

/** How many of the walks get at least CHOKEPOINT_MIN_DETOUR steps longer (or impossible) with `tile` blocked. */
const walksCutBy = (map: BattleMap, tile: Tile, walks: Walk[]): number => {
  if (walks.length === 0) return 0 // nothing to cut, so skip the searches
  const stepsWithTileBlocked = cachedStepsBetween(withMountainOn(map, tile))
  const detour = (walk: Walk) => stepsWithTileBlocked(walk.from, walk.to) - walk.steps
  return walks.filter((walk) => detour(walk) >= CHOKEPOINT_MIN_DETOUR).length
}

/**
 * Steps from one tile to another on `map` (Infinity if there's no way).
 * Several walks often start from the same hero, so each starting tile's
 * breadth-first search is done once and kept.
 */
const cachedStepsBetween = (map: BattleMap): (from: Tile, to: Tile) => number => {
  const searchesByStart = new Map<string, Map<string, number>>() // starting tile's key -> its breadth-first search
  return (from, to) => {
    const start = tileKey(from)
    if (!searchesByStart.has(start)) searchesByStart.set(start, stepsToEverywhere(map, from))
    return searchesByStart.get(start)!.get(tileKey(to)) ?? Infinity
  }
}

/** The walkable tiles with few open sides: gaps and corridors. */
const narrowTiles = (map: BattleMap): Tile[] => {
  return everyTile(map).filter((tile) => !isBlocked(map, tile) && openSides(map, tile) <= CHOKEPOINT_MAX_OPEN_SIDES)
}

/** A copy of the map with one more mountain, to see what happens if a tile were blocked. */
const withMountainOn = (map: BattleMap, tile: Tile): BattleMap => {
  return { ...map, walls: [...map.walls, tile] }
}
