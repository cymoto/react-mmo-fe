import { describe, expect, it } from 'vitest'
import {
  FAST_LETTERS_PER_SECOND,
  FIZZLE_MISS,
  PERFECT_MISS,
  SLOW_LETTERS_PER_SECOND,
  STRONGEST_CAST,
  TYPING_LIMIT_SECONDS,
  WEAKEST_CAST,
} from '../../../config/castingGame'
import { judgeCast, judgeSpellCast } from '../castAttempt'
import { incantationFor, incantationLetters } from '../incantation'
import { makeTestBattle } from '../../tests/testBattle'
import { makeTestUnit } from '../../tests/testUnit'

// 20 letters makes the speeds easy to work out.
const LETTERS = 20
const fastSeconds = LETTERS / FAST_LETTERS_PER_SECOND
const slowSeconds = LETTERS / SLOW_LETTERS_PER_SECOND

describe('judgeCast', () => {
  it('counts a missing attempt (old callers, enemy priests) as a plain 1x cast', () => {
    expect(judgeCast(undefined, LETTERS)).toEqual({ fizzled: false, power: 1 })
    expect(judgeCast(null, LETTERS)).toEqual({ fizzled: false, power: 1 })
    expect(judgeCast('fast please', LETTERS)).toEqual({ fizzled: false, power: 1 })
  })

  it('gives the strongest cast for fast typing and a perfect stop', () => {
    expect(judgeCast({ typingSeconds: fastSeconds, timerMiss: 0, mistyped: false }, LETTERS)).toEqual({ fizzled: false, power: STRONGEST_CAST })
    expect(judgeCast({ typingSeconds: fastSeconds / 2, timerMiss: PERFECT_MISS, mistyped: false }, LETTERS).power).toBe(STRONGEST_CAST)
  })

  it('gives the weakest working cast for slow typing and a stop just inside the zone', () => {
    const judged = judgeCast({ typingSeconds: slowSeconds, timerMiss: FIZZLE_MISS - 0.0001, mistyped: false }, LETTERS)
    expect(judged.fizzled).toBe(false)
    expect(judged.power).toBeCloseTo(WEAKEST_CAST, 2)
  })

  it('counts typing and the timer half each', () => {
    const fastButSloppy = judgeCast({ typingSeconds: fastSeconds, timerMiss: FIZZLE_MISS - 0.0001, mistyped: false }, LETTERS)
    expect(fastButSloppy.power).toBeCloseTo((WEAKEST_CAST + STRONGEST_CAST) / 2, 2)
    const slowButPerfect = judgeCast({ typingSeconds: slowSeconds, timerMiss: 0, mistyped: false }, LETTERS)
    expect(slowButPerfect.power).toBeCloseTo((WEAKEST_CAST + STRONGEST_CAST) / 2, 2)
  })

  it('fizzles on a wrong letter, a stop outside the zone, or typing past the time limit', () => {
    const good = { typingSeconds: fastSeconds, timerMiss: 0, mistyped: false }
    expect(judgeCast({ ...good, mistyped: true }, LETTERS).fizzled).toBe(true)
    expect(judgeCast({ ...good, timerMiss: FIZZLE_MISS }, LETTERS).fizzled).toBe(true)
    expect(judgeCast({ ...good, typingSeconds: TYPING_LIMIT_SECONDS + 1 }, LETTERS).fizzled).toBe(true)
  })

  it('treats numbers that make no sense as the worst, and a miss on the other side the same as this side', () => {
    const good = { typingSeconds: fastSeconds, timerMiss: 0, mistyped: false }
    expect(judgeCast({ ...good, timerMiss: Number.NaN }, LETTERS).fizzled).toBe(true)
    expect(judgeCast({ ...good, typingSeconds: -3 }, LETTERS).fizzled).toBe(true)
    expect(judgeCast({ ...good, typingSeconds: 'quick' }, LETTERS).fizzled).toBe(true)
    expect(judgeCast({ ...good, timerMiss: -PERFECT_MISS }, LETTERS).power).toBe(STRONGEST_CAST)
  })
})

describe('judgeSpellCast', () => {
  const mage = makeTestUnit({ id: 'a1', spells: ['firebolt', 'heal'] })
  const battle = makeTestBattle([mage])

  it('judges a spell against the letters of its own incantation', () => {
    const letters = incantationLetters(incantationFor(battle, 'a1', 'firebolt'))
    const attempt = { typingSeconds: letters / FAST_LETTERS_PER_SECOND, timerMiss: 0, mistyped: false }
    expect(judgeSpellCast(battle, mage, 'firebolt', attempt)).toEqual({ fizzled: false, power: STRONGEST_CAST })
  })

  it('leaves miracles alone: they have no casting game, so they never fizzle and stay at 1x', () => {
    expect(judgeSpellCast(battle, mage, 'heal', { typingSeconds: 1, timerMiss: 0.5, mistyped: true })).toEqual({ fizzled: false, power: 1 })
  })
})
