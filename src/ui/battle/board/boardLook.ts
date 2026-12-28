/**
 * How the battle board looks, worked out as plain values: each tile's CSS
 * classes (terrain picture and highlight), each unit's classes and box, and
 * which units are drawn at all. BattleBoard.tsx only draws what these say.
 */
import { hasBarrier } from '../../../battle/statusEffects/barrier'
import type { Battle } from '../../../battle/battleState'
import { isForest, isLake, isRampart, isWall, sameTile, tileKey, type Tile } from '../../../battle/grid'
import { isIce } from '../../../battle/magic/iceWall'
import { SPELLS } from '../../../battle/magic/spells'
import { isDoor, isStructure } from '../../../battle/board/structures'
import type { BattleUnit } from '../../../battle/units'
import { isDrawnFacingRight } from '../../../sprites/unitSprites'
import { facingOf } from '../../../battle/board/facing'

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
export function allTiles(cols: number, rows: number): Tile[] {
  const tiles: Tile[] = []
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) tiles.push({ x, y })
  return tiles
}

/**
 * The tile's CSS classes: its terrain picture, plus a highlight if it has one. Ice from an Ice Wall
 * is a wall too, but drawn as ice. Walls (ice and mountains) never get a highlight, since nothing
 * can stand or be aimed there.
 */
