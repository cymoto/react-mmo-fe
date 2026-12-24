import { describe, expect, it } from 'vitest'
import { BULLSEYE_POWER, BULLSEYE_RADIUS, HIT_RADIUS, SECOND_SHOT_HIT_SCALE, SECOND_SHOT_POWER } from '../../../config/aimingGame'
import { judgeAim, needsAim } from '../aimAttempt'
import { makeTestUnit } from '../../tests/testUnit'

const archer = makeTestUnit({ attackRange: 2 })
const swordsman = makeTestUnit({ attackRange: 1 })
const enemyArcher = makeTestUnit({ side: 'enemy', attackRange: 3 })

describe('needsAim', () => {
  it('is true for an adventurer whose attack reaches further than 1 (a bow, musket, mortar...)', () => {
    expect(needsAim(archer)).toBe(true)
    expect(needsAim(makeTestUnit({ attackRange: 10, minAttackRange: 5 }))).toBe(true)
  })

  it('is false for a melee attack, and for enemies (they don’t play the aiming game)', () => {
    expect(needsAim(swordsman)).toBe(false)
    expect(needsAim(enemyArcher)).toBe(false)
  })
})

describe('judgeAim', () => {
  it('counts a missing aim (old callers, anyone without the aiming game) as a plain hit at 1x', () => {
    expect(judgeAim(archer, undefined)).toEqual({ missed: false, power: 1 })
    expect(judgeAim(archer, null)).toEqual({ missed: false, power: 1 })
    expect(judgeAim(archer, 'right on')).toEqual({ missed: false, power: 1 })
  })

  it('hits at 1x with the crosshair over the target', () => {
    expect(judgeAim(archer, { offCentre: HIT_RADIUS })).toEqual({ missed: false, power: 1 })
    expect(judgeAim(archer, { offCentre: BULLSEYE_RADIUS + 0.01 })).toEqual({ missed: false, power: 1 })
  })

  it('gives a bullseye in the middle a little more power', () => {
    expect(judgeAim(archer, { offCentre: 0 })).toEqual({ missed: false, power: BULLSEYE_POWER })
    expect(judgeAim(archer, { offCentre: BULLSEYE_RADIUS })).toEqual({ missed: false, power: BULLSEYE_POWER })
  })

  it('misses with the crosshair off the target', () => {
    expect(judgeAim(archer, { offCentre: HIT_RADIUS + 0.01 })).toEqual({ missed: true, power: 0 })
    expect(judgeAim(archer, { offCentre: 3 })).toEqual({ missed: true, power: 0 })
  })

  it('counts numbers that make no sense (or none) as a miss', () => {
    expect(judgeAim(archer, {}).missed).toBe(true)
    expect(judgeAim(archer, { offCentre: Number.NaN }).missed).toBe(true)
    expect(judgeAim(archer, { offCentre: -0.1 }).missed).toBe(true)
    expect(judgeAim(archer, { offCentre: 'centre' }).missed).toBe(true)
    expect(judgeAim(archer, { offCentre: Infinity }).missed).toBe(true)
  })

  it('leaves melee attacks alone: a sword swing hits the same whatever the aim says', () => {
    expect(judgeAim(swordsman, { offCentre: 3 })).toEqual({ missed: false, power: 1 })
    expect(judgeAim(swordsman, { offCentre: 0 })).toEqual({ missed: false, power: 1 })
  })
})

describe('the second shot (after the first one missed)', () => {
  it('is easier to hit: a wider ring counts', () => {
    const justOutside = HIT_RADIUS * 1.01
    expect(judgeAim(archer, { offCentre: justOutside }).missed).toBe(true)
    expect(judgeAim(archer, { offCentre: justOutside, second: true }).missed).toBe(false)
    expect(judgeAim(archer, { offCentre: HIT_RADIUS * SECOND_SHOT_HIT_SCALE * 1.01, second: true }).missed).toBe(true)
  })

  it('does less damage, and has no bullseye', () => {
    expect(judgeAim(archer, { offCentre: 0, second: true })).toEqual({ missed: false, power: SECOND_SHOT_POWER })
    expect(SECOND_SHOT_POWER).toBeLessThan(1)
  })
})

describe('a tree in the way (the target stands in a forest)', () => {
  it('a shot that hits the tree is blocked, even dead centre', () => {
    expect(judgeAim(archer, { offCentre: 0, hitTree: true })).toEqual({ missed: true, power: 0, tree: true })
    expect(judgeAim(archer, { offCentre: 0, second: true, hitTree: true }).missed).toBe(true)
  })
})
