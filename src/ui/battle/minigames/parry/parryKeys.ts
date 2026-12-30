/**
 * The keyboard side of the parry arrow game (ParryPrompt.tsx): which keys
 * count as which arrow, how each arrow is drawn, and when the presses so far
 * are a finished answer. The rules (battle/parry.ts) judge the answer itself.
 */
import type { ParryArrow } from '../../../../battle/attacks/parry'
import { directionOfKey } from '../../../shared/keyboard/keys'

/** How each arrow looks on screen. */
export const ARROW_SYMBOLS: Record<ParryArrow, string> = { up: '▲', down: '▼', left: '◀', right: '▶' }

/**
 * The arrow a key stands for: the arrow keys, and WASD in either case (so Caps Lock doesn't matter),
 * or undefined for any other key. The four directions are the same ones the rest of the battle uses
 * (see ui/shared/keyboard/keys.ts). In the parry WASD only answers the arrows; it never acts as Space here.
 */
export const arrowForKey = (key: string): ParryArrow | undefined => {
  return directionOfKey(key)
}

/** True once the presses should be sent: the newest one is wrong, or every arrow has been pressed. */
export const isAnswerReady = (arrows: ParryArrow[], pressed: ParryArrow[]): boolean => {
  const newest = pressed.length - 1
  const wrong = arrows[newest] !== pressed[newest]
  return wrong || pressed.length === arrows.length
}
