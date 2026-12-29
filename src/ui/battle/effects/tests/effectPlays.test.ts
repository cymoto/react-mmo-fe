import { describe, expect, it } from 'vitest'
import type { EffectPlan } from '../../../../battle/scenes/sceneEffects'
import { DODGE_OVERSHOOT, EFFECTS } from '../../../../config/effects'
import { playsFor } from '../effectPlays'
import { past, type Spots } from '../effectSpots'

/** An arrow flying straight at one target that doesn't dodge, unless a test says otherwise. */
const plan = (overrides: Partial<EffectPlan> = {}): EffectPlan => {
  return {
    effect: 'arrow',
    motion: 'travel',
    arc: false,
    launch: null,
    burst: null,
    targets: [{ unitId: 'e1', dodged: false }],
    startMs: 350,
    travelMs: 300,
    arriveMs: 650,
    burstMs: 0,
    endMs: 650,
    ...overrides,
  }
}

const spots: Spots = { launch: { x: 10, y: 20 }, actor: { x: 5, y: 25 }, targets: [{ x: 110, y: 20 }], scale: 2 }

describe('playsFor', () => {
  it('flies a shot from the launch point to the target', () => {
    const [shot] = playsFor(plan(), spots, 1)
    expect(shot).toMatchObject({ key: 'main-0', effect: 'arrow', path: [spots.launch, spots.targets[0]], delayMs: 350, durationMs: 300, loop: true })
  })

  it('scales every time by the fight speed', () => {
    const [shot] = playsFor(plan(), spots, 0.5)
    expect(shot.delayMs).toBe(175)
    expect(shot.durationMs).toBe(150)
  })

  it('flies a dodged shot on past the target, fading out', () => {
    const [shot] = playsFor(plan({ targets: [{ unitId: 'e1', dodged: true }] }), spots, 1)
    expect(shot.path[1]).toEqual(past(spots.launch, spots.targets[0]))
    expect(shot.fade).toBe(true)
    expect(shot.durationMs).toBeCloseTo(300 * (1 + DODGE_OVERSHOOT))
  })

  it('adds a launch flash, and a burst on each target that was hit', () => {
    const plays = playsFor(plan({ launch: 'muzzle-flash', burst: 'fireball-burst', burstMs: 200 }), spots, 1)
    expect(plays.map((play) => play.key)).toEqual(['launch', 'main-0', 'burst-0'])
    expect(plays[0].durationMs).toBe(EFFECTS['muzzle-flash'].ms)
    expect(plays[2]).toMatchObject({ path: [spots.targets[0]], delayMs: 650, durationMs: 200 })
  })

  it('gives a dodging target no burst', () => {
    const plays = playsFor(plan({ burst: 'fireball-burst', burstMs: 200, targets: [{ unitId: 'e1', dodged: true }] }), spots, 1)
    expect(plays.map((play) => play.key)).toEqual(['main-0'])
  })

  it('plays a landing effect on the target, but nothing on one who dodged', () => {
    expect(playsFor(plan({ motion: 'land' }), spots, 1)[0]).toMatchObject({ path: [spots.targets[0]], loop: false, durationMs: 300 })
    expect(playsFor(plan({ motion: 'land', targets: [{ unitId: 'e1', dodged: true }] }), spots, 1)).toEqual([])
  })

  it('flies a returning effect from the target back to the one acting, mirrored', () => {
    expect(playsFor(plan({ motion: 'return' }), spots, 1)[0]).toMatchObject({ path: [spots.targets[0], spots.actor], mirrored: true })
  })

  it('plays a self effect once on the one acting', () => {
    expect(playsFor(plan({ motion: 'self' }), spots, 1)).toEqual([
      { key: 'self', effect: 'arrow', path: [spots.actor], delayMs: 350, durationMs: 300, loop: false },
    ])
  })

  it('skips a target with no fighter measured on the card', () => {
    expect(playsFor(plan({ targets: [{ unitId: 'e1', dodged: false }, { unitId: 'e2', dodged: false }] }), spots, 1)).toHaveLength(1)
  })
})
