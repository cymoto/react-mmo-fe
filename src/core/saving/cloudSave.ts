/**
 * Cloud saves: which save to play when there's one in this browser and one
 * online (saved with Google sign-in).
 *
 * The rule is simple: play the one that was played last, going by when its
 * clock last ticked. That way playing on a phone, then a laptop, picks up
 * where you left off. On a tie, keep this browser's.
 *
 * One exception: a game where nobody has made their character yet hasn't really
 * started (a new browser opens on the character maker), so a started game always
 * beats it. Otherwise opening the game on a new device would replace the real online game.
 */
import type { GameState } from '../gameState'

/** The save to play: whichever of the two was played last, or the one that exists. Null when there's neither. */
export const pickNewerSave = (browser: GameState | null, online: GameState | null): GameState | null => {
  if (!browser) return online
  if (!online) return browser
  if (hasStarted(browser) !== hasStarted(online)) return hasStarted(online) ? online : browser
  return online.lastTickAt > browser.lastTickAt ? online : browser
}

/** True once the player has made their own character (see heroes/playerCharacter.ts). */
const hasStarted = (game: GameState): boolean => {
  return game.playerHeroId !== null
}
