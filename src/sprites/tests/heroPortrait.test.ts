import { describe, expect, it } from 'vitest'
import { portraitCrop, PORTRAIT_SIDE } from '../heroPortrait'
import type { SpriteLayout } from '../spriteSheets'

// A small layout like public/art/sprites/layout.json: 48 x 48 frames, the head centred at (24, 13) when idle.
const LAYOUT: SpriteLayout = {
  frame: 48,
  framesPerRow: 4,
  heroRows: ['idle'],
  enemyRows: ['idle'],
  heads: { idle: [[24, 13], [24, 13], [24, 14], [24, 14]] },
}

describe('portraitCrop', () => {
  it('draws the frame bigger than the circle, so the circle holds a PORTRAIT_SIDE square of it', () => {
    expect(portraitCrop(LAYOUT).sizePercent).toBeCloseTo((48 / PORTRAIT_SIDE) * 100)
  })

  it('centres the head across the circle and keeps the top of the hair in', () => {
    const crop = portraitCrop(LAYOUT)
    // The square starts half its width left of the head's centre, and at the top of the frame.
    expect(crop.leftPercent).toBeCloseTo((-(24 - PORTRAIT_SIDE / 2) / PORTRAIT_SIDE) * 100)
    expect(crop.topPercent).toBeCloseTo(0)
  })

  it('follows the head when a layout moves it (a hand-drawn layout with the head lower down)', () => {
    const lower = { ...LAYOUT, heads: { idle: [[24, 20]] } }
    expect(portraitCrop(lower).topPercent).toBeCloseTo((-7 / PORTRAIT_SIDE) * 100)
  })

  it('uses the usual head spot for a layout that lists no heads', () => {
    const { heads: _heads, ...noHeads } = LAYOUT
    expect(portraitCrop(noHeads)).toEqual(portraitCrop(LAYOUT))
  })
})
