/**
 * useAimingGame: runs the aiming game on the aiming card (AimCard.tsx), one
 * step after the other:
 * 1. "aiming": the crosshair drifts over the target; Space, a click or a tap
 *    fires once. Not fired within the time limit, it's a miss.
 * 2. "result": the card shows "On target!", "Bullseye!" or "Missed!" for a
 *    moment, then hands the aim to `onDone`, which sends the attack to the rules.
 *
 * This hook holds the clock (performance.now, timers, animation frames); the
 * deciding is done by the plain functions in crosshair.ts and aimCard.ts, and
 * by judgeAim in the rules (so the card shows the same outcome the rules will use).
 *
 * The fight speed setting stretches it all the same way it stretches the
 * fight card: on "slow" the crosshair drifts slower and there's longer to fire.
 */
import { useEffect, useRef, useState } from 'react'
import { judgeAim, type AimAttempt, type AimJudgement } from '../../battle/aimAttempt'
import type { BattleUnit } from '../../battle/units'
import { AIM_RESULT_MS, AIM_TIME_MS, CROSSHAIR_SPEED } from '../../config/aimingGame'
import { useFightTime } from '../settings'
import { firedAt, notFired } from './aimCard'
import { aimTimeUp, crosshairAt, randomCrosshairPath, type AimPoint } from './crosshair'

/** The step the game is on. */
export type AimPhase = { kind: 'aiming' } | { kind: 'result'; aim: AimAttempt; judgement: AimJudgement }

export interface AimingGame {
  phase: AimPhase
  /** Where the crosshair is now (see crosshair.ts). */
  crosshair: AimPoint
  /** Fires the shot (Space, a click or a tap). Only the first press counts. */
  fire: () => void
  /** How long the player has to fire, after the fight speed setting. */
  limitMs: number
}

export function useAimingGame(shooter: BattleUnit, onDone: (aim: AimAttempt) => void): AimingGame {
  const fightTime = useFightTime()
  const limitMs = AIM_TIME_MS * fightTime
  // Slow fights (a fightTime above 1) make the crosshair drift slower by the same amount.
  const speed = CROSSHAIR_SPEED / fightTime
  const [phase, setPhase] = useState<AimPhase>({ kind: 'aiming' })
  // The crosshair's path is only for show (the rules judge where the shot went), so Math.random is fine here.
  // useState with a function runs it once, when the card first appears.
  const [path] = useState(() => randomCrosshairPath(Math.random))
  // A ref holds a value between draws without causing a redraw: when the card opened, in milliseconds.
  const start = useRef(performance.now())

  /** Ends the game: works out the outcome (as the rules will) and shows it. */
  const finish = (aim: AimAttempt) => setPhase({ kind: 'result', aim, judgement: judgeAim(shooter, aim) })

  const elapsed = useAimClock(phase.kind === 'aiming', start, limitMs, () => finish(notFired()))
  useResultThenDone(phase, AIM_RESULT_MS * fightTime, onDone)
  // Once fired, the clock stops, so the crosshair stays where the shot went.
  const crosshair = crosshairAt(path, elapsed, speed)

  /** Fires at the crosshair as drawn right now, so the shot goes exactly where the player saw it. */
  const fire = () => {
    if (phase.kind === 'aiming') finish(firedAt(crosshair))
  }

  return { phase, crosshair, fire, limitMs }
}

/**
 * While aiming, redraws every animation frame (about 60 times a second) so the crosshair
 * moves, and ends the game as a miss once the time is up. Gives back the milliseconds since
 * the card opened (frozen once the shot is fired).
 */
function useAimClock(aiming: boolean, start: { current: number }, limitMs: number, onTimeUp: () => void): number {
  const [elapsed, setElapsed] = useState(0)
  const timeUp = useLatest(onTimeUp)
  useEffect(() => {
    if (!aiming) return
    let frame = 0
    // requestAnimationFrame asks the browser to call `tick` just before it next paints the screen.
    const tick = () => {
      const now = performance.now() - start.current
      if (aimTimeUp(now, limitMs)) return timeUp.current()
      setElapsed(now)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    // React runs this cleanup when the shot is fired or the card closes, so the frames stop.
    return () => cancelAnimationFrame(frame)
  }, [aiming, start, limitMs, timeUp])
  return elapsed
}

/** Once the result shows, waits `ms`, then hands the aim on (once). */
function useResultThenDone(phase: AimPhase, ms: number, onDone: (aim: AimAttempt) => void): void {
  const done = useLatest(onDone)
  const aim = phase.kind === 'result' ? phase.aim : null
  useEffect(() => {
    if (!aim) return
    const timer = setTimeout(() => done.current(aim), ms)
    return () => clearTimeout(timer)
  }, [aim, ms, done])
}

/** A ref that always holds the newest value, so a timer set earlier calls the newest function. */
function useLatest<T>(value: T): { current: T } {
  const ref = useRef(value)
  ref.current = value
  return ref
}
