/**
 * The effect layer of a fight card: an arrow flying to its target, a bullet
 * with a muzzle flash, a Fireball that bursts, a Heal that glows, a slash.
 *
 * What to play and when is decided by planSceneEffect (src/battle/sceneEffects.ts);
 * this file only plays it. It's a see-through layer laid over the card. Once
 * it's on the page it measures where the fighters stand (the one acting on
 * the left, the ones affected on the right) and puts a small sprite for each
 * part of the effect there.
 *
 * Each sprite is animated with the Web Animations API (element.animate),
 * the JavaScript twin of a CSS @keyframes animation:
 * - one animation moves it (transform) and shows it (opacity) for its time,
 * - another slides its sprite sheet behind it (background-position) in
 *   steps(), one jump per frame, so it flips through the frames like a flip book.
 * Every time is scaled by the fight speed setting.
 */
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { findUnit, type Battle } from '../../battle/battleState'
import { planSceneEffect, type EffectId, type EffectPlan } from '../../battle/sceneEffects'
import type { FightScene } from '../../battle/scenes'
import { ARC_HEIGHT, DODGE_OVERSHOOT, EFFECTS, FLYING_FRAME_MS } from '../../config/effects'
import { useFightTime } from '../settings'
import { effectSheet, effectSheetUrl } from '../sprites'
import { JUMP_AT_MS } from './FightCard'

/** A point on the layer, in CSS pixels from its top left corner. */
interface Point {
  x: number
  y: number
}

/** Where the fighters stand on the layer, and how big one sprite pixel should be. */
interface Spots {
  /** Where shots leave from: the attacker's front hand at the top of its jump. */
  launch: Point
  /** The middle of the one acting. */
  actor: Point
  /** The middle of each one affected, in the order the card shows them. */
  targets: Point[]
  /** How many CSS pixels one effect pixel takes, so effects match the fighters' pixel size. */
  scale: number
}

/** One sprite to play: which sheet, where, when and how. */
interface SpritePlay {
  key: string
  effect: EffectId
  /** Points it moves through (one point: it stays put). */
  path: Point[]
  delayMs: number
  durationMs: number
  /** True to loop the frames while it moves; false to play them once over its time. */
  loop: boolean
  /** Fade out at the end (a dodged shot flying on past). */
  fade?: boolean
  /** Lobbed: tilts up at the start and down at the end. */
  arc?: boolean
  /** Flies right to left, so it's flipped to face the way it goes. */
  mirrored?: boolean
  /** A beam: stretched from the first point to the second. */
  beam?: boolean
}

