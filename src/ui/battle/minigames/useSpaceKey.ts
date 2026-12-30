/**
 * useSpaceKey: calls `onSpace` each time Space is pressed (not again while it's
 * held down). The quick-time cards use it: stopping the casting card's circle timer
 * (CastingSteps.tsx), firing the aiming card's shot (AimCard.tsx) and stopping
 * the strike card's marker (StrikeCard.tsx).
 *
 * On the casting circle any WASD key counts as Space too (see ui/shared/keyboard/keys.ts). The
 * aimers pass `{ wasdFires: false }`, because there WASD steers instead (see keyPush/),
 * and there Enter fires too (n: "enter and space should both work for shooting/aiming").
 * The casting card's typing step doesn't use it, so there W, A, S and D are
 * just letters typed into the box.
 */
import { isAimerFireKey, isSpaceLikeKey } from '../../shared/keyboard/keys'
import { useWindowKeyDown } from '../../shared/keyboard/useWindowKeyDown'

export const useSpaceKey = (onSpace: () => void, options: { wasdFires?: boolean } = {}): void => {
  const wasdFires = options.wasdFires ?? true
  useWindowKeyDown((event) => {
    // The casting circle: Space or WASD. The aimers: Space or Enter.
    const fires = wasdFires ? isSpaceLikeKey(event.key) : isAimerFireKey(event.key)
    // event.repeat is true for the extra presses a held-down key sends; only the first one counts.
    if (event.repeat || !fires) return
    // preventDefault stops Space scrolling the page, and Space or Enter pressing a button that has focus.
    event.preventDefault()
    onSpace()
  })
}
