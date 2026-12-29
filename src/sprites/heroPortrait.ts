/**
 * Where to cut a hero's round portrait out of their sprite (see src/ui/shared/HeroPortrait.tsx).
 *
 * The portrait is the first idle frame of the hero's body, armor and hair, drawn much bigger
 * than the circle and slid so only a square around the head shows: the circle hides the rest.
 * This file works out that size and slide, as percentages of the circle, from where
 * layout.json says the head is ("heads": the head's centre in every frame of every row).
 * Pure: the caller passes the layout.
 */
import type { SpriteLayout } from './spriteSheets'

/** How many pixels of the 48 x 48 frame the portrait's square shows, across and down: the head and a bit of the shoulders. */
export const PORTRAIT_SIDE = 30

/** How far (in pixels) the head's centre sits below the top of the square, so tall hair (the flat top) still fits. */
const HEAD_FROM_TOP = 13

/** The head's centre in the first idle frame when the layout doesn't list heads (the drawn sheets' spot). */
const USUAL_HEAD: readonly number[] = [24, 13]

/** How to place the sprite inside the circle, as percentages of the circle's width (CSS width, left and top). */
export interface PortraitCrop {
  sizePercent: number
  leftPercent: number
  topPercent: number
}

/** The size and slide that show the square around the head of the first idle frame. */
export const portraitCrop = (layout: SpriteLayout): PortraitCrop => {
  const [headX, headY] = idleHead(layout)
  const squareLeft = headX - PORTRAIT_SIDE / 2
  const squareTop = headY - HEAD_FROM_TOP
  return {
    sizePercent: asPercent(layout.frame),
    // Negative: the sprite moves left and up so the square's corner lands on the circle's corner.
    leftPercent: asPercent(-squareLeft),
    topPercent: asPercent(-squareTop),
  }
}

/** The head's centre in the first idle frame. */
const idleHead = (layout: SpriteLayout): readonly number[] => {
  return layout.heads?.idle?.[0] ?? USUAL_HEAD
}

/** A length in frame pixels as a percentage of the square's side. */
const asPercent = (pixels: number): number => {
  return (pixels / PORTRAIT_SIDE) * 100
}
