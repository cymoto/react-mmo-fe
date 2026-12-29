/**
 * The deck a boarding battle is fought on (n: "an 8x8-ish deck map").
 *
 * It's the boarded ship's deck: a square DECK_SIZE tiles a side for its kind
 * (src/config/boarding.ts), plain planks everywhere, with DECK_MASTS masts
 * spread down the middle column. A mast is a wall: nobody walks onto it, and
 * shots can't pass it (just like a mountain on land). There's nothing else on
 * a deck, so no dice are needed: the same kind of ship always has the same deck.
 *
 * The player's people start on the left of the masts, the pirates on the right
 * (whoever boarded whom), so the heroes face right like on every other map.
 */
import { DECK_MASTS, DECK_SIZE } from '../../config/boarding'
import type { ShipKind } from '../../config/port'
import { everyTile, isBlocked, type BattleMap, type Tile } from '../grid'

/** Which half of the deck: the left (the player's people) or the right (the pirates). */
export type DeckSide = 'left' | 'right'

/** The column the masts stand in: the middle one (for an even size, the first column of the right half). */
export const mastColumn = (size: number): number => {
  return Math.floor(size / 2)
}

/** The deck of a ship of this kind: planks, with its masts down the middle column. */
export const deckMap = (kind: ShipKind): BattleMap => {
  const size = DECK_SIZE[kind]
  return { cols: size, rows: size, walls: mastTiles(size, DECK_MASTS[kind]), lakes: [], forests: [], deck: true }
}

/** `count` masts down the middle column, spread evenly from top to bottom (one a row at most). */
const mastTiles = (size: number, count: number): Tile[] => {
  const masts = Math.min(count, size)
  return Array.from({ length: masts }, (_, index) => ({ x: mastColumn(size), y: Math.floor(((index + 0.5) * size) / masts) }))
}

/**
 * The open tiles of one side of the deck, in the order people take them: the column at that
 * side's edge first, working in towards the masts, and in each column the middle rows first.
 * The left side is everything left of the mast column; the right side is the rest (the free
 * tiles of the mast column too, since the right side is the bigger half).
 */
export const deckSideTiles = (map: BattleMap, side: DeckSide): Tile[] => {
  const masts = mastColumn(map.cols)
  const onSide = everyTile(map).filter((tile) => !isBlocked(map, tile) && (side === 'left' ? tile.x < masts : tile.x >= masts))
  const fromEdge = (tile: Tile) => (side === 'left' ? tile.x : map.cols - 1 - tile.x)
  const fromMiddle = (tile: Tile) => Math.abs(tile.y - (map.rows - 1) / 2)
  // sort keeps tiles that score the same in the order they came in (row by row).
  return onSide.sort((a, b) => fromEdge(a) - fromEdge(b) || fromMiddle(a) - fromMiddle(b))
}
