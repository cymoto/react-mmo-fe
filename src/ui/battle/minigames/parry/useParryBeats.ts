/**
 * useParryBeats: runs the parry arrow game's clocks (ParryPrompt.tsx draws it,
 * ParryCard in FightCard.tsx holds it).
 *
 * Each beat goes: the attacker winds up (`windupMs`), then one arrow shows and
 * gets its window to be pressed. The game answers once: when every arrow is
 * pressed, on the first wrong one, or when an arrow's window closes (with
 * whatever was pressed so far, which is too few to block the hit).
 *
 * The deciding (which arrow shows, when the answer is done) is done by the
 * plain functions in parryBeats.ts; this hook only holds the beat and the timers.
 */
import { useEffect, useRef, useState } from 'react'
import type { ParryArrow } from '../../../../battle/attacks/parry'
import { useFightTime } from '../../../settings/settings'
import { arrowWindowMs, finishedAnswer, firstBeat, pressArrow, showArrow, type ParryBeat } from './parryBeats'

/** What the game gives the card: where it is, what a press does, and how long an arrow's window lasts (for its bar). */
export interface ParryBeats {
  beat: ParryBeat
  press: (arrow: ParryArrow) => void
  windowMs: number
}

export const useParryBeats = (arrows: ParryArrow[], onAnswer: (keys: ParryArrow[]) => void, windupMs: number): ParryBeats => {
  const windowMs = arrowWindowMs(useFightTime())
  const [beat, setBeat] = useState(firstBeat)
  // Refs hold values between renders without causing a re-render. They let the
  // timers see the newest beat, and stop a second answer being sent.
  const beatRef = useRef(beat)
  const answered = useRef(false)

  /** Moves the game on to `next` (in the ref straight away, for timers and quick presses, and in state for the drawing). */
  const moveTo = (next: ParryBeat) => {
    beatRef.current = next
    setBeat(next)
  }

  /** Sends the arrows pressed to the rules, the first time only. */
  const answer = (keys: ParryArrow[]) => {
    if (answered.current) return
    answered.current = true
    onAnswer(keys)
  }

  const press = (arrow: ParryArrow) => {
    if (answered.current) return
    const next = pressArrow(beatRef.current, arrow)
    // A press during the wind-up changes nothing, so it's ignored.
    if (next === beatRef.current) return
    moveTo(next)
    const keys = finishedAnswer(arrows, next)
    if (keys) answer(keys)
  }

  // Each time the beat changes, start the one timer that beat needs: the wind-up
  // (then the arrow shows), or the arrow's window (then time's up, and the
  // presses so far are sent).
  useEffect(() => {
    if (answered.current) return
    const timer = beat.showing
      ? setTimeout(() => answer(beatRef.current.pressed), windowMs)
      : setTimeout(() => moveTo(showArrow(beatRef.current)), windupMs)
    // If the beat changes or the card closes first, React runs this cleanup so the old timer can't fire late.
    return () => clearTimeout(timer)
    // Only a new beat restarts the timer (the lengths don't change mid-game).
  }, [beat])

  return { beat, press, windowMs }
}
