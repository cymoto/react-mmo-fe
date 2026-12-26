/**
 * useSpaceKey: calls `onSpace` each time Space is pressed (not again while it's
 * held down). Any WASD key counts as Space too (see keyboard/keys.ts). The
 * quick-time cards use it: stopping the casting card's circle timer
 * (CastingSteps.tsx), firing the aiming card's shot (AimCard.tsx) and stopping
 * the strike card's marker (StrikeCard.tsx).
 *
 * The casting card's typing step doesn't use it, so there W, A, S and D are
 * just letters typed into the box.
 */
import { isSpaceLikeKey } from '../keyboard/keys'
import { useWindowKeyDown } from './useWindowKeyDown'

export function useSpaceKey(onSpace: () => void): void {
  useWindowKeyDown((event) => {
    // event.repeat is true for the extra presses a held-down key sends; only the first one counts.
    if (event.repeat || !isSpaceLikeKey(event.key)) return
    // preventDefault stops Space scrolling the page or pressing a button that has focus.
    event.preventDefault()
    onSpace()
  })
}
