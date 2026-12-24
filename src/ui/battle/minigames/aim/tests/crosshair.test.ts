import { describe, expect, it } from 'vitest'
import {
  BRACED_MOVED_SHAKE,
  BRACED_STILL_SHAKE,
  CROSSHAIR_REACH,
  CROSSHAIR_WAVES,
  HIT_RADIUS,
  POINT_BLANK_SHAKE,
  SECOND_SHOT_HIT_SCALE,
  SMOOTH_MAX,
  SMOOTH_PER_WISDOM,
  CROSSHAIR_SPEED_JITTER,
  FOCUS_MAX,
  FOCUS_PER_WISDOM,
  STEADY_MAX,
  STEADY_PER_POINT,
} from '../../../../../config/aimingGame'
import type { BattleUnit } from '../../../../../battle/units'
import { DETERMINATION_AIM_SHAKE } from '../../../../../config/miracles'
import {
  aimSmoothing,
  aimFocus,
  aimShake,
  aimSteadiness,
  aimTimeUp,
  crosshairAt,
  crosshairOver,
  crosshairPlacement,
  focusAt,
  hitRadius,
  hitsTree,
  isOverTarget,
  offCentre,
  randomCrosshairPath,
  relativeTo,
  treeBand,
  type CrosshairPath,
} from '../crosshair'
import { randomTargetPath, targetAt, type TargetPath } from '../targetPath'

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

describe("the shooter's steadying stat: Agility for bows, Wisdom for every other ranged weapon", () => {
  const shooter = (weapon: string, wisdom: number, agility = 0) => ({ weapon, resistance: wisdom, agility }) as unknown as BattleUnit

  it('steadies guns and knives a little per point of Wisdom', () => {
    expect(aimSteadiness(shooter('musket', 5))).toBeCloseTo(5 * STEADY_PER_POINT)
    expect(aimSteadiness(shooter('throwing-knives', 3))).toBeCloseTo(3 * STEADY_PER_POINT)
    expect(aimSteadiness(shooter('musket', 0, 9))).toBe(0)
  })

  it('steadies bows and crossbows a little per point of Agility, not Wisdom', () => {
    expect(aimSteadiness(shooter('hunting-bow', 0, 4))).toBeCloseTo(4 * STEADY_PER_POINT)
    expect(aimSteadiness(shooter('hand-crossbow', 0, 2))).toBeCloseTo(2 * STEADY_PER_POINT)
    expect(aimSteadiness(shooter('hunting-bow', 9, 0))).toBe(0)
  })

  it('smooths and focuses the crosshair a little per point of the same stat', () => {
    expect(aimSmoothing(shooter('hunting-bow', 0, 4))).toBeCloseTo(4 * SMOOTH_PER_WISDOM)
    expect(aimSmoothing(shooter('hunting-bow', 4, 0))).toBe(0)
    expect(aimFocus(shooter('musket', 4))).toBeCloseTo(4 * FOCUS_PER_WISDOM)
    expect(aimFocus(shooter('hunting-bow', 0, 4))).toBeCloseTo(4 * FOCUS_PER_WISDOM)
  })

  it('never more than the caps, so aiming stays a challenge', () => {
    expect(aimSteadiness(shooter('musket', 500))).toBe(STEADY_MAX)
    expect(aimSmoothing(shooter('musket', 500))).toBe(SMOOTH_MAX)
    expect(aimFocus(shooter('musket', 500))).toBe(FOCUS_MAX)
    expect(aimFocus(shooter('musket', -3))).toBe(0)
  })

  it('a steadier path drifts less far', () => {
    const shaky = randomCrosshairPath(listRandom([0.3, 0.6]))
    const steady = randomCrosshairPath(listRandom([0.3, 0.6]), 0.75)
    const furthest = (path: CrosshairPath) => Math.max(...pointsOver(path, 5).map((point) => Math.abs(point.x)))
    expect(furthest(steady)).toBeCloseTo(furthest(shaky) * 0.75)
  })

  it('a smoother path moves the quick waves into the big slow one and nudges speeds less', () => {
    const smooth = randomCrosshairPath(listRandom([1]), 1, { smooth: 0.5 })
    const [slow, ...quick] = smooth.x
    expect(quick.map((wave) => wave.share)).toEqual(CROSSHAIR_WAVES.slice(1).map((wave) => expect.closeTo(wave.share * 0.5)))
    expect(slow.share + quick.reduce((sum, wave) => sum + wave.share, 0)).toBeCloseTo(1)
    // random() = 1 nudges every speed up by the most: CROSSHAIR_SPEED_JITTER, halved when smoothed.
    expect(slow.perSecond).toBeCloseTo(CROSSHAIR_WAVES[0].perSecond * (1 + CROSSHAIR_SPEED_JITTER * 0.5))
  })
})

