import { describe, expect, it } from 'vitest'
import { menuSpanOf, popupPlacement } from '../menuPlacement'

// A 10 x 10 board, and a menu 3 tiles wide and 3 tiles tall, for every test below.
const span = { cols: 3, rows: 3 }

describe('popupPlacement', () => {
  it('sits to the right of a unit in the left half, level with its top', () => {
    expect(popupPlacement({ x: 1, y: 1 }, 10, 10)).toEqual({ side: 'right', style: { left: '20%', top: '10%' } })
  })

  it('sits to the left of a unit in the right half, and grows upward in the bottom half', () => {
    expect(popupPlacement({ x: 8, y: 7 }, 10, 10)).toEqual({ side: 'left', style: { right: '20%', bottom: '20%' } })
  })

  it('stays put when the targeted tile is not under the menu', () => {
    // The menu covers columns 2-4 and rows 1-3; the target is on column 5.
    expect(popupPlacement({ x: 1, y: 1 }, 10, 10, { x: 5, y: 1 }, span).side).toBe('right')
  })

  it('moves to the other side of the unit when the targeted tile is under the menu', () => {
    // The unit is on column 3 (left half), so the menu would cover columns 4-6; the target is on column 4.
    expect(popupPlacement({ x: 3, y: 1 }, 10, 10, { x: 4, y: 1 }, span)).toEqual({ side: 'left', style: { right: '70%', top: '10%' } })
  })

  it('moves to the right side for a unit in the right half', () => {
    // The unit is on column 6, so the menu would cover columns 3-5; the target is on column 5, two rows up.
    expect(popupPlacement({ x: 6, y: 7 }, 10, 10, { x: 5, y: 5 }, span)).toEqual({ side: 'right', style: { left: '70%', bottom: '20%' } })
  })

  it('grows the other way up or down when the other side has no room on the board', () => {
    // On column 1 there's only one column to the left, too narrow for a 3-wide menu, so it flips from growing down to growing up.
    expect(popupPlacement({ x: 1, y: 4 }, 10, 10, { x: 2, y: 5 }, span)).toEqual({ side: 'right', style: { left: '20%', bottom: '50%' } })
  })

  it('stays put when no other place would keep the target clear and fit on the board', () => {
    // A tiny 4 x 4 board: nowhere else fits a 3 x 3 menu.
    expect(popupPlacement({ x: 0, y: 0 }, 4, 4, { x: 1, y: 0 }, span)).toEqual(popupPlacement({ x: 0, y: 0 }, 4, 4))
  })
})

describe('menuSpanOf', () => {
  it('counts how many tiles the menu covers each way, rounding up', () => {
    // 100 x 90 pixels over 40-pixel tiles: 2.5 tiles wide and 2.25 tall, so it reaches into 3 of each.
    expect(menuSpanOf({ width: 100, height: 90 }, { width: 40, height: 40 })).toEqual({ cols: 3, rows: 3 })
  })

  it('covers at least one tile, even before the menu has been measured', () => {
    expect(menuSpanOf({ width: 0, height: 0 }, { width: 40, height: 40 })).toEqual({ cols: 1, rows: 1 })
  })
})
