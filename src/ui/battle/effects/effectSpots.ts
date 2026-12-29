/**
 * Where the fighters stand on a fight card's effect layer (SceneEffect.tsx),
 * worked out from the boxes measured on the page, plus the small bits of
 * geometry (distance, angle, a point past a target) the effects use.
 * Nothing here touches the page, so all of it can be tested.
 */
import { DODGE_OVERSHOOT } from '../../../config/effects'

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


/** How far the attacker's jump carries it at its top, as shares of its own size (the fight-jump keyframes in fightCard/fightCard.css). */
const JUMP_TOP = { x: 0.35, y: -0.22 }
/** Where a shot leaves the attacker's box, as shares of its size: its front hand, about chest high. */
const HAND = { x: 0.8, y: 0.45 }
/** The width of one fighter's sprite frame, in sprite pixels (see public/art/sprites/layout.json). */
export const FIGHTER_FRAME = 48

/** The spots, from the attacker's box and each defender's box (all measured on the layer). */
export const spotsFromBoxes = (attacker: Box, defenders: Box[]): Spots => {
  return {
    launch: { x: attacker.x + attacker.width * (HAND.x + JUMP_TOP.x), y: attacker.y + attacker.height * (HAND.y + JUMP_TOP.y) },
    actor: middleOf(attacker),
    targets: defenders.map(middleOf),
    // Never smaller than one CSS pixel per sprite pixel.
    scale: Math.max(1, attacker.width / FIGHTER_FRAME),
  }
}

/** The middle of a box. */
export const middleOf = (box: Box): Point => {
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

/** A point further along the line from `from` through `to`, for a shot that misses. */
export const past = (from: Point, to: Point): Point => {
  const k = 1 + DODGE_OVERSHOOT
  return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }
}


/** How far apart two points are, in CSS pixels. */
export const distance = (a: Point, b: Point): number => {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

/** The angle from a to b, in degrees (0 is straight right, positive turns down, like the screen's y). */
export const angleOf = (a: Point, b: Point): number => {
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
}
