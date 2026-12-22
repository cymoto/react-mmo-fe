import { describe, expect, it } from 'vitest'
import { brainOf, startingBrain } from '../brain'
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
