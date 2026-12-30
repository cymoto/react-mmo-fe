/**
 * Everything one ship can do right now, in one place: whether it can still
 * sail, and the targets for each broadside, the rifles and boarding. The
 * screen uses it to light up buttons and targets, and the enemy uses it to
 * weigh up where to sail.
 */
import { boardingChance, boardingTargets } from './boarding/boarding'
import { broadsideTargets } from './cannons'
import { canSail } from './movement'
import { shipsOf, type NavalBattle } from './navalBattle'
import { rifleTargets } from './rifles'
import type { Ship } from './ships'

export interface BoardingOption {
  ship: Ship
  chance: number
}

export interface ShipOptions {
  /** It has moves left to sail with (it can sail again after firing). */
  canMove: boolean
  port: Ship[]
  starboard: Ship[]
  rifles: Ship[]
  board: BoardingOption[]
}

/** Everything this ship could do right now: whether it can sail, and who it could fire at, shoot at or board. */
export const shipOptions = (battle: NavalBattle, ship: Ship): ShipOptions => {
  return {
    canMove: canSail(battle, ship),
    port: broadsideTargets(battle, ship, 'port'),
    starboard: broadsideTargets(battle, ship, 'starboard'),
    rifles: rifleTargets(battle, ship),
    board: boardingTargets(battle, ship).map((target) => ({ ship: target, chance: boardingChance(ship.riflemen, target.riflemen) })),
  }
}

/** True if the ship has anything left to do this turn. */
export const hasAnythingLeft = (options: ShipOptions): boolean => {
  return options.canMove || options.port.length + options.starboard.length + options.rifles.length + options.board.length > 0
}

/**
 * True when every one of the player's ships has finished its turn: it's done (it waited,
 * boarded or was just taken) or has nothing left it can do. The sea battle screen then ends
 * the turn by itself, as if End turn were pressed (n). False once the battle is over, while a
 * fight on deck is on, or with no player ships left, since there's no turn to end then.
 */
export const allShipsDone = (battle: NavalBattle): boolean => {
  if (battle.result || battle.boarding) return false
  const mine = shipsOf(battle, 'player')
  return mine.length > 0 && mine.every((ship) => !hasAnythingLeft(shipOptions(battle, ship)))
}