export function tileClass(battle: Battle, highlights: Highlights, tile: Tile): string {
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
function terrainClass(battle: Battle, tile: Tile): string {
  if (battle.map.deck) return ' tile-deck'
  if (isLake(battle.map, tile)) return ' tile-lake'
  if (isForest(battle.map, tile)) return ' tile-forest'
  if (isRampart(battle.map, tile)) return ' tile-rampart'
  if (isGateway(battle, tile)) return ' tile-gate'
  return ''
}

/** True where a gate door stands, or stood before it was broken down (it's an open gateway then). */
function isGateway(battle: Battle, tile: Tile): boolean {
  return battle.units.some((unit) => isDoor(unit) && sameTile(unit.tile, tile))
}

/**
 * Red for a target (or a tile an aimed spell would hit), green for an ally to help, orange to aim at,
 * blue to walk to (with red over it, or red alone, where a ranged adventurer could shoot from the
 * tile they'd walk to), and a light red or green tint for the rest of a move's range.
 */
export function highlightClass(battle: Battle, highlights: Highlights, tile: Tile): string | null {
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

/**
 * True for an ally who has fallen, on a tile nobody stands on now (only they can be revived, see revive.ts).
 * A broken door or cart isn't one: it's gone, and the gateway it stood in is open.
 */
export function isLyingAlly(battle: Battle, unit: BattleUnit): boolean {
  const someoneThere = battle.units.some((other) => other.hp > 0 && tileKey(other.tile) === tileKey(unit.tile))
  return unit.side === 'party' && !isStructure(unit) && unit.hp <= 0 && !someoneThere
}

/** The units drawn on the board: everyone standing, and fallen allies lying where nobody stands. */
export function unitsOnBoard(battle: Battle): BattleUnit[] {
  return battle.units.filter((unit) => unit.hp > 0 || isLyingAlly(battle, unit))
}

/**
 * Which party slot (0 to 3) an adventurer is in, which picks their colour when they have no armor
 * picture. -1 for an enemy (enemies don't use it).
 */
export function partyIndexOf(battle: Battle, unitId: string): number {
  return battle.units.filter((unit) => unit.side === 'party').findIndex((unit) => unit.id === unitId)
}

/**
 * A unit's CSS classes on the board: red-tinted for an enemy, gold-ringed while picked (or while
 * being parried at), grey once it has acted, faded once fallen, and glowing under a Barrier.
 * A cart or door gets "unit-structure", and a unit whose picture faces the other way from where
 * it looks now gets "unit-flipped" (see isFlipped).
 */
export function unitClasses(battle: Battle, unit: BattleUnit, selectedId: string | undefined): string {
  const classes = ['unit', unit.side === 'enemy' ? 'unit-enemy' : '']
  if (selectedId === unit.id || battle.parry?.targetId === unit.id) classes.push('unit-selected')
  // A cart or door is always "done" (it never acts), so it isn't greyed out: it gets its own look instead.
  if (isStructure(unit)) classes.push('unit-structure')
  else if (unit.side === 'party' && unit.acted && unit.hp > 0) classes.push('unit-done')
  // The picture is mirrored when the unit looks the other way from how it's drawn (see isFlipped).
  if (isFlipped(unit)) classes.push('unit-flipped')
  // A fallen ally lies faded where they fell, so Revive can be cast on them.
  if (unit.hp <= 0) classes.push('unit-fallen')
  // A teal glow around anyone with a Barrier miracle up (see barrier.ts).
  if (hasBarrier(unit)) classes.push('unit-barrier')
  return classes.join(' ')
}

/**
 * True when the unit's picture has to be mirrored: it looks one way on the board (its facing, see
 * src/battle/board/facing.ts) but its picture is drawn looking the other. Heroes, troops and bandits
 * are drawn facing right and monsters facing left (see isDrawnFacingRight), so a hero who walked
 * left is flipped, and so is a bandit at the start (enemies start facing left). Carts and doors never flip.
 */
export function isFlipped(unit: BattleUnit): boolean {
  if (isStructure(unit)) return false
  const drawnFacing = isDrawnFacingRight(unit) ? 'right' : 'left'
  return facingOf(unit) !== drawnFacing
}

/** Where a unit's box sits on the board, as CSS percents of the board's size (so the board can be any width). */
export function unitBox(tile: Tile, cols: number, rows: number): { left: string; top: string; width: string; height: string; padding: string } {
  return { left: `${(tile.x * 100) / cols}%`, top: `${(tile.y * 100) / rows}%`, width: `${100 / cols}%`, height: `${100 / rows}%`, padding: unitPadding(cols) }
}

/** How much of a tile, on each side, is left empty round a unit's sprite (0.02 = 2%). Small, so the sprite fills its tile. */
const UNIT_PADDING_SHARE = 0.02

/**
 * The little gap round a unit's sprite, as CSS padding. CSS works out a % padding from the whole
 * board's width (the box the unit sits in), not the unit's own, so the gap is a share of one tile
 * divided out by the number of columns. (A fixed "1% 2%" in the CSS used to be wider than half a
 * tile on a 30-wide board, which left the sprites no room at all, so none showed.)
 */
function unitPadding(cols: number): string {
  const share = `${(100 / cols) * UNIT_PADDING_SHARE}%`
  return `${share} ${share}`
}

/**
 * Different for every parry, so each gets a fresh prompt: within one enemy turn each attacker
 * goes once, and the enemies still to act get fewer each time. (The log can't be used: it stops
 * growing once it holds LOG_LINES_KEPT lines.) Only called while a parry is waiting.
 */
export function parryKey(battle: Battle): string {
  const { attackerId, targetId, enemiesLeft } = battle.parry!
  return `${battle.turn}-${attackerId}-${targetId}-${enemiesLeft.length}`
}

/** The SVG points of the gold arrow: the middle of each tile on the path, like "1.5,2.5 2.5,2.5". */
export function arrowPoints(path: Tile[]): string {
  return path.map((tile) => `${tile.x + 0.5},${tile.y + 0.5}`).join(' ')
}

/** The two pools a caster spends: MP for spells, Divinity for miracles. */
export type Pool = 'mp' | 'divinity'

/** One thin bar under a unit: which pool it shows (blue MP or gold Divinity) and how full it is, 0 to 100. */
export interface PoolBar {
  pool: Pool
  percent: number
}

/**
 * The MP and Divinity bars drawn under a unit, MP first. A unit only gets the MP bar if it knows
 * a spell, and the Divinity bar if it knows a miracle, and each bar shows only while that pool
 * is below its max (so a full caster's sprite isn't cluttered).
 */
export function poolBars(unit: BattleUnit): PoolBar[] {
  const bars: PoolBar[] = []
  if (knowsSchool(unit, 'spell') && isBelowMax(unit.mp, unit.maxMp)) bars.push({ pool: 'mp', percent: percentOf(unit.mp, unit.maxMp) })
  if (knowsSchool(unit, 'miracle') && isBelowMax(unit.divinity, unit.maxDivinity)) {
    bars.push({ pool: 'divinity', percent: percentOf(unit.divinity, unit.maxDivinity) })
  }
  return bars
}

/** True if the unit knows at least one spell ('spell') or one miracle ('miracle'). */
function knowsSchool(unit: BattleUnit, school: 'spell' | 'miracle'): boolean {
  return unit.spells.some((id) => SPELLS[id].school === school)
}

/** True when a pool has room to fill: it has a max at all, and isn't at it. */
function isBelowMax(value: number, max: number): boolean {
  return max > 0 && value < max
}

/** How full a pool is, as a percent (0 to 100). */
function percentOf(value: number, max: number): number {
  return (Math.max(0, value) * 100) / max
}
