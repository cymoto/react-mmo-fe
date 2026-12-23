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
 * This hook holds the clock (performance.now, timers, animation frames); the
 * deciding is done by the plain functions in castTyping.ts, castTimer.ts and
 * castCard.ts, and by judgeCast in the rules (so the card shows the same power
 * the rules will use).
 */
import { useEffect, useRef, useState } from 'react'
import { judgeCast, type CastAttempt, type CastJudgement } from '../../battle/castAttempt'
import { CAST_RESULT_MS, TIMER_TURN_MS, TYPING_LIMIT_SECONDS } from '../../config/castingGame'
import { useFightTime } from '../settings'
import { stoppedTimer, typingFailed } from './castCard'
import { handTurn, missFrom, timerRanOut, zoneTurnFrom } from './castTimer'
import { isTypingDone, lettersToType, START_TYPING, typeText, type TypingProgress } from './castTyping'

/** The step the game is on. */
export type CastPhase =
  | { kind: 'typing' }
  | { kind: 'timer'; typingSeconds: number }
  | { kind: 'result'; attempt: CastAttempt; judgement: CastJudgement }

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
  // Refs hold values between draws without causing a redraw: when each step started, in milliseconds.
  const typingStart = useRef(performance.now())
  const timerStart = useRef(0)

  /** Ends the game: works out the power (as the rules will) and shows it. */
  const finish = (attempt: CastAttempt) => setPhase({ kind: 'result', attempt, judgement: judgeCast(attempt, target.length) })
  const typingSeconds = () => (performance.now() - typingStart.current) / 1000

  const type = (text: string) => {
    if (phase.kind !== 'typing') return
    const next = typeText(target, typing, text)
    setTyping(next)
    if (next.mistyped) finish(typingFailed(typingSeconds(), true))
    else if (isTypingDone(target, next)) startTimer(typingSeconds())
  }

  const startTimer = (seconds: number) => {
    timerStart.current = performance.now()
    setPhase({ kind: 'timer', typingSeconds: seconds })
  }

  const stop = () => {
    if (phase.kind !== 'timer') return
    const hand = handTurn(performance.now() - timerStart.current, turnMs)
    finish(stoppedTimer(phase.typingSeconds, missFrom(hand, zone)))
  }

  useTypingLimit(phase, () => finish(typingFailed(typingSeconds(), false)))
  const elapsed = useTimerClock(phase, timerStart, turnMs, (seconds) => finish(stoppedTimer(seconds, 0.5)))
  useResultThenDone(phase, CAST_RESULT_MS * fightTime, onDone)

  return { phase, typing, type, zone, hand: handTurn(elapsed, turnMs), stop, turnMs }
}

/** While typing, a timer ends the game once TYPING_LIMIT_SECONDS have gone by. */
function useTypingLimit(phase: CastPhase, onTimeUp: () => void): void {
  const timeUp = useLatest(onTimeUp)
  const typing = phase.kind === 'typing'
  useEffect(() => {
    if (!typing) return
    // A little past the limit, so the typing time sent is over it and the rules fizzle it too.
    const timer = setTimeout(() => timeUp.current(), TYPING_LIMIT_SECONDS * 1000 + 50)
    return () => clearTimeout(timer)
  }, [typing, timeUp])
}

/**
 * While the timer runs, redraws every animation frame (about 60 times a second) so the hand
 * moves, and ends the game if the hand goes round too many times. Gives back the milliseconds
 * since the timer started.
 */
function useTimerClock(phase: CastPhase, start: { current: number }, turnMs: number, onRanOut: (typingSeconds: number) => void): number {
  const [elapsed, setElapsed] = useState(0)
  const ranOut = useLatest(onRanOut)
  const typingSeconds = phase.kind === 'timer' ? phase.typingSeconds : null
  useEffect(() => {
    if (typingSeconds === null) return
    let frame = 0
    // requestAnimationFrame asks the browser to call `tick` just before it next paints the screen.
    const tick = () => {
      const now = performance.now() - start.current
      if (timerRanOut(now, turnMs)) return ranOut.current(typingSeconds)
      setElapsed(now)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [typingSeconds, start, turnMs, ranOut])
  return elapsed
}

/** Once the result shows, waits `ms`, then hands the attempt on (once). */
function useResultThenDone(phase: CastPhase, ms: number, onDone: (attempt: CastAttempt) => void): void {
  const done = useLatest(onDone)
  const attempt = phase.kind === 'result' ? phase.attempt : null
  useEffect(() => {
    if (!attempt) return
    const timer = setTimeout(() => done.current(attempt), ms)
    return () => clearTimeout(timer)
  }, [attempt, ms, done])
}

/** A ref that always holds the newest value, so a timer set earlier calls the newest function. */
function useLatest<T>(value: T): { current: T } {
  const ref = useRef(value)
  ref.current = value
  return ref
}
