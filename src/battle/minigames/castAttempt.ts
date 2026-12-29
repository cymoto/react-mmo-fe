/**
 * Judging a cast: how well the player did at the casting game (typing the
 * incantation, then stopping the circle timer), turned into the spell's power,
 * or a fizzle. The game and its numbers are in src/config/castingGame.ts.
 *
 * The screen runs the game and measures it; the rules only get the plain
 * numbers (a CastAttempt) with the cast command. Since a command can come
 * from anywhere, every number is checked here: anything that makes no sense
 * counts as the worst it could be. No attempt at all (old callers, enemy
 * priests) is a plain cast at 1x, as before the casting game.
 * (The power is put on the damage by poweredAmount in combat.ts.)
 */
import {
  FAST_LETTERS_PER_SECOND,
  FIZZLE_MISS,
  PERFECT_MISS,
  SLOW_LETTERS_PER_SECOND,
  STRONGEST_CAST,
  TYPING_LIMIT_SECONDS,
  TYPING_SHARE,
  WEAKEST_CAST,
} from '../../config/castingGame'
import type { Battle } from '../battleState'
import { incantationFor, incantationLetters } from './incantation'
import { SPELLS, type SpellId } from '../magic/spells'
import type { BattleUnit } from '../units'

/** What the screen measured while the player cast a spell. */
export interface CastAttempt {
  /** Seconds from the words showing up to the last letter typed (or to giving up). */
  typingSeconds: number
  /** How far the timer's hand stopped from the middle of the zone, as a share of the circle: 0 is dead centre, 0.5 the opposite side. */
  timerMiss: number
  /** True if a wrong letter was typed. */
  mistyped: boolean
}

/** How a cast went: fizzled (nothing happens, nothing is paid), or how strong it is (its damage is multiplied by `power`). */
export interface CastJudgement {
  fizzled: boolean
  power: number
}

/** A cast with no casting game: it works, at 1x. */
const PLAIN_CAST: CastJudgement = { fizzled: false, power: 1 }

/**
 * How the caster's cast of this spell went. Miracles have no casting game,
 * so they're always a plain cast. A spell is judged against its incantation's letters.
 */
export const judgeSpellCast = (battle: Battle, caster: BattleUnit, spell: SpellId, attempt: unknown): CastJudgement => {
  if (SPELLS[spell].school !== 'spell') return PLAIN_CAST
  return judgeCast(attempt, incantationLetters(incantationFor(battle, caster.id, spell)))
}

/** How a cast went, from what the screen sent (`attempt`, checked here) and how many letters there were to type. */
export const judgeCast = (attempt: unknown, letters: number): CastJudgement => {
  if (!attempt || typeof attempt !== 'object') return PLAIN_CAST
  const { typingSeconds, timerMiss, mistyped } = readAttempt(attempt as Partial<CastAttempt>)
  if (mistyped || typingSeconds > TYPING_LIMIT_SECONDS || timerMiss >= FIZZLE_MISS) return { fizzled: true, power: 0 }
  const score = TYPING_SHARE * typingScore(letters / typingSeconds) + (1 - TYPING_SHARE) * timerScore(timerMiss)
  return { fizzled: false, power: roundToHundredths(WEAKEST_CAST + (STRONGEST_CAST - WEAKEST_CAST) * score) }
}

/**
 * The attempt's numbers, made safe: a typing time that isn't a number of seconds counts
 * as forever (too slow), and a miss that isn't a number counts as the far side of the circle.
 * Only a real `true` counts as mistyped.
 */
const readAttempt = (raw: Partial<CastAttempt>): CastAttempt => {
  const seconds = raw.typingSeconds
  const miss = raw.timerMiss
  return {
    typingSeconds: typeof seconds === 'number' && Number.isFinite(seconds) && seconds >= 0 ? seconds : Infinity,
    // A miss either side of the middle is the same; it can never be more than half the circle.
    timerMiss: typeof miss === 'number' && Number.isFinite(miss) ? Math.min(Math.abs(miss), 0.5) : 0.5,
    mistyped: raw.mistyped === true,
  }
}

/** Typing speed as a score from 0 (SLOW_LETTERS_PER_SECOND or slower) to 1 (FAST_LETTERS_PER_SECOND or faster). */
const typingScore = (lettersPerSecond: number): number => {
  return between0And1((lettersPerSecond - SLOW_LETTERS_PER_SECOND) / (FAST_LETTERS_PER_SECOND - SLOW_LETTERS_PER_SECOND))
}

/** The timer's stop as a score from 0 (at the edge of the zone) to 1 (within PERFECT_MISS of the middle). */
const timerScore = (miss: number): number => {
  return between0And1((FIZZLE_MISS - miss) / (FIZZLE_MISS - PERFECT_MISS))
}

/**
 * The value kept between 0 and 1: anything below 0 becomes 0, anything above 1 becomes 1.
 * Not a number at all (NaN, from 0 letters in 0 seconds) counts as 0, the worst score,
 * because Math.min and Math.max pass NaN straight through.
 */
const between0And1 = (value: number): number => {
  if (Number.isNaN(value)) return 0
  return Math.min(1, Math.max(0, value))
}

/** 1.2345 becomes 1.23, so the power reads nicely ("1.23x") and the screen and the rules show the same. */
const roundToHundredths = (value: number): number => {
  return Math.round(value * 100) / 100
}
