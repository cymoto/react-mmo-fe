/**
 * useSpaceKey: calls `onSpace` each time Space is pressed (not again while it's
 * held down). The quick-time cards use it: stopping the casting card's timer
 * (CastCard.tsx) and firing the aiming card's shot (AimCard.tsx).
 */
import { isFirstPressOf, useWindowKeyDown } from './useWindowKeyDown'

/** The `key` a keyboard event gives for the space bar. */
const SPACE = ' '

export function useSpaceKey(onSpace: () => void): void {
  useWindowKeyDown((event) => {
    if (!isFirstPressOf(SPACE, event)) return
    // preventDefault stops Space scrolling the page or pressing a button that has focus.
    event.preventDefault()
    onSpace()
  })
}
