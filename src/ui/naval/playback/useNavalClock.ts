/**
 * Clock hooks for the naval playback. A "hook" is a function whose name starts
 * with `use` that a React component calls on every draw; these run timers and
 * stop them when the piece closes, so a timer never fires on something that's gone.
 */
import { useEffect, useRef, useState } from 'react'
import type { NavalEvent } from '../../../naval/events'
import { useFightTime } from '../../settings/settings'
import { playbackBeatsMs } from './timing'

/** The fight speed setting as a multiplier for times (1.5 slow, 1 normal, 0.5 fast). */
export const useNavalTime = (): number => {
  return useFightTime()
}

/** How many milliseconds have passed since the component appeared, updated every animation frame. */
export const useElapsed = (): number => {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const start = performance.now()
    // One frame: note the time passed, then ask for the next frame.
    const tick = (now: number) => {
      // A frame's time can be a touch before `start` (the browser stamps a frame when it began),
      // so never let the time passed go below 0: everything that reads it can count on that.
      setElapsed(Math.max(0, now - start))
      frame = requestAnimationFrame(tick)
    }
    let frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])
  return elapsed
}

/** Calls `onDone` once, `ms` after the component appeared. */
export const useDoneAfter = (ms: number, onDone: () => void): void => {
  // A ref keeps the newest onDone, so the timer never calls a stale copy.
  const latest = useRef(onDone)
  latest.current = onDone
  useEffect(() => {
    const timer = setTimeout(() => latest.current(), ms)
    return () => clearTimeout(timer)
  }, [ms])
}

/** True when the computer asks for less motion (the "reduce motion" setting), like the land board checks. */
export const prefersReducedMotion = (): boolean => {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/**
 * How many beats of the event showing have played so far (cannonballs landed, men fallen on
 * the rifle card, a boarding's result shown; see playbackBeatsMs in timing.ts), on the same
 * clock as the piece drawing it. The board uses it to drop a ship's bars as the hits land.
 * It only draws again when a beat comes (a timer per beat), not on every animation frame.
 * With "reduce motion" on, every beat counts as played straight away (the bars jump to the end).
 */
export const usePlaybackBeats = (event: NavalEvent | undefined): number => {
  const time = useNavalTime()
  // The beats counted, and which event they're for (so a new event starts from 0 on its very first draw).
  const [counted, setCounted] = useState<{ event: NavalEvent | undefined; beats: number }>({ event: undefined, beats: 0 })
  const reduced = prefersReducedMotion()
  useEffect(() => {
    if (!event || reduced) return
    // One timer per beat; each one notes that its beat has played.
    const timers = playbackBeatsMs(event).map((ms, index) => setTimeout(() => setCounted({ event, beats: index + 1 }), ms * time))
    return () => timers.forEach(clearTimeout)
  }, [event, time, reduced])
  if (!event) return 0
  if (reduced) return playbackBeatsMs(event).length
  return counted.event === event ? counted.beats : 0
}