describe('focus: a wiser shooter keeps settling on the target', () => {
  const random = listRandom([0.13, 0.42, 0.77, 0.05, 0.91, 0.64, 0.28, 0.5, 0.33])

  it('with no focus the crosshair just wanders, wherever the target is', () => {
    const path = randomCrosshairPath(random)
    expect(crosshairOver(path, { x: 0.3, y: 0 }, 1234, 1)).toEqual(crosshairAt(path, 1234, 1))
  })

  it('the pull goes from 0 (wandering) up to its focus (lingering), and stays at its focus a good while', () => {
    const path = randomCrosshairPath(random, 1, { focus: 0.4 })
    const holds = Array.from({ length: 1000 }, (_, step) => focusAt(path, step * 10, 1))
    expect(Math.min(...holds)).toBe(0)
    expect(Math.max(...holds)).toBeCloseTo(0.4)
    expect(holds.filter((hold) => hold > 0.399).length / holds.length).toBeGreaterThan(0.3)
  })

  it('while lingering it is pulled that share of the way to the target', () => {
    const path = randomCrosshairPath(random, 1, { focus: 0.4 })
    const ms = Array.from({ length: 1000 }, (_, step) => step * 10).find((at) => focusAt(path, at, 1) > 0.399) ?? 0
    const target = { x: 0.2, y: -0.1 }
    const wander = crosshairAt(path, ms, 1)
    const over = crosshairOver(path, target, ms, 1)
    expect(over.x).toBeCloseTo(wander.x + (target.x - wander.x) * 0.4)
    expect(over.y).toBeCloseTo(wander.y + (target.y - wander.y) * 0.4)
  })
})

describe('time on target: a nimble target is harder, a wise shooter easier', () => {
  const seeds = [
    [0.13, 0.42, 0.77, 0.05, 0.91, 0.64, 0.28, 0.5],
    [0.71, 0.08, 0.36, 0.95, 0.22, 0.57, 0.84, 0.4],
    [0.3, 0.66, 0.12, 0.49, 0.88, 0.02, 0.6, 0.75],
  ]
  // Throwing knives: a weapon steadied by Wisdom (a bow would use Agility).
  const unit = (agility: number, wisdom: number) => ({ weapon: 'throwing-knives', agility, resistance: wisdom, tile: { x: 0, y: 0 } }) as unknown as BattleUnit

  /** The share of 20 seconds the crosshair is over the moving target, over a few paths. */
  function timeOnTarget(agility: number, wisdom: number): number {
    const shooter = unit(0, wisdom)
    let over = 0
    for (const seed of seeds) {
      const path = randomCrosshairPath(listRandom(seed), 1 - aimSteadiness(shooter), { smooth: aimSmoothing(shooter), focus: aimFocus(shooter) })
      const target: TargetPath = randomTargetPath(listRandom(seed.slice().reverse()), unit(agility, 0))
      for (let ms = 0; ms < 20000; ms += 10) {
        const at = targetAt(target, ms, 1)
        if (isOverTarget(relativeTo(crosshairOver(path, at, ms, 1), at))) over++
      }
    }
    return over / (seeds.length * 2000)
  }

  it('a nimble target is over the crosshair less of the time than a still one', () => {
    expect(timeOnTarget(6, 0)).toBeLessThan(timeOnTarget(0, 0))
  })

  it('a wise shooter is on target more of the time, but not always', () => {
    const wise = timeOnTarget(3, 15)
    expect(wise).toBeGreaterThan(timeOnTarget(3, 0) + 0.1)
    expect(wise).toBeLessThan(0.85)
  })
})

describe('aimShake: how far the crosshair drifts, as a multiplier', () => {
  const unit = (overrides: Record<string, unknown>) =>
    ({ weapon: 'hunting-bow', ammo: { kind: 'arrows', perAttack: 1 }, resistance: 0, agility: 0, moved: false, tile: { x: 0, y: 0 }, ...overrides }) as unknown as BattleUnit
  const farTarget = unit({ tile: { x: 3, y: 0 } })

  it('is 1 for a plain shot from afar', () => {
    expect(aimShake(unit({}), farTarget)).toBe(1)
  })

  it('a musket is steadier standing still and a lot shakier after walking', () => {
    const musket = { weapon: 'musket', ammo: { kind: 'gunpowder', perAttack: 1 } }
    expect(aimShake(unit(musket), farTarget)).toBeCloseTo(BRACED_STILL_SHAKE)
    expect(aimShake(unit({ ...musket, moved: true }), farTarget)).toBeCloseTo(BRACED_MOVED_SHAKE)
  })

  it('a target right next to the shooter is harder', () => {
    expect(aimShake(unit({}), unit({ tile: { x: 1, y: 0 } }))).toBeCloseTo(POINT_BLANK_SHAKE)
  })

  it('Determination (the miracle) steadies it by its own factor', () => {
    expect(aimShake(unit({ determinationTurns: 2 }), farTarget)).toBeCloseTo(DETERMINATION_AIM_SHAKE)
    expect(aimShake(unit({ determinationTurns: 0 }), farTarget)).toBe(1)
  })

  it('for a bow, Agility makes it smaller and Wisdom does not', () => {
    expect(aimShake(unit({ agility: 5 }), farTarget)).toBeCloseTo(1 - 5 * STEADY_PER_POINT)
    expect(aimShake(unit({ resistance: 5 }), farTarget)).toBe(1)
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