/** The effect for one scene, laid over the fight card. Nothing shows for a scene without one. */
export function SceneEffect({ scene, battle }: { scene: FightScene; battle: Battle }) {
  const time = useFightTime()
  const layer = useRef<HTMLDivElement>(null)
  const spots = useFighterSpots(layer, scene.id)
  // The battle can change while the card is up (the enemy turn goes on), so the plan is worked out
  // once per scene: a new plan would restart every animation from the beginning.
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
function planFor(scene: FightScene, battle: Battle): EffectPlan | null {
  const actor = findUnit(battle, scene.actorId)
  if (!actor || prefersReducedMotion()) return null
  // Only units still in the battle get a fighter on the card, so the effect skips the rest too.
  const shown = { ...scene, results: scene.results.filter((result) => findUnit(battle, result.unitId)) }
  return planSceneEffect(shown, actor, JUMP_AT_MS)
}

// ---------------------------------------------------------------------------
// Measuring where the fighters stand
// ---------------------------------------------------------------------------

/** How far the attacker's jump carries it at its top, as shares of its own size (the fight-jump keyframes in index.css). */
const JUMP_TOP = { x: 0.35, y: -0.22 }
/** Where a shot leaves the attacker's box, as shares of its size: its front hand, about chest high. */
const HAND = { x: 0.8, y: 0.45 }
/** The width of one fighter's sprite frame, in sprite pixels (see public/art/sprites/layout.json). */
const FIGHTER_FRAME = 48

/** Measures the fighters once the layer is on the page (again for each new scene). Null until then. */
function useFighterSpots(layer: RefObject<HTMLDivElement | null>, sceneId: number): Spots | null {
  const [spots, setSpots] = useState<Spots | null>(null)
  // useLayoutEffect runs after React puts the layer on the page but before the browser paints it,
  // so the effect can be placed before anything shows.
  useLayoutEffect(() => {
    if (layer.current) setSpots(measure(layer.current))
  }, [layer, sceneId])
  return spots
}

/** Finds the fighters in the card around the layer, and where they are relative to the layer. */
function measure(layer: HTMLElement): Spots | null {
  const card = layer.closest('.fight-card') ?? layer.parentElement
  const attacker = card?.querySelector('.fighter-attacker')
  if (!card || !attacker) return null
  const origin = layer.getBoundingClientRect()
  const box = (element: Element) => {
    const rect = element.getBoundingClientRect()
    return { x: rect.left - origin.left, y: rect.top - origin.top, width: rect.width, height: rect.height }
  }
  const from = box(attacker)
  const middle = (b: ReturnType<typeof box>): Point => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 })
  return {
    launch: { x: from.x + from.width * (HAND.x + JUMP_TOP.x), y: from.y + from.height * (HAND.y + JUMP_TOP.y) },
    actor: middle(from),
    targets: [...card.querySelectorAll('.fighter-defender')].map((element) => middle(box(element))),
    scale: Math.max(1, from.width / FIGHTER_FRAME),
  }
}

// ---------------------------------------------------------------------------
// Turning the plan into sprites
// ---------------------------------------------------------------------------

/** Every sprite the plan needs: the launch flash, the main effect for each target, and each burst. */
function playsFor(plan: EffectPlan, spots: Spots, time: number): SpritePlay[] {
  const at = (ms: number) => ms * time
  const plays: SpritePlay[] = []
  if (plan.launch) plays.push(onSpot('launch', plan.launch, spots.launch, at(plan.startMs), at(EFFECTS[plan.launch].ms)))
  if (plan.motion === 'self') plays.push(onSpot('self', plan.effect, spots.actor, at(plan.startMs), at(plan.endMs - plan.startMs)))
  plan.targets.forEach((target, i) => {
    const spot = spots.targets[i]
    if (!spot) return
    const main = mainPlay(plan, spots, spot, target.dodged, at)
    if (main) plays.push({ ...main, key: `main-${i}` })
    if (plan.burst && !target.dodged) plays.push(onSpot(`burst-${i}`, plan.burst, spot, at(plan.arriveMs), at(plan.burstMs)))
  })
  return plays
}

/** The main effect for one target, moving the way the plan says. */
function mainPlay(plan: EffectPlan, spots: Spots, spot: Point, dodged: boolean, at: (ms: number) => number): SpritePlay | null {
  const base = { key: '', effect: plan.effect, delayMs: at(plan.startMs) }
  switch (plan.motion) {
    case 'travel':
      // A dodged shot keeps going past the target and fades out.
      return dodged
        ? { ...base, path: [spots.launch, past(spots.launch, spot)], durationMs: at(plan.travelMs * (1 + DODGE_OVERSHOOT)), loop: true, fade: true, arc: plan.arc }
        : { ...base, path: [spots.launch, spot], durationMs: at(plan.travelMs), loop: true, arc: plan.arc }
    case 'return':
      return { ...base, path: [spot, spots.actor], durationMs: at(plan.travelMs), loop: true, mirrored: true }
    case 'beam':
      return { ...base, path: [spots.launch, dodged ? past(spots.launch, spot) : spot], durationMs: at(plan.travelMs), loop: true, beam: true }
    case 'land':
      // Nothing lands on someone who dodged.
      return dodged ? null : { ...base, path: [spot], durationMs: at(plan.endMs - plan.startMs), loop: false }
    case 'self':
      return null
  }
}

