/**
 * Actions on the Home screen.
 */

/** The player has seen the "while you were away" message, so hide it. */
export interface DismissAwayEarningsAction {
  type: 'dismissAwayEarnings'
  player: string
}

/** The temporary test button: add 100 gold and 100 of every supply (see testResources.ts). */
export interface AddTestResourcesAction {
  type: 'addTestResources'
  player: string
}
