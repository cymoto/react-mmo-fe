/**
 * Actions: every change to the game is described by a small plain object
 * like { type: 'tick', now: 1766282400000, player: 'local' }.
 *
 * Because actions are plain data, they could later be sent over the
 * network to a server that runs the same rules (multiplayer).
 */
import type { BuildingKind } from './buildings'

/** The id used for the one player in single player. Multiplayer gives each player their own. */
export const LOCAL_PLAYER = 'local'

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

/** Buy one building in the shop, if the player can afford it. */
export interface BuyBuildingAction {
  type: 'buyBuilding'
  building: BuildingKind
  player: string
}

/** The player has seen the "while you were away" message, so hide it. */
export interface DismissAwayEarningsAction {
  type: 'dismissAwayEarnings'
  player: string
}

export type Action = TickAction | ResumeAction | BuyBuildingAction | DismissAwayEarningsAction
