/**
 * A battle in progress, as plain data, and the small helpers every battle rule uses.
 *
 * The battle sits inside the quest under way (see questRun.ts), so it saves
 * with the game. Rules never change a battle: they give back a new one.
 */
import { blockDamage } from './barrier'
import type { Supplies } from '../map/resources'
import type { SeededDice } from '../core/random'
import { onHit } from './abilities'
import { resolveAttack } from './combat'
import { tileKey, type BattleMap, type Tile } from './grid'
import { currentMoveRange } from './haste'
import type { IceTile } from './iceWall'
import type { PendingParry } from './parry'
import { withChangesScene, type FightScene } from './scenes'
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

export function findUnit(battle: Battle, id: string): BattleUnit | undefined {
  return battle.units.find((unit) => unit.id === id)
}

/** The battle with one unit swapped for a changed copy (matched by id). */
export function replaceUnit(battle: Battle, changed: BattleUnit): Battle {
  return { ...battle, units: battle.units.map((unit) => (unit.id === changed.id ? changed : unit)) }
}

export function livingUnits(battle: Battle, side: Side): BattleUnit[] {
  return battle.units.filter((unit) => unit.side === side && isAlive(unit))
}

/** The living unit standing on a tile, if any. */
export function unitAt(battle: Battle, tile: Tile): BattleUnit | undefined {
  return battle.units.find((unit) => isAlive(unit) && tileKey(unit.tile) === tileKey(tile))
}

export function addLog(battle: Battle, ...lines: string[]): Battle {
  return { ...battle, log: [...battle.log, ...lines].slice(-LOG_LINES_KEPT) }
}

/**
 * Where a unit can walk this turn, with the path to each tile.
 * It can walk through its own side but not the other side, and it can't
 * stop on a tile where someone else is standing.
 */
export function moveTargets(battle: Battle, unit: BattleUnit, moveRange: number = currentMoveRange(unit)): Reachable {
  const isOtherSide = (tile: Tile) => unitAt(battle, tile)?.side !== undefined && unitAt(battle, tile)!.side !== unit.side
  const reachable = findReachable(battle.map, unit.tile, moveRange, isOtherSide)
  for (const [key, path] of reachable) {
    const standing = unitAt(battle, path[path.length - 1])
    if (standing && standing.id !== unit.id) reachable.delete(key)
  }
  return reachable
}

/**
 * One unit's normal attack on another: roll for a dodge, take off the damage,
 * write it in the log, and see if the battle is over.
 * `showScene` adds a fight scene for the screen (see scenes.ts); a hit that the
 * parry card already showed passes false, so it isn't shown twice.
 */
export function strike(battle: Battle, attackerId: string, targetId: string, dice: SeededDice, halved = false, showScene = true): Battle {
  const attacker = findUnit(battle, attackerId)!
  const target = findUnit(battle, targetId)!
  const { dodged, damage: rolled } = resolveAttack(attacker, target, dice, halved, battle.map)
  // A Barrier on the target takes some off (see barrier.ts).
  const damage = dodged ? 0 : blockDamage(target, rolled)
  const after = dodged ? addLog(battle, `${target.name} dodges ${attacker.name}.`) : landHit(battle, attacker, target, damage)
  if (!showScene) return after
  // The target's own result, then anyone a boulder's splash or a chill also caught.
  const own = { unitId: targetId, change: dodged ? 'dodge' : 'hit', amount: damage } as const
  return withChangesScene(battle, after, attackerId, 'attacks', [own])
}

/** The hit lands: take off the damage, log it, see who fell, then any ability the attacker has adds to it. */
function landHit(battle: Battle, attacker: BattleUnit, target: BattleUnit, damage: number): Battle {
  const hurt = { ...target, hp: Math.max(0, target.hp - damage) }
  const logged = addLog(replaceUnit(battle, hurt), `${attacker.name} hits ${target.name} for ${damage}.`)
  // A special enemy's ability may add to the hit (a boulder's splash, a siphon, a chill).
  return onHit(afterHurt(logged, hurt), attacker, hurt, damage)
}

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
