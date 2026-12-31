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
import type { TroopCounts } from '../config/troops'
import { tileKey, type BattleMap, type Tile } from './grid'
import { canFly } from './board/flying'
import { walkRangeLeft } from './board/walkRange'
import type { IceTile } from './magic/iceWall'
import type { PendingParry } from './attacks/parry'
import type { FightScene } from './scenes/scenes'
import { findReachable, type Reachable } from './board/paths'
import { blocksWalkingFor, destroyedLine, isCart, isStructure } from './board/structures'
import { isAlive, type BattleUnit, type Side } from './units'
import type { EnemyWalk } from './scenes/enemyWalks'
import { withGuardLinksChecked } from '../uniqueHeroes/combat/guardLinks'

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
  /**
   * The newest enemy walks, for the screen to play tile by tile (see scenes/enemyWalks.ts).
   * Left out until an enemy first walks (and in battles saved before walks were written down).
   */
  walks?: EnemyWalk[]
  /** Ice Wall tiles still standing, and when each melts (see iceWall.ts). They're also in the map's walls. */
  ice: IceTile[]
  /**
   * A garrison fight only (see fightSetups.ts): troops that were sent but didn't fit on the map.
   * They stay back out of harm's way and count as standing afterwards. Left out of quest battles.
   */
  reserveTroops?: TroopCounts
}

/** The log keeps only this many lines, so a long battle doesn't make the save huge. */
export const LOG_LINES_KEPT = 40

// ---------------------------------------------------------------------------
// Starting a battle
// ---------------------------------------------------------------------------

/** What every new battle needs: where it's fought, who's in it, how it starts and what the party carries. */
export interface BattleStart {
  map: BattleMap
  units: BattleUnit[]
  /** The quest events' notes on how the fight starts (see fightStart.ts). Garrison fights have none. */
  start: readonly string[]
  supplies: Supplies
  /** A garrison fight only: the troops that didn't fit on the map (see Battle.reserveTroops). */
  reserveTroops?: TroopCounts
}

/**
 * A battle on turn 1, before anyone has done anything: no log lines, fight
 * scenes, ice or parry yet. Quest battles (setup.ts) and garrison fights
 * (fightSetups.ts) both start from this, then add their opening log lines.
 */
export const startingBattle = ({ map, units, start, supplies, reserveTroops }: BattleStart): Battle => {
  const battle: Battle = {
    map,
    units,
    turn: 1,
    result: 'fighting',
    start: [...start],
    enemyPhasesDone: 0,
    parry: null,
    log: [],
    scenes: [],
    nextSceneId: 1,
    ice: [],
    supplies,
  }
  // Only a garrison fight has reserves; a quest battle leaves the field out altogether.
  return reserveTroops ? { ...battle, reserveTroops } : battle
}

/** True when nobody may act: the battle is won or lost, or the enemy turn is paused on the parry arrow game. */
export const isPausedOrOver = (battle: Battle): boolean => {
  return battle.result !== 'fighting' || Boolean(battle.parry)
}

// ---------------------------------------------------------------------------
// Finding and swapping units
// ---------------------------------------------------------------------------

/** The unit with this id, standing or fallen, or undefined if there's none. */
export const findUnit = (battle: Battle, id: string): BattleUnit | undefined => {
  return battle.units.find((unit) => unit.id === id)
}

/**
 * The battle with one unit swapped for a changed copy (matched by id). If the unit is half of Penelope's
 * Bodyguard link and the change broke it (one of them walked off or fell), the link is dropped from both
 * (see uniqueHeroes/combat/guardLinks.ts).
 */
export const replaceUnit = (battle: Battle, changed: BattleUnit): Battle => {
  const units = battle.units.map((unit) => (unit.id === changed.id ? changed : unit))
  return { ...battle, units: withGuardLinksChecked(units, changed) }
}

/** Everyone on one side who is still standing, in the order they were added to the battle. */
export const livingUnits = (battle: Battle, side: Side): BattleUnit[] => {
  return battle.units.filter((unit) => unit.side === side && isAlive(unit))
}

/** The living unit standing on a tile, if any. (Fallen units lie where they fell but don't take up the tile.) */
export const unitAt = (battle: Battle, tile: Tile): BattleUnit | undefined => {
  return battle.units.find((unit) => isAlive(unit) && tileKey(unit.tile) === tileKey(tile))
}

// ---------------------------------------------------------------------------
// The battle log
// ---------------------------------------------------------------------------

/** The battle with these lines added to the end of its log, keeping only the newest LOG_LINES_KEPT. */
export const addLog = (battle: Battle, ...lines: string[]): Battle => {
  return { ...battle, log: [...battle.log, ...lines].slice(-LOG_LINES_KEPT) }
}

