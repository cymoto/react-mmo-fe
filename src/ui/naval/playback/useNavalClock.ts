/**
 * Clock hooks for the naval playback. A "hook" is a function whose name starts
 * with `use` that a React component calls on every draw; these run timers and
 * stop them when the piece closes, so a timer never fires on something that's gone.
 */
import { useEffect, useRef, useState } from 'react'
import { useFightTime } from '../../settings/settings'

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
