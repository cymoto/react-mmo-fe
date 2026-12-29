/**
 * The strike marker at the edges of its clock (see tests/clockTime.test.ts for why):
 * a time just under 0, not a number, exactly at the time limit, and far past it.
 */
import { describe, expect, it } from 'vitest'
import { STRIKE_DIFFICULTIES } from '../../../../../config/strikeGame'
import { momentumAt, randomMomentumPath } from '../momentumSlider'
import { randomSliderPath, sliderAt, sliderTimeUp } from '../strikeSlider'

/** Random numbers that go round a fixed list, so a test path is always the same. */
const listRandom = (values: number[]): () => number => {
  let next = 0
  return () => values[next++ % values.length]
}

describe.each([
  ['a wave marker (most weapons)', STRIKE_DIFFICULTIES.normal],
  ['a momentum marker (the great hammer)', STRIKE_DIFFICULTIES.brutal],
])('%s at the edges of its clock', (_name, difficulty) => {
  const path = randomSliderPath(listRandom([0.1, 0.9, 0.4, 0.7]), 1, difficulty)

  it.each([-0.5, -16.7, Number.NaN])('is where it starts when the time is %d', (elapsed) => {
    expect(sliderAt(path, elapsed, 1)).toBe(sliderAt(path, 0, 1))
  })

  it('stays on the bar long after the time limit', () => {
    const late = sliderAt(path, 60 * 60 * 1000, 1)
    expect(Math.abs(late)).toBeLessThanOrEqual(1)
  })
})

describe('the momentum path on its own', () => {
  const path = randomMomentumPath(listRandom([0.3, 0.6, 0.2, 0.8]))

  it('is at its start before its first step, and for a time that is not a number', () => {
    expect(momentumAt(path, -5)).toBe(path.start)
    expect(momentumAt(path, Number.NaN)).toBe(path.start)
  })
})

describe('sliderTimeUp', () => {
  it('is up exactly at the limit and after it, not just before', () => {
    expect(sliderTimeUp(999, 1000)).toBe(false)
    expect(sliderTimeUp(1000, 1000)).toBe(true)
    expect(sliderTimeUp(1e9, 1000)).toBe(true)
  })
})
