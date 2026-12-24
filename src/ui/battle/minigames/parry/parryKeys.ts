/**
 * The keyboard side of the parry arrow game (ParryPrompt.tsx): which keys
 * count as which arrow, how each arrow is drawn, and when the presses so far
 * are a finished answer. The rules (battle/parry.ts) judge the answer itself.
 */
import type { ParryArrow } from '../../../../battle/attacks/parry'

/** How each arrow looks on screen. */
export const ARROW_SYMBOLS: Record<ParryArrow, string> = { up: '▲', down: '▼', left: '◀', right: '▶' }

/** Which keyboard keys count as which arrow: the arrow keys, and WASD. */
const KEY_TO_ARROW: Record<string, ParryArrow> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
}

/** The arrow a key stands for (WASD in either case, so Caps Lock doesn't matter), or undefined for any other key. */
export function arrowForKey(key: string): ParryArrow | undefined {
  return KEY_TO_ARROW[key] ?? KEY_TO_ARROW[key.toLowerCase()]
}

/** True once the presses should be sent: the newest one is wrong, or every arrow has been pressed. */
export function isAnswerReady(arrows: ParryArrow[], pressed: ParryArrow[]): boolean {
  const newest = pressed.length - 1
  const wrong = arrows[newest] !== pressed[newest]
  return wrong || pressed.length === arrows.length
}
