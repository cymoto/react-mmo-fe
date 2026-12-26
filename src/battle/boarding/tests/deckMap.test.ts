import { describe, expect, it } from 'vitest'
import { DECK_MASTS, DECK_SIZE } from '../../../config/boarding'
import { SHIP_KIND_IDS } from '../../../config/port'
import { isBlocked } from '../../grid'
import { deckMap, deckSideTiles, mastColumn } from '../deckMap'

describe('deckMap', () => {
  it('is a square deck as big as the boarded ship’s kind, about 6 x 6 for a Skiff up to 10 x 10 for a Ship of the Line (n)', () => {
    expect(deckMap('skiff')).toMatchObject({ cols: 6, rows: 6, deck: true })
    expect(deckMap('transport')).toMatchObject({ cols: 6, rows: 6 })
    expect(deckMap('ship-of-the-line')).toMatchObject({ cols: 10, rows: 10 })
  })

  it('has its kind’s masts down the middle column, spread out, and nothing else in the way', () => {
    for (const kind of SHIP_KIND_IDS) {
      const map = deckMap(kind)
      expect(map.walls).toHaveLength(DECK_MASTS[kind])
      expect(map.walls.every((mast) => mast.x === mastColumn(DECK_SIZE[kind]))).toBe(true)
      expect(new Set(map.walls.map((mast) => mast.y)).size).toBe(DECK_MASTS[kind])
      expect(map.lakes).toEqual([])
      expect(map.forests).toEqual([])
    }
  })
})

describe('deckSideTiles', () => {
  const map = deckMap('escort')

  it('the left side is every open tile left of the masts, the column at the edge first, the middle rows first', () => {
    const left = deckSideTiles(map, 'left')
    expect(left[0]).toEqual({ x: 0, y: 3 })
    expect(left.every((tile) => tile.x < mastColumn(map.cols))).toBe(true)
    expect(left).toHaveLength(mastColumn(map.cols) * map.rows)
  })

  it('the right side is the rest of the open deck, from the right edge in, never a mast', () => {
    const right = deckSideTiles(map, 'right')
    expect(right[0]).toEqual({ x: map.cols - 1, y: 3 })
    expect(right.some((tile) => isBlocked(map, tile))).toBe(false)
    expect(right.length + deckSideTiles(map, 'left').length + map.walls.length).toBe(map.cols * map.rows)
  })
})
