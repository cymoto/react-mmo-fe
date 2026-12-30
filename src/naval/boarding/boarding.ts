/**
 * Boarding: sailing alongside and storming the other ship.
 *
 * A ship within BOARDING_RANGE (side by side) can send its riflemen over (n: only when
 * someone picks Board, the player or the pirates' AI). That starts a fight on the boarded
 * ship's deck, played out as a grid battle (see src/battle/boarding/):
 * - the boarders bring their riflemen and their captain,
 * - the defenders bring their riflemen, their crew and their captain.
 * While it's on (battle.boarding), nothing else happens at sea. The deck fight's
 * commands are run by boardingBattle.ts, and when it's over finishBoarding (in
 * boardingOutcome.ts) works out what happens to the two ships:
 * - The boarders win (the defenders' captain falls): the ship is taken and switches
 *   sides (n), battered: at most CAPTURED_MAX_RIFLEMEN of the boarders still standing stay
 *   aboard (only if it had a rifleman before), it keeps at most CAPTURED_MAX_CREW of its
 *   sailors still standing, and CAPTURED_HULL_SHARE of its hull (rounded up, at least 1).
 *   It can't act this turn. A ship the player takes sails on with the default captain (it has
 *   no hero aboard); one the pirates take has their Pirate Captain.
 * - The defenders win (the boarders' captain falls): the boarders are lost, every
 *   rifleman who went over. The defenders keep everyone still standing.
 * Either way the men who fell on deck are gone. A hero captain who falls is only knocked
 * out: they stay their ship's captain (the deck battle's HP never touch the hero). The default
 * captain of a ship with no hero is only knocked out too: he's back for the next fight, at no cost.
 *
 * Boarding uses the riflemen, so it needs riflemen who haven't fired this turn, and it
 * ends the boarding ship's turn, even with moves left: its riflemen are over the side and
 * the two ships are lashed together. A wall cannon is on the beach, not a ship, so it
 * can't be boarded.
 *
 * boardingChance is only the pirates' AI's rough guess at its odds (more riflemen than the
 * defenders: better odds), to decide whether to board at all (see ai/enemyTargets.ts).
 */
import { distance } from '../../battle/grid'
import type { Battle } from '../../battle/battleState'
import { createBoardingBattle, type BoardingSetup } from '../../battle/boarding/boardingSetup'
import { BOARDING_BASE_CHANCE, BOARDING_CHANCE_PER_RIFLEMAN, BOARDING_MAX_CHANCE, BOARDING_MIN_CHANCE, BOARDING_RANGE } from '../../config/naval'
import type { ShipKind } from '../../config/port'
import { findShip, opponentOf, shipsOf, withEvent, withLog, withShip, type NavalBattle } from '../navalBattle'
import { finishBoarding } from './boardingOutcome'
import { canFireRifles } from '../rifles'
import { isWallCannon, kindOf } from '../shipKinds'
import type { Ship } from '../ships'

/** A fight on a ship's deck, going on inside the sea battle. */
export interface Boarding {
  /** The ship whose riflemen went over. */
  boarderId: string
  /** The ship being boarded: the fight is on its deck. */
  targetId: string
  /** The fight on deck: a grid battle like the land battles. */
  battle: Battle
  /**
   * Null when one of the player's ships boarded (on the player's turn). When a pirate boarded
   * on the enemy turn: the enemy ships still to take their turn once it's over ([] if none).
   */
  enemyShipsLeft: string[] | null
}

/** The AI's rough odds that `boarders` riflemen take a ship defended by `defenders` riflemen (see the top of this file). */
export const boardingChance = (boarders: number, defenders: number): number => {
  const chance = BOARDING_BASE_CHANCE + BOARDING_CHANCE_PER_RIFLEMAN * (boarders - defenders)
  return Math.min(BOARDING_MAX_CHANCE, Math.max(BOARDING_MIN_CHANCE, chance))
}

/** The other side's ships close enough to board (and the ship's riflemen are free to go). Never a wall cannon. */
export const boardingTargets = (battle: NavalBattle, ship: Ship): Ship[] => {
  if (!canFireRifles(battle, ship)) return []
  return shipsOf(battle, opponentOf(ship.side)).filter((target) => !isWallCannon(target) && distance(ship.tile, target.tile) <= BOARDING_RANGE)
}

/** True while a fight on deck is going on. */
export const isBoarding = (battle: NavalBattle): boolean => {
  return Boolean(battle.boarding)
}

// ---------------------------------------------------------------------------
// Starting the fight on deck
// ---------------------------------------------------------------------------

/** Boards the target: the fight on its deck starts. Hands back the same battle if it can't. */
export const boardShip = (battle: NavalBattle, shipId: string, targetId: string): NavalBattle => {
  const ship = findShip(battle, shipId)
  const target = findShip(battle, targetId)
  if (isBoarding(battle) || !ship || !target || !boardingTargets(battle, ship).includes(target)) return battle
  const deck = createBoardingBattle(boardingSetupFor(ship, target))
  const lashed = withShip(battle, { ...ship, riflesFired: true, done: true })
  const started = { ...lashed, boarding: { boarderId: shipId, targetId, battle: deck, enemyShipsLeft: null } }
  const logged = withLog(started, `${ship.name} boards ${target.name}! The fight is on its deck.`)
  const announced = withEvent(logged, { kind: 'boarding', shipId, targetId, from: ship.tile, to: target.tile, outcome: 'starts' })
  // With nobody aboard to fight back (no captain, riflemen or crew), it's over before it starts.
  return deck.result === 'fighting' ? announced : finishBoarding(announced)
}

/** Who goes on deck: the boarders' riflemen (and captain), and the defenders' riflemen and crew (and captain). */
const boardingSetupFor = (ship: Ship, target: Ship): BoardingSetup => {
  const playerBoards = ship.side === 'player'
  const playerShip = playerBoards ? ship : target
  const pirateShip = playerBoards ? target : ship
  return {
    // A wall cannon is never boarded (see boardingTargets), so the target is a ship.
    deck: kindOf(target) as ShipKind,
    playerBoards,
    player: { riflemen: playerShip.riflemen, crew: playerBoards ? 0 : playerShip.crew, captain: playerShip.captain ?? null },
    pirates: { riflemen: pirateShip.riflemen, crew: playerBoards ? pirateShip.crew : 0 },
  }
}
