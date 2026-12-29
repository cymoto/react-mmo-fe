/**
 * Edge inputs for the minigame judges (cast, aim, strike, parry).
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
import { BULLSEYE_POWER, BULLSEYE_RADIUS, HIT_RADIUS } from '../../../config/aimingGame'
import { GREEN_HALF_WIDTH, GREEN_POWER, RED_POWER, YELLOW_HALF_WIDTH, YELLOW_POWER } from '../../../config/strikeGame'
import { judgeCast } from '../castAttempt'
import { judgeAim } from '../aimAttempt'
import { judgeStrike } from '../strikeAttempt'
import { parryMatches } from '../../attacks/parry'
import { makeTestUnit } from '../../tests/testUnit'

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

describe('judgeAim with edge inputs', () => {
  const archer = makeTestUnit({ attackRange: 3 })

  it('hits with the crosshair exactly on the edge of the target, and is a bullseye exactly on the bullseye edge', () => {
    expect(judgeAim(archer, { offCentre: HIT_RADIUS }).missed).toBe(false)
    expect(judgeAim(archer, { offCentre: BULLSEYE_RADIUS }).power).toBe(BULLSEYE_POWER)
  })

  it('misses on NaN, endless and just-below-0 distances, with a finite power', () => {
    for (const offCentre of [Number.NaN, Infinity, -Infinity, -0.0001]) {
      const judged = judgeAim(archer, { offCentre })
      expect(judged.missed).toBe(true)
      expect(isFiniteNumber(judged.power)).toBe(true)
    }
  })

  it('takes 0 (dead centre) as a bullseye', () => {
    expect(judgeAim(archer, { offCentre: 0 }).power).toBe(BULLSEYE_POWER)
  })
})

describe('judgeStrike with edge inputs', () => {
  const swordsman = makeTestUnit({ attackRange: 1 })

  it('puts a stop exactly on a zone edge in the inner zone', () => {
    expect(judgeStrike(swordsman, { position: GREEN_HALF_WIDTH }).power).toBe(GREEN_POWER)
    expect(judgeStrike(swordsman, { position: -GREEN_HALF_WIDTH }).power).toBe(GREEN_POWER)
    expect(judgeStrike(swordsman, { position: YELLOW_HALF_WIDTH }).power).toBe(YELLOW_POWER)
  })

  it('counts the very ends of the bar, past the ends, NaN and -Infinity as red', () => {
    for (const position of [1, -1, 1.5, -1.5, Number.NaN, -Infinity]) {
      expect(judgeStrike(swordsman, { position }).power).toBe(RED_POWER)
    }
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
