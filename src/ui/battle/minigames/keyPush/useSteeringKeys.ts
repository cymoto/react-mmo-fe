/**
 * useSteeringKeys: keeps track of which steering keys (the arrow keys and WASD) are held
 * down right now, while the aiming or strike card is on the screen. The card's game reads
 * the set each frame and turns it into a push (see keyPush.ts).
 *
 * The browser sends "keydown" when a key goes down and "keyup" when it comes back up, so a
 * key is in the set from its keydown to its keyup. If the window loses the keyboard (the
 * player clicks into another window), every key is let go, so none gets stuck held.
 *
 * `axes` says which ways count: 'all' for the crosshair, 'sideways' (left and right only) for
 * the strike bar. The arrow keys never scroll the page while the card is up. The battle board's
 * own keys are switched off while a card is up (see BattleBoard.tsx), so these don't move its cursor.
 */
import { useEffect, useRef } from 'react'
import { directionOfKey, steeringDirectionOfKey, type Direction, type SteerAxes } from '../../../shared/keyboard/keys'
import type { ValueBox } from '../useCardClocks'

export const useSteeringKeys = (axes: SteerAxes): ValueBox<Set<Direction>> => {
  // A ref, not state: holding a key shouldn't redraw the card by itself (the card's frame clock already redraws it every frame).
  const held = useRef(new Set<Direction>())
  useEffect(() => {
    const keys = held.current
    const onDown = (event: KeyboardEvent) => {
      const direction = directionOfKey(event.key)
      if (!direction) return
      // preventDefault stops the arrow keys scrolling the page (even up and down on the strike bar, where they do nothing).
      event.preventDefault()
      const steering = steeringDirectionOfKey(event.key, axes)
      if (steering) keys.add(steering)
    }
    const onUp = (event: KeyboardEvent) => {
      const direction = directionOfKey(event.key)
      if (direction) keys.delete(direction)
    }
    const letGoOfAll = () => keys.clear()
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', letGoOfAll)
    // The cleanup takes the listeners off when the card closes, and forgets any key still held.
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', letGoOfAll)
      keys.clear()
    }
  }, [axes])
  return held
}
