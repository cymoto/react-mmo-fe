import { describe, expect, it } from 'vitest'
import { HIT_RADIUS, SECOND_SHOT_HIT_SCALE } from '../../../../../config/aimingGame'
import { aimTimeUp, hitRadius, hitsTree, isOverTarget, offCentre, relativeTo, treeBand } from '../shotChecks'

describe('whether the crosshair is over the target', () => {
  it('measures the distance from the middle of the target', () => {
    expect(offCentre({ x: 0, y: 0 })).toBe(0)
    expect(offCentre({ x: 0.3, y: -0.4 })).toBeCloseTo(0.5)
  })

  it('counts anywhere within HIT_RADIUS as over the target', () => {
    expect(isOverTarget({ x: HIT_RADIUS, y: 0 })).toBe(true)
    expect(isOverTarget({ x: 0, y: -HIT_RADIUS - 0.01 })).toBe(false)
  })
})

describe('aimTimeUp', () => {
  it('is true once the time limit has passed', () => {
    expect(aimTimeUp(4999, 5000)).toBe(false)
    expect(aimTimeUp(5000, 5000)).toBe(true)
  })
})

describe('relativeTo', () => {
  it('measures the crosshair from the target, wherever it moved to', () => {
    expect(relativeTo({ x: 0.3, y: 0.1 }, { x: 0.2, y: 0.1 })).toEqual({ x: expect.closeTo(0.1), y: expect.closeTo(0) })
  })
})

describe('the tree in front of a target in a forest', () => {
  it('covers a quarter of the target on its side', () => {
    expect(treeBand('left')).toEqual({ from: -0.5, to: -0.25 })
    expect(treeBand('right')).toEqual({ from: 0.25, to: 0.5 })
  })

  it('a shot inside the band hits the tree, outside it does not', () => {
    expect(hitsTree({ x: -0.3, y: 0 }, 'left')).toBe(true)
    expect(hitsTree({ x: -0.1, y: 0 }, 'left')).toBe(false)
    expect(hitsTree({ x: 0.4, y: 0.2 }, 'right')).toBe(true)
    expect(hitsTree({ x: 0.4, y: 0.2 }, null)).toBe(false)
  })
})

describe('hitRadius', () => {
  it('is wider on the second shot', () => {
    expect(hitRadius(false)).toBe(HIT_RADIUS)
    expect(hitRadius(true)).toBeCloseTo(HIT_RADIUS * SECOND_SHOT_HIT_SCALE)
  })
})
