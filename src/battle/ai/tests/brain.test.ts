import { describe, expect, it } from 'vitest'
import { behaviourLines, brainOf, hasTag, startingBrain } from '../brain'
import { makeTestUnit } from '../../tests/testUnit'

describe('startingBrain', () => {
  it('starts most enemies ready to attack', () => {
    expect(startingBrain(['brute'])).toEqual({ tags: ['brute'], mode: 'attacking' })
  })

  it('starts a sentry waiting in place', () => {
    expect(startingBrain(['sentry', 'assassin']).mode).toBe('waiting')
  })

  it('remembers the archetype it was given', () => {
    expect(startingBrain(['hunter'], 'raider')).toEqual({ archetype: 'raider', tags: ['hunter'], mode: 'attacking' })
  })

  it('leaves the archetype out when it has none, like a brain from an old save', () => {
    expect(startingBrain(['hunter'])).not.toHaveProperty('archetype')
  })
})

describe('behaviourLines', () => {
  it('names the archetype for the unit popup', () => {
    const drake = makeTestUnit({ side: 'enemy', ai: startingBrain(['hunter'], 'raider') })
    expect(behaviourLines(drake)).toEqual([{ label: 'Behaves', value: 'Mobile, Attacks Weak, Single Target' }])
  })

  it('is empty for a unit with no archetype (an adventurer, or an enemy from an old save)', () => {
    expect(behaviourLines(makeTestUnit({ ai: null }))).toEqual([])
    expect(behaviourLines(makeTestUnit({ side: 'enemy', ai: startingBrain(['hunter']) }))).toEqual([])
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
