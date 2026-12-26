/**
 * The arithmetic behind a fight card's effect layer (SceneEffect.tsx):
 * where the fighters stand, which sprites to play where and when, and the
 * keyframes that move and animate each one. Nothing here touches the page,
 * so all of it can be tested; SceneEffect.tsx measures the page and plays
 * what these return.
 *
 * Keyframes are the steps of an animation, the same idea as a CSS
 * @keyframes rule: "at the start be here, at the end be there", and the
 * browser fills in everything between.
 */
import type { EffectId, EffectPlan } from '../../../battle/scenes/sceneEffects'
import { ARC_HEIGHT, DODGE_OVERSHOOT, EFFECTS, FLYING_FRAME_MS } from '../../../config/effects'

/** A point on the layer, in CSS pixels from its top left corner. */
export interface Point {
  x: number
  y: number
}

/** An element's box on the layer, in CSS pixels from the layer's top left corner. */
export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** Where the fighters stand on the layer, and how big one sprite pixel should be. */
export interface Spots {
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
export interface SpritePlay {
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

// ---------------------------------------------------------------------------
// Where the fighters stand
// ---------------------------------------------------------------------------

/** How far the attacker's jump carries it at its top, as shares of its own size (the fight-jump keyframes in fightCard/fightCard.css). */
const JUMP_TOP = { x: 0.35, y: -0.22 }
/** Where a shot leaves the attacker's box, as shares of its size: its front hand, about chest high. */
const HAND = { x: 0.8, y: 0.45 }
/** The width of one fighter's sprite frame, in sprite pixels (see public/art/sprites/layout.json). */
export const FIGHTER_FRAME = 48

/** The spots, from the attacker's box and each defender's box (all measured on the layer). */
export function spotsFromBoxes(attacker: Box, defenders: Box[]): Spots {
  return {
    launch: { x: attacker.x + attacker.width * (HAND.x + JUMP_TOP.x), y: attacker.y + attacker.height * (HAND.y + JUMP_TOP.y) },
    actor: middleOf(attacker),
    targets: defenders.map(middleOf),
    // Never smaller than one CSS pixel per sprite pixel.
    scale: Math.max(1, attacker.width / FIGHTER_FRAME),
  }
}

/** The middle of a box. */
export function middleOf(box: Box): Point {
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

// ---------------------------------------------------------------------------
// Turning the plan into sprites
// ---------------------------------------------------------------------------

/**
 * Every sprite the plan needs: the launch flash, the main effect for each target, and each burst.
 * `time` is the fight speed setting's multiplier (1 at normal speed); every time is scaled by it.
 */
export function playsFor(plan: EffectPlan, spots: Spots, time: number): SpritePlay[] {
  const at = (ms: number) => ms * time
  const plays: SpritePlay[] = []
  if (plan.launch) plays.push(onSpot('launch', plan.launch, spots.launch, at(plan.startMs), at(EFFECTS[plan.launch].ms)))
  if (plan.motion === 'self') plays.push(onSpot('self', plan.effect, spots.actor, at(plan.startMs), at(plan.endMs - plan.startMs)))
  plan.targets.forEach((target, i) => {
    const spot = spots.targets[i]
    // A target with no fighter on the card (it wasn't measured) gets nothing.
    if (!spot) return
    const main = mainPlay(plan, spots, spot, target.dodged, at)
    if (main) plays.push({ ...main, key: `main-${i}` })
    if (plan.burst && !target.dodged) plays.push(onSpot(`burst-${i}`, plan.burst, spot, at(plan.arriveMs), at(plan.burstMs)))
  })
  return plays
}

/** The main effect for one target, moving the way the plan says. Null when nothing goes to it. */
export function mainPlay(plan: EffectPlan, spots: Spots, spot: Point, dodged: boolean, at: (ms: number) => number): SpritePlay | null {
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
      // Played once on the one acting, in playsFor.
      return null
  }
}

/** A sprite that plays its frames once on one spot. */
export function onSpot(key: string, effect: EffectId, spot: Point, delayMs: number, durationMs: number): SpritePlay {
  return { key, effect, path: [spot], delayMs, durationMs, loop: false }
}

/** A point further along the line from `from` through `to`, for a shot that misses. */
export function past(from: Point, to: Point): Point {
  const k = 1 + DODGE_OVERSHOOT
  return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }
}

// ---------------------------------------------------------------------------
// Keyframes for one sprite
// ---------------------------------------------------------------------------

/** The moving: through each point of the path, seen the whole time (fading at the end for a miss). */
export function moveFrames(play: SpritePlay): Keyframe[] {
  const path = play.path.length === 1 ? [play.path[0], play.path[0]] : play.path
  const [start, end] = [path[0], path[path.length - 1]]
  // A flipped sprite faces left, so it's turned by the angle of the same line pointing right.
  const angle = play.mirrored ? angleOf(end, start) : angleOf(start, end)
  const place = (point: Point, turn: number) => transformAt(point, turn, play)
  // A beam doesn't move: it's stretched across from its start (see EffectSprite's width).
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
export function transformAt(point: Point, degrees: number, play: Pick<SpritePlay, 'beam' | 'mirrored'>): string {
  // CSS applies these right to left: flip, turn, centre on the box's own middle (or left end), then move.
  // The box starts at the layer's top left, so moving it by the point's x and y puts it there.
  const centring = play.beam ? 'translate(0, -50%)' : 'translate(-50%, -50%)'
  const flip = play.mirrored ? ' scaleX(-1)' : ''
  return `translate(${point.x}px, ${point.y}px) ${centring} rotate(${degrees}deg)${flip}`
}

/** When and how fast the sprite moves. */
export function moveTiming(play: SpritePlay): KeyframeAnimationOptions {
  // fill 'none': before its delay and after its time the sprite goes back to its own style, which is hidden.
  return { delay: play.delayMs, duration: Math.max(1, play.durationMs), fill: 'none', easing: play.arc ? 'linear' : 'ease-in' }
}

/** The flip book: the sheet slides one frame to the left per step, from the first frame to past the last. */
export function flipFrames(width: number, frames: number): Keyframe[] {
  return [{ backgroundPosition: '0px 0px' }, { backgroundPosition: `${-width * frames}px 0px` }]
}

/** steps(n) jumps instead of sliding: frame 1, 2, 3, 4. Looping effects go round while they're seen; the rest play once. */
export function flipTiming(play: SpritePlay, frames: number): KeyframeAnimationOptions {
  const easing = `steps(${frames}, end)`
  if (play.loop) {
    const loopMs = FLYING_FRAME_MS * frames
    // Enough loops to cover the whole flight (at least one).
    return { delay: play.delayMs, duration: loopMs, iterations: Math.ceil(play.durationMs / loopMs) || 1, easing }
  }
  return { delay: play.delayMs, duration: Math.max(1, play.durationMs), easing }
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

/** How far apart two points are, in CSS pixels. */
export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

/** The angle from a to b, in degrees (0 is straight right, positive turns down, like the screen's y). */
export function angleOf(a: Point, b: Point): number {
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
}
