import { describe, expect, it } from 'vitest'
import { brainOf, hasTag, startingBrain } from '../brain'
import { makeTestUnit } from '../../tests/testUnit'

describe('startingBrain', () => {
  it('starts most enemies ready to attack', () => {
    expect(startingBrain(['brute'])).toEqual({ tags: ['brute'], mode: 'attacking' })
  })

  it('starts a sentry waiting in place', () => {
    expect(startingBrain(['sentry', 'assassin']).mode).toBe('waiting')
  })
})

describe('brainOf', () => {
  it('gives a unit with no brain the plain brute brain', () => {
    expect(brainOf(makeTestUnit({ ai: null }))).toEqual({ tags: [], mode: 'attacking' })
  })
})

describe('hasTag', () => {
  it("is true only for the unit's own tags", () => {
    const unit = makeTestUnit({ ai: startingBrain(['guardian', 'coward']) })
    expect(hasTag(unit, 'guardian')).toBe(true)
    expect(hasTag(unit, 'coward')).toBe(true)
    expect(hasTag(unit, 'assassin')).toBe(false)
  })

  it('is false for a unit with no brain', () => {
    expect(hasTag(makeTestUnit({ ai: null }), 'brute')).toBe(false)
  })
})
