/**
 * usePlayback: plays the battle's new fight scenes and enemy walks once each, one after another,
 * in the order they happened (the order is worked out in playback.ts).
 *
 * - A fight scene's card stays up for SCENE_MS (longer for a great hammer's smash), changed by
 *   the fight speed setting.
 * - An enemy's walk steps one tile every STEP_MS, as fast as an adventurer walks, and is over
 *   as soon as it reaches its last tile (straight away when the computer asks for less motion).
 * - Just before an enemy's card opens, its attack preview plays (attackPreview.ts): its range
 *   for PREVIEW_RANGE_MS, then its target flashing on and off (src/config/attackPreview.ts).
 *   It's skipped (over at once, and never drawn) when the computer asks for less motion.
 *
 * It gives back the scene, the walk or the preview playing now (at most one of them),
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
import { SCENE_MS } from '../../../config/battleTimings'
import { cardMsFor } from '../fightCard/hammerSmash'
import { afterPlaying, hasArrived, isPlayingBack, nextToPlay, previewKey, shownAtStart, walkStepDelay, type PlaybackItem, type PlaybackShown, type WalkPlay } from './playback'
import { isLastPreviewStep, previewStepDelay, type PreviewPlay } from './attackPreview'

export interface Playback {
  /** The fight scene whose card is up now, or null. */
  scene: FightScene | null
  /** The enemy walk playing now, or null. */
  walk: WalkPlay | null
  /** The attack preview to draw now (range and flashes), or null. Always null when the computer asks for less motion. */
  preview: PreviewPlay | null
  /** True while an attack preview is the next thing to play (even one being skipped): no card shows meanwhile. */
  previewing: boolean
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

/** The step a preview has got to: remembered with the preview's name (previewKey), so a new preview starts again at 0. */
interface PreviewStep {
  key: string
  step: number
}

export const usePlayback = (battle: Battle): Playback => {
  const [shown, setShown] = useState(() => shownAtStart(battle))
  const [walkStep, setWalkStep] = useState<WalkStep>({ walkId: 0, step: 0 })
  const [previewStep, setPreviewStep] = useState<PreviewStep>({ key: '', step: 0 })
  const next = nextToPlay(battle, shown)
  const scene = next?.kind === 'scene' ? next.scene : null
  const walk = next?.kind === 'walk' ? { walk: next.walk, step: walkStep.walkId === next.walk.id ? walkStep.step : 0 } : null
  const previewName = next?.kind === 'preview' ? previewKey(next) : null
  const preview = next?.kind === 'preview' ? { preview: next.preview, step: previewStep.key === previewName ? previewStep.step : 0 } : null

  useSceneTimer(battle, scene, next, setShown)
  useWalkTimer(walk, next, setShown, setWalkStep)
  usePreviewTimer(preview, previewName, next, setShown, setPreviewStep)
  // With less motion asked for, the preview is skipped: its clock ends it at once, and it's never drawn.
  const drawnPreview = prefersReducedMotion() ? null : preview
  return { scene, walk, preview: drawnPreview, previewing: preview !== null, shown, playing: isPlayingBack(battle, shown) }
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

/** While an attack preview plays: the next step (range, then each flash on and off) every step's time, and once its last step is over, counts it as played. */
const usePreviewTimer = (
  preview: PreviewPlay | null,
  name: string | null,
  next: PlaybackItem | null,
  setShown: SetShown,
  setPreviewStep: (step: PreviewStep) => void,
): void => {
  const step = preview?.step ?? 0
  useEffect(() => {
    if (!preview || name === null || !next) return
    const reduced = prefersReducedMotion()
    const timer = setTimeout(() => {
      if (reduced || isLastPreviewStep(preview.step)) setShown((shown) => afterPlaying(shown, next))
      else setPreviewStep({ key: name, step: preview.step + 1 })
    }, previewStepDelay(preview.step, reduced))
    return () => clearTimeout(timer)
    // Depends on the preview's name and step (not the objects), so the clock only restarts on a new step.
  }, [name, step, setShown, setPreviewStep])
}

/** Changes what has played, from what had played before. */
type SetShown = (change: (shown: PlaybackShown) => PlaybackShown) => void

/** True when the computer asks for less motion (the "reduce motion" setting), like the ship glide checks. */
const prefersReducedMotion = (): boolean => {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}
