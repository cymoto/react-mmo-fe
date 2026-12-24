/**
 * useCastingGame: runs the casting game on the casting card (CastCard.tsx),
 * one step after another:
 * 1. "typing": the incantation shows; the player types it. A wrong letter,
 *    or running out of time (TYPING_LIMIT_SECONDS), ends the game as a fizzle.
 * 2. "timer": the hand sweeps round the circle; Space, a click or a tap stops
 *    it. Going round TIMER_TURNS times without a stop ends it as a fizzle.
 * 3. "result": the card shows the power (or "Fizzled!") for a moment, then
 *    hands the attempt to `onDone`, which sends it to the rules.
 *
 * This hook holds the clock (performance.now, timers, animation frames, with
 * the shared clock hooks in useCardClocks.ts); the deciding is done by the
 * plain functions in castTyping.ts, castTimer.ts and castCard.ts, and by
 * judgeCast in the rules (so the card shows the same power the rules will use).
 */
import { useRef, useState } from 'react'
import { judgeCast, type CastAttempt } from '../../../../battle/castAttempt'
import { CAST_RESULT_MS, TIMER_TURN_MS, TYPING_LIMIT_SECONDS } from '../../../../config/castingGame'
import { useFightTime } from '../../../settings/settings'
import { castAttemptOf, RAN_OUT_MISS, stoppedTimer, typingFailed, type CastPhase } from './castCard'
import { handTurn, missFrom, timerRanOut, zoneTurnFrom } from './castTimer'
import { isTypingDone, lettersToType, START_TYPING, typeText, type TypingProgress } from './castTyping'
import { useFrameClock, useHandOnAfter, useTimeoutWhile } from '../useCardClocks'

// The steps live in castCard.ts (so they can be tested); passed on from here so older imports keep working.
export type { CastPhase }

/**
 * A little past the typing limit, in milliseconds, so the typing time sent is over the
 * limit and the rules fizzle it too.
 */
const TYPING_LIMIT_MS = TYPING_LIMIT_SECONDS * 1000 + 50

export interface CastingGame {
  phase: CastPhase
  /** How far the typing has got. */
  typing: TypingProgress
  /** The player typed some text (the typing box's new characters). */
  type: (text: string) => void
  /** Where the timer's middle-of-the-zone is, and where its hand is now (as turns of the circle, see castTimer.ts). */
  zone: number
  hand: number
  /** Stops the hand (Space, a click or a tap). */
  stop: () => void
  /** How long one trip of the hand round the circle takes, after the fight speed setting. */
  turnMs: number
}

export function useCastingGame(words: readonly string[], onDone: (attempt: CastAttempt) => void): CastingGame {
  const fightTime = useFightTime()
  const turnMs = TIMER_TURN_MS * fightTime
  const target = lettersToType(words)
  const [phase, setPhase] = useState<CastPhase>({ kind: 'typing' })
  const [typing, setTyping] = useState<TypingProgress>(START_TYPING)
  // Where the zone sits is only for show (the score is how far from it the hand stops), so Math.random is fine here.
  // useState with a function runs it once, when the card first appears.
  const [zone] = useState(() => zoneTurnFrom(Math.random()))
  // Refs hold values between draws without causing a redraw: when each step started (a performance.now() time, in milliseconds).
  const typingStart = useRef(performance.now())
  const timerStart = useRef(0)

  /** Ends the game: works out the power (as the rules will) and shows it. */
  const finish = (attempt: CastAttempt) => setPhase({ kind: 'result', attempt, judgement: judgeCast(attempt, target.length) })
  /** How long the player has been typing, in seconds. */
  const typingSeconds = () => (performance.now() - typingStart.current) / 1000

  /** Step 2 starts: the hand starts sweeping, and the typing time is kept for the attempt. */
  const startTimer = (seconds: number) => {
    timerStart.current = performance.now()
    setPhase({ kind: 'timer', typingSeconds: seconds })
  }

  const type = (text: string) => {
    if (phase.kind !== 'typing') return
    const next = typeText(target, typing, text)
    setTyping(next)
    if (next.mistyped) finish(typingFailed(typingSeconds(), true))
    else if (isTypingDone(target, next)) startTimer(typingSeconds())
  }

  const stop = () => {
    if (phase.kind !== 'timer') return
    const hand = handTurn(performance.now() - timerStart.current, turnMs)
    finish(stoppedTimer(phase.typingSeconds, missFrom(hand, zone)))
  }

  /** The hand went round too many times: a fizzle, with the typing time kept. */
  const handRanOut = () => {
    if (phase.kind === 'timer') finish(stoppedTimer(phase.typingSeconds, RAN_OUT_MISS))
  }

  useTimeoutWhile(phase.kind === 'typing', TYPING_LIMIT_MS, () => finish(typingFailed(typingSeconds(), false)))
  const elapsed = useFrameClock(phase.kind === 'timer', timerStart, (ms) => timerRanOut(ms, turnMs), handRanOut)
  useHandOnAfter(castAttemptOf(phase), CAST_RESULT_MS * fightTime, onDone)

  return { phase, typing, type, zone, hand: handTurn(elapsed, turnMs), stop, turnMs }
}
