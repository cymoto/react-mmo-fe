/**
 * Actions: every change to the game is described by a small plain object
 * like { type: 'tick', now: 1766282400000, player: 'local' }.
 *
 * Because actions are plain data, they could later be sent over the
 * network to a server that runs the same rules (multiplayer).
 */

/** The id used for the one player in single player. Multiplayer gives each player their own. */
export const LOCAL_PLAYER = 'local'

/** Time passes: pay income for the whole seconds since the last tick. */
export interface TickAction {
  type: 'tick'
  now: number
  player: string
}

/** The game was opened again after being closed. */
export interface ResumeAction {
  type: 'resume'
  now: number
  player: string
}

export type Action = TickAction | ResumeAction
