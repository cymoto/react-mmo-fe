import { describe, expect, it } from 'vitest'
import type { EffectPlan } from '../../../../battle/scenes/sceneEffects'
import { DODGE_OVERSHOOT, EFFECTS, FLYING_FRAME_MS } from '../../../../config/effects'
import {
  angleOf,
  distance,
  FIGHTER_FRAME,
  flipFrames,
  flipTiming,
  middleOf,
  moveFrames,
  past,
  playsFor,
  spotsFromBoxes,
  transformAt,
  type SpritePlay,
  type Spots,
} from '../effectPlays'

/** An arrow flying straight at one target that doesn't dodge, unless a test says otherwise. */
function plan(overrides: Partial<EffectPlan> = {}): EffectPlan {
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

describe('spotsFromBoxes', () => {
  it('finds the middles of the fighters and a launch point ahead of the attacker', () => {
    const attacker = { x: 0, y: 0, width: 96, height: 96 }
    const found = spotsFromBoxes(attacker, [{ x: 200, y: 0, width: 96, height: 96 }])
    expect(found.actor).toEqual({ x: 48, y: 48 })
    expect(found.targets).toEqual([{ x: 248, y: 48 }])
    expect(found.launch.x).toBeGreaterThan(found.actor.x)
    expect(found.scale).toBe(96 / FIGHTER_FRAME)
  })

  it('never shrinks effects below one pixel per sprite pixel', () => {
    expect(spotsFromBoxes({ x: 0, y: 0, width: 10, height: 10 }, []).scale).toBe(1)
  })
})

describe('middleOf', () => {
  it('is the centre of a box', () => {
    expect(middleOf({ x: 10, y: 20, width: 30, height: 40 })).toEqual({ x: 25, y: 40 })
  })
})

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

describe('moveFrames', () => {
  const play: SpritePlay = { key: 'k', effect: 'arrow', path: [{ x: 0, y: 0 }, { x: 100, y: 0 }], delayMs: 0, durationMs: 100, loop: true }

  it('moves from the first point to the last, seen the whole way', () => {
    const frames = moveFrames(play)
    expect(frames).toEqual([
      { opacity: 1, transform: transformAt({ x: 0, y: 0 }, 0, play) },
      { opacity: 1, transform: transformAt({ x: 100, y: 0 }, 0, play) },
    ])
  })

  it('fades out at the end for a miss', () => {
    expect(moveFrames({ ...play, fade: true }).at(-1)?.opacity).toBe(0)
  })

  it('goes over a high middle point for a lobbed shot', () => {
    const frames = moveFrames({ ...play, arc: true })
    expect(frames).toHaveLength(3)
    expect(frames[1].transform).toContain('translate(50px, -')
  })
})

describe('transformAt', () => {
  it('centres the sprite on the point and turns it', () => {
    expect(transformAt({ x: 3, y: 4 }, 90, {})).toBe('translate(3px, 4px) translate(-50%, -50%) rotate(90deg)')
  })

  it('pins a beam by its left end, and flips a mirrored sprite', () => {
    expect(transformAt({ x: 3, y: 4 }, 0, { beam: true, mirrored: true })).toBe('translate(3px, 4px) translate(0, -50%) rotate(0deg) scaleX(-1)')
  })
})

describe('the flip book', () => {
  it('slides the sheet one frame width per frame', () => {
    expect(flipFrames(16, 4)).toEqual([{ backgroundPosition: '0px 0px' }, { backgroundPosition: '-64px 0px' }])
  })

  it('loops a flying effect enough times to cover its flight', () => {
    const play: SpritePlay = { key: 'k', effect: 'arrow', path: [], delayMs: 10, durationMs: FLYING_FRAME_MS * 4 * 2.5, loop: true }
    expect(flipTiming(play, 4)).toEqual({ delay: 10, duration: FLYING_FRAME_MS * 4, iterations: 3, easing: 'steps(4, end)' })
  })

  it('plays a one-off effect once over its time', () => {
    const play: SpritePlay = { key: 'k', effect: 'arrow', path: [], delayMs: 0, durationMs: 500, loop: false }
    expect(flipTiming(play, 4)).toEqual({ delay: 0, duration: 500, easing: 'steps(4, end)' })
  })
})

describe('geometry', () => {
  it('measures distances', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
  })

  it('measures angles like the screen: 0 is right, 90 is down', () => {
    expect(angleOf({ x: 0, y: 0 }, { x: 1, y: 0 })).toBe(0)
    expect(angleOf({ x: 0, y: 0 }, { x: 0, y: 1 })).toBe(90)
  })

  it('carries a missed shot on past the target along the same line', () => {
    const beyond = past({ x: 0, y: 0 }, { x: 10, y: 0 })
    expect(beyond).toEqual({ x: 10 * (1 + DODGE_OVERSHOOT), y: 0 })
  })
})
