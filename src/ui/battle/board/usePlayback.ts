/**
 * usePlayback: plays the battle's new fight scenes and enemy walks once each, one after another,
 * in the order they happened (the order is worked out in playback.ts).
 *
 * - A fight scene's card stays up for SCENE_MS (longer for a great hammer's smash), changed by
 *   the fight speed setting.
 * - An enemy's walk steps one tile every STEP_MS, as fast as an adventurer walks, and is over
 *   as soon as it reaches its last tile (straight away when the computer asks for less motion).
 *
 * It gives back the scene playing now and the walk playing now (at most one of the two),
 * what has played so far, which the board needs to draw units that haven't walked yet, and
 * whether anything is still to play (End turn stays greyed out until it's all over).
 *
 * BattleView.tsx calls it, and hands it to the board and the turn bar.
 *
 * Each step is a timer set by useEffect (which runs after a draw where what it depends on
 * changed). Its cleanup clears the timer, so a timer from before can never fire late.
 */
import { useEffect, useState } from 'react'
import { findUnit, type Battle } from '../../../battle/battleState'
import type { FightScene } from '../../../battle/scenes/scenes'
import { useFightTime } from '../../settings/settings'
import { SCENE_MS } from '../fightCard/fightTimings'
import { cardMsFor } from '../fightCard/hammerSmash'
import { afterPlaying, hasArrived, isPlayingBack, nextToPlay, shownAtStart, walkStepDelay, type PlaybackItem, type PlaybackShown, type WalkPlay } from './playback'

export interface Playback {
  /** The fight scene whose card is up now, or null. */
  scene: FightScene | null
  /** The enemy walk playing now, or null. */
  walk: WalkPlay | null
  /** The last scene and walk played, so the board can draw enemies whose walk is still to come where they started. */
  shown: PlaybackShown
  /** True while walks or scene cards are still to play (the enemy turn is still showing). */
  playing: boolean
}

/** The step a walk has got to: remembered with the walk's number, so a new walk starts again at 0. */
interface WalkStep {
  walkId: number
  step: number
}

export const usePlayback = (battle: Battle): Playback => {
  const [shown, setShown] = useState(() => shownAtStart(battle))
  const [walkStep, setWalkStep] = useState<WalkStep>({ walkId: 0, step: 0 })
  const next = nextToPlay(battle, shown)
  const scene = next?.kind === 'scene' ? next.scene : null
  const walk = next?.kind === 'walk' ? { walk: next.walk, step: walkStep.walkId === next.walk.id ? walkStep.step : 0 } : null

  useSceneTimer(battle, scene, next, setShown)
  useWalkTimer(walk, next, setShown, setWalkStep)
  return { scene, walk, shown, playing: isPlayingBack(battle, shown) }
}

/** While a scene's card is up: once its time is over, counts it as played. */
const useSceneTimer = (battle: Battle, scene: FightScene | null, next: PlaybackItem | null, setShown: SetShown): void => {
  const fightTime = useFightTime()
  const showFor = (scene ? cardMsFor(findUnit(battle, scene.actorId), scene.action) : SCENE_MS) * fightTime
  // Depends on the scene's number (not the object), so the clock doesn't restart when the battle changes.
  const sceneId = scene?.id ?? null
  useEffect(() => {
    if (sceneId === null || !next) return
    const timer = setTimeout(() => setShown((shown) => afterPlaying(shown, next)), showFor)
    return () => clearTimeout(timer)
    // `next` is left out on purpose: it's a new object on every draw, and sceneId already says which scene it is.
  }, [sceneId, showFor, setShown])
}

/** While a walk plays: one more tile every step, and once it has arrived, counts it as played. */
const useWalkTimer = (walk: WalkPlay | null, next: PlaybackItem | null, setShown: SetShown, setWalkStep: (step: WalkStep) => void): void => {
  const walkId = walk?.walk.id ?? null
  const step = walk?.step ?? 0
  useEffect(() => {
    if (!walk || !next) return
    const reduced = prefersReducedMotion()
    const timer = setTimeout(() => {
      if (reduced || hasArrived(walk)) setShown((shown) => afterPlaying(shown, next))
      else setWalkStep({ walkId: walk.walk.id, step: walk.step + 1 })
    }, walkStepDelay(walk, reduced))
    return () => clearTimeout(timer)
    // Depends on the walk's number and step (not the objects), so the clock only restarts on a new step.
  }, [walkId, step, setShown, setWalkStep])
}

/** Changes what has played, from what had played before. */
type SetShown = (change: (shown: PlaybackShown) => PlaybackShown) => void

/** True when the computer asks for less motion (the "reduce motion" setting), like the ship glide checks. */
const prefersReducedMotion = (): boolean => {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}
