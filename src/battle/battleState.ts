/**
 * A battle in progress, as plain data, and the small helpers every battle rule uses.
 *
 * The battle sits inside the quest under way (see questRun.ts), so it saves
 * with the game. Rules never change a battle: they give back a new one.
 * (That's why every helper here returns a copy, built with `{ ...battle, ... }`.)
 *
 * A normal attack (`strike`) lives in strike.ts.
 */
import type { Supplies } from '../map/resources'
import { tileKey, type BattleMap, type Tile } from './grid'
import { currentMoveRange } from './haste'
import type { IceTile } from './iceWall'
import type { PendingParry } from './parry'
import type { FightScene } from './scenes'
import { findReachable, type Reachable } from './paths'
import { isAlive, type BattleUnit, type Side } from './units'

/** Still going, or how it ended. */
export type BattleResult = 'fighting' | 'won' | 'lost'

export interface Battle {
  map: BattleMap
  /** Everyone in the battle. Fallen units stay in the list with 0 HP, so the quest can see who fell. */
  units: BattleUnit[]
  /** Counts up each time it's your turn again, starting at 1. */
  turn: number
  result: BattleResult
  /** How quest events said the fight starts, like "ambush", "headstart", "shield" or "slow". */
  start: string[]
  /** How many enemy turns have happened. The "start" notes only change the first one. */
  enemyPhasesDone: number
  /** The arrow game waiting for an answer, which pauses the enemy turn (see parry.ts), or null. */
  parry: PendingParry | null
  /** What happened, oldest first, for the battle log on screen. */
  log: string[]
  /** The party's supplies (arrows, gunpowder, crystals, reverence), used up by attacks and spells (see supplies.ts). */
  supplies: Supplies
  /** The newest fight scenes, for the screen to play (see scenes.ts). */
  scenes: FightScene[]
  /** The number the next fight scene gets. */
  nextSceneId: number
  /** Ice Wall tiles still standing, and when each melts (see iceWall.ts). They're also in the map's walls. */
  ice: IceTile[]
}

/** The log keeps only this many lines, so a long battle doesn't make the save huge. */
export const LOG_LINES_KEPT = 40

// ---------------------------------------------------------------------------
// Finding and swapping units
// ---------------------------------------------------------------------------

/** The unit with this id, standing or fallen, or undefined if there's none. */
export function findUnit(battle: Battle, id: string): BattleUnit | undefined {
  return battle.units.find((unit) => unit.id === id)
}

/** The battle with one unit swapped for a changed copy (matched by id). */
export function replaceUnit(battle: Battle, changed: BattleUnit): Battle {
  return { ...battle, units: battle.units.map((unit) => (unit.id === changed.id ? changed : unit)) }
}

/** Everyone on one side who is still standing, in the order they were added to the battle. */
export function livingUnits(battle: Battle, side: Side): BattleUnit[] {
  return battle.units.filter((unit) => unit.side === side && isAlive(unit))
}

/** The living unit standing on a tile, if any. (Fallen units lie where they fell but don't take up the tile.) */
export function unitAt(battle: Battle, tile: Tile): BattleUnit | undefined {
  return battle.units.find((unit) => isAlive(unit) && tileKey(unit.tile) === tileKey(tile))
}

// ---------------------------------------------------------------------------
// The battle log
// ---------------------------------------------------------------------------

/** The battle with these lines added to the end of its log, keeping only the newest LOG_LINES_KEPT. */
export function addLog(battle: Battle, ...lines: string[]): Battle {
  return { ...battle, log: [...battle.log, ...lines].slice(-LOG_LINES_KEPT) }
}

// ---------------------------------------------------------------------------
// Walking
// ---------------------------------------------------------------------------

/**
 * Where a unit can walk this turn, with the path to each tile.
 * It can walk through its own side but not the other side, and it can't
 * stop on a tile where someone else is standing.
 */
export function moveTargets(battle: Battle, unit: BattleUnit, moveRange: number = currentMoveRange(unit)): Reachable {
  const reachable = findReachable(battle.map, unit.tile, moveRange, (tile) => isOtherSideOn(battle, tile, unit))
  return withoutTakenEnds(battle, reachable, unit)
}

/** True if someone from the other side stands on the tile (so `unit` can't walk through it). */
function isOtherSideOn(battle: Battle, tile: Tile, unit: BattleUnit): boolean {
  const standing = unitAt(battle, tile)
  return standing !== undefined && standing.side !== unit.side
}

/** Drops the paths that end where someone other than `unit` stands: you can pass an ally, but not stop on them. */
function withoutTakenEnds(battle: Battle, reachable: Reachable, unit: BattleUnit): Reachable {
  for (const [key, path] of reachable) {
    const standing = unitAt(battle, path[path.length - 1])
    if (standing && standing.id !== unit.id) reachable.delete(key)
  }
  return reachable
}

// ---------------------------------------------------------------------------
// Falling and winning
// ---------------------------------------------------------------------------

/** After someone loses HP: say if they fell, then check whether a side has won. */
export function afterHurt(battle: Battle, hurt: BattleUnit): Battle {
  const logged = isAlive(hurt) ? battle : addLog(battle, `${hurt.name} falls.`)
  return withResult(logged)
}

/** Won when every enemy has fallen, lost when every adventurer has, otherwise still fighting. */
export function withResult(battle: Battle): Battle {
  if (livingUnits(battle, 'enemy').length === 0) return { ...battle, result: 'won' }
  if (livingUnits(battle, 'party').length === 0) return { ...battle, result: 'lost' }
  return battle
}
