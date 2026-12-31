/**
 * The practice game: an admin's "Try a new game (not saved)" on the Info tab.
 *
 * It lets the admin play a brand new game from the character maker on, to see what a new
 * player sees, without touching their real game. While it's on:
 *   - the real game waits here, to one side, exactly as it was (nothing plays it),
 *   - the page plays a fresh game instead,
 *   - nothing is saved anywhere: every save path (saveToBrowser, uploadSave, claimGifts,
 *     syncOnline and the Admin tab's requests) asks isPracticing() first and does nothing.
 * Leaving hands the real game back, with the time away counted the way reopening the game does
 * (the 'resume' rule), so its income keeps counting as if the tab had been closed.
 *
 * This is the one switch for all of that: the practice game is on exactly when a real game is
 * waiting here.
 */
import { LOCAL_PLAYER } from '../../core/actions'
import { applyAction } from '../../core/applyAction'
import { createNewGame, type GameState } from '../../core/gameState'
import { gameReducer, type GameMessage } from '../gameMessage'

/** Holds the real game while a practice game is played. A class keeps the waiting game private, so only these methods can touch it. */
export class PracticeGame {
  /** The real game, waiting. null when no practice game is going. */
  private waitingRealGame: GameState | null = null

  /** True while a practice game is being played (and so nothing may be saved). */
  get on(): boolean {
    return this.waitingRealGame !== null
  }

  /** Puts the real game to one side and hands back a brand new game to play, started at `now`. */
  start(realGame: GameState, now: number, seed: number = now): GameState {
    this.waitingRealGame = realGame
    return createNewGame(now, seed)
  }

  /**
   * Something meant for the real game that arrives while practicing (like an online save that
   * finished loading, or gifts from a sync that was already on its way) goes into the waiting
   * real game, not the practice one.
   */
  sendToRealGame(message: GameMessage): void {
    if (this.waitingRealGame === null) return
    this.waitingRealGame = gameReducer(this.waitingRealGame, message)
  }

  /** Ends the practice game (thrown away) and hands back the real game as of `now`, or null when none was waiting. */
  leave(now: number): GameState | null {
    const realGame = this.waitingRealGame
    this.waitingRealGame = null
    if (realGame === null) return null
    return applyAction(realGame, { type: 'resume', now, player: LOCAL_PLAYER })
  }
}

/** The page's one practice game switch. */
export const practiceGame = new PracticeGame()

/** True while a practice game is played: every save path checks this and saves nothing. */
export const isPracticing = (): boolean => practiceGame.on
