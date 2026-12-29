/**
 * usePointerAim: follows the mouse over the aiming card's picture (n: "let users aim with
 * mouse"), so the crosshair can be drawn where the mouse points (with its little drift and the
 * keys' push on top; see crosshairAround in crosshair.ts).
 *
 * It gives back two things:
 * - `mouse`: a ref (a box that keeps its value between draws without redrawing by itself) holding
 *   where the mouse is, in target sizes from the target's spot, or null before the mouse has moved
 *   over the picture and after it leaves it. The card's frame clock redraws every frame, so the
 *   crosshair picks up the new place on the next frame.
 * - `handlers`: the pointer events to put on the element around the card.
 *
 * Only a real mouse moves the aim. A finger (or a pen) on a touch screen has no hover, so
 * touching only fires, where the crosshair already is (FightStage's onPress), without moving it.
 *
 * `targetOffset` is how far the target has slid right now: the mouse is measured from the
 * target's spot, which stays put while its picture slides (see pointerAim.ts).
 */
import { useRef, type PointerEvent } from 'react'
import type { AimPoint } from './aimWaves'
import { pointerAimPoint } from './pointerAim'
import type { ValueBox } from '../useCardClocks'

export interface PointerAim {
  mouse: ValueBox<AimPoint | null>
  handlers: { onPointerMove: (event: PointerEvent) => void; onPointerLeave: () => void }
}

/** The picture (the stage with the ground behind the fighters) and the target's box in it. These classes come from FightStage.tsx. */
const PICTURE = '.fight-stage'
const TARGET_BOX = '.fighter-defender'

export const usePointerAim = (targetOffset: AimPoint): PointerAim => {
  const mouse = useRef<AimPoint | null>(null)
  // The latest target offset, kept in a ref so the handlers (made on one draw) always read this draw's.
  const offset = useRef(targetOffset)
  offset.current = targetOffset

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    mouse.current = mousePointIn(event, offset.current)
  }
  const onPointerLeave = () => {
    mouse.current = null
  }
  return { mouse, handlers: { onPointerMove, onPointerLeave } }
}

/** Where the mouse is from the target's spot, or null when it isn't over the picture (or the target can't be found). */
const mousePointIn = (event: PointerEvent, targetOffset: AimPoint): AimPoint | null => {
  // `closest` walks up from the element under the mouse to the nearest one matching the selector.
  const picture = (event.target as Element).closest(PICTURE)
  const box = picture?.querySelector(TARGET_BOX)
  if (!box) return null
  // getBoundingClientRect is where the box is drawn on the screen right now, in pixels (slid with the target).
  return pointerAimPoint({ x: event.clientX, y: event.clientY }, box.getBoundingClientRect(), targetOffset)
}
