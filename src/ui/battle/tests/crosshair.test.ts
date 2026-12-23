import { describe, expect, it } from 'vitest'
import { CROSSHAIR_REACH, CROSSHAIR_WAVES, HIT_RADIUS } from '../../../config/aimingGame'
import { aimTimeUp, crosshairAt, crosshairPlacement, isOverTarget, offCentre, randomCrosshairPath, type CrosshairPath } from '../crosshair'

/** Random numbers that go round a fixed list, so a test path is always the same. */
function listRandom(values: number[]): () => number {
  let next = 0
  return () => values[next++ % values.length]
}

/** Every 10 ms of the first `seconds` of a path, at normal speed. */
function pointsOver(path: CrosshairPath, seconds: number) {
  return Array.from({ length: seconds * 100 }, (_, step) => crosshairAt(path, step * 10, 1))
}

describe('randomCrosshairPath', () => {
  it('gives each axis one wave per configured wave, with its share', () => {
    const path = randomCrosshairPath(listRandom([0.5]))
    expect(path.x.map((wave) => wave.share)).toEqual(CROSSHAIR_WAVES.map((wave) => wave.share))
    expect(path.y).toHaveLength(CROSSHAIR_WAVES.length)
  })

  it('makes different paths from different random numbers', () => {
    const one = randomCrosshairPath(listRandom([0.1, 0.7, 0.3]))
    const other = randomCrosshairPath(listRandom([0.9, 0.2, 0.6]))
    expect(crosshairAt(one, 1234, 1)).not.toEqual(crosshairAt(other, 1234, 1))
  })
})

describe('crosshairAt', () => {
  const path = randomCrosshairPath(listRandom([0.13, 0.42, 0.77, 0.05, 0.91, 0.64, 0.28, 0.5]))

  it('never drifts further than CROSSHAIR_REACH from the middle on either axis', () => {
    for (const point of pointsOver(path, 20)) {
      expect(Math.abs(point.x)).toBeLessThanOrEqual(CROSSHAIR_REACH + 1e-9)
      expect(Math.abs(point.y)).toBeLessThanOrEqual(CROSSHAIR_REACH + 1e-9)
    }
  })

  it('moves smoothly: no big jump between one moment and the next, 10 ms later', () => {
    const points = pointsOver(path, 10)
    for (let i = 1; i < points.length; i++) {
      expect(Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)).toBeLessThan(0.1)
    }
  })

  it('passes over the target often, and drifts off it too', () => {
    const over = pointsOver(path, 20).filter(isOverTarget).length / 2000
    expect(over).toBeGreaterThan(0.15)
    expect(over).toBeLessThan(0.6)
  })

  it('goes half as fast at half the speed (the slow fight speed)', () => {
    expect(crosshairAt(path, 2000, 0.5)).toEqual(crosshairAt(path, 1000, 1))
  })
})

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

describe('crosshairPlacement', () => {
  it('puts the middle of the target at the middle of its picture', () => {
    expect(crosshairPlacement({ x: 0, y: 0 })).toEqual({ left: '50%', top: '50%' })
  })

  it('moves one target width per 1 across, and the same distance down (the picture is 6 wide and 7 tall)', () => {
    expect(crosshairPlacement({ x: 0.5, y: 0 }).left).toBe('100%')
    // Half a width down is 0.5 x 6/7 of the height: about 42.86% below the middle.
    expect(crosshairPlacement({ x: 0, y: 0.5 }).top).toBe('92.86%')
  })
})
