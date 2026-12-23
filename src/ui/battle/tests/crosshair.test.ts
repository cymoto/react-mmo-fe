import { describe, expect, it } from 'vitest'
import {
  BRACED_MOVED_SHAKE,
  BRACED_STILL_SHAKE,
  CROSSHAIR_REACH,
  CROSSHAIR_WAVES,
  HIT_RADIUS,
  POINT_BLANK_SHAKE,
  SECOND_SHOT_HIT_SCALE,
  STEADY_MAX,
  STEADY_PER_POINT,
  TARGET_SWAY_MAX,
  TARGET_SWAY_PER_AGILITY,
} from '../../../config/aimingGame'
import type { BattleUnit } from '../../../battle/units'
import { DETERMINATION_AIM_SHAKE } from '../../../config/miracles'
import { aimShake, aimSteadiness, aimTimeUp, crosshairAt, hitsTree, hitRadius, relativeTo, swayAt, swayReach, treeBand, crosshairPlacement, isOverTarget, offCentre, randomCrosshairPath, type CrosshairPath } from '../crosshair'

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

describe('steadier hands (Wisdom for guns, Agility for bows)', () => {
  const shooter = (weapon: string, ammo: 'arrows' | 'gunpowder' | null, wisdom: number, agility: number) =>
    ({ weapon, ammo: ammo && { kind: ammo, perAttack: 1 }, resistance: wisdom, agility }) as unknown as BattleUnit

  it('Wisdom steadies a gun and Agility a bow, a little per point', () => {
    expect(aimSteadiness(shooter('musket', 'gunpowder', 5, 0))).toBeCloseTo(5 * STEADY_PER_POINT)
    expect(aimSteadiness(shooter('musket', 'gunpowder', 0, 9))).toBe(0)
    expect(aimSteadiness(shooter('hunting-bow', 'arrows', 0, 4))).toBeCloseTo(4 * STEADY_PER_POINT)
    expect(aimSteadiness(shooter('hunting-bow', 'arrows', 9, 0))).toBe(0)
  })

  it('never steadies more than STEADY_MAX, and other weapons not at all', () => {
    expect(aimSteadiness(shooter('musket', 'gunpowder', 500, 0))).toBe(STEADY_MAX)
    expect(aimSteadiness(shooter('throwing-knives', null, 9, 9))).toBe(0)
  })

  it('reads the weapon when the unit carries no ammo of its own (a garrison troop)', () => {
    expect(aimSteadiness(shooter('mortar', null, 5, 0))).toBeCloseTo(5 * STEADY_PER_POINT)
  })

  it('a steadier path drifts less far', () => {
    const shaky = randomCrosshairPath(listRandom([0.3, 0.6]))
    const steady = randomCrosshairPath(listRandom([0.3, 0.6]), 0.75)
    const furthest = (path: CrosshairPath) => Math.max(...pointsOver(path, 5).map((point) => Math.abs(point.x)))
    expect(furthest(steady)).toBeCloseTo(furthest(shaky) * 0.75)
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

  it('a steady stat makes it smaller', () => {
    expect(aimShake(unit({ agility: 5 }), farTarget)).toBeCloseTo(1 - 5 * STEADY_PER_POINT)
  })
})

describe('a nimble target sways while aimed at', () => {
  it('sways further with more Agility, up to a limit, and not at all with none', () => {
    expect(swayReach({ agility: 0 } as BattleUnit)).toBe(0)
    expect(swayReach({ agility: 4 } as BattleUnit)).toBeCloseTo(4 * TARGET_SWAY_PER_AGILITY)
    expect(swayReach({ agility: 99 } as BattleUnit)).toBe(TARGET_SWAY_MAX)
  })

  it('stays within its reach, and starts where its phase says', () => {
    const sway = { reach: 0.2, phase: 0 }
    for (let ms = 0; ms < 5000; ms += 50) expect(Math.abs(swayAt(sway, ms, 1).x)).toBeLessThanOrEqual(0.2 + 1e-9)
    expect(swayAt(sway, 0, 1).x).toBeCloseTo(0)
  })

  it('the shot is judged from the target, wherever it swayed to', () => {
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
