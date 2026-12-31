/**
 * Where the links of Penelope's Bodyguard chain go (GuardChains.tsx draws them): a short chain of
 * oval links from her to the ally she guards, at about waist height on each tile. The board's SVG is
 * measured in tiles (see PathArrow.tsx), so a point like 2.5,1.6 is the middle of tile 2,1, a little low.
 *
 * Plain data only, so it can be tested without drawing anything.
 */
import type { Tile } from '../../../battle/grid'

/** How many links the chain has between the two of them (a guess; any number from 3 up looks like a chain). */
export const CHAIN_LINKS = 6

/** How far down its tile the chain hangs: 0.5 is the middle, more is lower (about the waist). */
const WAIST = 0.62

/** One link: its middle, which way it points (degrees, along the chain), and whether it's seen side-on (every other one, like a real chain). */
export interface ChainLink {
  x: number
  y: number
  angle: number
  sideOn: boolean
}

/** A point on a tile at waist height, in tiles. */
export const waistPoint = (tile: Tile): { x: number; y: number } => {
  return { x: tile.x + 0.5, y: tile.y + WAIST }
}

/** The links from one tile's waist point to the other's, evenly spaced, each turned along the chain. */
export const chainLinks = (from: Tile, to: Tile, count = CHAIN_LINKS): ChainLink[] => {
  const start = waistPoint(from)
  const end = waistPoint(to)
  // Math.atan2 gives the line's angle in radians; times 180 / PI turns it into degrees for SVG's rotate().
  const angle = (Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI
  return Array.from({ length: count }, (_, index) => {
    // Each link sits in the middle of its own slice of the line (so none sits right on a unit's middle).
    const along = (index + 0.5) / count
    return { x: start.x + (end.x - start.x) * along, y: start.y + (end.y - start.y) * along, angle, sideOn: index % 2 === 1 }
  })
}

/** A name for one guard and ally pair that stays the same while the link holds (React keys, and telling when it broke). */
export const pairKey = (guardId: string, allyId: string): string => {
  return `${guardId}>${allyId}`
}
