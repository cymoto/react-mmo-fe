/**
 * Where the wall cannons stand on a port raid's beach wall, so the sea board can
 * draw a knocked-out one. The rules take a wall cannon off the board when it's
 * knocked out (like a sunk ship), so the screen remembers every wall cannon tile
 * it has seen; a tile it saw once with nothing on it now is a knocked-out cannon.
 * (A battle reloaded halfway only knows the cannons still standing.)
 */
import { sameTile, type Tile } from '../../../battle/grid'
import type { NavalBattle } from '../../../naval/navalBattle'
import { isWallCannon } from '../../../naval/shipKinds'

/** The tiles the battle's wall cannons stand on right now. */
export const wallCannonTiles = (battle: NavalBattle): Tile[] => {
  return battle.ships.filter(isWallCannon).map((ship) => ship.tile)
}

/** The tiles seen so far, plus any wall cannon tile in this battle not seen yet. */
export const withWallTilesSeen = (seen: readonly Tile[], battle: NavalBattle): Tile[] => {
  const fresh = wallCannonTiles(battle).filter((tile) => !seen.some((old) => sameTile(old, tile)))
  return [...seen, ...fresh]
}

/** The tiles that had a wall cannon once and have none now: the knocked-out ones. */
export const knockedOutWallTiles = (seen: readonly Tile[], battle: NavalBattle): Tile[] => {
  const standing = wallCannonTiles(battle)
  return seen.filter((tile) => !standing.some((now) => sameTile(now, tile)))
}
