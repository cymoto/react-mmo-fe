import { describe, expect, it } from 'vitest'
import { ENEMIES } from '../enemies'
import { atChallengeRating, isChallengeRating } from '../challengeRating'

const skeleton = ENEMIES.skeleton // HP 12, attack 3, defense 1, resistance 0
const iceWizard = ENEMIES.ice_wizard // attack 0, spell power 3
const priest = ENEMIES.bone_priest // miracle power 2

describe('atChallengeRating', () => {
  it('leaves every stat as it is at CR 1, so enemies play the same as before', () => {
    for (const stats of Object.values(ENEMIES)) expect(atChallengeRating(stats, 1)).toEqual(stats)
  })

  it('adds half the CR 1 HP for each CR above 1, rounded', () => {
    expect(atChallengeRating(skeleton, 2).hp).toBe(18)
    expect(atChallengeRating(skeleton, 3).hp).toBe(24)
    expect(atChallengeRating({ ...skeleton, hp: 9 }, 2).hp).toBe(14)
  })

  it('adds 1 attack for each CR above 1', () => {
    expect(atChallengeRating(skeleton, 3).attack).toBe(5)
  })

  it('only grows the kinds of power an enemy has', () => {
    const wizard = atChallengeRating(iceWizard, 2)
    expect(wizard.attack).toBe(0)
    expect(wizard.spellPower).toBe(4)
    expect(atChallengeRating(priest, 2).miraclePower).toBe(3)
    expect(atChallengeRating(skeleton, 2).miraclePower).toBe(0)
  })

  it('adds 1 defense and resistance every 2 CR above 1', () => {
    expect(atChallengeRating(skeleton, 2).defense).toBe(1)
    expect(atChallengeRating(skeleton, 3).defense).toBe(2)
    expect(atChallengeRating(skeleton, 3).resistance).toBe(1)
  })

  it('keeps how it moves, how far it reaches and how it dodges', () => {
    const tougher = atChallengeRating(skeleton, 5)
    expect([tougher.move, tougher.range, tougher.agility]).toEqual([skeleton.move, skeleton.range, skeleton.agility])
  })

  it('treats a CR that is below 1 or not a whole number as CR 1', () => {
    expect(atChallengeRating(skeleton, 0)).toEqual(skeleton)
    expect(atChallengeRating(skeleton, 2.5)).toEqual(skeleton)
    expect(atChallengeRating(skeleton, Number.NaN)).toEqual(skeleton)
  })
})

describe('isChallengeRating', () => {
  it('accepts whole numbers of 1 or more', () => {
    expect(isChallengeRating(1)).toBe(true)
    expect(isChallengeRating(4)).toBe(true)
    expect(isChallengeRating(0)).toBe(false)
    expect(isChallengeRating(1.5)).toBe(false)
    expect(isChallengeRating('1')).toBe(false)
  })
})
