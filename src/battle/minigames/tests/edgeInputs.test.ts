/**
 * Edge inputs for the minigame judges (cast and parry; the aim and strike judges'
 * edges, a zone's very edge, NaN, endless and below 0, are in aimAttempt.test.ts and
 * strikeAttempt.test.ts beside their other rules).
 *
 * Why this file exists: the screen measures these numbers from a browser
 * clock and the mouse, so they can come out at odd values: exactly on a zone's
 * edge, 0, a tiny bit below 0, not a number (NaN), or endless (Infinity).
 * The "black screen when a ship sails" bug came from a time just below 0 that
 * no test had tried. These tests feed each judge those odd values and check it
 * still gives a sensible, finite answer.
 */
import { describe, expect, it } from 'vitest'
import { FIZZLE_MISS, TYPING_LIMIT_SECONDS } from '../../../config/castingGame'
import { judgeCast } from '../castAttempt'
import { parryMatches } from '../../attacks/parry'

/** True for a real, finite number (not NaN, not Infinity). */
const isFiniteNumber = (value: number) => Number.isFinite(value)

describe('judgeCast with edge inputs', () => {
  it('gives a finite power when the typing took 0 seconds (both clock reads in the same frame)', () => {
    const judged = judgeCast({ typingSeconds: 0, timerMiss: 0, mistyped: false }, 20)
    expect(judged.fizzled).toBe(false)
    expect(isFiniteNumber(judged.power)).toBe(true)
  })

  it('gives a finite power, not NaN, when there were no letters to type and no time passed (0 / 0)', () => {
    const judged = judgeCast({ typingSeconds: 0, timerMiss: 0, mistyped: false }, 0)
    expect(isFiniteNumber(judged.power)).toBe(true)
  })

  it('still works when typing ends exactly at the time limit, and fizzles just past it', () => {
    expect(judgeCast({ typingSeconds: TYPING_LIMIT_SECONDS, timerMiss: 0, mistyped: false }, 20).fizzled).toBe(false)
    expect(judgeCast({ typingSeconds: TYPING_LIMIT_SECONDS + 0.001, timerMiss: 0, mistyped: false }, 20).fizzled).toBe(true)
  })

  it('fizzles with the hand exactly on the zone edge', () => {
    expect(judgeCast({ typingSeconds: 5, timerMiss: FIZZLE_MISS, mistyped: false }, 20).fizzled).toBe(true)
  })

  it('counts a typing time just below 0 (a clock read early) as too slow, so it fizzles instead of breaking', () => {
    const judged = judgeCast({ typingSeconds: -0.001, timerMiss: 0, mistyped: false }, 20)
    expect(judged).toEqual({ fizzled: true, power: 0 })
  })
})

describe('parryMatches with edge inputs', () => {
  it('is false with no keys pressed, and with more keys than arrows', () => {
    expect(parryMatches(['up', 'down'], [])).toBe(false)
    expect(parryMatches(['up'], ['up', 'up'])).toBe(false)
  })

  it('ignores holes in the keys list instead of breaking (keys sent from anywhere)', () => {
    // A list with a gap in the middle: index 1 holds nothing.
    const withHole: string[] = ['up']
    withHole[2] = 'left'
    expect(parryMatches(['up', 'down', 'left'], withHole)).toBe(false)
  })
})
