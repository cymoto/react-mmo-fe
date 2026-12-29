/**
 * useHammerSmash: plays the great hammer's smash (see hammerSmash.ts) on a
 * stage that's already on the page.
 *
 * It finds the one smashing inside `stage` (by `fighterSelector`) and plays
 * three animations with the Web Animations API (element.animate, the
 * JavaScript twin of a CSS @keyframes animation):
 * - the fighter's whole body leans back, holds, lunges in and steps back,
 * - each of its sprite layers flips through the hammer's four frames, holding
 *   the top one,
 * - the stage itself shakes the moment the hammer lands.
 * Every time is scaled by `time` (the fight speed setting). With `repeatAfterMs`
 * it plays again and again with that pause between (the Animations page);
 * otherwise once. It does nothing when the device asks for less motion.
 */
import { useLayoutEffect, type RefObject } from 'react'
import { SMASH_SHAKE } from '../../../config/hammerSmash'
import { shakeKeyframes, smashBodyKeyframes, smashFrameKeyframes, smashTimes } from './hammerSmash'

interface SmashOptions {
  /** True to play it (false does nothing, so the hook can always be called). */
  active: boolean
  /** The fight speed setting's multiplier: 2 takes twice as long. */
  time: number
  /** How to find the one smashing inside the stage (a CSS selector). */
  fighterSelector?: string
  /** Play it again after this many milliseconds' pause, forever (left out: once). */
  repeatAfterMs?: number
}

export const useHammerSmash = (stage: RefObject<HTMLElement | null>, { active, time, fighterSelector = '.fighter-attacker', repeatAfterMs }: SmashOptions): void => {
  // useLayoutEffect runs once the stage is on the page but before the browser paints it,
  // so the first frame already shows the windup instead of a flash of the standing pose.
  useLayoutEffect(() => {
    const stageBox = stage.current
    const fighter = stageBox?.querySelector<HTMLElement>(fighterSelector)
    if (!active || !stageBox || !fighter || prefersReducedMotion() || !fighter.animate) return
    const animations = startSmash(stageBox, fighter, time)
    const stopRepeating = repeatAfterMs === undefined ? () => {} : repeat(animations, repeatAfterMs * time)
    // React runs this cleanup when the card closes: every animation stops with it.
    return () => {
      stopRepeating()
      animations.forEach((animation) => animation.cancel())
    }
  }, [stage, active, time, fighterSelector, repeatAfterMs])
}

/** Starts the body, the frames and the shake together, and gives them back. */
const startSmash = (stage: HTMLElement, fighter: HTMLElement, time: number): Animation[] => {
  const times = smashTimes()
  // fill "forwards" keeps the last keyframe once it ends (the hammer stays on its last frame, like the hop's).
  const whole = { duration: times.totalMs * time, fill: 'forwards' as const }
  const layers = [...fighter.querySelectorAll<HTMLElement>('.sprite-layer')]
  return [
    fighter.animate(smashBodyKeyframes(times), whole),
    ...layers.map((layer) => layer.animate(smashFrameKeyframes(times), whole)),
    // The shake waits for the impact (delay), then jolts for its own short time.
    stage.animate(shakeKeyframes(), { duration: SMASH_SHAKE.ms * time, delay: times.impactMs * time }),
  ]
}

/**
 * Plays the animations again each time the body's one finishes, after a pause.
 * (They all start together, and the body's lasts longest.) Gives back a way to stop.
 */
const repeat = (animations: Animation[], pauseMs: number): () => void => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const again = () => {
    timer = setTimeout(() => animations.forEach((animation) => animation.play()), pauseMs)
  }
  // play() on an animation that has finished starts it over from the beginning.
  animations[0].onfinish = again
  return () => {
    animations[0].onfinish = null
    clearTimeout(timer)
  }
}

const prefersReducedMotion = (): boolean => {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}