/** A sprite that plays its frames once on one spot. */
function onSpot(key: string, effect: EffectId, spot: Point, delayMs: number, durationMs: number): SpritePlay {
  return { key, effect, path: [spot], delayMs, durationMs, loop: false }
}

/** A point further along the line from `from` through `to`, for a shot that misses. */
function past(from: Point, to: Point): Point {
  const k = 1 + DODGE_OVERSHOOT
  return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }
}

// ---------------------------------------------------------------------------
// One sprite
// ---------------------------------------------------------------------------

/** One effect sprite: a box showing one frame of its sheet, animated as soon as it's on the page. */
function EffectSprite({ play, scale }: { play: SpritePlay; scale: number }) {
  const element = useRef<HTMLDivElement>(null)
  const sheet = effectSheet(play.effect)
  const height = sheet.size * scale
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

/** The moving: through each point of the path, seen the whole time (fading at the end for a miss). */
function moveFrames(play: SpritePlay): Keyframe[] {
  const path = play.path.length === 1 ? [play.path[0], play.path[0]] : play.path
  const [start, end] = [path[0], path[path.length - 1]]
  // A flipped sprite faces left, so it's turned by the angle of the same line pointing right.
  const angle = play.mirrored ? angleOf(end, start) : angleOf(start, end)
  const place = (point: Point, turn: number) => transformAt(point, turn, play)
  if (play.beam) return [{ opacity: 1, transform: place(start, angle) }, { opacity: 1, transform: place(start, angle) }]
  if (play.arc) {
    // Up over a high middle point and down again, tilting up at the start and down at the end.
    const top = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 - distance(start, end) * ARC_HEIGHT }
    return [
      { opacity: 1, transform: place(start, -35), easing: 'ease-out' },
      { opacity: 1, transform: place(top, 0), easing: 'ease-in' },
      { opacity: play.fade ? 0 : 1, transform: place(end, 35) },
    ]
  }
  return [
    { opacity: 1, transform: place(start, angle) },
    { opacity: play.fade ? 0 : 1, transform: place(end, angle) },
  ]
}

/** Where a sprite sits and how it's turned: its middle (a beam: its left end) on the point. */
function transformAt(point: Point, degrees: number, play: SpritePlay): string {
  // CSS applies these right to left: flip, turn, centre on the box's own middle (or left end), then move.
  // The box starts at the layer's top left, so moving it by the point's x and y puts it there.
  const centring = play.beam ? 'translate(0, -50%)' : 'translate(-50%, -50%)'
  const flip = play.mirrored ? ' scaleX(-1)' : ''
  return `translate(${point.x}px, ${point.y}px) ${centring} rotate(${degrees}deg)${flip}`
}

function moveTiming(play: SpritePlay): KeyframeAnimationOptions {
  // fill 'none': before its delay and after its time the sprite goes back to its own style, which is hidden.
  return { delay: play.delayMs, duration: Math.max(1, play.durationMs), fill: 'none', easing: play.arc ? 'linear' : 'ease-in' }
}

/** The flip book: the sheet slides one frame to the left per step, from the first frame to past the last. */
function flipFrames(width: number, frames: number): Keyframe[] {
  return [{ backgroundPosition: '0px 0px' }, { backgroundPosition: `${-width * frames}px 0px` }]
}

/** steps(n) jumps instead of sliding: frame 1, 2, 3, 4. Looping effects go round while they're seen; the rest play once. */
function flipTiming(play: SpritePlay, frames: number): KeyframeAnimationOptions {
  const easing = `steps(${frames}, end)`
  if (play.loop) return { delay: play.delayMs, duration: FLYING_FRAME_MS * frames, iterations: Math.ceil(play.durationMs / (FLYING_FRAME_MS * frames)) || 1, easing }
  return { delay: play.delayMs, duration: Math.max(1, play.durationMs), easing }
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

/** The angle from a to b, in degrees (0 is straight right, positive turns down, like the screen's y). */
function angleOf(a: Point, b: Point): number {
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
}

/** True when the player's device asks for less motion; then no effects play (the jump is off too, see index.css). */
function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}
