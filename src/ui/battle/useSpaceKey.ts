/**
 * useSpaceKey: calls `onSpace` each time Space is pressed (not again while it's
 * held down). The quick-time cards use it: stopping the casting card's timer
 * (CastCard.tsx) and firing the aiming card's shot (AimCard.tsx).
 */
import { useEffect, useRef } from 'react'

export function useSpaceKey(onSpace: () => void): void {
  // The listener is added once, so it calls the newest function through a ref.
  const latest = useRef(onSpace)
  latest.current = onSpace
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // event.repeat is true for the extra presses a held-down key sends.
      if (event.key !== ' ' || event.repeat) return
      // preventDefault stops Space scrolling the page or pressing a button that has focus.
      event.preventDefault()
      latest.current()
    }
    window.addEventListener('keydown', onKey)
    // The cleanup takes the listener off when the card closes.
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
