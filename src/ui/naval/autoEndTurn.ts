/**
 * autoEndTurn: when the sea battle screen ends the player's turn by itself (n: "naval
 * battle auto end turn when all ships moved"). useNavalControls.ts asks this after every
 * playback; the End turn button still ends the turn early. Land battles don't do this.
 */
import type { NavalEvent } from '../../naval/events'
import type { NavalBattle } from '../../naval/navalBattle'
import { allShipsDone } from '../../naval/shipOptions'

export interface AutoEndTurnCheck {
  battle: NavalBattle
  /** The events still being played back (the turn only ends once they're all shown). */
  playing: readonly NavalEvent[]
  /**
   * True once the player has given an order this turn. Without one the turn never ends by
   * itself, so a fleet that starts a turn with nothing it can do doesn't skip turn after turn.
   */
  orderedThisTurn: boolean
}

/** True when the turn should end now: an order was given, its playback is over, and every ship of yours is done. */
export const shouldAutoEndTurn = ({ battle, playing, orderedThisTurn }: AutoEndTurnCheck): boolean =>
  orderedThisTurn && playing.length === 0 && allShipsDone(battle)
