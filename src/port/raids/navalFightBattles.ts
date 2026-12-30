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
 * - boardingFightCommand runs a grid battle command on the fight on deck while a ship
 *   is boarded (naval/boarding/boardingBattle.ts); when the deck fight is over the sea battle goes on.
 * - Every ship in port goes out to fight a raid, and each ship's captain comes along as their
 *   battle unit: its hero, or the default captain on a ship with no hero (see port/captains.ts).
 * - When the battle is won or lost, finishNavalFight (navalFightOutcome.ts) works out
 *   what happens to the ships, the trip or the port.
 */
import type { NavalFightCommandAction, StartNavalFightAction } from '../../core/actions'
import type { BattleCommand } from '../../core/battleCommands'
import type { GameState } from '../../core/gameState'
import type { BattleUnit } from '../../battle/units'
import { withItemsFromUnits } from '../../items/afterBattle'
import { runBoardingCommand } from '../../naval/boarding/boardingBattle'
import { runNavalCommand } from '../../naval/commands'
import { createPortRaidBattle, createSeaFightBattle } from '../../naval/fleets/fleetBattles'
import type { NavalBattle } from '../../naval/navalBattle'
import { withCaptainUnits } from '../captains'
import { finishNavalFight } from './navalFightOutcome'
import { findNavalFight, navalFightInBattle, replaceNavalFight, type NavalFight } from './navalFights'
import { withPort } from '../port'
import { hasDefense } from './portRaids'
import { findTrip } from '../tradeTrips'

// --- Starting a battle ---

/** Starts a naval fight's battle. Refused if there's no such fight, its battle is on, or another naval battle is on. */
export const startNavalFight = (state: GameState, action: StartNavalFightAction): GameState => {
  const fight = findNavalFight(state.port.fights, action.fight)
  if (!fight || fight.battle !== null || navalFightInBattle(state.port.fights)) return state
  return fight.kind === 'seaFight' ? startSeaFight(state, fight) : startPortRaid(state, fight)
}

/** A sea fight's battle: the frozen trip's ships against the pirates. Refused if the trip is gone. */
const startSeaFight = (state: GameState, fight: NavalFight): GameState => {
  const trip = fight.trip === null ? undefined : findTrip(state.port.trips, fight.trip)
  if (!trip) return state
  const battle = createSeaFightBattle(withCaptainUnits(state, trip.ships), fight.pirates, fight.seed)
  return withFight(state, { ...fight, ships: trip.ships, battle })
}

/**
 * A port raid's battle: every ship in port (a ship with no hero brings the default captain),
 * and the wall cannons, against the pirates. With no defense at all, the raid is lost at once.
 */
const startPortRaid = (state: GameState, fight: NavalFight): GameState => {
  const port = state.port
  const defenders = port.ships
  if (!hasDefense(defenders, port.wallCannons)) return finishNavalFight(state, fight, 'lost')
  const battle = createPortRaidBattle(withCaptainUnits(state, defenders), port.wallCannons, fight.pirates, fight.seed)
  const fighting = { ...fight, ships: defenders, wallCannons: port.wallCannons, battle }
  return withFight(withPort(state, { ...port, ships: [] }), fighting)
}

/** The state with this fight swapped for its changed copy. */
const withFight = (state: GameState, fight: NavalFight): GameState => {
  return withPort(state, { ...state.port, fights: replaceNavalFight(state.port.fights, fight) })
}

// --- Orders in the battle ---

/** Runs one order on a naval fight's battle. Nothing changes if its battle isn't on or the order changed nothing. */
export const navalFightCommand = (state: GameState, action: NavalFightCommandAction): GameState => {
  const fight = findNavalFight(state.port.fights, action.fight)
  if (!fight?.battle || fight.battle.result) return state
  return afterCommand(state, fight, runNavalCommand(fight.battle, action.command))
}

/**
 * Runs one grid battle command on the fight on deck of a naval fight's battle (a ship is being boarded).
 * Nothing changes without such a fight on deck, or when the command changed nothing.
 */
export const boardingFightCommand = (state: GameState, fightId: string, command: BattleCommand): GameState => {
  const fight = findNavalFight(state.port.fights, fightId)
  if (!fight?.battle || fight.battle.result) return state
  const battle = runBoardingCommand(fight.battle, command)
  // A potion a captain used on deck is gone from the hero's own bag at once (see items/afterBattle.ts).
  return afterCommand(withItemsFromUnits(state, captainUnitsIn(battle)), fight, battle)
}

/**
 * Every captain's unit in the sea battle: those aboard the ships, then those on the deck being
 * fought on (the newest, so it counts last). Pirates and troops are in the list too; only heroes count.
 */
export const captainUnitsIn = (battle: NavalBattle): BattleUnit[] => {
  const aboard = battle.ships.flatMap((ship) => (ship.captain ? [ship.captain] : []))
  return [...aboard, ...(battle.boarding?.battle.units ?? [])]
}

/**
 * The state once a command has run on the fight's battle: the fight ends if the battle is
 * won or lost, otherwise it goes on with the changed battle. A command that changed nothing
 * gives back the very same battle, and then nothing changes here either.
 */
const afterCommand = (state: GameState, fight: NavalFight, battle: NavalBattle): GameState => {
  if (battle === fight.battle) return state
  const changed = { ...fight, battle }
  return battle.result ? finishNavalFight(state, changed, battle.result) : withFight(state, changed)
}
