/**
 * The effect layer of a fight card: an arrow flying to its target, a bullet
 * with a muzzle flash, a Fireball that bursts, a Heal that glows, a slash.
 *
 * What to play and when is decided by planSceneEffect (src/battle/sceneEffects.ts);
 * this file only plays it. It's a see-through layer laid over the card. Once
 * it's on the page it measures where the fighters stand (the one acting on
 * the left, the ones affected on the right) and puts a small sprite for each
 * part of the effect there. The arithmetic (where, when, which keyframes)
 * is in effectPlays.ts.
 *
 * Each sprite is animated with the Web Animations API (element.animate),
 * the JavaScript twin of a CSS @keyframes animation:
 * - one animation moves it (transform) and shows it (opacity) for its time,
 * - another slides its sprite sheet behind it (background-position) in
 *   steps(), one jump per frame, so it flips through the frames like a flip book.
 * Every time is scaled by the fight speed setting.
 */
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { findUnit, type Battle } from '../../../battle/battleState'
import { planSceneEffect, type EffectPlan } from '../../../battle/scenes/sceneEffects'
import type { FightScene } from '../../../battle/scenes/scenes'
import { useFightTime } from '../../settings/settings'
import { effectSheet, effectSheetUrl } from '../../art/sprites'
import { playsFor, type SpritePlay } from './effectPlays'
import { flipFrames, flipTiming, moveFrames, moveTiming } from './effectKeyframes'
import { distance, spotsFromBoxes, type Box, type Spots } from './effectSpots'
import { hitAtMsFor } from '../fightCard/hammerSmash'

/** The effect for one scene, laid over the fight card. Nothing shows for a scene without one. */
export const SceneEffect = ({ scene, battle }: { scene: FightScene; battle: Battle }) => {
  const time = useFightTime()
  // A ref is a box React fills with the real page element once it's drawn, so it can be measured.
  const layer = useRef<HTMLDivElement>(null)
  const spots = useFighterSpots(layer, scene.id)
  // The battle can change while the card is up (the enemy turn goes on), so the plan is worked out
  // once per scene: a new plan would restart every animation from the beginning.
  // (useMemo keeps the last answer and only works it out again when a value in the list changes.)
  const plan = useMemo(() => planFor(scene, battle), [scene.id])
  const plays = useMemo(() => (plan && spots ? playsFor(plan, spots, time) : []), [plan, spots, time])
  if (!plan) return null
  return (
    <div ref={layer} className="scene-effect" aria-hidden="true">
      {plays.map((play) => <EffectSprite key={play.key} play={play} scale={spots!.scale} />)}
    </div>
  )
}

/** The scene's effect plan, or null when there's nothing to play (or the device asks for less motion). */
const planFor = (scene: FightScene, battle: Battle): EffectPlan | null => {
  const actor = findUnit(battle, scene.actorId)
  if (!actor || prefersReducedMotion()) return null
  // Only units still in the battle get a fighter on the card, so the effect skips the rest too.
  const shown = { ...scene, results: scene.results.filter((result) => findUnit(battle, result.unitId)) }
  // It starts when the hit lands: the top of the jump, or a great hammer's impact.
  return planSceneEffect(shown, actor, hitAtMsFor(actor, scene.action))
}

/** Measures the fighters once the layer is on the page (again for each new scene). Null until then. */
const useFighterSpots = (layer: RefObject<HTMLDivElement | null>, sceneId: number): Spots | null => {
  const [spots, setSpots] = useState<Spots | null>(null)
  // useLayoutEffect runs after React puts the layer on the page but before the browser paints it,
  // so the effect can be placed before anything shows.
  useLayoutEffect(() => {
    if (layer.current) setSpots(measure(layer.current))
  }, [layer, sceneId])
  return spots
}

/** Finds the fighters in the card around the layer (by their classes, set in FightStage.tsx), and where they are on the layer. */
const measure = (layer: HTMLElement): Spots | null => {
  const card = layer.closest('.fight-card') ?? layer.parentElement
  const attacker = card?.querySelector('.fighter-attacker')
  if (!card || !attacker) return null
  const origin = layer.getBoundingClientRect()
  const boxOnLayer = (element: Element): Box => {
    const rect = element.getBoundingClientRect()
    return { x: rect.left - origin.left, y: rect.top - origin.top, width: rect.width, height: rect.height }
  }
  // An ally standing behind Penelope's Bodyguard (a bystander) isn't hit, so no effect flies at them.
  return spotsFromBoxes(boxOnLayer(attacker), [...card.querySelectorAll('.fighter-defender:not(.fighter-bystander)')].map(boxOnLayer))
}

/** One effect sprite: a box showing one frame of its sheet, animated as soon as it's on the page. */
const EffectSprite = ({ play, scale }: { play: SpritePlay; scale: number }) => {
  const element = useRef<HTMLDivElement>(null)
  const sheet = effectSheet(play.effect)
  const height = sheet.size * scale
  // A beam is as long as the line it covers; everything else is square.
  const width = play.beam ? distance(play.path[0], play.path[1]) : height
  useLayoutEffect(() => {
    const box = element.current
    if (!box) return
    const animations = [box.animate(moveFrames(play), moveTiming(play)), box.animate(flipFrames(width, sheet.frames), flipTiming(play, sheet.frames))]
    // When the card closes (or the scene changes), stop them.
    return () => animations.forEach((animation) => animation.cancel())
  }, [play, width, sheet.frames])
  const style: CSSProperties = {
    width,
    height,
    backgroundImage: `url('${effectSheetUrl(play.effect)}')`,
    backgroundSize: `${width * sheet.frames}px ${height}px`,
    // A beam is turned around its left end; everything else around its middle.
    transformOrigin: play.beam ? '0 50%' : '50% 50%',
  }
  return <div ref={element} className="scene-effect-sprite" style={style} />
}

/** True when the player's device asks for less motion; then no effects play (the jump is off too, see fightCard/fightCard.css). */
const prefersReducedMotion = (): boolean => {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}
