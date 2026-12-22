/**
 * Small questions the AI asks about the battle: who's on which side, and
 * how many steps apart things are. Kept here so the other AI files read simply.
 */
import { livingUnits, type Battle } from '../battleState'
import { tileKey, type Tile } from '../grid'
import { stepsToEverywhere } from '../paths'
import type { BattleUnit } from '../units'
import { hasTag } from './brain'

/** The adventurers still standing: the units human players control. */
export function livingPlayers(battle: Battle): BattleUnit[] {
  return livingUnits(battle, 'party')
}

/** The living units on the same side as `unit`, not counting itself. */
export function livingAllies(battle: Battle, unit: BattleUnit): BattleUnit[] {
  return livingUnits(battle, unit.side).filter((other) => other.id !== unit.id)
}

/**
 * A function that says how many steps it takes to walk from `from` to any
 * tile, going around walls. Tiles that can't be reached at all count as Infinity.
 */
export function stepCounter(battle: Battle, from: Tile): (to: Tile) => number {
  const steps = stepsToEverywhere(battle.map, from)
  return (to) => steps.get(tileKey(to)) ?? Infinity
}

/**
 * Compares two numbers for sorting, smaller first. Unlike `a - b`, it also
 * works when both are Infinity (Infinity - Infinity is NaN, which breaks sorting).
 */
export function compareNumbers(a: number, b: number): number {
  if (a === b) return 0
  return a < b ? -1 : 1
}

/** The fewest steps from a tile to any living adventurer. */
export function stepsToNearestPlayer(battle: Battle, tile: Tile): number {
  const fromTile = stepCounter(battle, tile)
  return Math.min(...livingPlayers(battle).map((player) => fromTile(player.tile)))
}

/**
 * The allies a guardian protects: anyone on its side tagged "vulnerable",
 * plus anyone who fights from a distance (archers, riflemen, mages), since
 * they're frail up close (unless they're guardians themselves). The
 * guardian never counts itself.
 */
export function protectedAllies(battle: Battle, unit: BattleUnit): BattleUnit[] {
  const isRangedNonGuardian = (ally: BattleUnit) => ally.attackRange >= 2 && !hasTag(ally, 'guardian')
  return livingAllies(battle, unit).filter((ally) => hasTag(ally, 'vulnerable') || isRangedNonGuardian(ally))
}
