/**
 * The keyframes that move and animate one sprite on a fight card's effect layer
 * (SceneEffect.tsx plays them with the browser's element.animate).
 *
 * Keyframes are the steps of an animation, the same idea as a CSS
 * @keyframes rule: "at the start be here, at the end be there", and the
 * browser fills in everything between.
 */
import { ARC_HEIGHT, FLYING_FRAME_MS } from '../../../config/effects'
import type { SpritePlay } from './effectPlays'
import { angleOf, distance, type Point } from './effectSpots'


/** The moving: through each point of the path, seen the whole time (fading at the end for a miss). */
export const moveFrames = (play: SpritePlay): Keyframe[] => {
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
export const transformAt = (point: Point, degrees: number, play: Pick<SpritePlay, 'beam' | 'mirrored'>): string => {
  // CSS applies these right to left: flip, turn, centre on the box's own middle (or left end), then move.
  // The box starts at the layer's top left, so moving it by the point's x and y puts it there.
  const centring = play.beam ? 'translate(0, -50%)' : 'translate(-50%, -50%)'
  const flip = play.mirrored ? ' scaleX(-1)' : ''
  return `translate(${point.x}px, ${point.y}px) ${centring} rotate(${degrees}deg)${flip}`
}

/** When and how fast the sprite moves. */
export const moveTiming = (play: SpritePlay): KeyframeAnimationOptions => {
  // fill 'none': before its delay and after its time the sprite goes back to its own style, which is hidden.
  return { delay: play.delayMs, duration: Math.max(1, play.durationMs), fill: 'none', easing: play.arc ? 'linear' : 'ease-in' }
}

/** The flip book: the sheet slides one frame to the left per step, from the first frame to past the last. */
export const flipFrames = (width: number, frames: number): Keyframe[] => {
  return [{ backgroundPosition: '0px 0px' }, { backgroundPosition: `${-width * frames}px 0px` }]
}

/** steps(n) jumps instead of sliding: frame 1, 2, 3, 4. Looping effects go round while they're seen; the rest play once. */
export const flipTiming = (play: SpritePlay, frames: number): KeyframeAnimationOptions => {
  const easing = `steps(${frames}, end)`
  if (play.loop) {
    const loopMs = FLYING_FRAME_MS * frames
    // Enough loops to cover the whole flight (at least one: a time of 0, under 0 or not a number still loops once).
    return { delay: play.delayMs, duration: loopMs, iterations: Math.max(1, Math.ceil(play.durationMs / loopMs) || 1), easing }
  }
  return { delay: play.delayMs, duration: Math.max(1, play.durationMs), easing }
}
