/**
 * Actions for time passing: the clock ticking, and the game opening again
 * after being closed.
 */

/** Time passes: pay income for the whole seconds since the last tick. */
export interface TickAction {
  type: 'tick'
  now: number
  player: string
}

/** The game was opened again after being closed: pay away earnings (up to 8 hours). */
export interface ResumeAction {
  type: 'resume'
  now: number
  player: string
}
