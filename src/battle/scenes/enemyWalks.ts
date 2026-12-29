/**
 * Enemy walks: the tiles each enemy walked through on its turn, written down
 * for the screen, like the fight scenes in scenes.ts.
 *
 * The rules move an enemy straight to where it stops. The screen then plays
 * the walk back tile by tile (src/ui/battle/board/playback.ts), before that
 * enemy's attack scene shows. To know which comes first, each walk notes the
 * number of the next fight scene at the moment it walked (`beforeScene`): it
 * plays after every scene numbered lower and before that one.
 *
 * Walks are numbered too (counting up from 1), so the screen can tell new ones
 * from ones it has played. Only the newest few are kept, so the save stays small.
 */
import type { Battle } from '../battleState'
import type { Facing } from '../board/facing'
import type { Tile } from '../grid'

export interface EnemyWalk {
  /** Counts up from 1 through the battle, so the screen can tell new walks from ones it played. */
  id: number
  /** Who walked. */
  unitId: string
  /** The tiles walked through, starting with the one it stood on and ending where it stopped. */
  path: Tile[]
  /** The way it faced before it set off (it turns left or right with each step, see facing.ts). */
  startFacing: Facing
  /** The number of the next fight scene when it walked: the walk plays just before that scene. */
  beforeScene: number
}

/** Only the newest walks are kept (a turn's worth is plenty: the screen plays them right away). */
export const WALKS_KEPT = 10

/** The walks written down so far, oldest first. A battle saved before walks were written down has none. */
export const walksOf = (battle: Pick<Battle, 'walks'>): EnemyWalk[] => {
  return battle.walks ?? []
}

/**
 * The battle with one more walk written down (the oldest dropped once there are too many).
 * A "walk" of one tile (staying put) isn't worth playing, so nothing is written then.
 */
export const recordWalk = <T extends Battle>(battle: T, unitId: string, path: Tile[], startFacing: Facing): T => {
  if (path.length < 2) return battle
  const walks = walksOf(battle)
  const walk: EnemyWalk = { id: nextWalkId(walks), unitId, path, startFacing, beforeScene: battle.nextSceneId }
  return { ...battle, walks: [...walks, walk].slice(-WALKS_KEPT) }
}

/** One more than the newest walk's number (the list is kept oldest first), or 1 for the first walk. */
const nextWalkId = (walks: EnemyWalk[]): number => {
  return (walks.at(-1)?.id ?? 0) + 1
}
