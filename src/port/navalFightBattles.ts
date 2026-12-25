/**
 * Naval fight battles: starting, playing and ending the battle of a naval fight
 * waiting in the Mail (see navalFights.ts), like the garrison's fights do
 * (map/raids/fightBattles.ts).
 *
 * - startNavalFight sets the battle up from the fight's own seed:
 *   a sea fight with the frozen trip's ships (createSeaFightBattle), a port raid
 *   with every ship in port and the wall cannons (createPortRaidBattle). The ships
 *   in port go out to fight, so they can't sail off on a trip meanwhile. A raid on a
 *   port that has no ships and no wall cannons left by then is lost at once.
 * - navalFightCommand runs one of the player's orders on the battle (naval/commands.ts).
 * - When the battle is won or lost, finishNavalFight works out what happens.
 *   Ships that sank or were taken never come back (n), and wall cannons knocked out are gone (guess).
 *   Sea fight won: the ships left carry on with what's left of their crew and riflemen,
 *     and the trip sails again (home later by the time it stood still). If none of the
 *     port's own ships is left (only pirate ships taken by boarding), nothing can carry the cargo: it's lost.
 *   Sea fight lost: the cargo is lost, and the trip is over.
 *   Port raid won: the ships left are back in port.
 *   Port raid lost: the pirates take the port's whole stockpile.
 *   Either way the fight and its letter are gone, and port.fightResult keeps how it ended.
 */
import type { NavalFightCommandAction, StartNavalFightAction } from '../core/actions'
import type { GameState } from '../core/gameState'
import { withoutNavalFightLetter } from '../mail/navalFightLetters'
import { emptyResources, type Resources } from '../map/resources'
import { runNavalCommand } from '../naval/commands'
import { createPortRaidBattle, createSeaFightBattle, survivingFleet } from '../naval/fleetBattles'
import type { NavalBattle } from '../naval/navalBattle'
import { isWallCannon } from '../naval/shipKinds'
import { findNavalFight, navalFightInBattle, replaceNavalFight, withoutNavalFight, type NavalFight, type NavalFightResult } from './navalFights'
import { withPortLog, type Port, type PortShip } from './port'
import { hasDefense } from './portRaids'
import { findTrip, replaceTrip, unfrozenTrip, withoutTrip } from './tradeTrips'

type Outcome = NavalFightResult['result']

/** The state with a changed port. */
function withPort(state: GameState, port: Port): GameState {
  return { ...state, port }
}

// --- Starting a battle ---

/** Starts a naval fight's battle. Refused if there's no such fight, its battle is on, or another naval battle is on. */
export function startNavalFight(state: GameState, action: StartNavalFightAction): GameState {
  const fight = findNavalFight(state.port.fights, action.fight)
  if (!fight || fight.battle !== null || navalFightInBattle(state.port.fights)) return state
  return fight.kind === 'seaFight' ? startSeaFight(state, fight) : startPortRaid(state, fight)
}

/** A sea fight's battle: the frozen trip's ships against the pirates. Refused if the trip is gone. */
function startSeaFight(state: GameState, fight: NavalFight): GameState {
  const trip = fight.trip === null ? undefined : findTrip(state.port.trips, fight.trip)
  if (!trip) return state
  const battle = createSeaFightBattle(trip.ships, fight.pirates, fight.seed)
  return withFight(state, { ...fight, ships: trip.ships, battle })
}

/** A port raid's battle: every ship in port and the wall cannons against the pirates. With neither left, the raid is lost at once. */
function startPortRaid(state: GameState, fight: NavalFight): GameState {
  const port = state.port
  if (!hasDefense(port.ships, port.wallCannons)) return finishNavalFight(state, fight, 'lost')
  const battle = createPortRaidBattle(port.ships, port.wallCannons, fight.pirates, fight.seed)
  const fighting = { ...fight, ships: port.ships, wallCannons: port.wallCannons, battle }
  return withFight(withPort(state, { ...port, ships: [] }), fighting)
}

/** The state with this fight swapped for its changed copy. */
function withFight(state: GameState, fight: NavalFight): GameState {
  return withPort(state, { ...state.port, fights: replaceNavalFight(state.port.fights, fight) })
}

// --- Orders in the battle ---

/** Runs one order on a naval fight's battle. Nothing changes if its battle isn't on or the order changed nothing. */
export function navalFightCommand(state: GameState, action: NavalFightCommandAction): GameState {
  const fight = findNavalFight(state.port.fights, action.fight)
  if (!fight?.battle || fight.battle.result) return state
  const battle = runNavalCommand(fight.battle, action.command)
  // An order that changes nothing gives back the very same battle.
  if (battle === fight.battle) return state
  const changed = { ...fight, battle }
  return battle.result ? finishNavalFight(state, changed, battle.result) : withFight(state, changed)
}

// --- Ending a fight ---

/** What happens once a naval fight is won or lost (see the top of this file). */
export function finishNavalFight(state: GameState, fight: NavalFight, result: Outcome): GameState {
  const survivors = fight.battle ? shipsLeft(fight.battle) : []
  const cleared = { ...state.port, fights: withoutNavalFight(state.port.fights, fight.id) }
  const { port, resourcesLost } = fight.kind === 'seaFight' ? afterSeaFight(cleared, fight, survivors, result) : afterPortRaid(cleared, fight, survivors, result)
  const fightResult = resultOf(fight, result, survivors, resourcesLost)
  return { ...state, port: { ...port, fightResult }, mail: withoutNavalFightLetter(state.mail, fight.id) }
}

/** The port's own ships still afloat (and still the player's) at the end of the battle. */
function shipsLeft(battle: NavalBattle): PortShip[] {
  return survivingFleet(battle).map((ship) => ({ ...ship, name: ship.name ?? 'a ship' }))
}

/** The port after a sea fight, and what the pirates took. */
function afterSeaFight(port: Port, fight: NavalFight, survivors: PortShip[], result: Outcome): { port: Port; resourcesLost: Resources } {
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
function afterPortRaid(port: Port, fight: NavalFight, survivors: PortShip[], result: Outcome): { port: Port; resourcesLost: Resources } {
  const walls = Math.max(0, port.wallCannons - wallCannonsLost(fight))
  const back = { ...port, ships: [...port.ships, ...survivors], wallCannons: walls }
  if (result === 'won') return { port: withPortLog(back, 'The port drove the pirates off.'), resourcesLost: emptyResources() }
  return { port: withPortLog({ ...back, stockpile: emptyResources() }, 'Pirates beat the port’s defenders and took its whole stockpile.'), resourcesLost: port.stockpile }
}

/** How many of the wall cannons that went into the battle were knocked out. */
function wallCannonsLost(fight: NavalFight): number {
  if (!fight.battle) return 0
  const standing = fight.battle.ships.filter((ship) => isWallCannon(ship) && ship.side === 'player').length
  return Math.max(0, fight.wallCannons - standing)
}

/** What the battle screen shows once the fight is over. */
function resultOf(fight: NavalFight, result: Outcome, survivors: PortShip[], resourcesLost: Resources): NavalFightResult {
  const shipsLost = fight.ships.filter((ship) => !survivors.some((left) => left.id === ship.id)).map((ship) => ship.name)
  return { fight: fight.id, kind: fight.kind, result, shipsLost, wallCannonsLost: wallCannonsLost(fight), resourcesLost, battle: fight.battle }
}
