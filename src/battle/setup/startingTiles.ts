/**
 * Where everyone starts a quest battle: the party in two columns on the left,
 * the boss and its minions in two columns on the right, all across the middle
 * rows of the grid. (The Info tab's battle playground uses these too.)
 */
import type { Tile } from '../grid'
import { MAP_COLS, MAP_ROWS } from '../../config/terrain'
import { enemyUnit } from '../enemies/enemyUnits'
import type { BattleUnit } from '../units'

/**
 * The starting spots were laid out for a 6-row grid (rows 0 to 5). On a taller
 * grid they're moved down by this many rows, so both sides start across the middle.
 */
const ROW_SHIFT = Math.floor((MAP_ROWS - 6) / 2)

/** A starting spot: `y` is its row on the old 6-row layout, moved down to the middle of the grid. */
const spot = (x: number, y: number): Tile => {
  return { x, y: y + ROW_SHIFT }
}

/**
 * Where adventurers start, in party order: one spot for each of the MAX_PARTY
 * (8) members, plus one for the player's own character, who goes on top of them.
 * The first four stand in the front column (x 1), the next four just behind them
 * (x 0), all on the four middle rows; the ninth stands behind, one row above.
 * (The Info tab's battle playground uses these too.)
 */
const PARTY_FRONT_COLUMN = 1
const PARTY_BACK_COLUMN = 0
export const PARTY_TILES: Tile[] = [
  spot(PARTY_FRONT_COLUMN, 1),
  spot(PARTY_FRONT_COLUMN, 4),
  spot(PARTY_FRONT_COLUMN, 2),
  spot(PARTY_FRONT_COLUMN, 3),
  spot(PARTY_BACK_COLUMN, 2),
  spot(PARTY_BACK_COLUMN, 3),
  spot(PARTY_BACK_COLUMN, 1),
  spot(PARTY_BACK_COLUMN, 4),
  spot(PARTY_BACK_COLUMN, 0),
]
/** The enemies' two starting columns: the last column (the boss and some minions) and the one before it. */
const BACK_COLUMN = MAP_COLS - 1
const FRONT_COLUMN = MAP_COLS - 2
/** Where the boss starts. */
export const BOSS_TILE: Tile = spot(BACK_COLUMN, 2)
/**
 * Where minions start, in order. A battle has at most this many minions (15):
 * enough for a full party of 8's nine minions plus a few that quest events add.
 * The last four are one row above and below the old 6-row layout (rows -1 and 6),
 * which still sit inside the 16-row grid.
 */
const MINION_TILES: Tile[] = [
  spot(FRONT_COLUMN, 1),
  spot(FRONT_COLUMN, 4),
  spot(FRONT_COLUMN, 2),
  spot(FRONT_COLUMN, 3),
  spot(BACK_COLUMN, 0),
  spot(BACK_COLUMN, 5),
  spot(BACK_COLUMN, 1),
  spot(BACK_COLUMN, 4),
  spot(FRONT_COLUMN, 0),
  spot(FRONT_COLUMN, 5),
  spot(BACK_COLUMN, 3),
  spot(FRONT_COLUMN, -1),
  spot(FRONT_COLUMN, 6),
  spot(BACK_COLUMN, -1),
  spot(BACK_COLUMN, 6),
]

/**
 * These enemy kinds as minions on the minions' starting tiles ("e1", "e2"...), at this
 * challenge rating. Extra ones past the last tile stay home. (The battle playground uses it too.)
 */
export const minionsOnTiles = (kinds: readonly string[], challengeRating?: number): BattleUnit[] => {
  return kinds.slice(0, MINION_TILES.length).map((kind, index) => enemyUnit(kind, `e${index + 1}`, MINION_TILES[index], challengeRating))
}
