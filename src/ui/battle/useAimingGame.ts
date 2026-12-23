/**
 * useAimingGame: runs the aiming game on the aiming card (AimCard.tsx), one
 * step after the other:
 * 1. "aiming": the crosshair drifts over the target; Space, a click or a tap
 *    fires once. Not fired within the time limit, it's a miss.
 * 2. "result": the card shows "On target!", "Bullseye!" or "Missed!" for a
 *    moment, then hands the aim to `onDone`, which sends the attack to the rules.
 *
 * This hook holds the clock (performance.now, timers, animation frames, with
 * the shared clock hooks in useCardClocks.ts); the deciding is done by the
 * plain functions in crosshair.ts and aimCard.ts, and by judgeAim in the rules
 * (so the card shows the same outcome the rules will use).
 *
 * The fight speed setting stretches it all the same way it stretches the
 * fight card: on "slow" the crosshair drifts slower and there's longer to fire.
 */
import { useRef, useState } from 'react'
import { judgeAim, type AimAttempt } from '../../battle/aimAttempt'
import type { BattleUnit } from '../../battle/units'
import { AIM_RESULT_MS, AIM_TIME_MS, CROSSHAIR_SPEED } from '../../config/aimingGame'
import { useFightTime } from '../settings'
import { aimAttemptOf, firedAt, notFired, type AimPhase } from './aimCard'
import { aimSteadiness, aimTimeUp, crosshairAt, randomCrosshairPath, type AimPoint } from './crosshair'
import { useFrameClock, useHandOnAfter } from './useCardClocks'

// The steps live in aimCard.ts (so they can be tested); passed on from here so older imports keep working.
export type { AimPhase }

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
  const [path] = useState(() => randomCrosshairPath(Math.random, aimSteadiness(shooter)))
  // A ref holds a value between draws without causing a redraw: when the card opened (a performance.now() time, in milliseconds).
  const start = useRef(performance.now())

  /** Ends the game: works out the outcome (as the rules will) and shows it. */
  const finish = (aim: AimAttempt) => setPhase({ kind: 'result', aim, judgement: judgeAim(shooter, aim) })

  // Once fired, the clock stops, so the crosshair stays where the shot went.
  const elapsed = useFrameClock(phase.kind === 'aiming', start, (ms) => aimTimeUp(ms, limitMs), () => finish(notFired()))
  useHandOnAfter(aimAttemptOf(phase), AIM_RESULT_MS * fightTime, onDone)
  const crosshair = crosshairAt(path, elapsed, speed)

  /** Fires at the crosshair as drawn right now, so the shot goes exactly where the player saw it. */
  const fire = () => {
    if (phase.kind === 'aiming') finish(firedAt(crosshair))
  }

  return { phase, crosshair, fire, limitMs }
}
