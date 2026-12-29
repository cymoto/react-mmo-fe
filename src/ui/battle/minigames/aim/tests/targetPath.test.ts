import { describe, expect, it } from 'vitest'
import {
  TARGET_DART_MAX,
  TARGET_DART_PER_AGILITY,
  TARGET_JITTER_MAX,
  TARGET_JITTER_PER_AGILITY,
  TARGET_REACH_BASE,
  TARGET_REACH_MAX,
  TARGET_REACH_PER_AGILITY,
  TARGET_SPEED_MAX,
  TARGET_SPEED_PER_AGILITY,
  TARGET_UP_DOWN,
  TARGET_WAVES,
} from '../../../../../config/aimingGame'
import type { BattleUnit } from '../../../../../battle/units'
import { randomTargetPath, targetAt, targetDartShare, targetJitter, targetReach, targetSpeed, type TargetPath } from '../targetPath'

/** Random numbers that go round a fixed list, so a test path is always the same. */
const listRandom = (values: number[]): () => number => {
  let next = 0
  return () => values[next++ % values.length]
}

const withAgility = (agility: number) => ({ agility }) as BattleUnit
const RANDOM = [0.13, 0.42, 0.77, 0.05, 0.91, 0.64, 0.28, 0.5]

/** Every 10 ms of the first `seconds` of a target's path, at normal speed. */
const pointsOver = (path: TargetPath, seconds: number) => {
  return Array.from({ length: seconds * 100 }, (_, step) => targetAt(path, step * 10, 1))
}

/** How far the target travels in `seconds`, added up step by step: a quicker target goes further. */
const travelled = (path: TargetPath, seconds: number): number => {
  const points = pointsOver(path, seconds)
  return points.slice(1).reduce((sum, point, i) => sum + Math.hypot(point.x - points[i].x, point.y - points[i].y), 0)
}

describe('how a target moves, from its Agility', () => {
  it('moves further with more Agility, from a small breath at 0 up to a limit', () => {
    expect(targetReach(withAgility(0))).toBeCloseTo(TARGET_REACH_BASE)
    expect(targetReach(withAgility(3))).toBeCloseTo(TARGET_REACH_BASE + 3 * TARGET_REACH_PER_AGILITY)
    expect(targetReach(withAgility(99))).toBe(TARGET_REACH_MAX)
  })

  it('moves faster with more Agility, up to a limit', () => {
    expect(targetSpeed(withAgility(0))).toBe(1)
    expect(targetSpeed(withAgility(2))).toBeCloseTo(1 + 2 * TARGET_SPEED_PER_AGILITY)
    expect(targetSpeed(withAgility(99))).toBe(TARGET_SPEED_MAX)
  })

  it('darts and jitters more with more Agility, up to limits, and not at all with none', () => {
    expect(targetDartShare(withAgility(0))).toBe(0)
    expect(targetDartShare(withAgility(2))).toBeCloseTo(2 * TARGET_DART_PER_AGILITY)
    expect(targetDartShare(withAgility(99))).toBe(TARGET_DART_MAX)
    expect(targetJitter(withAgility(0))).toBe(0)
    expect(targetJitter(withAgility(2))).toBeCloseTo(2 * TARGET_JITTER_PER_AGILITY)
    expect(targetJitter(withAgility(99))).toBe(TARGET_JITTER_MAX)
  })

  it('treats a negative Agility as 0', () => {
    expect(targetReach(withAgility(-4))).toBeCloseTo(TARGET_REACH_BASE)
    expect(targetSpeed(withAgility(-4))).toBe(1)
  })
})

describe('randomTargetPath', () => {
  it('a calm target only has the slow waves; a nimble one gets a darting wave too', () => {
    const calm = randomTargetPath(listRandom(RANDOM), withAgility(0))
    expect(calm.x).toHaveLength(TARGET_WAVES.length)
    const nimble = randomTargetPath(listRandom(RANDOM), withAgility(5))
    expect(nimble.x).toHaveLength(TARGET_WAVES.length + 1)
  })

  it("the waves' shares always add up to 1, so it never goes past its reach", () => {
    for (const agility of [0, 2, 6, 40]) {
      const path = randomTargetPath(listRandom(RANDOM), withAgility(agility))
      expect(path.x.reduce((sum, wave) => sum + wave.share, 0)).toBeCloseTo(1)
    }
  })
})

describe('targetAt', () => {
  it('never moves further than its reach side to side, nor TARGET_UP_DOWN of it up and down', () => {
    const path = randomTargetPath(listRandom(RANDOM), withAgility(6))
    for (const point of pointsOver(path, 20)) {
      expect(Math.abs(point.x)).toBeLessThanOrEqual(path.reach + 1e-9)
      expect(Math.abs(point.y)).toBeLessThanOrEqual(path.reach * TARGET_UP_DOWN + 1e-9)
    }
  })

  // Under 0.2 of a target size in 10 ms (it was 0.12 until n asked for faster, further-moving targets; a calm target moves far less).
  it('moves smoothly: no big jump 10 ms later, even for a very nimble target', () => {
    const points = pointsOver(randomTargetPath(listRandom(RANDOM), withAgility(40)), 10)
    for (let i = 1; i < points.length; i++) {
      expect(Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y)).toBeLessThan(0.2)
    }
  })

  it('a nimble target covers far more ground than a slow one', () => {
    const slow = travelled(randomTargetPath(listRandom(RANDOM), withAgility(0)), 10)
    const nimble = travelled(randomTargetPath(listRandom(RANDOM), withAgility(6)), 10)
    expect(nimble).toBeGreaterThan(slow * 10)
  })

  it('goes half as fast at half the speed (the slow fight speed)', () => {
    const path = randomTargetPath(listRandom(RANDOM), withAgility(4))
    expect(targetAt(path, 2000, 0.5)).toEqual(targetAt(path, 1000, 1))
  })
})
