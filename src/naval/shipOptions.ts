/**
 * Everything one ship can do right now, in one place: whether it can still
 * sail, and the targets for each broadside, the rifles and boarding. The
 * screen uses it to light up buttons and targets, and the enemy uses it to
 * weigh up where to sail.
 */
import { boardingChance, boardingTargets } from './boarding'
import { broadsideTargets } from './cannons'
import { canSail } from './movement'
import type { NavalBattle } from './navalBattle'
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
export function shipOptions(battle: NavalBattle, ship: Ship): ShipOptions {
  return {
    canMove: canSail(battle, ship),
    port: broadsideTargets(battle, ship, 'port'),
    starboard: broadsideTargets(battle, ship, 'starboard'),
    rifles: rifleTargets(battle, ship),
    board: boardingTargets(battle, ship).map((target) => ({ ship: target, chance: boardingChance(ship.riflemen, target.riflemen) })),
  }
}

/** True if the ship has anything left to do this turn. */
export function hasAnythingLeft(options: ShipOptions): boolean {
  return options.canMove || options.port.length + options.starboard.length + options.rifles.length + options.board.length > 0
}
