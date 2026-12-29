/**
 * useStrikeGame: runs the strike game on the strike card (StrikeCard.tsx),
 * one step after the other:
 * 1. "swinging": the marker wanders along the bar; A / D or the left / right arrows
 *    push it on top of that (see keyPush/); Space, Enter, a click or a tap stops it once. Not stopped within the time limit, it counts as the end of
 *    the bar (a weak hit).
 * 2. "result": the card shows "Great hit!", "Solid hit" or "Weak hit..." for a
 *    moment, then hands the strike to `onDone`, which sends the attack to the rules.
 *
 * This hook holds the clock (performance.now and animation frames, with the
 * shared clock hooks in useCardClocks.ts); the deciding is done by the plain
 * functions in strikeSlider.ts and strikeCard.ts, and by judgeStrike in the
 * rules (so the card shows the same outcome the rules will use).
 *
 * The fight speed setting stretches it the same way it stretches the other
 * cards: on "slow" the marker moves slower and there's longer to stop it.
 */
import { useRef, useState } from 'react'
import { judgeStrike, strikeDifficultyOf, strikeZonesFor, type StrikeAttempt, type StrikeZones } from '../../../../battle/minigames/strikeAttempt'
import type { BattleUnit } from '../../../../battle/units'
import { SLIDER_SPEED, STRIKE_KEY_PUSH, STRIKE_RESULT_MS, STRIKE_TIME_MS } from '../../../../config/strikeGame'
import { useFightTime } from '../../../settings/settings'
import { notStopped, stoppedAt, strikeAttemptOf, type StrikePhase } from './strikeCard'
import { barRoom, randomSliderPath, restlessness, sliderAt, sliderTimeUp, steeredMarker, type SliderPath } from './strikeSlider'
import { useFrameClock, useHandOnAfter } from '../useCardClocks'
import { NO_PUSH, pullsOf, pushedAxis } from '../keyPush/keyPush'
import { keyPushMultiplier } from '../keyPush/keyPushMultiplier'
import { useKeyPush } from '../keyPush/useKeyPush'
import { useSteeringKeys } from '../keyPush/useSteeringKeys'

export interface StrikeGame {
  phase: StrikePhase
  /** Where the marker is now on the bar, from -1 (left end) to 1 (right end). */
  marker: number
  /** Stops the marker (Space, Enter, a click or a tap). Only the first press counts. */
  stop: () => void
  /** How long the player has to stop it, after the fight speed setting. */
  limitMs: number
  /** How wide the green and yellow zones are for this attacker's weapon (narrower with a great hammer). */
  zones: StrikeZones
}

export const useStrikeGame = (attacker: BattleUnit, onDone: (strike: StrikeAttempt) => void): StrikeGame => {
  const fightTime = useFightTime()
  const limitMs = STRIKE_TIME_MS * fightTime
  // Slow fights (a fightTime above 1) make the marker move slower by the same amount.
  const speed = SLIDER_SPEED / fightTime
  const [phase, setPhase] = useState<StrikePhase>({ kind: 'swinging' })
  // The path is only for show (the rules judge where it stopped), so Math.random is fine here.
  // useState with a function runs it once, when the card first appears.
  // A hard weapon (the great hammer) makes the path faster and jumpier.
  const [path] = useState<SliderPath>(() => randomSliderPath(Math.random, restlessness(attacker), strikeDifficultyOf(attacker)))
  // A ref holds a value between draws without causing a redraw: when the marker started moving (a performance.now() time, in ms).
  const start = useRef(performance.now())

  /** Ends the game: works out how the rules will judge it, and shows the result. */
  const finish = (strike: StrikeAttempt) => setPhase({ kind: 'result', strike, judgement: judgeStrike(attacker, strike) })

  // Once stopped, the clock stops too, so the marker stays where it was stopped.
  const elapsed = useFrameClock(phase.kind === 'swinging', start, (ms) => sliderTimeUp(ms, limitMs), () => finish(notStopped()))
  useHandOnAfter(strikeAttemptOf(phase), STRIKE_RESULT_MS * fightTime, onDone)

  // Where the marker is on its own path, then pushed by A / D or the left / right arrows on top
  // (only sideways: the bar has no up and down). The push runs on the fight speed's clock too, and
  // is given room only up to the ends of the bar, so the marker stops there.
  const base = sliderAt(path, elapsed, speed)
  const held = useSteeringKeys('sideways')
  const multiplier = keyPushMultiplier(attacker)
  const push = useKeyPush(elapsed, (now, ms) => ({
    x: pushedAxis(now.x, pullsOf(held.current).x, ms / fightTime, STRIKE_KEY_PUSH, multiplier, barRoom(base, STRIKE_KEY_PUSH.maxOffset)),
    y: NO_PUSH,
  }))
  const marker = steeredMarker(base, push.x.offset)

  /** Stops the marker where it's drawn right now (keys' push included), so the strike lands exactly where the player saw it. */
  const stop = () => {
    if (phase.kind !== 'swinging') return
    finish(stoppedAt(marker))
  }

  return { phase, marker, stop, limitMs, zones: strikeZonesFor(attacker) }
}
