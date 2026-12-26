/**
 * Small questions the AI asks about the battle: who's on which side, who
 * fights from a distance, and how many steps apart things are. Kept here so
 * the other AI files read simply.
 */
import { livingFighters, livingUnits, type Battle } from '../../battleState'
import { tileKey, type BattleMap, type Tile } from '../../grid'
import { stepsToEverywhere } from '../../board/paths'
import { isCart, isDoor } from '../../board/structures'
import type { BattleUnit } from '../../units'
import { hasTag } from '../brain'

/**
 * The adventurers (or troops) still standing: the units human players control.
 * A convoy's cart and a village's doors are on the players' side too, but
 * they aren't people, so they're left out here (see livingCarts and livingDoors).
 */
export function livingPlayers(battle: Battle): BattleUnit[] {
  return livingFighters(battle)
}

/** A convoy's carts that are still in one piece (none outside an ambush). Enemies go for them first (see targeting.ts). */
export function livingCarts(battle: Battle): BattleUnit[] {
  return livingUnits(battle, 'party').filter(isCart)
}

/** A village's gate doors still standing. Enemies break them when they can't reach anyone (see targeting.ts). */
export function livingDoors(battle: Battle): BattleUnit[] {
  return livingUnits(battle, 'party').filter(isDoor)
}

/**
 * What an enemy most wants to hit: the convoy's cart (if there is one),
 * then the adventurers. Gate doors aren't here: an enemy only goes for a
 * door when it can't get at any of these (see targeting.ts).
 */
export function livingCartsAndPlayers(battle: Battle): BattleUnit[] {
  return [...livingCarts(battle), ...livingPlayers(battle)]
}

/** The living units on the same side as `unit`, not counting itself. */
export function livingAllies(battle: Battle, unit: BattleUnit): BattleUnit[] {
  return livingUnits(battle, unit.side).filter((other) => other.id !== unit.id)
}

/** True for a unit that hits from further than the tile next to it: archers, riflemen, mages. */
export function isRanged(unit: BattleUnit): boolean {
  return unit.attackRange >= 2
}

/**
 * A function that says how many steps it takes to walk from `from` to any
 * tile, going around walls. Tiles that can't be reached at all count as Infinity.
 *
 * Only the map counts here, not units. The walk is worked out once, up
 * front (one breadth-first search, see paths.ts), so asking about many
 * tiles afterwards is cheap.
 */
export function stepCounter(battle: Battle, from: Tile): (to: Tile) => number {
  const steps = stepsToEverywhere(battle.map, from)
  return (to) => steps.get(tileKey(to)) ?? Infinity
}

/** The fewest steps from a tile to any living adventurer (Infinity if none is left, or none can be reached). */
export function stepsToNearestPlayer(battle: Battle, tile: Tile): number {
  return nearestPlayerCounter(battle)(tile)
}

/**
 * Like stepsToNearestPlayer, for asking about many tiles: one search from
 * each adventurer is done up front (walking is the same both ways, so steps
 * from them to a tile are steps from the tile to them), and each question
 * after that is just a few lookups. On a big map that's far quicker than a
 * new search for every tile.
 */
export function nearestPlayerCounter(battle: Battle): (tile: Tile) => number {
  const fromEachPlayer = livingPlayers(battle).map((player) => stepCounter(battle, player.tile))
  return (tile) => Math.min(...fromEachPlayer.map((stepsFrom) => stepsFrom(tile)))
}

/**
 * The allies a guardian protects: anyone on its side tagged "vulnerable",
 * plus anyone who fights from a distance (archers, riflemen, mages), since
 * they're frail up close (unless they're guardians themselves). The
 * guardian never counts itself.
 */
export function protectedAllies(battle: Battle, unit: BattleUnit): BattleUnit[] {
  return livingAllies(battle, unit).filter((ally) => hasTag(ally, 'vulnerable') || isRangedNonGuardian(ally))
}

/** A ranged ally that isn't a guardian itself (a ranged guardian looks after itself). */
function isRangedNonGuardian(ally: BattleUnit): boolean {
  return isRanged(ally) && !hasTag(ally, 'guardian')
}

/** Every tile on the map, row by row from the top, left to right in each row. */
export function everyTile(map: BattleMap): Tile[] {
  const tiles: Tile[] = []
  for (let y = 0; y < map.rows; y++) {
    for (let x = 0; x < map.cols; x++) tiles.push({ x, y })
  }
  return tiles
}
