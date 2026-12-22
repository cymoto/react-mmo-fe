/**
 * Fight scenes: what the screen shows for each normal attack.
 *
 * When one unit attacks another, the screen pops up a card with the fight:
 * the attacker on the left, the defender on the right, over a background
 * picked from the terrain of the defender's tile. The attacker jumps in, and
 * then the card says how it went. (A hit on a hero who can parry is shown
 * with the arrow game inside the same card instead; see parry.ts.)
 *
 * The rules only write down what happened, as plain data on the battle. The
 * screen plays each new scene once, so they're numbered: it remembers the
 * last number it showed.
 */
import { isLake, isWall, type BattleMap, type Tile } from './grid'

/** The kind of ground under a fight, which picks the scene's background. */
export type Terrain = 'plains' | 'mountain' | 'lake'

export interface FightScene {
  /** Counts up from 1 through the battle, so the screen can tell new scenes from ones it showed. */
  id: number
  attackerId: string
  defenderId: string
  /** The ground under the defender. */
  terrain: Terrain
  /** The attack landed ('hit', for `damage`) or missed ('dodge', 0 damage). */
  outcome: 'hit' | 'dodge'
  damage: number
}

/** Only the newest scenes are kept, so a long battle doesn't make the save big. */
export const SCENES_KEPT = 10

/** What fight scenes a battle carries: the newest few, and the number the next one gets. */
export interface SceneRecord {
  scenes: FightScene[]
  nextSceneId: number
}

/** The kind of ground on a tile. */
export function terrainAt(map: BattleMap, tile: Tile): Terrain {
  if (isWall(map, tile)) return 'mountain'
  if (isLake(map, tile)) return 'lake'
  return 'plains'
}

/** The record with one more scene added (and the oldest dropped once there are too many). */
export function withScene<T extends SceneRecord>(record: T, scene: Omit<FightScene, 'id'>): T {
  const added = { ...scene, id: record.nextSceneId }
  return { ...record, scenes: [...record.scenes, added].slice(-SCENES_KEPT), nextSceneId: record.nextSceneId + 1 }
}
