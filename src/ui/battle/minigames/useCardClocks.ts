/**
 * Small clock hooks shared by the fight cards' quick-time games: the casting
 * card (useCastingGame.ts), the aiming card (useAimingGame.ts) and the fight
 * card's jump (FightCard.tsx).
 *
 * A "hook" is a function whose name starts with `use` that a React component
 * calls on every draw. Hooks can keep values between draws (useState, useRef)
 * and run code after a draw (useEffect). These ones run timers and animation
 * frames, and every one of them stops its timer when the card closes, so a
 * timer can never fire on a card that's gone.
 */
import { useEffect, useRef, useState } from 'react'
import { startedMs } from './clockTime'

/** A box holding a value that stays the same between draws (what useRef gives back). */
export type ValueBox<T> = { current: T }

/**
 * A ref that always holds the newest value, so a timer set on an earlier draw
 * calls the newest function (with the newest state in it), not a stale copy.
 */
export const useLatest = <T>(value: T): ValueBox<T> => {
  const ref = useRef(value)
  ref.current = value
  return ref
}

/** False at first, then true once `ms` milliseconds have passed since the component appeared. */
export const useTrueAfter = (ms: number): boolean => {
  const [done, setDone] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setDone(true), ms)
    // If the card closes first, the cleanup stops the timer so it can't fire on a card that's gone.
    return () => clearTimeout(timer)
  }, [ms])
  return done
}

/** While `active`, calls `onTime` once `ms` milliseconds have gone by (counted from when it became active). */
export const useTimeoutWhile = (active: boolean, ms: number, onTime: () => void): void => {
  const time = useLatest(onTime)
  useEffect(() => {
    if (!active) return
    const timer = setTimeout(() => time.current(), ms)
    return () => clearTimeout(timer)
  }, [active, ms, time])
}

/**
 * Once `value` is set (not null), waits `ms`, then hands it to `onDone` (once).
 * The games use it to show their result for a moment before sending it on.
 */
export const useHandOnAfter = <T>(value: T | null, ms: number, onDone: (value: T) => void): void => {
  const done = useLatest(onDone)
  useEffect(() => {
    if (value === null) return
    const timer = setTimeout(() => done.current(value), ms)
    return () => clearTimeout(timer)
  }, [value, ms, done])
}

/**
 * While `running`, redraws every animation frame (about 60 times a second) and gives back the
 * milliseconds since `start` (a performance.now() time kept in a ref). The moment `isOver` says
 * the time is up, it stops and calls `onOver` instead. Once it stops running, the number it gives
 * back stays where it was (so a crosshair or a hand freezes where it stopped).
 */
export const useFrameClock = (running: boolean, start: ValueBox<number>, isOver: (elapsedMs: number) => boolean, onOver: () => void): number => {
  const [elapsed, setElapsed] = useState(0)
  // Through refs, so a new function on each draw doesn't restart the loop.
  const overCheck = useLatest(isOver)
  const over = useLatest(onOver)
  useEffect(() => {
    if (!running) return
    let frame = 0
    // requestAnimationFrame asks the browser to call `tick` just before it next paints the screen.
    const tick = () => {
      // Never under 0 (see clockTime.ts): the games can count on the time passed starting at 0.
      const now = startedMs(performance.now() - start.current)
      if (overCheck.current(now)) return over.current()
      setElapsed(now)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    // React runs this cleanup when the clock stops or the card closes, so the frames stop.
    return () => cancelAnimationFrame(frame)
  }, [running, start, overCheck, over])
  return elapsed
}
