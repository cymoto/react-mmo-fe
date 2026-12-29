/**
 * useAimingGame: runs the aiming game on the aiming card (AimCard.tsx), one
 * step after the other:
 * 1. "aiming": the target moves about (faster and jerkier with its Agility) and the
 *    crosshair follows the mouse with a little drift on top (calmer with the shooter's
 *    Wisdom or Agility; before the mouse moves it drifts about the target's middle and
 *    settles on the target); WASD or the arrow keys push it about on top (see keyPush/);
 *    a click, Space, Enter or a tap fires once. Not fired within the time limit, it's a miss.
 * 2. "retry" (only after a missed first shot): the card says so for a moment, then
 *    the second shot starts: aiming again, with a wider ring but less damage.
 * 3. "result": the card shows "On target!", "Bullseye!", "Hit the tree!" or "Missed!"
 *    for a moment, then hands the aim to `onDone`, which sends the attack to the rules.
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
import { judgeAim, type AimAttempt } from '../../../../battle/minigames/aimAttempt'
import type { Battle } from '../../../../battle/battleState'
import { terrainAt } from '../../../../battle/scenes/scenes'
import type { BattleUnit } from '../../../../battle/units'
import { AIM_KEY_PUSH, AIM_RESULT_MS, AIM_TIME_MS, CROSSHAIR_SPEED } from '../../../../config/aimingGame'
import { useFightTime } from '../../../settings/settings'
import { afterShot, aimAttemptOf, firedAt, notFired, type AimPhase } from './aimCard'
import { aimShake, steadyingOf } from './aimSteadiness'
import type { AimPoint } from './aimWaves'
import { aimAnchors, crosshairAround, randomCrosshairPath, type CrosshairPath } from './crosshair'
import { aimTimeUp, hitsTree, relativeTo, type TreeSide } from './shotChecks'
import { randomTargetPath, targetAt } from './targetPath'
import { useFrameClock, useHandOnAfter, useTimeoutWhile } from '../useCardClocks'
import { pulledPlane, withPush } from '../keyPush/keyPush'
import { keyPushMultiplier } from '../keyPush/keyPushMultiplier'
import { useKeyPush } from '../keyPush/useKeyPush'
import { useSteeringKeys } from '../keyPush/useSteeringKeys'
import { usePointerAim, type PointerAim } from './usePointerAim'

export interface AimingGame {
  phase: AimPhase
  /** Where the crosshair is now, measured from the target's spot (see crosshair.ts). */
  crosshair: AimPoint
  /** How far the target has moved from its spot right now (see targetPath.ts). */
  targetOffset: AimPoint
  /** Which side the tree stands on, for a target in a forest; null when there's no tree. */
  tree: TreeSide
  /** True on the second shot (after the first one missed): the ring is wider. */
  second: boolean
  /** Fires the shot (Space, Enter, a click or a tap). Only the first press of each shot counts. */
  fire: () => void
  /** How long the player has to fire, after the fight speed setting. */
  limitMs: number
  /** The pointer events to put around the card, so the mouse aims (see usePointerAim.ts). */
  pointer: PointerAim['handlers']
}

export const useAimingGame = (battle: Battle, shooter: BattleUnit, target: BattleUnit, onDone: (aim: AimAttempt) => void): AimingGame => {
  const fightTime = useFightTime()
  const limitMs = AIM_TIME_MS * fightTime
  // Slow fights (a fightTime above 1) make the crosshair drift slower by the same amount.
  const speed = CROSSHAIR_SPEED / fightTime
  const [phase, setPhase] = useState<AimPhase>({ kind: 'aiming', second: false })
  const second = phase.kind === 'aiming' && phase.second
  // The paths and the tree are only for show (the rules judge where the shot went), so Math.random is fine here.
  // useState with a function runs it once, when the card first appears.
  const [path, setPath] = useState<CrosshairPath>(() => newCrosshairPath(shooter, target))
  const [targetPath] = useState(() => randomTargetPath(Math.random, target))
  const [tree] = useState<TreeSide>(() => treeFor(battle, target))
  // A ref holds a value between draws without causing a redraw: when this shot's aiming began (a performance.now() time, in milliseconds).
  const start = useRef(performance.now())

  /** Ends this shot: works out the outcome (as the rules will), then the second try or the result. */
  const finish = (aim: AimAttempt) => setPhase(afterShot(second, aim, judgeAim(shooter, aim)))

  // Once fired, the clock stops, so the crosshair and target stay where the shot went.
  const elapsed = useFrameClock(phase.kind === 'aiming', start, (ms) => aimTimeUp(ms, limitMs), () => finish(notFired(second)))
  // After a missed first shot: a moment to read it, then a fresh path and clock for the second shot.
  useTimeoutWhile(phase.kind === 'retry', AIM_RESULT_MS * fightTime, () => {
    setPath(newCrosshairPath(shooter, target))
    start.current = performance.now()
    setPhase({ kind: 'aiming', second: true })
  })
  useHandOnAfter(aimAttemptOf(phase), AIM_RESULT_MS * fightTime, onDone)

  // WASD and the arrow keys push the crosshair on top of its own drift. The push runs on the fight
  // speed's clock too (slow fights push slower), and starts from nothing again on the second shot.
  const held = useSteeringKeys('all')
  const multiplier = keyPushMultiplier(shooter)
  const push = useKeyPush(elapsed, (now, ms) => pulledPlane(now, held.current, ms / fightTime, AIM_KEY_PUSH, multiplier))

  // The target moves first. The crosshair is pointed by the mouse (or at the middle before the mouse
  // moves), drifts a little about that point, and the keys push it on top.
  const targetOffset = targetAt(targetPath, elapsed, speed)
  const pointer = usePointerAim(targetOffset)
  const crosshair = withPush(crosshairAround(path, aimAnchors(pointer.mouse.current, targetOffset), elapsed, speed), push)

  /** Fires at the crosshair as drawn right now (keys' push included), judged from where the target is, so the shot goes exactly where the player saw it. */
  const fire = () => {
    if (phase.kind !== 'aiming') return
    finish(firedAt(relativeTo(crosshair, targetOffset), second, hitsTree(crosshair, tree)))
  }

  return { phase, crosshair, targetOffset, tree, second, fire, limitMs, pointer: pointer.handlers }
}

/** A fresh crosshair path for this shooter and target: its shake (Wisdom, a braced musket, point blank...) and its Wisdom's smoothing and focus. */
const newCrosshairPath = (shooter: BattleUnit, target: BattleUnit): CrosshairPath => {
  return randomCrosshairPath(Math.random, aimShake(shooter, target), steadyingOf(shooter))
}

/** A tree on a random side for a target standing in a forest; none anywhere else. */
const treeFor = (battle: Battle, target: BattleUnit): TreeSide => {
  if (terrainAt(battle.map, target.tile) !== 'forest') return null
  return Math.random() < 0.5 ? 'left' : 'right'
}
