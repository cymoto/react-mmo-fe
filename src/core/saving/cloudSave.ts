/**
 * Cloud saves: which save to play when there's one in this browser and one
 * online (saved with Google sign-in).
 *
 * The rule is simple: play the one that was played last, going by when its
 * clock last ticked. That way playing on a phone, then a laptop, picks up
 * where you left off. On a tie, keep this browser's.
 */
import type { GameState } from '../gameState'

/** The save to play: whichever of the two was played last, or the one that exists. Null when there's neither. */
export function pickNewerSave(browser: GameState | null, online: GameState | null): GameState | null {
  if (!browser) return online
  if (!online) return browser
  return online.lastTickAt > browser.lastTickAt ? online : browser
}
