/**
 * Fight scenes: what the screen shows for each attack, spell and ability.
 *
 * Each one pops up a card: the one acting on the left, and everyone it
 * affected grouped on the right, each with what happened to them (hit for 5,
 * dodged, healed 8, shielded, lost 2 MP). The background comes from the
 * terrain under the first one affected. The one acting jumps in, then the
 * results show. (A hit on a hero who can parry is shown with the arrow game
 * inside the same card instead; see parry.ts.)
 *
 * The rules only write down what happened, as plain data on the battle. The
 * screen plays each new scene once, so they're numbered: it remembers the
 * last number it showed.
 */
import { determinationTurnsOf } from '../statusEffects/determination'
import { isForest, isLake, isWall, type BattleMap, type Tile } from '../grid'
import type { BattleUnit } from '../units'
import { hasFaeTrick } from '../../uniqueHeroes/combat/talents/faeStatuses'

/** The kind of ground under a fight, which picks the scene's background. */
export type Terrain = 'plains' | 'mountain' | 'lake' | 'forest' | 'deck'

/** What happened to one unit in a scene. `amount` is the HP (or MP) it lost or gained; 0 for a dodge or a shield. */
export interface SceneResult {
  unitId: string
  /**
   * 'mp' is MP lost; 'mpUp' and 'divinityUp' are MP and Divinity given back (a mana potion, holy water).
   * Vairess's Fae talents (see src/uniqueHeroes/combat/talents/): 'dusted' (Fairydust on an enemy),
   * 'sparkle' (her Sparkleshield), 'faeTrick' (her Fae trick readied) and 'blink' (she blinked).
   */
  change: 'hit' | 'dodge' | 'heal' | 'shield' | 'haste' | 'determination' | 'mp' | 'mpUp' | 'divinityUp' | 'dusted' | 'sparkle' | 'faeTrick' | 'blink'
  amount: number
  /** True on a dodge that was Vairess's Fae trick saving her from a lethal hit: the card adds a sparkle. Left out otherwise. */
  slippedAway?: boolean
  /**
   * Set when Penelope took this hit for the ally she guards (see uniqueHeroes/combat/guardLinks.ts): that
   * ally's id. The card shows the ally behind her and her jumping in front to take it. Left out otherwise.
   */
  guardedFor?: string
}

export interface FightScene {
  /** Counts up from 1 through the battle, so the screen can tell new scenes from ones it showed. */
  id: number
  /** Who acts: the attacker, the caster, or the enemy using its ability. */
  actorId: string
  /** What they do, as words after their name, like "attacks" or "casts Fireball". */
  action: string
  /** The ground under the first one affected. */
  terrain: Terrain
  results: SceneResult[]
}

/**
 * True when the scene only affected the one acting, like a Heal or Barrier cast on
 * yourself: the card then shows just them, with the effect played over them.
 */
export const isSelfOnly = (scene: Pick<FightScene, 'actorId' | 'results'>): boolean => {
  return scene.results.length > 0 && scene.results.every((result) => result.unitId === scene.actorId)
}

/** The start of a spell's scene action: "casts " + the spell's name, like "casts Fireball". */
export const CAST_ACTION_PREFIX = 'casts '

/** The scene action for casting a spell, like "casts Fireball" (sceneEffects.ts reads the name back out to pick the effect). */
export const castAction = (spellName: string): string => {
  return CAST_ACTION_PREFIX + spellName
}

/** Only the newest scenes are kept, so a long battle doesn't make the save big. */
export const SCENES_KEPT = 10

/** What a battle carries for the scenes: the newest few, the number the next one gets, and the map and units. */
export interface SceneRecord {
  map: BattleMap
  units: BattleUnit[]
  scenes: FightScene[]
  nextSceneId: number
}

/** The kind of ground on a tile. */
export const terrainAt = (map: BattleMap, tile: Tile): Terrain => {
  // On a ship's deck every fight happens on the planks (nobody can stand on a mast).
  if (map.deck) return 'deck'
  if (isWall(map, tile)) return 'mountain'
  if (isLake(map, tile)) return 'lake'
  if (isForest(map, tile)) return 'forest'
  return 'plains'
}

/**
 * Adds a scene for something `actorId` just did, by comparing the battle before and after:
 * everyone whose HP or MP went down or up, or who got a Barrier, is a result.
 * - `named` results are given as they are (a strike's own hit or dodge) and those units aren't compared.
 * - The one acting isn't a result (paying MP or healing from a siphon isn't what the scene is about),
 *   unless `actorIsTarget` (healing yourself, a bog slime regenerating).
 * Nothing is added when nobody was affected.
 */
export const withChangesScene = <T extends SceneRecord>(before: T, after: T, actorId: string, action: string, named: SceneResult[] = [], actorIsTarget = false): T => {
  const notCompared = new Set(named.map((result) => result.unitId))
  if (!actorIsTarget) notCompared.add(actorId)
  const results = [...named, ...changedUnits(before, after, notCompared)]
  if (results.length === 0) return after
  // The background is the first affected unit's tile. If it can't be found (it's no longer on the battle), plains.
  const firstAffected = after.units.find((unit) => unit.id === results[0].unitId)
  const terrain = firstAffected ? terrainAt(after.map, firstAffected.tile) : 'plains'
  return withScene(after, { actorId, action, terrain, results })
}

/** A result for every unit (apart from those in `notCompared`) whose HP, MP, Barrier, Haste or Determination changed between the two. */
const changedUnits = (before: SceneRecord, after: SceneRecord, notCompared: Set<string>): SceneResult[] => {
  return after.units.flatMap((unit) => {
    const earlier = before.units.find((other) => other.id === unit.id)
    if (!earlier || notCompared.has(unit.id)) return []
    const result = changeOf(earlier, unit)
    return result ? [result] : []
  })
}

/** What changed for one unit, or null if nothing the scene shows. */
const changeOf = (before: BattleUnit, after: BattleUnit): SceneResult | null => {
  const id = after.id
  if (wasSavedByFaeTrick(before, after)) return { unitId: id, change: 'dodge', amount: 0, slippedAway: true }
  if (after.hp < before.hp) return { unitId: id, change: 'hit', amount: before.hp - after.hp }
  if (after.hp > before.hp) return { unitId: id, change: 'heal', amount: after.hp - before.hp }
  if (after.mp < before.mp) return { unitId: id, change: 'mp', amount: before.mp - after.mp }
  if (after.barrierTurns > before.barrierTurns) return { unitId: id, change: 'shield', amount: 0 }
  if (after.hasteTurns > before.hasteTurns) return { unitId: id, change: 'haste', amount: 0 }
  if (determinationTurnsOf(after) > determinationTurnsOf(before)) return { unitId: id, change: 'determination', amount: 0 }
  return null
}

/**
 * True when Vairess's Fae trick turned a lethal hit into a dodge during this scene (a spell, a blast,
 * poison...): it was up before and is gone after, with no HP lost. (It only ever ends that way inside
 * a scene; running out happens at the start of a turn, outside any scene.) A strike says so itself.
 */
const wasSavedByFaeTrick = (before: BattleUnit, after: BattleUnit): boolean => {
  return hasFaeTrick(before) && !hasFaeTrick(after) && after.hp === before.hp
}

/** The record with one more scene added (and the oldest dropped once there are too many). */
const withScene = <T extends SceneRecord>(record: T, scene: Omit<FightScene, 'id'>): T => {
  const added = { ...scene, id: record.nextSceneId }
  return { ...record, scenes: [...record.scenes, added].slice(-SCENES_KEPT), nextSceneId: record.nextSceneId + 1 }
}