// ---------------------------------------------------------------------------
// Walking
// ---------------------------------------------------------------------------

/**
 * Where a unit can walk this turn, with the path to each tile (as far as it may still walk, see walkRangeLeft).
 * It can walk through its own side but not the other side (nor through a
 * cart or door, see structures.ts), and it can't stop on a tile where someone else is standing.
 */
export const moveTargets = (battle: Battle, unit: BattleUnit, moveRange: number = walkRangeLeft(unit)): Reachable => {
  const reachable = findReachable(battle.map, unit.tile, moveRange, (tile) => isBlockedFor(battle, tile, unit), canFly(unit))
  return withoutTakenEnds(battle, reachable, unit)
}

/** True if what stands on the tile stops `unit` walking through it: someone from the other side, or a structure. */
const isBlockedFor = (battle: Battle, tile: Tile, unit: BattleUnit): boolean => {
  const standing = unitAt(battle, tile)
  return standing !== undefined && blocksWalkingFor(standing, unit)
}

/**
 * Drops the paths that end where someone other than `unit` stands: you can pass an ally, but not stop on them.
 * Standing still (the unit's own tile) is always kept, even if someone else is wrongly on that tile too,
 * so there's always at least one walk (the enemy AI picks from these and needs one).
 */
const withoutTakenEnds = (battle: Battle, reachable: Reachable, unit: BattleUnit): Reachable => {
  const ownTile = tileKey(unit.tile)
  for (const [key, path] of reachable) {
    if (key === ownTile) continue
    const standing = unitAt(battle, path[path.length - 1])
    if (standing && standing.id !== unit.id) reachable.delete(key)
  }
  return reachable
}

// ---------------------------------------------------------------------------
// Falling and winning
// ---------------------------------------------------------------------------

/** After someone loses HP: say if they fell (or, for a cart or door, broke), then check whether a side has won. */
export const afterHurt = (battle: Battle, hurt: BattleUnit): Battle => {
  const logged = isAlive(hurt) ? battle : addLog(battle, ...fallenLines(hurt))
  return withResult(logged)
}

/** What the log says when a unit falls: its fall, and for a unit that must survive, that the battle is lost. */
const fallenLines = (unit: BattleUnit): string[] => {
  return unit.mustSurvive ? [fallenLine(unit), `${unit.name} has fallen. The battle is lost.`] : [fallenLine(unit)]
}

/** "Guard 1 falls.", or for a structure "Gate door 1 is broken down." */
const fallenLine = (unit: BattleUnit): string => {
  return isStructure(unit) ? destroyedLine(unit) : `${unit.name} falls.`
}

/**
 * Lost when a unit that must survive has fallen (checked first, so falling with
 * the last enemy still loses). In a boarding battle, lost when your captain has
 * fallen and won when the enemy captain has (see BattleUnit.captain). Won when every
 * enemy has fallen. Lost when every adventurer or troop has (a door or cart left
 * standing doesn't count), or when every one of a convoy's carts is destroyed (losing
 * some of them only costs their share of the load, see map/raids/fightBattles.ts).
 * Otherwise still fighting.
 */
export const withResult = (battle: Battle): Battle => {
  if (mustSurviveFell(battle) || captainFell(battle, 'party')) return { ...battle, result: 'lost' }
  if (captainFell(battle, 'enemy')) return { ...battle, result: 'won' }
  if (livingUnits(battle, 'enemy').length === 0) return { ...battle, result: 'won' }
  if (livingFighters(battle).length === 0 || everyCartDestroyed(battle)) return { ...battle, result: 'lost' }
  return battle
}

/** The party's adventurers or troops still standing: everyone on your side but the carts and doors. */
export const livingFighters = (battle: Battle): BattleUnit[] => {
  return livingUnits(battle, 'party').filter((unit) => !isStructure(unit))
}

/** True if a unit that must survive (see BattleUnit.mustSurvive) has no HP left. */
const mustSurviveFell = (battle: Battle): boolean => {
  return battle.units.some((unit) => unit.mustSurvive === true && !isAlive(unit))
}

/** True if that side has a captain (a boarding battle) and the captain has no HP left. */
const captainFell = (battle: Battle, side: Side): boolean => {
  return battle.units.some((unit) => unit.side === side && unit.captain === true && !isAlive(unit))
}

/** True if the battle has convoy carts and none of them has any HP left. (A battle with no carts, like a defense, never loses this way.) */
const everyCartDestroyed = (battle: Battle): boolean => {
  const carts = battle.units.filter(isCart)
  return carts.length > 0 && !carts.some(isAlive)
}
