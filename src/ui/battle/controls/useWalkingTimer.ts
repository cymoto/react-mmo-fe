import { useEffect } from 'react'
import type { Mode } from './battleModes'
import { afterWalkStep, walkStepDelay } from './walkSteps'

/**
 * While walking, steps the drawing along the arrow, then shows the menu.
 * useEffect runs after each draw where `mode` changed; it sets one timer for the next step,
 * and that step's new mode makes it run again, until the walk is over.
 */
export const useWalkingTimer = (mode: Mode, setMode: (mode: Mode) => void): void => {
  useEffect(() => {
    if (mode.kind !== 'walking') return
    const timer = setTimeout(() => setMode(afterWalkStep(mode)), walkStepDelay(mode))
    // React runs this cleanup if the mode changes first, so an old timer can't fire late.
    return () => clearTimeout(timer)
  }, [mode, setMode])
}
