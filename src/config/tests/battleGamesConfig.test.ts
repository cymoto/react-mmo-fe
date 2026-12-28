/**
 * Checks on the config of the little games played in battle: the aiming game
 * (aimingGame.ts) and the casting game (castingGame.ts). Each "from this to
 * that" pair must be in order, or the game could never be won (or never lost).
 */
import { describe, expect, it } from 'vitest'
import { BULLSEYE_POWER, BULLSEYE_RADIUS, CROSSHAIR_REACH, CROSSHAIR_WAVES, HIT_RADIUS, TARGET_REACH_MAX } from '../aimingGame'
import {
  FAST_LETTERS_PER_SECOND,
  FIZZLE_MISS,
  INCANTATION_WORDS,
  PERFECT_MISS,
  SLOW_LETTERS_PER_SECOND,
  STRONGEST_CAST,
  TYPING_SHARE,
  WEAKEST_CAST,
  WORDS_PER_CAST,
} from '../castingGame'

describe('aiming game config', () => {
  it('has crosshair waves whose shares add up to 1, so the crosshair stays within its reach', () => {
    const total = CROSSHAIR_WAVES.reduce((sum, wave) => sum + wave.share, 0)
    expect(total).toBeCloseTo(1)
  })

  it('has a bullseye inside the hit area', () => {
    expect(BULLSEYE_RADIUS).toBeLessThan(HIT_RADIUS)
  })

  // n: "greatly reduce the baseline aim randomness, but increase baseline enemy movement". The player
  // aims with the mouse or keys now, and a shot can miss because the target moves out from under it.
  it('keeps the drift small: on its own it never takes the crosshair out of the hit ring around where it is pointed', () => {
    expect(CROSSHAIR_REACH * Math.SQRT2).toBeLessThan(HIT_RADIUS)
  })

  it('lets a nimble target slip out from under the crosshair, so a shot can miss', () => {
    expect(TARGET_REACH_MAX).toBeGreaterThan(HIT_RADIUS)
  })

  it('never makes a bullseye weaker than a plain hit', () => {
    expect(BULLSEYE_POWER).toBeGreaterThanOrEqual(1)
  })
})

describe('casting game config', () => {
  it('has enough different words for every incantation', () => {
    expect(new Set(INCANTATION_WORDS).size).toBe(INCANTATION_WORDS.length)
    expect(INCANTATION_WORDS.length).toBeGreaterThanOrEqual(WORDS_PER_CAST)
  })

  it('uses only small letters, so the player can type every word', () => {
    for (const word of INCANTATION_WORDS) expect(word).toMatch(/^[a-z]+$/)
  })

  it('keeps slow typing below fast typing', () => {
    expect(SLOW_LETTERS_PER_SECOND).toBeLessThan(FAST_LETTERS_PER_SECOND)
  })

  it('keeps a perfect stop inside the zone that fizzles', () => {
    expect(PERFECT_MISS).toBeLessThan(FIZZLE_MISS)
    // Half the circle away is as far as the hand can be.
    expect(FIZZLE_MISS).toBeLessThanOrEqual(0.5)
  })

  it('makes the weakest cast weaker than the strongest, and splits the score between typing and the timer', () => {
    expect(WEAKEST_CAST).toBeLessThan(STRONGEST_CAST)
    expect(TYPING_SHARE).toBeGreaterThanOrEqual(0)
    expect(TYPING_SHARE).toBeLessThanOrEqual(1)
  })
})
