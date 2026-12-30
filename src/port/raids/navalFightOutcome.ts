/**
 * The end of a naval fight's battle: once it's won or lost, finishNavalFight
 * works out what happens.
 *
 * Ships that sank or were taken never come back (n), and wall cannons knocked out are gone (guess).
 * Sea fight won: the ships left carry on with what's left of their crew and riflemen,
 *   and the trip sails again (home later by the time it stood still). If none of the
 *   port's own ships is left (only pirate ships taken by boarding), nothing can carry the cargo: it's lost.
 * Sea fight lost: the cargo is lost, and the trip is over.
 * Port raid won: the ships left are back in port.
 * Port raid lost: the pirates take the port's whole stockpile.
 * Either way the fight and its letter are gone, and port.fightResult keeps how it ended.
 */
import type { GameState } from '../../core/gameState'
import { withoutNavalFightLetter } from '../../mail/navalFightLetters'
import { emptyResources, type Resources } from '../../map/resources'
import { survivingFleet, type FleetShip } from '../../naval/fleets/fleetBattles'
import type { NavalBattle } from '../../naval/navalBattle'
import { isWallCannon } from '../../naval/shipKinds'
import { withoutNavalFight, type NavalFight, type NavalFightResult } from './navalFights'
import { withPortLog, type Port, type PortShip } from '../port'
import { findTrip, replaceTrip, unfrozenTrip, withoutTrip } from '../tradeTrips'

type Outcome = NavalFightResult['result']

/** What happens once a naval fight is won or lost (see the top of this file). */
export const finishNavalFight = (state: GameState, fight: NavalFight, result: Outcome): GameState => {
  const survivors = fight.battle ? shipsLeft(fight.battle, fight.ships) : []
  const cleared = { ...state.port, fights: withoutNavalFight(state.port.fights, fight.id) }
  const { port, resourcesLost } = fight.kind === 'seaFight' ? afterSeaFight(cleared, fight, survivors, result) : afterPortRaid(cleared, fight, survivors, result)
  const fightResult = resultOf(fight, result, survivors, resourcesLost)
  return { ...state, port: { ...port, fightResult }, mail: withoutNavalFightLetter(state.mail, fight.id) }
}

/**
 * The port's own ships still afloat (and still the player's) at the end of the battle, with the
 * men left aboard. Each keeps its captain, unless the pirates took it and it was taken back
 * (its captain was freed then). `sent` are the port's ships as they went into the battle.
 */
export const shipsLeft = (battle: NavalBattle, sent: readonly PortShip[]): PortShip[] => {
  return survivingFleet(battle).map((ship) => asPortShip(ship, sent))
}

/** A ship from the battle back as one of the port's ships: its captain is the hero its captain unit stands for. */
const asPortShip = (ship: FleetShip, sent: readonly PortShip[]): PortShip => {
  const { captainUnit, ...rest } = ship
  const before = sent.find((other) => other.id === ship.id)
  // A hero's captain unit has the hero's own id. A ship that set out with no hero still has none:
  // its default captain (who may have been knocked out on deck) is made afresh for the next battle.
  const captain = captainUnit && before?.captain === captainUnit.id ? captainUnit.id : null
  return { ...rest, name: ship.name ?? before?.name ?? 'a ship', captain }
}

/** The port after a sea fight, and what the pirates took. */
const afterSeaFight = (port: Port, fight: NavalFight, survivors: PortShip[], result: Outcome): { port: Port; resourcesLost: Resources } => {
  const trip = fight.trip === null ? undefined : findTrip(port.trips, fight.trip)
  if (!trip) return { port, resourcesLost: emptyResources() }
  if (result === 'won' && survivors.length > 0) {
    const sailing = unfrozenTrip({ ...trip, ships: survivors }, port.clock)
    return { port: withPortLog({ ...port, trips: replaceTrip(port.trips, sailing) }, 'Your trade trip beat off the pirates and sails on.'), resourcesLost: emptyResources() }
  }
  // Lost (or won with none of the port's ships left to carry the cargo): the cargo is gone; any ship left comes home.
  const over = { ...port, trips: withoutTrip(port.trips, trip.id), ships: [...port.ships, ...survivors] }
  return { port: withPortLog(over, 'Pirates took a trade trip’s cargo.'), resourcesLost: trip.cargo }
}

/** The port after a raid's battle, and what the pirates took. Wall cannons knocked out are gone either way. */
const afterPortRaid = (port: Port, fight: NavalFight, survivors: PortShip[], result: Outcome): { port: Port; resourcesLost: Resources } => {
  const walls = Math.max(0, port.wallCannons - wallCannonsLost(fight))
  const back = { ...port, ships: [...port.ships, ...survivors], wallCannons: walls }
  if (result === 'won') return { port: withPortLog(back, 'The port drove the pirates off.'), resourcesLost: emptyResources() }
  return { port: withPortLog({ ...back, stockpile: emptyResources() }, 'Pirates beat the port’s defenders and took its whole stockpile.'), resourcesLost: port.stockpile }
}

/** How many of the wall cannons that went into the battle were knocked out. */
const wallCannonsLost = (fight: NavalFight): number => {
  if (!fight.battle) return 0
  const standing = fight.battle.ships.filter((ship) => isWallCannon(ship) && ship.side === 'player').length
  return Math.max(0, fight.wallCannons - standing)
}

/** What the battle screen shows once the fight is over. */
const resultOf = (fight: NavalFight, result: Outcome, survivors: PortShip[], resourcesLost: Resources): NavalFightResult => {
  const shipsLost = fight.ships.filter((ship) => !survivors.some((left) => left.id === ship.id)).map((ship) => ship.name)
  return { fight: fight.id, kind: fight.kind, result, shipsLost, wallCannonsLost: wallCannonsLost(fight), resourcesLost, battle: fight.battle }
}
