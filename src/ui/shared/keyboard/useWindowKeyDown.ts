/**
 * useWindowKeyDown: calls `onKeyDown` for every key pressed anywhere on the
 * page, while the component that calls it is on the screen.
 *
 * The listener goes on the whole window, since the keyboard isn't tied to any
 * one element. It's added once, when the component appears, and reads the
 * newest `onKeyDown` through a ref, so the newest state is always used without
 * taking the listener off and on again on every draw.
 *
 * The battle screen uses it for the grid's keys (useBattleKeys.ts), the parry arrows
 * (ParryPrompt.tsx) and Space on the quick-time cards (useSpaceKey.ts; WASD too on the casting circle).
 */
import { useEffect } from 'react'
import { useLatest } from '../../battle/minigames/useCardClocks'

export const useWindowKeyDown = (onKeyDown: (event: KeyboardEvent) => void): void => {
  const latest = useLatest(onKeyDown)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => latest.current(event)
    window.addEventListener('keydown', onKey)
    // The cleanup takes the listener off when the component goes away.
    return () => window.removeEventListener('keydown', onKey)
  }, [latest])
}

/** True for the first press of `key` (not the extra presses a held-down key sends: those have event.repeat set). */
export const isFirstPressOf = (key: string, event: Pick<KeyboardEvent, 'key' | 'repeat'>): boolean => {
  return event.key === key && !event.repeat
}
