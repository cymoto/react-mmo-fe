/**
 * How the battle board's tiles look, worked out as plain values: each tile's
 * CSS classes (terrain picture and highlight) and the gold arrow's points.
 * How the units on it look is in unitLook.ts, and their MP / Divinity bars
 * in poolBars.ts. BattleBoard.tsx only draws what these say.
 */
import type { Battle } from '../../../battle/battleState'
import { isForest, isLake, isRampart, isWall, sameTile, tileKey, type Tile } from '../../../battle/grid'
import { isIce } from '../../../battle/magic/iceWall'
import { isDoor } from '../../../battle/board/structures'

/** The highlight sets from the controls (see useBattleControls.ts) that colour the tiles. */
export interface Highlights {
  /** Tile keys an aimed spell would hit (red). */
  aimHits: Set<string>
  /** Tile keys an aimed spell can be aimed at (orange). */
  aimable: Set<string>
  /** Ids of units the current move can be used on (red for an enemy, teal for an ally). */
  targets: Set<string>
  /** Tile keys the picked adventurer can walk to (blue), keyed like reachable tiles. */
  reachable: { has(key: string): boolean }
  /** Tile keys the shown move reaches (a light tint under the targets). */
  range: Set<string>
  /** True when the shown move is cast on your own side, so its range is tinted green instead of red. */
  friendlyRange: boolean
  /** Tile keys a ranged adventurer could shoot from the tile they'd walk to (red, laid over the blue). */
  walkShots: Set<string>
}

/** Every tile, row by row (left to right, then top to bottom), the order a CSS grid fills them in. */
export const allTiles = (cols: number, rows: number): Tile[] => {
  const tiles: Tile[] = []
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) tiles.push({ x, y })
  return tiles
}

/**
 * The tile's CSS classes: its terrain picture, plus a highlight if it has one. Ice from an Ice Wall
 * is a wall too, but drawn as ice. Walls (ice and mountains) never get a highlight, since nothing
 * can stand or be aimed there.
 */
export const tileClass = (battle: Battle, highlights: Highlights, tile: Tile): string => {
  if (isIce(battle, tile)) return 'tile tile-ice'
  // On a ship's deck (a boarding battle) the walls are masts.
  if (isWall(battle.map, tile)) return battle.map.deck ? 'tile tile-mast' : 'tile tile-mountain'
  const terrain = `tile${terrainClass(battle, tile)}`
  const highlight = highlightClass(battle, highlights, tile)
  return highlight ? `${terrain} ${highlight}` : terrain
}

/**
 * The extra class for a tile's ground: a ship's deck planks, a lake, a forest, a village wall or the
 * gateway under a gate door (" tile-lake"), or "" for plains.
 */
const terrainClass = (battle: Battle, tile: Tile): string => {
  if (battle.map.deck) return ' tile-deck'
  if (isLake(battle.map, tile)) return ' tile-lake'
  if (isForest(battle.map, tile)) return ' tile-forest'
  if (isRampart(battle.map, tile)) return ' tile-rampart'
  if (isGateway(battle, tile)) return ' tile-gate'
  return ''
}

/** True where a gate door stands, or stood before it was broken down (it's an open gateway then). */
const isGateway = (battle: Battle, tile: Tile): boolean => {
  return battle.units.some((unit) => isDoor(unit) && sameTile(unit.tile, tile))
}

/**
 * Red for a target (or a tile an aimed spell would hit), green for an ally to help, orange to aim at,
 * blue to walk to (with red over it, or red alone, where a ranged adventurer could shoot from the
 * tile they'd walk to), and a light red or green tint for the rest of a move's range.
 */
export const highlightClass = (battle: Battle, highlights: Highlights, tile: Tile): string | null => {
  const key = tileKey(tile)
  if (highlights.aimHits.has(key)) return 'tile-target'
  if (highlights.aimable.has(key)) return 'tile-aim'
  // Targets are living units, or a fallen ally while Revive is being cast.
  const target = battle.units.find((unit) => highlights.targets.has(unit.id) && tileKey(unit.tile) === key)
  if (target) return target.side === 'enemy' ? 'tile-target' : 'tile-heal'
  if (highlights.walkShots.has(key)) return highlights.reachable.has(key) ? 'tile-reach-shot' : 'tile-shot'
  if (highlights.reachable.has(key)) return 'tile-reach'
  if (highlights.range.has(key)) return highlights.friendlyRange ? 'tile-range-friendly' : 'tile-range'
  return null
}

/** The SVG points of the gold arrow: the middle of each tile on the path, like "1.5,2.5 2.5,2.5". */
export const arrowPoints = (path: Tile[]): string => {
  return path.map((tile) => `${tile.x + 0.5},${tile.y + 0.5}`).join(' ')
}
