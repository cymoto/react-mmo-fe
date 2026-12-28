import { describe, expect, it } from 'vitest'
import { pointerAimPoint } from '../pointerAim'

// The target's box on the screen: 60 px wide and 70 tall (6 by 7), its top left at (100, 200), so its middle is (130, 235).
const box = { left: 100, top: 200, width: 60, height: 70 }
const still = { x: 0, y: 0 }

describe('pointerAimPoint: where the mouse is, in target sizes from the target spot', () => {
  it('is the middle when the mouse is on the middle of a target that has not moved', () => {
    expect(pointerAimPoint({ x: 130, y: 235 }, box, still)).toEqual({ x: 0, y: 0 })
  })

  it('counts one box width as 1 target size, across and down alike', () => {
    expect(pointerAimPoint({ x: 160, y: 235 }, box, still)).toEqual({ x: 0.5, y: 0 })
    expect(pointerAimPoint({ x: 130, y: 205 }, box, still)).toEqual({ x: 0, y: -0.5 })
  })

  it('measures from the target spot, not from where the target has slid to', () => {
    // The target slid half a size right (30 px), so its box is drawn 30 px further right, but its spot hasn't moved.
    const slid = { ...box, left: 130 }
    expect(pointerAimPoint({ x: 130, y: 235 }, slid, { x: 0.5, y: 0 })).toEqual({ x: 0, y: 0 })
    expect(pointerAimPoint({ x: 160, y: 235 }, slid, { x: 0.5, y: 0 })).toEqual({ x: 0.5, y: 0 })
  })

  it('takes a slide down into account the same way (one target size down is one box width)', () => {
    const slid = { ...box, top: 230 }
    expect(pointerAimPoint({ x: 130, y: 235 }, slid, { x: 0, y: 0.5 })).toEqual({ x: 0, y: 0 })
  })
})
