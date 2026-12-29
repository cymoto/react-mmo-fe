/**
 * Aiming with the mouse (n: "let users aim with mouse"): turns where the mouse pointer is on
 * the screen (in pixels) into a place on the aiming card, in "target sizes" from the target's
 * spot, the same units the crosshair uses (see aimWaves.ts). A plain function, so it can be
 * tested without a screen; usePointerAim.ts calls it as the mouse moves.
 *
 * The target's box on the screen is slid about as the target moves (see movedStyle in
 * AimCard.tsx), but the crosshair is measured from the target's spot, which stays put. So the
 * box's middle is moved back by how far the target has slid to find the spot. One target size
 * is the box's width, across and down alike (the box is 6 wide and 7 tall).
 */
import type { AimPoint } from './aimWaves'

/** A box on the screen in pixels, like the one getBoundingClientRect gives. */
export interface ScreenBox {
  left: number
  top: number
  width: number
  height: number
}

/** The pointer at `pointer` (screen pixels), in target sizes from the spot of a target drawn in `box`, slid by `targetOffset`. */
export const pointerAimPoint = (pointer: { x: number; y: number }, box: ScreenBox, targetOffset: AimPoint): AimPoint => {
  const size = box.width
  // The spot's middle: the box's middle, moved back by how far the target slid (in pixels).
  const spotX = box.left + box.width / 2 - targetOffset.x * size
  const spotY = box.top + box.height / 2 - targetOffset.y * size
  return { x: (pointer.x - spotX) / size, y: (pointer.y - spotY) / size }
}
