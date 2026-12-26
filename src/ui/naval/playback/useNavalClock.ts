/**
 * Clock hooks for the naval playback. A "hook" is a function whose name starts
 * with `use` that a React component calls on every draw; these run timers and
 * stop them when the piece closes, so a timer never fires on something that's gone.
 */
import { useEffect, useRef, useState } from 'react'
import { useFightTime } from '../../settings/settings'

/** The fight speed setting as a multiplier for times (1.5 slow, 1 normal, 0.5 fast). */
export function useNavalTime(): number {
  return useFightTime()
}

/** How many milliseconds have passed since the component appeared, updated every animation frame. */
export function useElapsed(): number {
  const [elapsed, setElapsed] = useState(0)
  useEffect(() => {
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(now) {
      setElapsed(now - start)
      frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  return elapsed
}

/** Calls `onDone` once, `ms` after the component appeared. */
export function useDoneAfter(ms: number, onDone: () => void): void {
  // A ref keeps the newest onDone, so the timer never calls a stale copy.
  const latest = useRef(onDone)
  latest.current = onDone
  useEffect(() => {
    const timer = setTimeout(() => latest.current(), ms)
    return () => clearTimeout(timer)
  }, [ms])
}
